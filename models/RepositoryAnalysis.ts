import mongoose, { Schema, Model } from 'mongoose';
import type { RepositoryAnalysis, AnalysisStatus } from '@/types';

export interface IRepositoryAnalysis extends Omit<RepositoryAnalysis, '_id'> {}

const RepositoryAnalysisSchema = new Schema<IRepositoryAnalysis>(
  {
    repoId: {
      type: String,
      required: true,
      index: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'] as AnalysisStatus[],
      default: 'pending',
      required: true,
    },
    jobId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    aiScore: {
      type: Number,
      min: 0,
      max: 100,
    },
    staticScore: {
      type: Number,
      min: 0,
      max: 100,
    },
    compositeScore: {
      type: Number,
      min: 0,
      max: 100,
    },
    metrics: {
      documentation: {
        type: Number,
        min: 0,
        max: 100,
      },
      modularity: {
        type: Number,
        min: 0,
        max: 100,
      },
      testing: {
        type: Number,
        min: 0,
        max: 100,
      },
      style: {
        type: Number,
        min: 0,
        max: 100,
      },
      security: {
        type: Number,
        min: 0,
        max: 100,
      },
      aiUsage: {
        type: Number,
        min: 0,
        max: 100,
      },
    },
    detectedAIPatterns: {
      type: [String],
      default: [],
    },
    staticAnalysis: {
      lintIssues: {
        type: Number,
        default: 0,
      },
      securityIssues: {
        type: Number,
        default: 0,
      },
      complexity: {
        type: Number,
        default: 0,
      },
      linesOfCode: {
        type: Number,
        default: 0,
      },
    },
    aiAnalysis: {
      summary: {
        type: String,
      },
      strengths: {
        type: [String],
        default: [],
      },
      improvements: {
        type: [String],
        default: [],
      },
    },
    error: {
      type: String,
    },
    completedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient querying
RepositoryAnalysisSchema.index({ userId: 1, createdAt: -1 });
RepositoryAnalysisSchema.index({ repoId: 1, createdAt: -1 });
RepositoryAnalysisSchema.index({ status: 1, createdAt: -1 });

const RepositoryAnalysisModel: Model<IRepositoryAnalysis> =
  mongoose.models.RepositoryAnalysis ||
  mongoose.model<IRepositoryAnalysis>('RepositoryAnalysis', RepositoryAnalysisSchema);

export default RepositoryAnalysisModel;
