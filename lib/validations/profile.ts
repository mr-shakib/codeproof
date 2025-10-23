import { z } from 'zod';

// Validation schema for updating developer profile
export const updateProfileSchema = z.object({
  bio: z.string().max(500, 'Bio must be 500 characters or less').optional(),
  skills: z
    .array(z.string().trim().min(1, 'Skill cannot be empty'))
    .max(50, 'Maximum 50 skills allowed')
    .optional(),
  resumeUrl: z.string().url('Invalid resume URL').optional().or(z.literal('')),
  githubUsername: z
    .string()
    .trim()
    .min(1, 'GitHub username cannot be empty')
    .max(39, 'GitHub username too long')
    .regex(
      /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/,
      'Invalid GitHub username format'
    )
    .optional()
    .or(z.literal('')),
  openToWork: z.boolean().optional(),
  location: z
    .string()
    .trim()
    .max(100, 'Location must be 100 characters or less')
    .optional()
    .or(z.literal('')),
  website: z.string().url('Invalid website URL').optional().or(z.literal('')),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

// Validation schema for profile creation (internal use)
export const createProfileSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  bio: z.string().max(500).optional(),
  skills: z.array(z.string()).default([]),
  resumeUrl: z.string().url().optional(),
  githubUsername: z.string().trim().optional(),
  portfolioUrl: z.string().url(),
  openToWork: z.boolean().default(false),
  location: z.string().trim().optional(),
  website: z.string().url().optional(),
});

export type CreateProfileInput = z.infer<typeof createProfileSchema>;
