const Redis = require('ioredis');

let client = null;

function connectRedis() {
  if (!process.env.REDIS_URL) {
    console.warn('REDIS_URL not set — running without cache');
    return null;
  }
  client = new Redis(process.env.REDIS_URL, {
    maxRetriesPerRequest: 1,
    retryStrategy: (times) => (times > 3 ? null : 1000),
  });
  client.on('connect', () => console.log('Redis connected'));
  client.on('error', (err) => console.error('Redis error:', err.message));
  return client;
}

// Safe helpers: return null / do nothing if Redis is unavailable
async function getCache(key) {
  if (!client || client.status !== 'ready') return null;
  const data = await client.get(key);
  return data ? JSON.parse(data) : null;
}

async function setCache(key, value, ttlSeconds = 3600) {
  if (!client || client.status !== 'ready') return;
  await client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
}

async function delCache(key) {
  if (!client || client.status !== 'ready') return;
  await client.del(key);
}

module.exports = { connectRedis, getCache, setCache, delCache, getClient: () => client };