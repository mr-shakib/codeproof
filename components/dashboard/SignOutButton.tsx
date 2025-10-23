'use client';

import { Button } from '@/components/ui/button';
import { LogOut } from 'lucide-react';
import { signOut } from 'next-auth/react';
import { toast } from 'sonner';

export function SignOutButton() {
  const handleSignOut = async () => {
    try {
      await signOut({ callbackUrl: '/login' });
      toast.success('Signed out successfully');
    } catch (error) {
      console.error('Sign out error:', error);
      toast.error('Failed to sign out');
    }
  };

  return (
    <Button onClick={handleSignOut} variant="outline" size="sm">
      <LogOut className="h-4 w-4 mr-2" />
      Sign Out
    </Button>
  );
}
