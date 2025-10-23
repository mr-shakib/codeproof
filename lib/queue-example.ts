/**
 * Example usage of the BullMQ analysis queue
 * 
 * This file demonstrates how to:
 * 1. Enqueue a repository analysis job
 * 2. Check job status
 * 3. Get queue metrics
 */

import { enqueueAnalysis, getJobStatus, getQueueMetrics, AnalysisJobData } from './queue';

// Example: Enqueue a new analysis job
export async function exampleEnqueueJob() {
  const jobData: AnalysisJobData = {
    userId: '507f1f77bcf86cd799439011',
    repoId: '507f1f77bcf86cd799439012',
    repoName: 'my-awesome-project',
    repoUrl: 'https://github.com/username/my-awesome-project',
    fullName: 'username/my-awesome-project',
    defaultBranch: 'main',
    githubToken: process.env.GITHUB_TOKEN,
  };

  try {
    const job = await enqueueAnalysis(jobData);
    console.log('Job enqueued successfully:', job.id);
    return job.id;
  } catch (error) {
    console.error('Failed to enqueue job:', error);
    throw error;
  }
}

// Example: Check job status
export async function exampleCheckJobStatus(jobId: string) {
  try {
    const status = await getJobStatus(jobId);
    
    if (!status) {
      console.log('Job not found');
      return null;
    }

    console.log('Job Status:', {
      id: status.id,
      state: status.state,
      progress: status.progress,
      attemptsMade: status.attemptsMade,
    });

    if (status.state === 'completed') {
      console.log('Job Result:', status.result);
    } else if (status.state === 'failed') {
      console.log('Job Error:', status.error);
    }

    return status;
  } catch (error) {
    console.error('Failed to get job status:', error);
    throw error;
  }
}

// Example: Get queue metrics
export async function exampleGetQueueMetrics() {
  try {
    const metrics = await getQueueMetrics();
    console.log('Queue Metrics:', metrics);
    return metrics;
  } catch (error) {
    console.error('Failed to get queue metrics:', error);
    throw error;
  }
}

// Example: Enqueue with priority (for paid users)
export async function exampleEnqueuePriorityJob(jobData: AnalysisJobData) {
  try {
    const job = await enqueueAnalysis(jobData, {
      priority: 1, // Higher priority (lower number = higher priority)
    });
    console.log('Priority job enqueued:', job.id);
    return job.id;
  } catch (error) {
    console.error('Failed to enqueue priority job:', error);
    throw error;
  }
}

// Example: Enqueue with delay
export async function exampleEnqueueDelayedJob(jobData: AnalysisJobData, delayMs: number) {
  try {
    const job = await enqueueAnalysis(jobData, {
      delay: delayMs, // Delay in milliseconds
    });
    console.log(`Delayed job enqueued (${delayMs}ms delay):`, job.id);
    return job.id;
  } catch (error) {
    console.error('Failed to enqueue delayed job:', error);
    throw error;
  }
}
