import mongoose, { Schema, Model } from 'mongoose';

export interface IGitHubConnection {
  userId: string;
  accessToken: string;
  refreshToken?: string;
  tokenType: string;
  scope: string;
  expiresAt?: Date;
  githubUsername: string;
  githubUserId: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const GitHubConnectionSchema = new Schema<IGitHubConnection>(
  {
    userId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    accessToken: {
      type: String,
      required: true,
    },
    refreshToken: {
      type: String,
    },
    tokenType: {
      type: String,
      default: 'bearer',
    },
    scope: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
    },
    githubUsername: {
      type: String,
      required: true,
    },
    githubUserId: {
      type: String,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
GitHubConnectionSchema.index({ userId: 1 });
GitHubConnectionSchema.index({ githubUserId: 1 });

const GitHubConnectionModel: Model<IGitHubConnection> =
  mongoose.models.GitHubConnection ||
  mongoose.model<IGitHubConnection>('GitHubConnection', GitHubConnectionSchema);

export default GitHubConnectionModel;
