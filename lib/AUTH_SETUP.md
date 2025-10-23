# Authentication Setup Documentation

## Overview

This authentication system is built with NextAuth v5 (beta) and supports three authentication methods:
1. **Credentials** - Email and password with bcrypt hashing
2. **GitHub OAuth** - Sign in with GitHub account
3. **Google OAuth** - Sign in with Google account

## Configuration

### Environment Variables

Ensure the following environment variables are set in `.env.local`:

```env
# NextAuth Configuration
NEXTAUTH_SECRET=your-secret-key-here
NEXTAUTH_URL=http://localhost:3000

# GitHub OAuth
GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# Database
DATABASE_URL=mongodb+srv://username:password@cluster.mongodb.net/codeproof
```

### Generate NEXTAUTH_SECRET

Run this command to generate a secure secret:
```bash
openssl rand -base64 32
```

## File Structure

```
lib/
├── auth.ts              # NextAuth configuration
├── auth-utils.ts        # Helper functions for auth operations
├── mongodb-client.ts    # MongoDB client for NextAuth adapter
└── db.ts               # Mongoose connection

app/api/auth/
├── [...nextauth]/
│   └── route.ts        # NextAuth API route handler
├── signup/
│   └── route.ts        # User registration endpoint
└── test/
    └── route.ts        # Auth testing endpoint

middleware.ts            # Route protection middleware

types/
└── next-auth.d.ts      # TypeScript type extensions
```

## Features

### 1. JWT Strategy with 7-Day Expiration

Sessions are managed using JWT tokens with a 7-day expiration period:

```typescript
session: {
  strategy: 'jwt',
  maxAge: 7 * 24 * 60 * 60, // 7 days
}
```

### 2. User Roles

The system supports two user roles:
- `developer` - For developers creating profiles and analyzing code
- `company` - For companies searching for talent

### 3. Password Security

Passwords are hashed using bcrypt with 10 salt rounds:

```typescript
import { hashPassword } from '@/lib/auth-utils';

const hashedPassword = await hashPassword('myPassword123');
```

### 4. OAuth Integration

#### GitHub OAuth Setup
1. Go to GitHub Settings → Developer settings → OAuth Apps
2. Create a new OAuth App
3. Set Authorization callback URL: `http://localhost:3000/api/auth/callback/github`
4. Copy Client ID and Client Secret to `.env.local`

#### Google OAuth Setup
1. Go to Google Cloud Console
2. Create a new project or select existing
3. Enable Google+ API
4. Create OAuth 2.0 credentials
5. Add authorized redirect URI: `http://localhost:3000/api/auth/callback/google`
6. Copy Client ID and Client Secret to `.env.local`

## Usage Examples

### Server-Side Authentication

```typescript
import { auth } from '@/lib/auth';

export default async function ProtectedPage() {
  const session = await auth();
  
  if (!session) {
    redirect('/login');
  }
  
  return <div>Welcome {session.user.name}</div>;
}
```

### Client-Side Authentication

```typescript
'use client';

import { signIn, signOut } from 'next-auth/react';

export function LoginButton() {
  return (
    <>
      <button onClick={() => signIn('credentials')}>
        Sign in with Email
      </button>
      <button onClick={() => signIn('github')}>
        Sign in with GitHub
      </button>
      <button onClick={() => signIn('google')}>
        Sign in with Google
      </button>
    </>
  );
}
```

### Using Auth Utilities

```typescript
import { 
  getCurrentUser, 
  requireAuth, 
  requireRole,
  isDeveloper,
  isCompany 
} from '@/lib/auth-utils';

// Get current user (returns null if not authenticated)
const user = await getCurrentUser();

// Require authentication (throws error if not authenticated)
const user = await requireAuth();

// Require specific role (throws error if wrong role)
const developer = await requireRole('developer');

// Check role
if (await isDeveloper()) {
  // Developer-specific logic
}
```

### API Route Protection

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth-utils';

