import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';

/**
 * GET /api/auth/session
 * Returns the current user session
 */
export async function GET() {
  try {
    const session = await auth();

    if (!session || !session.user) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'AUTH_REQUIRED',
            message: 'Not authenticated',
          },
        },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        user: session.user,
      },
    });
  } catch (error) {
    console.error('Session error:', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to retrieve session',
        },
      },
      { status: 500 }
    );
  }
}
