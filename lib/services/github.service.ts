import connectDB from '../db';
import GitHubConnectionModel from '@/models/GitHubConnection';
import { getGitHubClient, verifyGitHubToken } from '../github';

/**
 * GitHub service for managing GitHub connections and operations
 */
export class GitHubService {
  /**
   * Check if user has an active GitHub connection
   */
  static async hasConnection(userId: string): Promise<boolean> {
    await connectDB();

    const connection = await GitHubConnectionModel.findOne({
      userId,
      isActive: true,
    }).lean();

    return !!connection;
  }

  /**
   * Get GitHub connection for a user
   */
  static async getConnection(userId: string) {
    await connectDB();

    const connection = await GitHubConnectionModel.findOne({
      userId,
      isActive: true,
    }).lean();

    if (!connection) {
      return null;
    }

    return {
      githubUsername: connection.githubUsername,
      githubUserId: connection.githubUserId,
      scope: connection.scope,
      connectedAt: connection.createdAt,
      hasRepoScope: connection.scope.includes('repo'),
    };
  }

  /**
   * Verify and refresh GitHub token if needed
   */
  static async verifyConnection(userId: string): Promise<boolean> {
    await connectDB();

    const connection = await GitHubConnectionModel.findOne({
      userId,
      isActive: true,
    });

    if (!connection) {
      return false;
    }

    // Verify token is still valid
    const isValid = await verifyGitHubToken(connection.accessToken);

    if (!isValid) {
      // Mark connection as inactive if token is invalid
      connection.isActive = false;
      await connection.save();
      return false;
    }

    return true;
  }

  /**
   * Disconnect GitHub account
   */
  static async disconnect(userId: string): Promise<boolean> {
    await connectDB();

    const result = await GitHubConnectionModel.findOneAndUpdate(
      { userId },
      { isActive: false },
      { new: true }
    );

    return !!result;
  }

  /**
   * Get GitHub client for user
   */
  static async getClient(userId: string) {
    const client = await getGitHubClient(userId);

    if (!client) {
      throw new Error('GitHub not connected or token invalid');
    }

    return client;
  }

  /**
   * Get user's GitHub profile information
   */
  static async getUserProfile(userId: string) {
    const client = await this.getClient(userId);
    return client.getUser();
  }

  /**
   * Get user's repositories
   */
  static async getUserRepositories(
    userId: string,
    options?: {
      type?: 'all' | 'owner' | 'member';
      sort?: 'created' | 'updated' | 'pushed' | 'full_name';
      direction?: 'asc' | 'desc';
      per_page?: number;
      page?: number;
    }
  ) {
    const client = await this.getClient(userId);
    return client.getRepositories(options);
  }
}
