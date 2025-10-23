import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getProfileByUserId, createProfile } from '@/lib/services/profile';
import type { ApiResponse, DeveloperProfile } from '@/types';

/**
 * GET /api/profile
 * Get the current user's developer profile
 */
export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const session = await auth();

    if (!session || !session.user) {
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

    // Only developers can have profiles
    if (session.user.role !== 'developer') {
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'Only developers can access profiles',
          },
        },
        { status: 403 }
      );
    }

    const userId = session.user.id;

    // Get profile
    let profile = await getProfileByUserId(userId);

    // If profile doesn't exist, create one
    if (!profile) {
      // Generate username from email or name
      const username =
        session.user.email?.split('@')[0] ||
        session.user.name?.toLowerCase().replace(/\s+/g, '-') ||
        `user-${userId.slice(-8)}`;

      profile = await createProfile(userId, username);
    }

    return NextResponse.json<ApiResponse<DeveloperProfile>>(
      {
        success: true,
        data: profile,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error fetching profile:', error);

    return NextResponse.json<ApiResponse>(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to fetch profile',
          details: error instanceof Error ? error.message : 'Unknown error',
        },
      },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/profile
 * Update the current user's developer profile
 */
export async function PUT(request: NextRequest) {
  try {
    // Check authentication
    const session = await auth();

    if (!session || !session.user) {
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

    // Only developers can update profiles
    if (session.user.role !== 'developer') {
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'Only developers can update profiles',
          },
        },
        { status: 403 }
      );
    }

    const userId = session.user.id;

    // Parse and validate request body
    let body;
    try {
      body = await request.json();
    } catch (error) {
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid JSON in request body',
          },
        },
        { status: 400 }
      );
    }

    // Validate with Zod
    const { updateProfileSchema } = await import('@/lib/validations/profile');
    const validation = updateProfileSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid profile data',
            details: validation.error.issues,
          },
        },
        { status: 400 }
      );
    }

    // Update profile
    const { updateProfile } = await import('@/lib/services/profile');
    const updatedProfile = await updateProfile(userId, validation.data);

    if (!updatedProfile) {
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Profile not found',
          },
        },
        { status: 404 }
      );
    }

    return NextResponse.json<ApiResponse<DeveloperProfile>>(
      {
        success: true,
        data: updatedProfile,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error updating profile:', error);

    return NextResponse.json<ApiResponse>(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to update profile',
          details: error instanceof Error ? error.message : 'Unknown error',
        },
      },
      { status: 500 }
    );
  }
}
