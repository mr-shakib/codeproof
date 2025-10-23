'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface GitHubConnectionStatus {
  connected: boolean;
  githubUsername?: string;
  hasRepoScope?: boolean;
  connectedAt?: string;
}

export function GitHubConnect() {
  const [status, setStatus] = useState<GitHubConnectionStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    checkConnection();
  }, []);

  const checkConnection = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/github/connect');
      const data = await response.json();

      if (data.success) {
        setStatus(data.data);
      } else {
        toast.error('Failed to check GitHub connection');
      }
    } catch (error) {
      console.error('Error checking GitHub connection:', error);
      toast.error('Failed to check GitHub connection');
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = async () => {
    try {
      setActionLoading(true);
      // Use NextAuth's signIn to connect GitHub with repo scope
      const { signIn } = await import('next-auth/react');
      await signIn('github', { 
        callbackUrl: '/dashboard/repositories',
        redirect: true 
      });
    } catch (error) {
      console.error('Error connecting GitHub:', error);
      toast.error('Failed to connect GitHub');
      setActionLoading(false);
    }
  };

  const handleDisconnect = async () => {
    if (!confirm('Are you sure you want to disconnect your GitHub account?')) {
      return;
    }

    try {
      setActionLoading(true);
      const response = await fetch('/api/github/connect', {
        method: 'DELETE',
      });

      const data = await response.json();

      if (data.success) {
        toast.success('GitHub account disconnected');
        await checkConnection();
      } else {
        toast.error('Failed to disconnect GitHub');
      }
    } catch (error) {
      console.error('Error disconnecting GitHub:', error);
      toast.error('Failed to disconnect GitHub');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-lg border p-6">
        <div className="flex items-center space-x-4">
          <div className="h-12 w-12 animate-pulse rounded-full bg-gray-200" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/4 animate-pulse rounded bg-gray-200" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-gray-200" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border p-6">
      <div className="flex items-start justify-between">
        <div className="flex items-center space-x-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-900 text-white">
            <svg
              className="h-6 w-6"
              fill="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <div>
            <h3 className="text-lg font-semibold">GitHub Connection</h3>
            {status?.connected ? (
              <div className="mt-1 space-y-1">
                <p className="text-sm text-gray-600">
                  Connected as{' '}
                  <span className="font-medium">{status.githubUsername}</span>
                </p>
                {status.hasRepoScope ? (
                  <p className="text-xs text-green-600">
                    ✓ Repository access granted
                  </p>
                ) : (
                  <p className="text-xs text-amber-600">
                    ⚠ Repository access not granted
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-1 text-sm text-gray-600">
                Sign in with GitHub to grant repository access
              </p>
            )}
          </div>
        </div>
        <div>
          {status?.connected ? (
            <div className="flex gap-2">
              {!status.hasRepoScope && (
                <Button
                  onClick={handleConnect}
                  disabled={actionLoading}
                  variant="outline"
                  size="sm"
                >
                  {actionLoading ? 'Reconnecting...' : 'Grant Repo Access'}
                </Button>
              )}
              <Button
                onClick={handleDisconnect}
                disabled={actionLoading}
                variant="outline"
                size="sm"
              >
                {actionLoading ? 'Disconnecting...' : 'Disconnect'}
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Button onClick={handleConnect} disabled={actionLoading}>
                {actionLoading ? 'Connecting...' : 'Sign in with GitHub'}
              </Button>
              <p className="text-xs text-muted-foreground">
                You'll be redirected to GitHub to authorize repository access
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
