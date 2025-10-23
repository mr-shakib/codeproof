import mongoose, { Schema, Model } from 'mongoose';
import type { Repository } from '@/types';

export interface IRepository extends Omit<Repository, '_id'> {}

const RepositorySchema = new Schema<IRepository>(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    repoName: {
      type: String,
      required: true,
    },
    fullName: {
      type: String,
      required: true,
    },
    url: {
      type: String,
      required: true,
    },
    description: {
      type: String,
    },
    languages: {
      type: Map,
      of: Number,
      default: {},
    },
    stars: {
      type: Number,
      default: 0,
    },
    forks: {
      type: Number,
      default: 0,
    },
    commits: {
      type: Number,
      default: 0,
    },
    lastCommitDate: {
      type: Date,
      required: true,
    },
    isPrivate: {
      type: Boolean,
      default: false,
    },
    defaultBranch: {
      type: String,
      default: 'main',
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
RepositorySchema.index({ userId: 1, fullName: 1 }, { unique: true });
RepositorySchema.index({ userId: 1, createdAt: -1 });

const RepositoryModel: Model<IRepository> =
  mongoose.models.Repository ||
  mongoose.model<IRepository>('Repository', RepositorySchema);

export default RepositoryModel;
