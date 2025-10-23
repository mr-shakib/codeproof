import { redirect } from 'next/navigation';
import Link from 'next/link';
import { auth } from '@/lib/auth';
import {
  GitHubConnect,
  RepositoryListWrapper,
  SignOutButton,
} from '@/components/dashboard';
import { getCachedRepositories } from '@/lib/services/repository.service';
import connectDB from '@/lib/db';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

export default async function RepositoriesPage() {
  const session = await auth();

  if (!session || !session.user) {
    redirect('/login');
  }

  if (session.user.role !== 'developer') {
    redirect('/dashboard');
  }

  // Fetch repositories server-side for initial render
  await connectDB();
  const repositories = await getCachedRepositories(session.user.id);

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
          </div>
          <SignOutButton />
        </div>

        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Repositories</h1>
          <p className="text-muted-foreground">
            Connect your GitHub account and analyze your repositories to get
            detailed code quality insights
          </p>
        </div>

        <div className="space-y-6">
          <GitHubConnect />
          <RepositoryListWrapper repositories={repositories} />
        </div>
      </div>
    </div>
  );
}
