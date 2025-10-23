import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import connectDB from '@/lib/db';
import RepositoryAnalysisModel from '@/models/RepositoryAnalysis';
import { getJobStatus } from '@/lib/queue';
import type { ApiResponse } from '@/types';

/**
 * GET /api/github/status/:jobId
 * Get the status of a repository analysis job
 * 
 * Response:
 * - status: 'pending' | 'processing' | 'completed' | 'failed'
 * - progress: number (0-100)
 * - result: analysis results if completed
 * - error: error message if failed
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: {
            code: 'AUTH_REQUIRED',
            message: 'Authentication required',
          },
        },
        { status: 401 }
      );
    }

    const { jobId } = await params;

    if (!jobId) {
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Job ID is required',
          },
        },
        { status: 400 }
      );
    }

    // Connect to database
    await connectDB();

    // Get analysis record from database
    const analysis = await RepositoryAnalysisModel.findOne({
      jobId: jobId,
      userId: session.user.id,
    });

    if (!analysis) {
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Analysis job not found or does not belong to user',
          },
        },
        { status: 404 }
      );
    }

    // Get job status from Redis queue
    const jobStatus = await getJobStatus(jobId);

    // Determine the current status
    let status = analysis.status;
    let progress = 0;
    let queuePosition = null;

    if (jobStatus) {
      // Map BullMQ states to our status
      switch (jobStatus.state) {
        case 'waiting':
        case 'delayed':
          status = 'pending';
          progress = 0;
          break;
        case 'active':
          status = 'processing';
          progress = typeof jobStatus.progress === 'number' ? jobStatus.progress : 50;
          break;
        case 'completed':
          status = 'completed';
          progress = 100;
          break;
        case 'failed':
          status = 'failed';
          progress = 0;
          break;
        default:
          status = analysis.status;
      }
    }

    // Update database if status changed
    if (status !== analysis.status) {
      analysis.status = status;
      if (status === 'completed' && !analysis.completedAt) {
        analysis.completedAt = new Date();
      }
      await analysis.save();
    }

    // Prepare response data
    const responseData: any = {
      jobId: analysis.jobId,
      status: status,
      progress: progress,
      createdAt: analysis.createdAt,
    };

    // Add queue information if available
    if (jobStatus) {
      responseData.queueInfo = {
        attemptsMade: jobStatus.attemptsMade,
        timestamp: jobStatus.timestamp,
        processedOn: jobStatus.processedOn,
        finishedOn: jobStatus.finishedOn,
      };
    }

    // Add results if completed
    if (status === 'completed') {
      responseData.result = {
        aiScore: analysis.aiScore,
        staticScore: analysis.staticScore,
        compositeScore: analysis.compositeScore,
        metrics: analysis.metrics,
        detectedAIPatterns: analysis.detectedAIPatterns,
        staticAnalysis: analysis.staticAnalysis,
        aiAnalysis: analysis.aiAnalysis,
        completedAt: analysis.completedAt,
      };
    }

    // Add error if failed
    if (status === 'failed') {
      responseData.error = analysis.error || (jobStatus?.error ? String(jobStatus.error) : 'Analysis failed');
    }

    return NextResponse.json<ApiResponse>(
      {
        success: true,
        data: responseData,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('GitHub status error:', error);
    return NextResponse.json<ApiResponse>(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to get job status',
          details: error instanceof Error ? error.message : 'Unknown error',
        },
      },
      { status: 500 }
    );
  }
}
