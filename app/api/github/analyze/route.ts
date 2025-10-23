import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import connectDB from '@/lib/db';
import RepositoryModel from '@/models/Repository';
import RepositoryAnalysisModel from '@/models/RepositoryAnalysis';
import GitHubConnectionModel from '@/models/GitHubConnection';
import { enqueueAnalysis } from '@/lib/queue';
import type { ApiResponse } from '@/types';

/**
 * POST /api/github/analyze
 * Queue repository analysis job
 * 
 * Request body:
 * - repoId: string (MongoDB ObjectId of the repository)
 * 
 * Response:
 * - jobId: string (unique job identifier for status tracking)
 * - analysisId: string (MongoDB ObjectId of the RepositoryAnalysis document)
 */
export async function POST(request: NextRequest) {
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

    const body = await request.json();
    const { repoId } = body;

    if (!repoId) {
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Repository ID is required',
          },
        },
        { status: 400 }
      );
    }

    // Connect to database
    await connectDB();

    // Verify repository exists and belongs to user
    const repository = await RepositoryModel.findOne({
      _id: repoId,
      userId: session.user.id,
    });

    if (!repository) {
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Repository not found or does not belong to user',
          },
        },
        { status: 404 }
      );
    }

    // Get GitHub access token for the user
    const githubConnection = await GitHubConnectionModel.findOne({
      userId: session.user.id,
      isActive: true,
    });

    if (!githubConnection) {
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: {
            code: 'GITHUB_NOT_CONNECTED',
            message: 'GitHub account not connected. Please connect your GitHub account first.',
          },
        },
        { status: 400 }
      );
    }

    // Generate unique job ID
    const jobId = `analysis-${repoId}-${Date.now()}`;

    // Create RepositoryAnalysis record with pending status
    const analysis = await RepositoryAnalysisModel.create({
      repoId: repoId,
      userId: session.user.id,
      status: 'pending',
      jobId: jobId,
      metrics: {
        documentation: 0,
        modularity: 0,
        testing: 0,
        style: 0,
        security: 0,
        aiUsage: 0,
      },
      detectedAIPatterns: [],
      staticAnalysis: {
        lintIssues: 0,
        securityIssues: 0,
        complexity: 0,
        linesOfCode: 0,
      },
      aiAnalysis: {
        summary: '',
        strengths: [],
        improvements: [],
      },
    });

    // Enqueue analysis job in Redis
    const job = await enqueueAnalysis({
      userId: session.user.id,
      repoId: repoId,
      repoName: repository.repoName,
      repoUrl: repository.url,
      fullName: repository.fullName,
      defaultBranch: repository.defaultBranch,
      githubToken: githubConnection.accessToken,
    });

    console.log(`Analysis job ${job.id} enqueued for repository ${repository.fullName}`);

    return NextResponse.json<ApiResponse>(
      {
        success: true,
        data: {
          jobId: job.id,
          analysisId: analysis._id.toString(),
          status: 'pending',
          message: 'Repository analysis has been queued successfully',
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('GitHub analyze error:', error);
    return NextResponse.json<ApiResponse>(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to start repository analysis',
          details: error instanceof Error ? error.message : 'Unknown error',
        },
      },
      { status: 500 }
    );
  }
}
