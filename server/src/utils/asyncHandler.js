/**
 * Hàm bậc cao (Higher-Order Function) bọc các hàm controller async/await,
 * tự động chuyển ngoại lệ sang middleware xử lý lỗi tập trung bằng next(err).
 */
export const asyncHandler = (controllerFn) => (req, res, next) => {
  Promise.resolve(controllerFn(req, res, next)).catch(next);
};
