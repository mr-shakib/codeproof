import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import connectDB from '@/lib/db';
import { getGitHubClient } from '@/lib/github';
import {
  fetchAndStoreRepositories,
  getCachedRepositories,
} from '@/lib/services/repository.service';
import type { ApiResponse, Repository } from '@/types';

/**
 * GET /api/github/repos
 * Fetch user's GitHub repositories and store them in MongoDB
 */
export async function GET(request: NextRequest) {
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

    await connectDB();

    // Get GitHub client for the user
    const githubClient = await getGitHubClient(session.user.id);

    if (!githubClient) {
      console.log('[DEBUG] No GitHub client found for user:', session.user.id);
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: {
            code: 'GITHUB_NOT_CONNECTED',
            message: 'GitHub account not connected. Please sign in with GitHub to grant repository access.',
          },
        },
        { status: 400 }
      );
    }

    // Check if we should fetch fresh data or return cached
    const searchParams = request.nextUrl.searchParams;
    const refresh = searchParams.get('refresh') === 'true';

    // If not refreshing, return existing repositories
    if (!refresh) {
      const existingRepos = await getCachedRepositories(session.user.id);

      if (existingRepos.length > 0) {
        return NextResponse.json<
          ApiResponse<{ repositories: Repository[]; count: number }>
        >({
          success: true,
          data: {
            repositories: existingRepos,
            count: existingRepos.length,
          },
        });
      }
    }

    // Fetch repositories from GitHub and store them
    const result = await fetchAndStoreRepositories({
      userId: session.user.id,
      githubClient,
      skipForks: true,
    });

    return NextResponse.json<
      ApiResponse<{
        repositories: Repository[];
        count: number;
        errors?: string[];
      }>
    >({
      success: true,
      data: {
        repositories: result.repositories,
        count: result.count,
        errors: result.errors.length > 0 ? result.errors : undefined,
      },
    });
  } catch (error) {
    console.error('GitHub repos fetch error:', error);
    return NextResponse.json<ApiResponse>(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to fetch GitHub repositories',
          details: error instanceof Error ? error.message : 'Unknown error',
        },
      },
      { status: 500 }
    );
  }
}
