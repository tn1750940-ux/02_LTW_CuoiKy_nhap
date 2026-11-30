import mongoose from 'mongoose';
import { env } from './env.js';
import { seedDatabase } from '../seed/seedRunner.js';

let memoryServer = null;

/**
 * Kết nối tới MongoDB cấu hình trong .env.
 * Nếu máy chưa bật dịch vụ MongoDB cục bộ, tự động khởi chạy MongoMemoryServer
 * (nhân MongoDB thật chạy trên RAM) và nạp sẵn dữ liệu mẫu để chạy ngay lập tức.
 */
export const connectDatabase = async () => {
  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 2500,
    });
    console.log(`[MongoDB] Đã kết nối thành công: ${env.mongoUri}`);
  } catch {
    console.log(
      `[MongoDB] Không tìm thấy dịch vụ tại ${env.mongoUri}. Đang bật MongoMemoryServer dự phòng...`
    );
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const fallbackUri = memoryServer.getUri();
    await mongoose.connect(fallbackUri);
    console.log(`[MongoDB] Đã kết nối tới MongoMemoryServer: ${fallbackUri}`);
  }

  const seedInfo = await seedDatabase({ forceReset: false });
  if (seedInfo.seeded) {
    console.log('[Seed] Đã tự động khởi tạo dữ liệu mẫu ban đầu:', seedInfo.summary);
  }
};
