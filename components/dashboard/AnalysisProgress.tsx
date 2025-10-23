'use client';

import { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  CheckCircle2, 
  XCircle, 
  Loader2, 
  Clock,
  TrendingUp,
  AlertTriangle,
  Info
} from 'lucide-react';
import { useJobStatus } from '@/hooks/useJobStatus';
import { toast } from 'sonner';

interface AnalysisProgressProps {
  jobId: string;
  repoName: string;
  onComplete?: () => void;
  onCancel?: () => void;
}

export function AnalysisProgress({ 
  jobId, 
  repoName, 
  onComplete,
  onCancel 
}: AnalysisProgressProps) {
  const { data, isLoading, error } = useJobStatus({
    jobId,
    enabled: true,
    pollingInterval: 3000,
    onComplete: (statusData) => {
      toast.success(`Analysis completed for ${repoName}`, {
        description: `Composite Score: ${statusData.result?.compositeScore || 0}/100`,
      });
      onComplete?.();
    },
    onError: (errorMsg) => {
      toast.error(`Analysis failed for ${repoName}`, {
        description: errorMsg,
      });
    },
  });

  const getStatusIcon = () => {
    if (!data) return <Loader2 className="h-5 w-5 animate-spin" />;

    switch (data.status) {
      case 'pending':
        return <Clock className="h-5 w-5 text-yellow-500" />;
      case 'processing':
        return <Loader2 className="h-5 w-5 animate-spin text-blue-500" />;
      case 'completed':
        return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case 'failed':
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Info className="h-5 w-5" />;
    }
  };

  const getStatusText = () => {
    if (!data) return 'Loading...';

    switch (data.status) {
      case 'pending':
        return 'Waiting in queue...';
      case 'processing':
        return 'Analyzing repository...';
      case 'completed':
        return 'Analysis completed';
      case 'failed':
        return 'Analysis failed';
      default:
        return 'Unknown status';
    }
  };

  const getStatusBadge = () => {
    if (!data) return null;

    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      pending: 'secondary',
      processing: 'default',
      completed: 'outline',
      failed: 'destructive',
    };

    return (
      <Badge variant={variants[data.status] || 'default'}>
        {data.status.charAt(0).toUpperCase() + data.status.slice(1)}
      </Badge>
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">
            Analyzing: {repoName}
          </CardTitle>
          {getStatusBadge()}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Status indicator */}
        <div className="flex items-center gap-3">
          {getStatusIcon()}
          <span className="text-sm font-medium">{getStatusText()}</span>
        </div>

        {/* Progress bar */}
        {data && data.status !== 'failed' && (
          <div className="space-y-2">
            <Progress value={data.progress} className="h-2" />
            <p className="text-xs text-muted-foreground text-right">
              {data.progress}% complete
            </p>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 text-destructive">
            <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
            <p className="text-sm">{error}</p>
          </div>
        )}

        {/* Completed results preview */}
        {data?.status === 'completed' && data.result && (
          <div className="space-y-3 pt-2 border-t">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Composite Score</span>
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-green-500" />
                <span className="text-2xl font-bold">
                  {data.result.compositeScore}
                </span>
                <span className="text-sm text-muted-foreground">/100</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">AI Score:</span>
                <span className="font-medium">{data.result.aiScore}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Static Score:</span>
                <span className="font-medium">{data.result.staticScore}</span>
              </div>
            </div>

            {data.result.detectedAIPatterns.length > 0 && (
              <div className="pt-2">
                <p className="text-xs text-muted-foreground mb-1">
                  AI Patterns Detected:
                </p>
                <div className="flex flex-wrap gap-1">
                  {data.result.detectedAIPatterns.slice(0, 3).map((pattern, idx) => (
                    <Badge key={idx} variant="outline" className="text-xs">
                      {pattern}
                    </Badge>
                  ))}
                  {data.result.detectedAIPatterns.length > 3 && (
                    <Badge variant="outline" className="text-xs">
                      +{data.result.detectedAIPatterns.length - 3} more
                    </Badge>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Queue information */}
        {data?.queueInfo && data.status === 'processing' && (
          <div className="text-xs text-muted-foreground">
            {data.queueInfo.attemptsMade > 0 && (
              <p>Attempt: {data.queueInfo.attemptsMade}</p>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 pt-2">
          {data?.status === 'completed' && (
            <Button 
              onClick={onComplete} 
              className="flex-1"
              size="sm"
            >
              View Full Results
            </Button>
          )}
          {(data?.status === 'pending' || data?.status === 'processing') && onCancel && (
            <Button 
              onClick={onCancel} 
              variant="outline"
              size="sm"
            >
              Dismiss
            </Button>
          )}
          {data?.status === 'failed' && onCancel && (
            <Button 
              onClick={onCancel} 
              variant="outline"
              size="sm"
              className="flex-1"
            >
              Close
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
