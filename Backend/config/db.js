import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let memoryServer;

const connectDB = async (uri) => {
  if (process.env.USE_MEMORY_DB === 'true') {
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
    console.log('⚡ Using in-memory MongoDB instance');
  }

  if (!uri) throw new Error('MONGODB_URI is not defined');

  mongoose.set('strictQuery', false);
  await mongoose.connect(uri, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });

  console.log(`✅ MongoDB connected: ${mongoose.connection.host}`);
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }

  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
};

export default connectDB;
