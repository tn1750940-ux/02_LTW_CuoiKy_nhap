import { AppError } from '../utils/AppError.js';

/**
 * Middleware kiểm tra quyền truy cập theo vai trò (RBAC) trực tiếp tại tầng API.
 * Ví dụ: authorizeRoles('instructor', 'admin')
 */
export const authorizeRoles = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new AppError('Chưa xác thực người dùng', 401));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new AppError('Bạn không có quyền truy cập tài nguyên hoặc thực hiện thao tác này', 403)
    );
  }

  return next();
};
