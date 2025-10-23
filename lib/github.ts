import connectDB from './db';
import GitHubConnectionModel from '@/models/GitHubConnection';

/**
 * GitHub API client utility
 */
export class GitHubClient {
  private accessToken: string;
  private baseUrl = 'https://api.github.com';

  constructor(accessToken: string) {
    this.accessToken = accessToken;
  }

  /**
   * Make a request to GitHub API
   */
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = {
      Authorization: `Bearer ${this.accessToken}`,
      Accept: 'application/vnd.github.v3+json',
      'Content-Type': 'application/json',
      ...options.headers,
    };

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(
        `GitHub API error: ${response.status} - ${
          error.message || response.statusText
        }`
      );
    }

    return response.json();
  }

  /**
   * Get authenticated user information
   */
  async getUser() {
    return this.request<{
      login: string;
      id: number;
      avatar_url: string;
      name: string;
      email: string;
      bio: string;
      public_repos: number;
      followers: number;
      following: number;
    }>('/user');
  }

  /**
   * Get user repositories
   */
  async getRepositories(options: {
    type?: 'all' | 'owner' | 'member';
    sort?: 'created' | 'updated' | 'pushed' | 'full_name';
    direction?: 'asc' | 'desc';
    per_page?: number;
    page?: number;
  } = {}) {
    const params = new URLSearchParams({
      type: options.type || 'owner',
      sort: options.sort || 'updated',
      direction: options.direction || 'desc',
      per_page: String(options.per_page || 100),
      page: String(options.page || 1),
    });

    return this.request<
      Array<{
        id: number;
        name: string;
        full_name: string;
        description: string | null;
        html_url: string;
        private: boolean;
        fork: boolean;
        created_at: string;
        updated_at: string;
        pushed_at: string;
        size: number;
        stargazers_count: number;
        watchers_count: number;
        language: string | null;
        forks_count: number;
        open_issues_count: number;
        default_branch: string;
      }>
    >(`/user/repos?${params}`);
  }

  /**
   * Get repository languages
   */
  async getRepositoryLanguages(owner: string, repo: string) {
    return this.request<Record<string, number>>(
      `/repos/${owner}/${repo}/languages`
    );
  }

  /**
   * Get repository commit count
   */
  async getCommitCount(owner: string, repo: string): Promise<number> {
    try {
      // Get the default branch
      const repoData = await this.request<{ default_branch: string }>(
        `/repos/${owner}/${repo}`
      );

      // Get commits for the default branch (limited to 100 for performance)
      const commits = await this.request<Array<any>>(
        `/repos/${owner}/${repo}/commits?sha=${repoData.default_branch}&per_page=100`
      );

      return commits.length;
    } catch (error) {
      console.error('Error fetching commit count:', error);
      return 0;
    }
  }

  /**
   * Get repository details
   */
  async getRepository(owner: string, repo: string) {
    return this.request<{
      id: number;
      name: string;
      full_name: string;
      description: string | null;
      html_url: string;
      private: boolean;
      created_at: string;
      updated_at: string;
      pushed_at: string;
      stargazers_count: number;
      forks_count: number;
      default_branch: string;
      language: string | null;
    }>(`/repos/${owner}/${repo}`);
  }
}

/**
 * Get GitHub client for a user
 */
export async function getGitHubClient(
  userId: string
): Promise<GitHubClient | null> {
  await connectDB();

  const connection = await GitHubConnectionModel.findOne({
    userId,
    isActive: true,
  }).lean();

  if (!connection) {
    return null;
  }

  return new GitHubClient(connection.accessToken);
}

/**
 * Verify GitHub token is valid
 */
export async function verifyGitHubToken(
  accessToken: string
): Promise<boolean> {
  try {
    const response = await fetch('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/vnd.github.v3+json',
      },
    });

    return response.ok;
  } catch (error) {
    return false;
  }
}
