import { redirect } from 'next/navigation';
import Link from 'next/link';
import { auth } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { SignOutButton } from '@/components/dashboard';
import { User, FileText } from 'lucide-react';

export default async function DashboardPage() {
  const session = await auth();

  if (!session || !session.user) {
    redirect('/login');
  }

  const isDeveloper = session.user.role === 'developer';

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <SignOutButton />
        </div>
        <div className="bg-card border rounded-lg p-6 mb-6">
          <h2 className="text-xl font-semibold mb-2">Welcome, {session.user.name}!</h2>
          <p className="text-muted-foreground mb-4">
            You are logged in as a <span className="font-medium">{session.user.role}</span>
          </p>
          <div className="space-y-2">
            <p><strong>Email:</strong> {session.user.email}</p>
            <p><strong>User ID:</strong> {session.user.id}</p>
          </div>
        </div>

        {isDeveloper && (
          <div className="grid gap-4 md:grid-cols-2">
            <Link href="/dashboard/profile">
              <div className="bg-card border rounded-lg p-6 hover:border-primary transition-colors cursor-pointer">
                <div className="flex items-center gap-3 mb-2">
                  <User className="h-5 w-5 text-primary" />
                  <h3 className="text-lg font-semibold">Edit Profile</h3>
                </div>
                <p className="text-sm text-muted-foreground">
                  Update your bio, skills, resume, and availability
                </p>
              </div>
            </Link>

            <Link href="/dashboard/repositories">
              <div className="bg-card border rounded-lg p-6 hover:border-primary transition-colors cursor-pointer">
                <div className="flex items-center gap-3 mb-2">
                  <FileText className="h-5 w-5 text-primary" />
                  <h3 className="text-lg font-semibold">Repositories</h3>
                </div>
                <p className="text-sm text-muted-foreground">
                  Connect GitHub and analyze your code
                </p>
              </div>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
