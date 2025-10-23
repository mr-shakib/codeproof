import { createClient } from 'redis';
import Redis from 'ioredis';

// Redis client configuration for 'redis' package
const redisConfig = {
  username: process.env.REDIS_USERNAME || 'default',
  password: process.env.REDIS_PASSWORD!,
  socket: {
    host: process.env.REDIS_HOST!,
    port: parseInt(process.env.REDIS_PORT || '6379'),
  },
};

// Create Redis client using 'redis' package
const redisClient = createClient(redisConfig);

// Create IORedis client for BullMQ compatibility
export const ioRedisClient = new Redis({
  host: process.env.REDIS_HOST!,
  port: parseInt(process.env.REDIS_PORT || '6379'),
  username: process.env.REDIS_USERNAME || 'default',
  password: process.env.REDIS_PASSWORD!,
  maxRetriesPerRequest: null, // Required for BullMQ
  enableReadyCheck: false,
  retryStrategy: (times: number) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
});

// Error handling
redisClient.on('error', (err) => {
  console.error('Redis Client Error:', err);
});

redisClient.on('connect', () => {
  console.log('Redis Client Connected');
});

redisClient.on('ready', () => {
  console.log('Redis Client Ready');
});

// Connection promise to ensure client is connected before use
let isConnected = false;
let connectionPromise: Promise<void> | null = null;

async function connectRedis() {
  if (isConnected) {
    return;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  connectionPromise = redisClient
    .connect()
    .then(() => {
      isConnected = true;
      console.log('Redis connected successfully');
    })
    .catch((err) => {
      console.error('Failed to connect to Redis:', err);
      connectionPromise = null;
      throw err;
    });

  return connectionPromise;
}

// Ensure connection before operations
async function ensureConnection() {
  if (!isConnected) {
    await connectRedis();
  }
}

// Wrapped Redis operations with automatic connection
export const redis = {
  async get(key: string) {
    await ensureConnection();
    return redisClient.get(key);
  },

  async set(key: string, value: string, options?: { EX?: number; NX?: boolean }) {
    await ensureConnection();
    if (options?.EX) {
      return redisClient.set(key, value, { EX: options.EX });
    }
    return redisClient.set(key, value);
  },

  async del(key: string) {
    await ensureConnection();
    return redisClient.del(key);
  },

  async exists(key: string) {
    await ensureConnection();
    return redisClient.exists(key);
  },

  async expire(key: string, seconds: number) {
    await ensureConnection();
    return redisClient.expire(key, seconds);
  },

  async ttl(key: string) {
    await ensureConnection();
    return redisClient.ttl(key);
  },

  async incr(key: string) {
    await ensureConnection();
    return redisClient.incr(key);
  },

  async decr(key: string) {
    await ensureConnection();
    return redisClient.decr(key);
  },

  async hGet(key: string, field: string) {
    await ensureConnection();
    return redisClient.hGet(key, field);
  },

  async hSet(key: string, field: string, value: string) {
    await ensureConnection();
    return redisClient.hSet(key, field, value);
  },

  async hGetAll(key: string) {
    await ensureConnection();
    return redisClient.hGetAll(key);
  },

  async hDel(key: string, field: string) {
    await ensureConnection();
    return redisClient.hDel(key, field);
  },

  async lPush(key: string, value: string) {
    await ensureConnection();
    return redisClient.lPush(key, value);
  },

  async rPush(key: string, value: string) {
    await ensureConnection();
    return redisClient.rPush(key, value);
  },

  async lPop(key: string) {
    await ensureConnection();
    return redisClient.lPop(key);
  },

  async rPop(key: string) {
    await ensureConnection();
    return redisClient.rPop(key);
  },

  async lRange(key: string, start: number, stop: number) {
    await ensureConnection();
    return redisClient.lRange(key, start, stop);
  },

  async lLen(key: string) {
    await ensureConnection();
    return redisClient.lLen(key);
  },

  async sAdd(key: string, member: string) {
    await ensureConnection();
    return redisClient.sAdd(key, member);
  },

  async sMembers(key: string) {
    await ensureConnection();
    return redisClient.sMembers(key);
  },

  async sRem(key: string, member: string) {
    await ensureConnection();
    return redisClient.sRem(key, member);
  },

  async sIsMember(key: string, member: string) {
    await ensureConnection();
    return redisClient.sIsMember(key, member);
  },

  async zAdd(key: string, score: number, member: string) {
    await ensureConnection();
    return redisClient.zAdd(key, { score, value: member });
  },

  async zRange(key: string, start: number, stop: number) {
    await ensureConnection();
    return redisClient.zRange(key, start, stop);
  },

  async zRangeWithScores(key: string, start: number, stop: number) {
    await ensureConnection();
    return redisClient.zRangeWithScores(key, start, stop);
  },

  async zRevRange(key: string, start: number, stop: number) {
    await ensureConnection();
    return redisClient.zRevRange(key, start, stop);
  },

  async zRevRangeWithScores(key: string, start: number, stop: number) {
    await ensureConnection();
    return redisClient.zRevRangeWithScores(key, start, stop);
  },

  async zRem(key: string, member: string) {
    await ensureConnection();
    return redisClient.zRem(key, member);
  },

  async zScore(key: string, member: string) {
    await ensureConnection();
    return redisClient.zScore(key, member);
  },

  async keys(pattern: string) {
    await ensureConnection();
    return redisClient.keys(pattern);
  },

  async flushAll() {
    await ensureConnection();
    return redisClient.flushAll();
  },

  async ping() {
    await ensureConnection();
    return redisClient.ping();
  },

  // Disconnect (for cleanup)
  async disconnect() {
    if (isConnected) {
      await redisClient.disconnect();
      isConnected = false;
      connectionPromise = null;
    }
  },

  // Get raw client for advanced operations
  getClient() {
    return redisClient;
  },
};

// Initialize connection on module load (optional)
if (process.env.REDIS_AUTO_CONNECT !== 'false') {
  connectRedis().catch((err) => {
    console.error('Failed to auto-connect to Redis:', err);
  });
}

export default redis;
