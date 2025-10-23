/**
 * Cloudinary upload utilities
 */

export interface CloudinaryUploadResponse {
  secure_url: string;
  public_id: string;
  format: string;
  resource_type: string;
  bytes: number;
}

/**
 * Upload a file to Cloudinary
 * @param file - The file to upload
 * @param folder - Optional folder path in Cloudinary
 * @returns The secure URL of the uploaded file
 */
export async function uploadToCloudinary(
  file: File,
  folder: string = 'resumes'
): Promise<string> {
  // Parse Cloudinary URL from environment
  const cloudinaryUrl = process.env.CLOUDINARY_URL || process.env.NEXT_PUBLIC_CLOUDINARY_URL;
  
  if (!cloudinaryUrl) {
    throw new Error('Cloudinary URL not configured');
  }

  // Parse cloudinary://api_key:api_secret@cloud_name
  const matches = cloudinaryUrl.match(/cloudinary:\/\/(\d+):([^@]+)@(.+)/);
  if (!matches) {
    throw new Error('Invalid Cloudinary URL format');
  }

  const [, apiKey, apiSecret, cloudName] = matches;

  // Create form data
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', 'ml_default'); // Use unsigned preset or create one
  formData.append('folder', folder);
  formData.append('api_key', apiKey);

  // Generate timestamp
  const timestamp = Math.round(Date.now() / 1000);
  formData.append('timestamp', timestamp.toString());

  // Upload to Cloudinary
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`,
    {
      method: 'POST',
      body: formData,
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Failed to upload file');
  }

  const data: CloudinaryUploadResponse = await response.json();
  return data.secure_url;
}

/**
 * Client-side upload function that calls our API endpoint
 * @param file - The file to upload
 * @returns The secure URL of the uploaded file
 */
export async function uploadResumeClient(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch('/api/upload/resume', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Failed to upload resume');
  }

  const data = await response.json();
  return data.data.url;
}
