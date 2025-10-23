import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { ProfileEditorWrapper } from '@/components/dashboard/ProfileEditorWrapper';

export default async function ProfilePage() {
  const session = await auth();

  if (!session || !session.user) {
    redirect('/login');
  }

  // Only developers can access profile page
  if (session.user.role !== 'developer') {
    redirect('/dashboard');
  }

  return (
    <div className="min-h-screen p-4 md:p-6 lg:p-8">
      <ProfileEditorWrapper />
    </div>
  );
}
