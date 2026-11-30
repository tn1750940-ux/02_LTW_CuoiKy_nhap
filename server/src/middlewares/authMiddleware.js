import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { verifyAccessToken } from '../utils/jwtHelper.js';

/**
 * Trích xuất Bearer token từ header Authorization.
 */
const extractBearerToken = (authHeader = '') => {
  if (!authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice(7).trim();
};

/**
 * Middleware bắt buộc đăng nhập: kiểm tra JWT hợp lệ, còn hạn và tài khoản đang hoạt động.
 */
export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    throw new AppError('Vui lòng đăng nhập để thực hiện chức năng này', 401);
  }

  let decodedPayload;
  try {
    decodedPayload = verifyAccessToken(token);
  } catch {
    throw new AppError('Phiên đăng nhập không hợp lệ hoặc đã hết hạn', 401);
  }

  const currentUser = await User.findById(decodedPayload.sub);
  if (!currentUser) {
    throw new AppError('Tài khoản người dùng không còn tồn tại', 401);
  }

  if (!currentUser.isActive) {
    throw new AppError('Tài khoản của bạn đã bị khóa bởi Quản trị viên', 403);
  }

  req.user = currentUser;
  next();
});

/**
 * Middleware xác thực tùy chọn: nếu có token hợp lệ thì gắn req.user,
 * nếu khách chưa đăng nhập thì vẫn cho phép đi tiếp (dùng cho danh sách kỳ thi công khai).
 */
export const optionalAuthenticate = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    return next();
  }

  try {
    const decodedPayload = verifyAccessToken(token);
    const currentUser = await User.findById(decodedPayload.sub);
    if (currentUser && currentUser.isActive) {
      req.user = currentUser;
    }
  } catch {
    // Bỏ qua token hết hạn ở chế độ xem công khai
  }
  return next();
});
