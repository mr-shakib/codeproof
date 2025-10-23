import DeveloperProfileModel from '@/models/DeveloperProfile';
import connectDB from '@/lib/db';
import type { DeveloperProfile } from '@/types';
import type { UpdateProfileInput } from '@/lib/validations/profile';

/**
 * Get developer profile by user ID
 */
export async function getProfileByUserId(
  userId: string
): Promise<DeveloperProfile | null> {
  await connectDB();

  const profile = await DeveloperProfileModel.findOne({ userId }).lean();

  if (!profile) {
    return null;
  }

  return {
    ...profile,
    _id: profile._id.toString(),
    userId: profile.userId.toString(),
  } as DeveloperProfile;
}

/**
 * Create a new developer profile
 */
export async function createProfile(
  userId: string,
  username: string
): Promise<DeveloperProfile> {
  await connectDB();

  // Generate portfolio URL from username
  const portfolioUrl = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/portfolio/${username}`;

  const profile = await DeveloperProfileModel.create({
    userId,
    portfolioUrl,
    skills: [],
    openToWork: false,
  });

  return {
    ...profile.toObject(),
    _id: profile._id.toString(),
    userId: profile.userId.toString(),
  } as DeveloperProfile;
}

/**
 * Update developer profile
 */
export async function updateProfile(
  userId: string,
  data: UpdateProfileInput
): Promise<DeveloperProfile | null> {
  await connectDB();

  // Clean up empty strings to undefined
  const cleanedData: Partial<UpdateProfileInput> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value === '') {
      cleanedData[key as keyof UpdateProfileInput] = undefined;
    } else {
      cleanedData[key as keyof UpdateProfileInput] = value as any;
    }
  }

  const profile = await DeveloperProfileModel.findOneAndUpdate(
    { userId },
    { $set: cleanedData },
    { new: true, runValidators: true }
  ).lean();

  if (!profile) {
    return null;
  }

  return {
    ...profile,
    _id: profile._id.toString(),
    userId: profile.userId.toString(),
  } as DeveloperProfile;
}

/**
 * Delete developer profile
 */
export async function deleteProfile(userId: string): Promise<boolean> {
  await connectDB();

  const result = await DeveloperProfileModel.deleteOne({ userId });

  return result.deletedCount > 0;
}

/**
 * Check if profile exists for user
 */
export async function profileExists(userId: string): Promise<boolean> {
  await connectDB();

  const count = await DeveloperProfileModel.countDocuments({ userId });

  return count > 0;
}
