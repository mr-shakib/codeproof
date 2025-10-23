# Authentication Components

This directory contains all authentication-related UI components for the CodeProof platform.

## Components

### LoginForm
A form component for email/password authentication.

**Props:**
- `callbackUrl?: string` - URL to redirect to after successful login (default: '/dashboard')

**Usage:**
```tsx
import { LoginForm } from '@/components/auth';

export default function LoginPage() {
  return <LoginForm callbackUrl="/dashboard" />;
}
```

### SignupForm
A form component for user registration with role selection (developer or company).

**Usage:**
```tsx
import { SignupForm } from '@/components/auth';

export default function SignupPage() {
  return <SignupForm />;
}
```

### OAuthButtons
OAuth authentication buttons for GitHub and Google sign-in.

**Props:**
- `callbackUrl?: string` - URL to redirect to after successful OAuth (default: '/dashboard')

**Usage:**
```tsx
import { OAuthButtons } from '@/components/auth';

export default function LoginPage() {
  return (
    <div>
      <LoginForm />
      <OAuthButtons callbackUrl="/dashboard" />
    </div>
  );
}
```

### AuthProvider
A wrapper component that provides NextAuth session context to the application.

**Props:**
- `children: React.ReactNode` - Child components
- `session?: Session | null` - Optional session object for server-side rendering

**Usage:**
```tsx
// In app/layout.tsx
import { AuthProvider } from '@/components/auth';
import { auth } from '@/lib/auth';

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  
  return (
    <html lang="en">
      <body>
        <AuthProvider session={session}>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
```

## Complete Authentication Page Example

```tsx
import { LoginForm, OAuthButtons } from '@/components/auth';
import Link from 'next/link';

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md space-y-4">
        <LoginForm callbackUrl="/dashboard" />
        <OAuthButtons callbackUrl="/dashboard" />
        <p className="text-center text-sm text-muted-foreground">
          Don't have an account?{' '}
          <Link href="/signup" className="text-primary hover:underline">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}
```

## Features

- **Email/Password Authentication**: Secure credential-based login
- **OAuth Integration**: GitHub and Google sign-in
- **Role Selection**: Users can register as developers or companies
- **Form Validation**: Client-side validation with error messages
- **Loading States**: Visual feedback during authentication
- **Accessibility**: ARIA labels and keyboard navigation support
- **Responsive Design**: Mobile-friendly layouts

## Requirements Satisfied

This implementation satisfies Requirement 1.1:
- ✅ Email/password authentication
- ✅ GitHub OAuth
- ✅ Google OAuth
- ✅ Role selection (developer/company)
- ✅ NextAuth v5 integration
