import { NextResponse } from 'next/server';
import redis from '@/lib/redis';

/**
 * GET /api/redis/test
 * Test Redis connection and basic operations
 */
export async function GET() {
  try {
    // Test ping
    const pingResult = await redis.ping();
    console.log('Redis ping:', pingResult);

    // Test set
    await redis.set('test:foo', 'bar', { EX: 60 }); // Expires in 60 seconds
    console.log('Redis set: test:foo = bar');

    // Test get
    const value = await redis.get('test:foo');
    console.log('Redis get: test:foo =', value);

    // Test exists
    const exists = await redis.exists('test:foo');
    console.log('Redis exists: test:foo =', exists);

    // Test TTL
    const ttl = await redis.ttl('test:foo');
    console.log('Redis TTL: test:foo =', ttl);

    return NextResponse.json({
      success: true,
      data: {
        ping: pingResult,
        setValue: 'bar',
        getValue: value,
        exists: exists === 1,
        ttl: ttl,
        message: 'Redis connection successful!',
      },
    });
  } catch (error) {
    console.error('Redis test error:', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'REDIS_ERROR',
          message: error instanceof Error ? error.message : 'Redis connection failed',
        },
      },
      { status: 500 }
    );
  }
}
