import dotenv from 'dotenv';

dotenv.config();

/**
 * Tập trung toàn bộ biến môi trường vào một đối tượng duy nhất,
 * giúp dễ kiểm soát và không gọi process.env rải rác khắp dự án.
 */
export const env = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/de2_thi_trac_nghiem',
  jwtSecret: process.env.JWT_SECRET || 'fallback_dev_secret_change_in_prod',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};
