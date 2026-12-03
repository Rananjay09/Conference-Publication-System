const mongoose = require('mongoose');

let memoryServer = null;
let usingMemoryFallback = false;

const connectDatabase = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/cps_db';

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3000,
    });
    usingMemoryFallback = false;
    console.log(`[DB] Connected to MongoDB: ${mongoose.connection.host}/${mongoose.connection.name}`);
    return { usingMemoryFallback };
  } catch (err) {
    const allowFallback = process.env.ALLOW_MEMORY_FALLBACK !== 'false';
    if (!allowFallback) {
      console.error('[DB] MongoDB connection failed:', err.message);
      throw err;
    }

    console.warn(`[DB] Local MongoDB unavailable (${err.message}). Starting MongoDB Memory Server fallback...`);
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const memUri = memoryServer.getUri('cps_db');
    await mongoose.connect(memUri);
    usingMemoryFallback = true;
    console.log(`[DB] Connected to MongoDB Memory Server: ${memUri}`);
    return { usingMemoryFallback };
  }
};

const disconnectDatabase = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
};

const isUsingMemoryFallback = () => usingMemoryFallback;

module.exports = {
  connectDatabase,
  disconnectDatabase,
  isUsingMemoryFallback,
};
