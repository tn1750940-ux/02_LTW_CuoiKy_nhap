/**
 * Lớp lỗi nghiệp vụ tùy chỉnh kèm mã trạng thái HTTP (400, 401, 403, 404, 409...).
 * Được bắt và trả về JSON thống nhất tại errorMiddleware.
 */
export class AppError extends Error {
  constructor(message, statusCode = 400, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
  }
}
