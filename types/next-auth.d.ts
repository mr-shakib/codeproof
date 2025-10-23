import { DefaultSession, DefaultUser } from 'next-auth';
import { JWT, DefaultJWT } from 'next-auth/jwt';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      role: 'developer' | 'company';
      avatar?: string;
    } & DefaultSession['user'];
  }

  interface User extends DefaultUser {
    role: 'developer' | 'company';
    avatar?: string;
    githubId?: string;
    googleId?: string;
    emailVerified?: boolean;
  }
}

declare module 'next-auth/jwt' {
  interface JWT extends DefaultJWT {
    id: string;
    role: 'developer' | 'company';
    avatar?: string;
  }
}
