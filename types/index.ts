// User types
export type UserRole = 'developer' | 'company';

export interface User {
  _id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar?: string;
  githubId?: string;
  googleId?: string;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Developer Profile types
export interface DeveloperProfile {
  _id: string;
  userId: string;
  bio?: string;
  skills: string[];
  resumeUrl?: string;
  githubUsername?: string;
  portfolioUrl: string;
  openToWork: boolean;
  location?: string;
  website?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Repository types
export interface Repository {
  _id: string;
  userId: string;
  repoName: string;
  fullName: string;
  url: string;
  description?: string;
  languages: Record<string, number>;
  stars: number;
  forks: number;
  commits: number;
  lastCommitDate: Date;
  isPrivate: boolean;
  defaultBranch: string;
  createdAt: Date;
  updatedAt: Date;
}

// Analysis types
export type AnalysisStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface AnalysisMetrics {
  documentation: number;
  modularity: number;
  testing: number;
  style: number;
  security: number;
  aiUsage: number;
}

export interface StaticAnalysis {
  lintIssues: number;
  securityIssues: number;
  complexity: number;
  linesOfCode: number;
}

export interface AIAnalysis {
  summary: string;
  strengths: string[];
  improvements: string[];
}

export interface RepositoryAnalysis {
  _id: string;
  repoId: string;
  userId: string;
  status: AnalysisStatus;
  jobId: string;
  aiScore: number;
  staticScore: number;
  compositeScore: number;
  metrics: AnalysisMetrics;
  detectedAIPatterns: string[];
  staticAnalysis: StaticAnalysis;
  aiAnalysis: AIAnalysis;
  error?: string;
  createdAt: Date;
  completedAt?: Date;
}

// API Response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}
