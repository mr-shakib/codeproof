import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import type { ApiResponse } from '@/types';

/**
 * POST /api/upload/resume
 * Upload a resume file to Cloudinary
 */
export async function POST(request: NextRequest) {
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

    // Only developers can upload resumes
    if (session.user.role !== 'developer') {
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'Only developers can upload resumes',
          },
        },
        { status: 403 }
      );
    }

    // Parse form data
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'No file provided',
          },
        },
        { status: 400 }
      );
    }

    // Validate file type (PDF only)
    if (file.type !== 'application/pdf') {
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Only PDF files are allowed',
          },
        },
        { status: 400 }
      );
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'File size must be less than 5MB',
          },
        },
        { status: 400 }
      );
    }

    // Parse Cloudinary URL from environment
    const cloudinaryUrl = process.env.CLOUDINARY_URL;

    if (!cloudinaryUrl) {
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: {
            code: 'INTERNAL_ERROR',
            message: 'Cloudinary not configured',
          },
        },
        { status: 500 }
      );
    }

    // Parse cloudinary://api_key:api_secret@cloud_name
    const matches = cloudinaryUrl.match(/cloudinary:\/\/(\d+):([^@]+)@(.+)/);
    if (!matches) {
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: {
            code: 'INTERNAL_ERROR',
            message: 'Invalid Cloudinary configuration',
          },
        },
        { status: 500 }
      );
    }

    const [, apiKey, apiSecret, cloudName] = matches;

    // Get upload preset from environment or use default
    const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET || 'codeproof_resumes';

    // Convert file to buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Create form data for Cloudinary
    const cloudinaryFormData = new FormData();
    cloudinaryFormData.append('file', new Blob([buffer], { type: 'application/pdf' }), file.name);
    cloudinaryFormData.append('upload_preset', uploadPreset);
    cloudinaryFormData.append('folder', `resumes/${session.user.id}`);
    cloudinaryFormData.append('resource_type', 'raw');
    cloudinaryFormData.append('api_key', apiKey);

    // Upload to Cloudinary using 'raw' resource type for PDFs
    const uploadResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/raw/upload`,
      {
        method: 'POST',
        body: cloudinaryFormData,
      }
    );

    if (!uploadResponse.ok) {
      const error = await uploadResponse.json();
      console.error('Cloudinary upload error:', error);
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: {
            code: 'EXTERNAL_API_ERROR',
            message: 'Failed to upload file to Cloudinary',
            details: error.error?.message,
          },
        },
        { status: 500 }
      );
    }

    const uploadData = await uploadResponse.json();

    return NextResponse.json<ApiResponse<{ url: string }>>(
      {
        success: true,
        data: {
          url: uploadData.secure_url,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error uploading resume:', error);

    return NextResponse.json<ApiResponse>(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Failed to upload resume',
          details: error instanceof Error ? error.message : 'Unknown error',
        },
      },
      { status: 500 }
    );
  }
}
