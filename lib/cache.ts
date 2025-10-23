import redis from './redis';

/**
 * Cache utility for common caching patterns
 */

// Cache key prefixes
export const CACHE_KEYS = {
  USER_PROFILE: 'user:profile:',
  USER_SESSION: 'user:session:',
  REPOSITORY: 'repo:',
  ANALYSIS: 'analysis:',
  LEADERBOARD: 'leaderboard:',
  SEARCH_RESULTS: 'search:',
  PORTFOLIO: 'portfolio:',
  BADGE: 'badge:',
  COMPANY: 'company:',
} as const;

// Cache TTL (Time To Live) in seconds
export const CACHE_TTL = {
  USER_PROFILE: 60, // 1 minute
  SEARCH_RESULTS: 30, // 30 seconds
  LEADERBOARD: 3600, // 1 hour
  REPOSITORY: 300, // 5 minutes
  ANALYSIS: 3600, // 1 hour
  PORTFOLIO: 300, // 5 minutes
  BADGE: 86400, // 24 hours
  SESSION: 604800, // 7 days
} as const;

/**
 * Get cached data or fetch and cache it
 */
export async function getCached<T>(
  key: string,
  fetchFn: () => Promise<T>,
  ttl: number = 300
): Promise<T> {
  try {
    // Try to get from cache
    const cached = await redis.get(key);
    
    if (cached) {
      return JSON.parse(cached) as T;
    }

    // Fetch fresh data
    const data = await fetchFn();

    // Cache the result
    await redis.set(key, JSON.stringify(data), { EX: ttl });

    return data;
  } catch (error) {
    console.error('Cache error:', error);
    // If cache fails, just fetch the data
    return fetchFn();
  }
}

/**
 * Set cached data
 */
export async function setCache<T>(
  key: string,
  data: T,
  ttl: number = 300
): Promise<void> {
  try {
    await redis.set(key, JSON.stringify(data), { EX: ttl });
  } catch (error) {
    console.error('Cache set error:', error);
  }
}

/**
 * Delete cached data
 */
export async function deleteCache(key: string): Promise<void> {
  try {
    await redis.del(key);
  } catch (error) {
    console.error('Cache delete error:', error);
  }
}

/**
 * Delete multiple cached keys by pattern
 */
export async function deleteCachePattern(pattern: string): Promise<void> {
  try {
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await Promise.all(keys.map((key) => redis.del(key)));
    }
  } catch (error) {
    console.error('Cache delete pattern error:', error);
  }
}

/**
 * Cache user profile
 */
export async function cacheUserProfile(userId: string, profile: any): Promise<void> {
  const key = `${CACHE_KEYS.USER_PROFILE}${userId}`;
  await setCache(key, profile, CACHE_TTL.USER_PROFILE);
}

/**
 * Get cached user profile
 */
export async function getCachedUserProfile(userId: string): Promise<any | null> {
  try {
    const key = `${CACHE_KEYS.USER_PROFILE}${userId}`;
    const cached = await redis.get(key);
    return cached ? JSON.parse(cached) : null;
  } catch (error) {
    console.error('Get cached user profile error:', error);
    return null;
  }
}

/**
 * Invalidate user profile cache
 */
export async function invalidateUserProfile(userId: string): Promise<void> {
  const key = `${CACHE_KEYS.USER_PROFILE}${userId}`;
  await deleteCache(key);
}

/**
 * Cache search results
 */
export async function cacheSearchResults(
  query: string,
  results: any
): Promise<void> {
  const key = `${CACHE_KEYS.SEARCH_RESULTS}${query}`;
  await setCache(key, results, CACHE_TTL.SEARCH_RESULTS);
}

/**
 * Get cached search results
 */
export async function getCachedSearchResults(query: string): Promise<any | null> {
  try {
    const key = `${CACHE_KEYS.SEARCH_RESULTS}${query}`;
    const cached = await redis.get(key);
    return cached ? JSON.parse(cached) : null;
  } catch (error) {
    console.error('Get cached search results error:', error);
    return null;
  }
}

/**
 * Cache leaderboard data
 */