export async function GET(request: NextRequest) {
  try {
    // Require developer role
    const user = await requireRole('developer');
    
    // Protected logic here
    return NextResponse.json({ data: 'Protected data' });
  } catch (error) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }
}
```

## API Endpoints

### POST /api/auth/signup

Create a new user account with credentials.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123",
  "name": "John Doe",
  "role": "developer"
}
```

**Password Requirements:**
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number

**Response (201):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "email": "user@example.com",
      "name": "John Doe",
      "role": "developer",
      "emailVerified": false
    }
  }
}
```

### GET /api/auth/test

Test endpoint to verify authentication status.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "email": "user@example.com",
      "name": "John Doe",
      "role": "developer",
      "avatar": "https://..."
    }
  }
}
```

## Middleware Protection

The middleware automatically protects routes based on authentication status:

**Protected Routes:**
- `/dashboard/*`
- `/profile/*`
- `/repositories/*`
- `/company/*`
- All other routes except public ones

**Public Routes:**
- `/` (home)
- `/login`
- `/signup`
- `/portfolio/*` (public portfolios)
- `/api/auth/*`

**Behavior:**
- Unauthenticated users accessing protected routes → Redirect to `/login`
- Authenticated users accessing `/login` or `/signup` → Redirect to `/dashboard`

## Session Management

### Session Object Structure

```typescript
{
  user: {
    id: string;
    email: string;
    name: string;
    role: 'developer' | 'company';
    avatar?: string;
    image?: string;
  },
  expires: string;
}
```

### Accessing Session Data

```typescript
import { auth } from '@/lib/auth';

const session = await auth();
console.log(session.user.id);
console.log(session.user.role);
```

## Database Schema

The User model includes the following fields:

```typescript
{
  email: string;           // Unique, required
  name: string;            // Required
  role: 'developer' | 'company';  // Required
  avatar?: string;         // Optional
  githubId?: string;       // Set by GitHub OAuth
  googleId?: string;       // Set by Google OAuth
  passwordHash?: string;   // Set for credentials auth
  emailVerified: boolean;  // Default: false
  createdAt: Date;         // Auto-generated
  updatedAt: Date;         // Auto-generated
}
```

## Security Features

1. **Password Hashing**: Bcrypt with 10 salt rounds
2. **JWT Tokens**: Secure session management
3. **CSRF Protection**: Built into NextAuth
4. **HTTP-Only Cookies**: Session tokens stored securely
5. **Role-Based Access Control**: Enforce permissions by role
6. **Input Validation**: Zod schemas for all inputs
7. **OAuth Security**: State parameter validation

## Testing

### Manual Testing

1. Start the development server:
```bash
npm run dev
```

2. Test signup:
```bash
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "TestPass123",
    "name": "Test User",
    "role": "developer"
  }'
```

3. Test authentication status:
```bash
curl http://localhost:3000/api/auth/test
```

## Troubleshooting

### Common Issues

1. **"NEXTAUTH_SECRET is not defined"**
   - Ensure `.env.local` has `NEXTAUTH_SECRET` set
   - Restart the development server

2. **OAuth callback errors**
   - Verify callback URLs in OAuth provider settings
   - Check client ID and secret are correct
   - Ensure `NEXTAUTH_URL` matches your domain

3. **Database connection errors**
   - Verify `DATABASE_URL` is correct
   - Check MongoDB Atlas IP whitelist
   - Ensure database user has proper permissions

4. **Session not persisting**
   - Clear browser cookies
   - Check `NEXTAUTH_SECRET` is consistent
   - Verify JWT token expiration settings

## Next Steps

After authentication is set up, you can:

1. Create login and signup UI components
2. Build protected dashboard pages
3. Implement email verification
4. Add password reset functionality
5. Create role-specific features

## References

- [NextAuth.js Documentation](https://next-auth.js.org/)
- [NextAuth v5 Beta Guide](https://authjs.dev/getting-started/migrating-to-v5)
- [MongoDB Adapter](https://authjs.dev/reference/adapter/mongodb)
