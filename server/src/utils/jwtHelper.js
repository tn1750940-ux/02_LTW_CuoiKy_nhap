import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

/**
 * Ký JWT token có thời hạn.
 * Bảo mật: Payload chỉ chứa định danh user (sub) và vai trò (role),
 * tuyệt đối không lưu mật khẩu hay thông tin nhạy cảm.
 */
export const signAccessToken = (user) => {
  const payload = {
    sub: user._id.toString(),
    role: user.role,
  };

  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
};

/**
 * Giải mã và kiểm tra tính hợp lệ / thời hạn của JWT token.
 */
export const verifyAccessToken = (token) => jwt.verify(token, env.jwtSecret);