export async function cacheLeaderboard(
  type: string,
  data: any
): Promise<void> {
  const key = `${CACHE_KEYS.LEADERBOARD}${type}`;
  await setCache(key, data, CACHE_TTL.LEADERBOARD);
}

/**
 * Get cached leaderboard
 */
export async function getCachedLeaderboard(type: string): Promise<any | null> {
  try {
    const key = `${CACHE_KEYS.LEADERBOARD}${type}`;
    const cached = await redis.get(key);
    return cached ? JSON.parse(cached) : null;
  } catch (error) {
    console.error('Get cached leaderboard error:', error);
    return null;
  }
}

/**
 * Add to sorted set (for leaderboards)
 */
export async function addToLeaderboard(
  leaderboardKey: string,
  userId: string,
  score: number
): Promise<void> {
  try {
    await redis.zAdd(leaderboardKey, score, userId);
  } catch (error) {
    console.error('Add to leaderboard error:', error);
  }
}

/**
 * Get top N from leaderboard
 */
export async function getTopFromLeaderboard(
  leaderboardKey: string,
  count: number = 10
): Promise<Array<{ userId: string; score: number }>> {
  try {
    const results = await redis.zRevRangeWithScores(leaderboardKey, 0, count - 1);
    if (!results || !Array.isArray(results)) return [];
    
    return results.map((item: any) => ({
      userId: item.value,
      score: item.score,
    }));
  } catch (error) {
    console.error('Get top from leaderboard error:', error);
    return [];
  }
}

/**
 * Get user rank in leaderboard
 */
export async function getUserRank(
  leaderboardKey: string,
  userId: string
): Promise<number | null> {
  try {
    const score = await redis.zScore(leaderboardKey, userId);
    if (score === null) return null;

    // Count how many users have a higher score
    const higherScores = await redis.zRevRangeWithScores(leaderboardKey, 0, -1);
    if (!higherScores || !Array.isArray(higherScores)) return null;
    
    const rank = higherScores.findIndex((item: any) => item.value === userId);
    return rank === -1 ? null : rank + 1;
  } catch (error) {
    console.error('Get user rank error:', error);
    return null;
  }
}

/**
 * Rate limiting helper
 */
export async function checkRateLimit(
  identifier: string,
  limit: number,
  windowSeconds: number
): Promise<{ allowed: boolean; remaining: number; resetAt: number }> {
  try {
    const key = `ratelimit:${identifier}`;
    const current = await redis.incr(key);

    if (current === 1) {
      // First request, set expiry
      await redis.expire(key, windowSeconds);
    }

    const ttl = await redis.ttl(key);
    const resetAt = Date.now() + ttl * 1000;

    return {
      allowed: current <= limit,
      remaining: Math.max(0, limit - current),
      resetAt,
    };
  } catch (error) {
    console.error('Rate limit check error:', error);
    // On error, allow the request
    return {
      allowed: true,
      remaining: limit,
      resetAt: Date.now() + windowSeconds * 1000,
    };
  }
}

/**
 * Session storage helpers
 */
export async function storeSession(
  sessionId: string,
  data: any,
  ttl: number = CACHE_TTL.SESSION
): Promise<void> {
  const key = `${CACHE_KEYS.USER_SESSION}${sessionId}`;
  await setCache(key, data, ttl);
}

export async function getSession(sessionId: string): Promise<any | null> {
  try {
    const key = `${CACHE_KEYS.USER_SESSION}${sessionId}`;
    const cached = await redis.get(key);
    return cached ? JSON.parse(cached) : null;
  } catch (error) {
    console.error('Get session error:', error);
    return null;
  }
}

export async function deleteSession(sessionId: string): Promise<void> {
  const key = `${CACHE_KEYS.USER_SESSION}${sessionId}`;
  await deleteCache(key);
}

export default {
  getCached,
  setCache,
  deleteCache,
  deleteCachePattern,
  cacheUserProfile,
  getCachedUserProfile,
  invalidateUserProfile,
  cacheSearchResults,
  getCachedSearchResults,
  cacheLeaderboard,
  getCachedLeaderboard,
  addToLeaderboard,
  getTopFromLeaderboard,
  getUserRank,
  checkRateLimit,
  storeSession,
  getSession,
  deleteSession,
};
