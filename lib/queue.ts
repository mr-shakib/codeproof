import { Queue, QueueOptions, Worker, Job } from 'bullmq';
import { ioRedisClient } from './redis';

// Queue configuration options
const queueOptions: QueueOptions = {
  connection: ioRedisClient,
  defaultJobOptions: {
    attempts: 3, // Retry failed jobs up to 3 times
    backoff: {
      type: 'exponential',
      delay: 5000, // Start with 5 second delay
    },
    removeOnComplete: {
      age: 24 * 3600, // Keep completed jobs for 24 hours
      count: 1000, // Keep max 1000 completed jobs
    },
    removeOnFail: {
      age: 7 * 24 * 3600, // Keep failed jobs for 7 days
      count: 5000, // Keep max 5000 failed jobs
    },
  },
};

// Analysis job data interface
export interface AnalysisJobData {
  userId: string;
  repoId: string;
  repoName: string;
  repoUrl: string;
  fullName: string;
  defaultBranch: string;
  githubToken?: string;
}

// Analysis job result interface
export interface AnalysisJobResult {
  repoId: string;
  userId: string;
  status: 'completed' | 'failed';
  aiScore?: number;
  staticScore?: number;
  compositeScore?: number;
  metrics?: {
    documentation: number;
    modularity: number;
    testing: number;
    style: number;
    security: number;
    aiUsage: number;
  };
  detectedAIPatterns?: string[];
  staticAnalysis?: {
    lintIssues: number;
    securityIssues: number;
    complexity: number;
    linesOfCode: number;
  };
  aiAnalysis?: {
    summary: string;
    strengths: string[];
    improvements: string[];
  };
  error?: string;
}

// Create the analysis queue
export const analysisQueue = new Queue<AnalysisJobData, AnalysisJobResult>(
  'repository-analysis',
  queueOptions
);

// Queue event handlers
analysisQueue.on('error', (error: Error) => {
  console.error('Analysis Queue Error:', error);
});

analysisQueue.on('waiting', (job: Job<AnalysisJobData, AnalysisJobResult>) => {
  console.log(`Job ${job.id} is waiting`);
});

// Helper function to add a job to the queue
export async function enqueueAnalysis(
  data: AnalysisJobData,
  options?: {
    priority?: number;
    delay?: number;
  }
): Promise<Job<AnalysisJobData, AnalysisJobResult>> {
  const job = await analysisQueue.add('analyze-repository', data, {
    priority: options?.priority,
    delay: options?.delay,
    jobId: `analysis-${data.repoId}-${Date.now()}`, // Unique job ID
  });

  console.log(`Enqueued analysis job ${job.id} for repository ${data.repoName}`);
  return job;
}

// Helper function to get job status
export async function getJobStatus(jobId: string) {
  const job = await analysisQueue.getJob(jobId);
  
  if (!job) {
    return null;
  }

  const state = await job.getState();
  const progress = job.progress;
  const returnValue = job.returnvalue;
  const failedReason = job.failedReason;

  return {
    id: job.id,
    state,
    progress,
    data: job.data,
    result: returnValue,
    error: failedReason,
    attemptsMade: job.attemptsMade,
    timestamp: job.timestamp,
    processedOn: job.processedOn,
    finishedOn: job.finishedOn,
  };
}

// Helper function to get queue metrics
export async function getQueueMetrics() {
  const [waiting, active, completed, failed, delayed] = await Promise.all([
    analysisQueue.getWaitingCount(),
    analysisQueue.getActiveCount(),
    analysisQueue.getCompletedCount(),
    analysisQueue.getFailedCount(),
    analysisQueue.getDelayedCount(),
  ]);

  return {
    waiting,
    active,
    completed,
    failed,
    delayed,
    total: waiting + active + completed + failed + delayed,
  };
}

// Helper function to clean up old jobs
export async function cleanQueue() {
  await analysisQueue.clean(24 * 3600 * 1000, 1000, 'completed'); // Clean completed jobs older than 24 hours
  await analysisQueue.clean(7 * 24 * 3600 * 1000, 5000, 'failed'); // Clean failed jobs older than 7 days
  console.log('Queue cleaned successfully');
}

// Graceful shutdown
export async function closeQueue() {
  await analysisQueue.close();
  console.log('Analysis queue closed');
}

// Export queue for worker usage
export default analysisQueue;
