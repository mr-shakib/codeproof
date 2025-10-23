# BullMQ Queue Setup Documentation

## Overview

This document describes the Redis queue system using BullMQ for asynchronous repository analysis processing.

## Architecture

The queue system consists of:

1. **Redis Connection** (`lib/redis.ts`): Provides both `redis` and `ioredis` clients
2. **Queue Configuration** (`lib/queue.ts`): Defines the analysis queue with BullMQ
3. **Job Processing**: Worker service (to be implemented in Python) consumes jobs

## Queue Configuration

### Queue Name
- `repository-analysis`: Main queue for code analysis jobs

### Job Options

- **Attempts**: 3 retries on failure
- **Backoff**: Exponential backoff starting at 5 seconds
- **Timeout**: 10 minutes per job
- **Retention**:
  - Completed jobs: 24 hours (max 1000)
  - Failed jobs: 7 days (max 5000)

## Usage

### Enqueue a Job

```typescript
import { enqueueAnalysis } from '@/lib/queue';

const job = await enqueueAnalysis({
  userId: 'user-id',
  repoId: 'repo-id',
  repoName: 'my-project',
  repoUrl: 'https://github.com/user/my-project',
  fullName: 'user/my-project',
  defaultBranch: 'main',
  githubToken: process.env.GITHUB_TOKEN,
});

console.log('Job ID:', job.id);
```

### Check Job Status

```typescript
import { getJobStatus } from '@/lib/queue';

const status = await getJobStatus('job-id');

if (status) {
  console.log('State:', status.state); // 'waiting', 'active', 'completed', 'failed'
  console.log('Progress:', status.progress);
  
  if (status.state === 'completed') {
    console.log('Result:', status.result);
  }
}
```

### Get Queue Metrics

```typescript
import { getQueueMetrics } from '@/lib/queue';

const metrics = await getQueueMetrics();
console.log('Waiting:', metrics.waiting);
console.log('Active:', metrics.active);
console.log('Completed:', metrics.completed);
console.log('Failed:', metrics.failed);
```

### Priority Jobs (for paid users)

```typescript
const job = await enqueueAnalysis(jobData, {
  priority: 1, // Lower number = higher priority
});
```

### Delayed Jobs

```typescript
const job = await enqueueAnalysis(jobData, {
  delay: 60000, // Delay by 60 seconds
});
```

## Job Data Structure

### Input (AnalysisJobData)

```typescript
{
  userId: string;          // MongoDB user ID
  repoId: string;          // MongoDB repository ID
  repoName: string;        // Repository name
  repoUrl: string;         // GitHub repository URL
  fullName: string;        // Full repo name (owner/repo)
  defaultBranch: string;   // Default branch (usually 'main' or 'master')
  githubToken?: string;    // Optional GitHub token for private repos
}
```

### Output (AnalysisJobResult)

```typescript
{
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
```

## Queue Events

The queue emits the following events:

- `waiting`: Job added to queue
- `active`: Job started processing
- `completed`: Job finished successfully
- `failed`: Job failed after all retries
- `error`: Queue-level error

All events are logged to the console.

## Environment Variables

Required Redis configuration in `.env.local`:

```env
REDIS_HOST=your-redis-host
REDIS_PORT=6379
REDIS_USERNAME=default
REDIS_PASSWORD=your-password
REDIS_AUTO_CONNECT=true
```

## Worker Implementation

The worker service (Python/FastAPI) should:

1. Connect to the same Redis instance
2. Listen to the `repository-analysis` queue
3. Process jobs by:
   - Cloning the repository
   - Running static analysis
   - Running AI analysis
   - Calculating scores
   - Saving results to MongoDB
4. Update job progress during processing
5. Return the result or throw an error

Example worker structure (Python):

```python
from bullmq import Worker

async def process_analysis(job):
    data = job.data
    # Clone repository
    # Run analysis
    # Calculate scores
    # Save to MongoDB
    return result

worker = Worker(
    "repository-analysis",
    process_analysis,
    connection=redis_connection
)
```

## Monitoring

### Queue Dashboard

You can use BullMQ Board for visual monitoring:

```bash
npm install -g @bull-board/cli
bull-board
```

### Programmatic Monitoring

```typescript
import { getQueueMetrics, cleanQueue } from '@/lib/queue';

// Get current metrics
const metrics = await getQueueMetrics();

// Clean old jobs
await cleanQueue();
```

## Error Handling

Jobs automatically retry up to 3 times with exponential backoff:

- Attempt 1: Immediate
- Attempt 2: 5 seconds delay
- Attempt 3: 10 seconds delay
- Attempt 4: 20 seconds delay

After all retries fail, the job moves to the failed state and is retained for 7 days.

## Graceful Shutdown

```typescript
import { closeQueue } from '@/lib/queue';

// On application shutdown
await closeQueue();
```

## Next Steps

1. Implement the Python AI worker service (Task 6)
2. Create API endpoint to enqueue jobs (Task 5.2)
3. Create API endpoint to check job status (Task 5.3)
4. Build UI for job status tracking (Task 5.3)

## References

- [BullMQ Documentation](https://docs.bullmq.io/)
- [IORedis Documentation](https://github.com/redis/ioredis)
- [Redis Documentation](https://redis.io/docs/)
