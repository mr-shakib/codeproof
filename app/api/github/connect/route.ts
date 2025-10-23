import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import connectDB from '@/lib/db';
import GitHubConnectionModel from '@/models/GitHubConnection';
import DeveloperProfileModel from '@/models/DeveloperProfile';

/**
 * GET /api/github/connect
 * Check if user has GitHub connected and return connection status
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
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

    // Check if user has GitHub connection
    const connection = await GitHubConnectionModel.findOne({
      userId: session.user.id,
      isActive: true,
    }).lean();

    if (!connection) {
      return NextResponse.json({
        success: true,
        data: {
          connected: false,
          message: 'GitHub account not connected',
        },
      });
    }

    // Verify the token has repo scope
    const hasRepoScope = connection.scope.includes('repo');

    return NextResponse.json({
      success: true,
      data: {
        connected: true,
        githubUsername: connection.githubUsername,
        hasRepoScope,
        connectedAt: connection.createdAt,
      },
    });
  } catch (error) {
    console.error('GitHub connection check error:', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to check GitHub connection',
          details: error instanceof Error ? error.message : 'Unknown error',
        },
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/github/connect
 * Initiate GitHub OAuth flow or update connection
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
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
    const { action } = body;

    await connectDB();

    if (action === 'disconnect') {
      // Disconnect GitHub account
      await GitHubConnectionModel.findOneAndUpdate(
        { userId: session.user.id },
        { isActive: false }
      );

      return NextResponse.json({
        success: true,
        data: {
          message: 'GitHub account disconnected successfully',
        },
      });
    }

    if (action === 'authorize') {
      // Generate GitHub OAuth URL with repo scope
      const clientId = process.env.GITHUB_CLIENT_ID;
      const redirectUri = `${process.env.NEXTAUTH_URL}/api/auth/callback/github`;
      const scope = 'read:user user:email repo';
      const state = Buffer.from(
        JSON.stringify({
          userId: session.user.id,
          timestamp: Date.now(),
        })
      ).toString('base64');

      const authUrl = `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(
        redirectUri
      )}&scope=${encodeURIComponent(scope)}&state=${state}`;

      return NextResponse.json({
        success: true,
        data: {
          authUrl,
          message: 'Redirect to GitHub for authorization',
        },
      });
    }

    // Check current connection status
    const connection = await GitHubConnectionModel.findOne({
      userId: session.user.id,
      isActive: true,
    }).lean();

    if (connection) {
      return NextResponse.json({
        success: true,
        data: {
          connected: true,
          githubUsername: connection.githubUsername,
          message: 'GitHub account already connected',
        },
      });
    }

    // If not connected, return instructions to use OAuth
    return NextResponse.json({
      success: true,
      data: {
        connected: false,
        message:
          'Please sign in with GitHub or use action: "authorize" to connect',
      },
    });
  } catch (error) {
    console.error('GitHub connect error:', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to process GitHub connection',
          details: error instanceof Error ? error.message : 'Unknown error',
        },
      },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/github/connect
 * Disconnect GitHub account
 */
export async function DELETE(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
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

    // Deactivate GitHub connection
    const result = await GitHubConnectionModel.findOneAndUpdate(
      { userId: session.user.id },
      { isActive: false },
      { new: true }
    );

    if (!result) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'No GitHub connection found',
          },
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        message: 'GitHub account disconnected successfully',
      },
    });
  } catch (error) {
    console.error('GitHub disconnect error:', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to disconnect GitHub account',
          details: error instanceof Error ? error.message : 'Unknown error',
        },
      },
      { status: 500 }
    );
  }
}
