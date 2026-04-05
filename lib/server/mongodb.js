import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI;

if (!globalThis.__mongooseCache) {
  globalThis.__mongooseCache = { conn: null, promise: null };
}

export async function connectToDatabase() {
  if (!MONGODB_URI) {
    throw new Error('Missing required environment variable: MONGODB_URI');
  }

  const cache = globalThis.__mongooseCache;

  if (cache.conn) {
    return cache.conn;
  }

  if (!cache.promise) {
    cache.promise = mongoose.connect(MONGODB_URI, {
      bufferCommands: false,
      maxPoolSize: 10,
    });
  }

  cache.conn = await cache.promise;
  return cache.conn;
}
