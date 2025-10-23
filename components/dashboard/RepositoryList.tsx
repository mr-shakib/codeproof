'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { RefreshCw, GitBranch, Star, GitFork, Code2, AlertCircle } from 'lucide-react';
import { AnalysisProgress } from './AnalysisProgress';
import type { Repository } from '@/types';

interface RepositoryListProps {
  initialRepositories?: Repository[];
}

interface ActiveAnalysis {
  jobId: string;
  repoId: string;
  repoName: string;
}

export function RepositoryList({ initialRepositories = [] }: RepositoryListProps) {
  const [repositories, setRepositories] = useState<Repository[]>(initialRepositories);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [analyzingRepos, setAnalyzingRepos] = useState<Set<string>>(new Set());
  const [activeAnalyses, setActiveAnalyses] = useState<ActiveAnalysis[]>([]);

  useEffect(() => {
    if (initialRepositories.length === 0) {
      fetchRepositories();
    }
  }, []);

  const fetchRepositories = async (refresh = false) => {
    try {
      setLoading(true);
      const url = refresh ? '/api/github/repos?refresh=true' : '/api/github/repos';
      const response = await fetch(url);
      const data = await response.json();

      if (data.success) {
        setRepositories(data.data.repositories);
        if (refresh) {
          toast.success(`Refreshed ${data.data.count} repositories`);
        }
      } else {
        if (data.error?.code === 'GITHUB_NOT_CONNECTED') {
          toast.error('Please connect your GitHub account first');
        } else {
          toast.error(data.error?.message || 'Failed to fetch repositories');
        }
      }
    } catch (error) {
      console.error('Error fetching repositories:', error);
      toast.error('Failed to fetch repositories');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchRepositories(true);
  };

  const handleAnalyze = async (repoId: string, repoName: string) => {
    try {
      setAnalyzingRepos((prev) => new Set(prev).add(repoId));
      
      const response = await fetch('/api/github/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ repoId }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(`Analysis started for ${repoName}`);
        
        // Add to active analyses for tracking
        setActiveAnalyses((prev) => [
          ...prev,
          {
            jobId: data.data.jobId,
            repoId: repoId,
            repoName: repoName,
          },
        ]);
      } else {
        toast.error(data.error?.message || 'Failed to start analysis');
      }
    } catch (error) {
      console.error('Error starting analysis:', error);
      toast.error('Failed to start analysis');
    } finally {
      setAnalyzingRepos((prev) => {
        const next = new Set(prev);
        next.delete(repoId);
        return next;
      });
    }
  };

  const handleAnalysisComplete = (jobId: string) => {
    // Remove from active analyses
    setActiveAnalyses((prev) => prev.filter((a) => a.jobId !== jobId));
    // Optionally refresh repositories to show updated analysis status
    fetchRepositories(false);
  };

  const handleAnalysisCancel = (jobId: string) => {
    // Remove from active analyses
    setActiveAnalyses((prev) => prev.filter((a) => a.jobId !== jobId));
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getTopLanguages = (languages: Record<string, number>) => {
    const entries = Object.entries(languages);
    if (entries.length === 0) return [];
    
    const total = entries.reduce((sum, [, bytes]) => sum + bytes, 0);
    return entries
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([lang, bytes]) => ({
        name: lang,
        percentage: ((bytes / total) * 100).toFixed(1),
      }));
  };

  if (loading && repositories.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Repositories</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="rounded-lg border p-4">
                <div className="space-y-3">
                  <div className="h-5 w-1/3 animate-pulse rounded bg-gray-200" />
                  <div className="h-4 w-2/3 animate-pulse rounded bg-gray-200" />
                  <div className="flex gap-2">
                    <div className="h-6 w-16 animate-pulse rounded bg-gray-200" />
                    <div className="h-6 w-16 animate-pulse rounded bg-gray-200" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (repositories.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Repositories</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No repositories found</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Connect your GitHub account to import your repositories
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      {/* Active Analyses */}
      {activeAnalyses.length > 0 && (
        <div className="space-y-4 mb-6">
          <h2 className="text-lg font-semibold">Active Analyses</h2>
          {activeAnalyses.map((analysis) => (
            <AnalysisProgress
              key={analysis.jobId}
              jobId={analysis.jobId}
              repoName={analysis.repoName}
              onComplete={() => handleAnalysisComplete(analysis.jobId)}
              onCancel={() => handleAnalysisCancel(analysis.jobId)}
            />
          ))}
        </div>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Repositories ({repositories.length})</CardTitle>
            <Button
              onClick={handleRefresh}
              disabled={refreshing}
              variant="outline"
              size="sm"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
          {repositories.map((repo) => {
            const topLanguages = getTopLanguages(repo.languages);
            const isAnalyzing = analyzingRepos.has(repo._id);

            return (
              <div
                key={repo._id}
                className="rounded-lg border p-4 hover:border-primary/50 transition-colors"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="text-lg font-semibold truncate">
                        {repo.repoName}
                      </h3>
                      {repo.isPrivate && (
                        <Badge variant="secondary" className="text-xs">
                          Private
                        </Badge>
                      )}
                    </div>

                    {repo.description && (
                      <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                        {repo.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground mb-3">
                      <div className="flex items-center gap-1">
                        <Star className="h-4 w-4" />
                        <span>{repo.stars}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <GitFork className="h-4 w-4" />
                        <span>{repo.forks}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <GitBranch className="h-4 w-4" />
                        <span>{repo.commits} commits</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Code2 className="h-4 w-4" />
                        <span>Updated {formatDate(repo.lastCommitDate)}</span>
                      </div>
                    </div>

                    {topLanguages.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {topLanguages.map((lang) => (
                          <Badge key={lang.name} variant="outline" className="text-xs">
                            {lang.name} {lang.percentage}%
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    <Button
                      onClick={() => handleAnalyze(repo._id, repo.repoName)}
                      disabled={isAnalyzing}
                      size="sm"
                    >
                      {isAnalyzing ? 'Analyzing...' : 'Analyze'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      asChild
                    >
                      <a
                        href={repo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View on GitHub
                      </a>
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
    </>
  );
}
