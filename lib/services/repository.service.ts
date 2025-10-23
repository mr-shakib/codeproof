import { GitHubClient } from '@/lib/github';
import RepositoryModel from '@/models/Repository';
import type { Repository } from '@/types';

export interface FetchRepositoriesOptions {
  userId: string;
  githubClient: GitHubClient;
  skipForks?: boolean;
}

export interface FetchRepositoriesResult {
  repositories: Repository[];
  count: number;
  errors: string[];
}

/**
 * Fetch repositories from GitHub and store them in MongoDB
 */
export async function fetchAndStoreRepositories(
  options: FetchRepositoriesOptions
): Promise<FetchRepositoriesResult> {
  const { userId, githubClient, skipForks = true } = options;
  const repositories: Repository[] = [];
  const errors: string[] = [];

  try {
    // Fetch repositories from GitHub
    const githubRepos = await githubClient.getRepositories({
      type: 'owner',
      sort: 'updated',
      per_page: 100,
    });

    // Process each repository
    for (const repo of githubRepos) {
      try {
        // Skip forks if configured
        if (skipForks && repo.fork) {
          continue;
        }

        // Extract owner and repo name
        const [owner, repoName] = repo.full_name.split('/');

        // Fetch languages
        let languages: Record<string, number> = {};
        try {
          languages = await githubClient.getRepositoryLanguages(
            owner,
            repoName
          );
        } catch (error) {
          console.error(
            `Error fetching languages for ${repo.full_name}:`,
            error
          );
          errors.push(
            `Failed to fetch languages for ${repo.full_name}: ${
              error instanceof Error ? error.message : 'Unknown error'
            }`
          );
        }

        // Fetch commit count
        let commits = 0;
        try {
          commits = await githubClient.getCommitCount(owner, repoName);
        } catch (error) {
          console.error(`Error fetching commits for ${repo.full_name}:`, error);
          errors.push(
            `Failed to fetch commits for ${repo.full_name}: ${
              error instanceof Error ? error.message : 'Unknown error'
            }`
          );
        }

        // Prepare repository data
        const repoData = {
          userId,
          repoName: repo.name,
          fullName: repo.full_name,
          url: repo.html_url,
          description: repo.description || undefined,
          languages,
          stars: repo.stargazers_count,
          forks: repo.forks_count,
          commits,
          lastCommitDate: new Date(repo.pushed_at),
          isPrivate: repo.private,
          defaultBranch: repo.default_branch,
        };

        // Upsert repository
        const savedRepo = await RepositoryModel.findOneAndUpdate(
          {
            userId,
            fullName: repo.full_name,
          },
          repoData,
          {
            upsert: true,
            new: true,
            lean: true,
          }
        );

        if (savedRepo) {
          repositories.push({
            ...savedRepo,
            _id: savedRepo._id.toString(),
            languages: savedRepo.languages instanceof Map 
              ? Object.fromEntries(savedRepo.languages) 
              : (savedRepo.languages || {}),
          } as Repository);
        }
      } catch (error) {
        console.error(`Error processing repository ${repo.full_name}:`, error);
        errors.push(
          `Failed to process ${repo.full_name}: ${
            error instanceof Error ? error.message : 'Unknown error'
          }`
        );
      }
    }

    return {
      repositories,
      count: repositories.length,
      errors,
    };
  } catch (error) {
    throw new Error(
      `Failed to fetch repositories from GitHub: ${
        error instanceof Error ? error.message : 'Unknown error'
      }`
    );
  }
}

/**
 * Get cached repositories from MongoDB
 */
export async function getCachedRepositories(
  userId: string
): Promise<Repository[]> {
  const repos = await RepositoryModel.find({ userId })
    .sort({ createdAt: -1 })
    .lean();

  return repos.map((repo) => ({
    ...repo,
    _id: repo._id.toString(),
    languages: repo.languages instanceof Map 
      ? Object.fromEntries(repo.languages) 
      : (repo.languages || {}),
  })) as Repository[];
}

/**
 * Get a single repository by ID
 */
export async function getRepositoryById(
  repoId: string,
  userId: string
): Promise<Repository | null> {
  const repo = await RepositoryModel.findOne({
    _id: repoId,
    userId,
  }).lean();

  if (!repo) {
    return null;
  }

  return {
    ...repo,
    _id: repo._id.toString(),
    languages: repo.languages instanceof Map 
      ? Object.fromEntries(repo.languages) 
      : (repo.languages || {}),
  } as Repository;
}

/**
 * Delete a repository
 */
export async function deleteRepository(
  repoId: string,
  userId: string
): Promise<boolean> {
  const result = await RepositoryModel.deleteOne({
    _id: repoId,
    userId,
  });

  return result.deletedCount > 0;
}
