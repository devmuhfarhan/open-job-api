const redis = require('../config/redis');

/**
 * Redis-backed Cache Service
 * Provides async methods for cache operations with optional TTL support.
 */
class CacheService {
  constructor() {
    this.prefix = 'openjob:'; // namespace prefix to avoid key collisions
  }

  _key(key) {
    return `${this.prefix}${key}`;
  }

  /** Set a value in cache (no expiration) */
  async set(key, value) {
    const k = this._key(key);
    await redis.set(k, JSON.stringify(value));
  }

  /** Set a value with TTL (seconds) */
  async setWithTTL(key, value, ttl) {
    const k = this._key(key);
    await redis.set(k, JSON.stringify(value), 'EX', ttl);
  }

  /** Get a value from cache (parsed JSON) */
  async get(key) {
    const data = await redis.get(this._key(key));
    return data ? JSON.parse(data) : null;
  }

  /** Check existence */
  async has(key) {
    const exists = await redis.exists(this._key(key));
    return exists === 1;
  }

  /** Delete a single key */
  async delete(key) {
    await redis.del(this._key(key));
  }

  /** Delete keys by prefix using SCAN */
  async deleteByPrefix(prefix) {
    const pattern = `${this.prefix}${prefix}*`;
    let cursor = '0';
    do {
      const [nextCursor, keys] = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
      cursor = nextCursor;
      if (keys.length) {
        await redis.del(...keys);
      }
    } while (cursor !== '0');
  }

  /** Flush all keys under this namespace */
  async flushAll() {
    await this.deleteByPrefix('');
  }
}

module.exports = new CacheService();
