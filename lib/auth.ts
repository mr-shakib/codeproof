import NextAuth from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import GitHubProvider from 'next-auth/providers/github';
import GoogleProvider from 'next-auth/providers/google';
import { MongoDBAdapter } from '@auth/mongodb-adapter';
import bcrypt from 'bcryptjs';
import connectDB from './db';
import UserModel from '@/models/User';
import GitHubConnectionModel from '@/models/GitHubConnection';
import clientPromise from './mongodb-client';
import { z } from 'zod';
import { authConfig } from './auth.config';

// Validation schema for credentials
const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: MongoDBAdapter(clientPromise) as any,
  session: {
    strategy: 'jwt',
    maxAge: 7 * 24 * 60 * 60, // 7 days
  },
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        try {
          // Validate credentials
          const validatedFields = credentialsSchema.safeParse(credentials);
          
          if (!validatedFields.success) {
            return null;
          }

          const { email, password } = validatedFields.data;

          // Connect to database
          await connectDB();

          // Find user by email
          const user = await UserModel.findOne({ email }).lean();

          if (!user || !user.passwordHash) {
            return null;
          }

          // Verify password
          const isPasswordValid = await bcrypt.compare(
            password,
            user.passwordHash
          );

          if (!isPasswordValid) {
            return null;
          }

          // Return user object (without password hash)
          return {
            id: user._id.toString(),
            email: user.email,
            name: user.name,
            role: user.role,
            avatar: user.avatar,
            emailVerified: user.emailVerified,
          };
        } catch (error) {
          console.error('Authorization error:', error);
          return null;
        }
      },
    }),
    GitHubProvider({
      clientId: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
      authorization: {
        params: {
          scope: 'read:user user:email repo',
        },
      },
      profile(profile) {
        return {
          id: profile.id.toString(),
          name: profile.name || profile.login,
          email: profile.email,
          avatar: profile.avatar_url,
          githubId: profile.id.toString(),
          role: 'developer' as const,
        };
      },
    }),
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      profile(profile) {
        return {
          id: profile.sub,
          name: profile.name,
          email: profile.email,
          avatar: profile.picture,
          googleId: profile.sub,
          role: 'developer' as const,
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      try {
        await connectDB();

        // For OAuth providers, ensure user exists in our database
        if (account?.provider === 'github' || account?.provider === 'google') {
          // Check for existing user by email OR OAuth ID
          let existingUser = await UserModel.findOne({
            $or: [
              { email: user.email },
              account.provider === 'github' && profile?.id
                ? { githubId: profile.id.toString() }
                : {},
              account.provider === 'google' && profile?.sub
                ? { googleId: profile.sub }
                : {},
            ],
          });

          if (!existingUser) {
            // Create new user with OAuth data
            const newUser = await UserModel.create({
              email: user.email,
              name: user.name,
              role: 'developer', // Default role for OAuth users
              avatar: user.image,
              githubId:
                account.provider === 'github'
                  ? profile?.id?.toString()
                  : undefined,
              googleId:
                account.provider === 'google' ? profile?.sub : undefined,
              emailVerified: true, // OAuth emails are verified
            });

            user.id = newUser._id.toString();
          } else {
            // Update OAuth IDs if not set
            if (account.provider === 'github' && !existingUser.githubId) {
              existingUser.githubId = profile?.id?.toString() as string;
              await existingUser.save();
            }
            if (account.provider === 'google' && !existingUser.googleId) {
              existingUser.googleId = profile?.sub as string;
              await existingUser.save();
            }

            user.id = existingUser._id.toString();
          }

          // Store GitHub access token for repository access
          if (account.provider === 'github' && account.access_token) {
            await GitHubConnectionModel.findOneAndUpdate(
              { userId: user.id },
              {
                userId: user.id,
                accessToken: account.access_token,
                refreshToken: account.refresh_token,
                tokenType: account.token_type || 'bearer',
                scope: account.scope || '',
                expiresAt: account.expires_at
                  ? new Date(account.expires_at * 1000)
                  : undefined,
                githubUsername: (profile as any)?.login || '',
                githubUserId: profile?.id?.toString() || '',
                isActive: true,
              },
              { upsert: true, new: true }
            );
          }
        }

        return true;
      } catch (error) {
        console.error('Sign in error:', error);
        console.error('Error details:', {
          message: error instanceof Error ? error.message : 'Unknown error',
          code: (error as any)?.code,
          provider: account?.provider,
          email: user?.email,
        });
        return false;
      }
    },
    async jwt({ token, user, account }) {
      // Initial sign in
      if (user) {
        token.id = user.id || '';
        token.role = user.role;
        token.avatar = user.avatar;
      }

      // Fetch fresh user data on subsequent requests
      if (token.email && !user) {
        try {
          await connectDB();
          const dbUser = await UserModel.findOne({ email: token.email }).lean();
          
          if (dbUser) {
            token.id = dbUser._id.toString();
            token.role = dbUser.role;
            token.avatar = dbUser.avatar;
          }
        } catch (error) {
          console.error('JWT callback error:', error);
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as 'developer' | 'company';
        session.user.avatar = token.avatar as string | undefined;
      }

      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
  debug: process.env.NODE_ENV === 'development',
});
