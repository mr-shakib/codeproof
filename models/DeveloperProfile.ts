import mongoose, { Schema, Model } from 'mongoose';
import type { DeveloperProfile } from '@/types';

export interface IDeveloperProfile extends Omit<DeveloperProfile, '_id' | 'userId'> {
  userId: mongoose.Types.ObjectId;
}

const DeveloperProfileSchema = new Schema<IDeveloperProfile>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    bio: {
      type: String,
      maxlength: 500,
    },
    skills: {
      type: [String],
      default: [],
    },
    resumeUrl: {
      type: String,
    },
    githubUsername: {
      type: String,
      trim: true,
    },
    portfolioUrl: {
      type: String,
      required: true,
    },
    openToWork: {
      type: Boolean,
      default: false,
    },
    location: {
      type: String,
      trim: true,
    },
    website: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
DeveloperProfileSchema.index({ userId: 1 });
DeveloperProfileSchema.index({ githubUsername: 1 });
DeveloperProfileSchema.index({ skills: 1 });
DeveloperProfileSchema.index({ openToWork: 1 });

const DeveloperProfileModel: Model<IDeveloperProfile> =
  mongoose.models.DeveloperProfile ||
  mongoose.model<IDeveloperProfile>('DeveloperProfile', DeveloperProfileSchema);

export default DeveloperProfileModel;
