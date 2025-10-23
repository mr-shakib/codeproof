import bcrypt from 'bcryptjs';
import { auth } from './auth';

/**
 * Hash a password using bcrypt
 * @param password - Plain text password
 * @returns Hashed password
 */
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 10;
  return bcrypt.hash(password, saltRounds);
}

/**
 * Verify a password against a hash
 * @param password - Plain text password
 * @param hash - Hashed password
 * @returns True if password matches
 */
export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Get the current authenticated user session
 * @returns User session or null
 */
export async function getCurrentUser() {
  const session = await auth();
  return session?.user || null;
}

/**
 * Check if the current user has a specific role
 * @param role - Role to check
 * @returns True if user has the role
 */
export async function hasRole(role: 'developer' | 'company'): Promise<boolean> {
  const user = await getCurrentUser();
  return user?.role === role;
}

/**
 * Check if the current user is a developer
 * @returns True if user is a developer
 */
export async function isDeveloper(): Promise<boolean> {
  return hasRole('developer');
}

/**
 * Check if the current user is a company
 * @returns True if user is a company
 */
export async function isCompany(): Promise<boolean> {
  return hasRole('company');
}

/**
 * Require authentication - throws error if not authenticated
 * @returns User session
 */
export async function requireAuth() {
  const user = await getCurrentUser();
  
  if (!user) {
    throw new Error('Authentication required');
  }
  
  return user;
}

/**
 * Require specific role - throws error if user doesn't have role
 * @param role - Required role
 * @returns User session
 */
export async function requireRole(role: 'developer' | 'company') {
  const user = await requireAuth();
  
  if (user.role !== role) {
    throw new Error(`${role} role required`);
  }
  
  return user;
}
