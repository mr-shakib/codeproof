import { useState, useEffect, useCallback, useRef } from 'react';

export interface JobStatusData {
  jobId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  createdAt: Date;
  queueInfo?: {
    attemptsMade: number;
    timestamp: number;
    processedOn?: number;
    finishedOn?: number;
  };
  result?: {
    aiScore: number;
    staticScore: number;
    compositeScore: number;
    metrics: {
      documentation: number;
      modularity: number;
      testing: number;
      style: number;
      security: number;
      aiUsage: number;
    };
    detectedAIPatterns: string[];
    staticAnalysis: {
      lintIssues: number;
      securityIssues: number;
      complexity: number;
      linesOfCode: number;
    };
    aiAnalysis: {
      summary: string;
      strengths: string[];
      improvements: string[];
    };
    completedAt: Date;
  };
  error?: string;
}

interface UseJobStatusOptions {
  jobId: string | null;
  enabled?: boolean;
  pollingInterval?: number;
  onComplete?: (data: JobStatusData) => void;
  onError?: (error: string) => void;
}

interface UseJobStatusReturn {
  data: JobStatusData | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useJobStatus({
  jobId,
  enabled = true,
  pollingInterval = 3000, // Poll every 3 seconds
  onComplete,
  onError,
}: UseJobStatusOptions): UseJobStatusReturn {
  const [data, setData] = useState<JobStatusData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const isMountedRef = useRef(true);

  const fetchStatus = useCallback(async () => {
    if (!jobId || !enabled) return;

    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch(`/api/github/status/${jobId}`);
      const result = await response.json();

      if (!isMountedRef.current) return;

      if (result.success) {
        const statusData = result.data as JobStatusData;
        setData(statusData);

        // Stop polling if job is completed or failed
        if (statusData.status === 'completed') {
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
          }
          onComplete?.(statusData);
        } else if (statusData.status === 'failed') {
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
          }
          const errorMsg = statusData.error || 'Analysis failed';
          setError(errorMsg);
          onError?.(errorMsg);
        }
      } else {
        const errorMsg = result.error?.message || 'Failed to fetch job status';
        setError(errorMsg);
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      }
    } catch (err) {
      if (!isMountedRef.current) return;
      
      const errorMsg = err instanceof Error ? err.message : 'Failed to fetch job status';
      setError(errorMsg);
      console.error('Error fetching job status:', err);
      
      // Stop polling on error
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [jobId, enabled, onComplete, onError]);

  // Start polling when jobId is available and enabled
  useEffect(() => {
    isMountedRef.current = true;

    if (!jobId || !enabled) {
      return;
    }

    // Initial fetch
    fetchStatus();

    // Set up polling interval
    intervalRef.current = setInterval(fetchStatus, pollingInterval);

    // Cleanup
    return () => {
      isMountedRef.current = false;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [jobId, enabled, pollingInterval, fetchStatus]);

  return {
    data,
    isLoading,
    error,
    refetch: fetchStatus,
  };
}
