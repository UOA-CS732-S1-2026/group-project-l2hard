import mongoose from 'mongoose';

let mongoAvailable = false;
let lastMongoError = null;

export const getTestDbName = () => process.env.TEST_MONGODB_DB_NAME || 'forkcast_vitest_real';

export const connectTestMongo = async () => {
  if (mongoose.connection.readyState === 1) {
    mongoAvailable = true;
    return mongoose.connection;
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      autoIndex: true,
      dbName: getTestDbName(),
      serverSelectionTimeoutMS: 5000,
    });
    mongoAvailable = true;
    lastMongoError = null;
    return mongoose.connection;
  } catch (error) {
    mongoAvailable = false;
    lastMongoError = error;
    return null;
  }
};

export const disconnectTestMongo = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

export const clearTestCollections = async () => {
  if (!mongoAvailable) return;
  const { collections } = mongoose.connection;
  const tasks = Object.values(collections).map((collection) => collection.deleteMany({}));
  await Promise.all(tasks);
};

export const isMongoAvailable = () => mongoAvailable;
export const getLastMongoError = () => lastMongoError;
