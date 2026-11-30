import { AppError } from '../utils/AppError.js';

/**
 * Middleware bắt các đường dẫn API không tồn tại (404 Not Found).
 */
export const notFoundMiddleware = (req, _res, next) => {
  next(new AppError(`Không tìm thấy đường dẫn API: ${req.method} ${req.originalUrl}`, 404));
};

/**
 * Middleware xử lý lỗi tập trung toàn hệ thống.
 * Chuẩn hóa mã trạng thái HTTP (400, 401, 403, 404, 500) và cấu trúc JSON trả về.
 */
export const errorMiddleware = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Lỗi máy chủ nội bộ';
  let details = err.details || null;

  // Lỗi ObjectId không đúng định dạng của Mongoose
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Định dạng mã định danh không hợp lệ (${err.path})`;
  }

  // Lỗi trùng khóa duy nhất (unique index) trong MongoDB
  if (err.code === 11000) {
    statusCode = 400;
    const duplicateField = Object.keys(err.keyValue || {})[0] || 'dữ liệu';
    message = `Giá trị trường "${duplicateField}" đã tồn tại trong hệ thống`;
  }

  // Lỗi kiểm tra ràng buộc Schema của Mongoose
  if (err.name === 'ValidationError') {
    statusCode = 400;
    const fieldErrors = Object.values(err.errors).map((item) => item.message);
    message = fieldErrors[0] || 'Dữ liệu đầu vào không hợp lệ';
    details = fieldErrors;
  }

  if (statusCode === 500) {
    console.error('[ServerError]', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details ? { errors: details } : {}),
  });
};
