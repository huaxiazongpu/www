import mongoose from 'mongoose';
import { config } from '../config/index.js';

export async function connectDB() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 8000 });
  console.log('[db] MongoDB 已连接:', config.mongoUri);
  return mongoose.connection;
}
