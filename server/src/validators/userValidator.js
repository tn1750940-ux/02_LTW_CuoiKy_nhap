import { AppError } from '../utils/AppError.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_ROLES = ['student', 'instructor', 'admin'];

export const validateCreateUserInput = (req, _res, next) => {
  const { fullName, email, password, role } = req.body || {};

  if (!fullName || String(fullName).trim().length < 2) {
    return next(new AppError('Họ và tên phải có ít nhất 2 ký tự', 400));
  }
  if (!email || !EMAIL_REGEX.test(String(email).trim())) {
    return next(new AppError('Địa chỉ email không hợp lệ', 400));
  }
  if (!password || String(password).length < 6) {
    return next(new AppError('Mật khẩu phải từ 6 ký tự trở lên', 400));
  }
  if (role && !VALID_ROLES.includes(role)) {
    return next(new AppError('Vai trò người dùng không hợp lệ', 400));
  }

  return next();
};

export const validateUpdateUserInput = (req, _res, next) => {
  const { fullName, email, password, role } = req.body || {};

  if (fullName !== undefined && String(fullName).trim().length < 2) {
    return next(new AppError('Họ và tên phải có ít nhất 2 ký tự', 400));
  }
  if (email !== undefined && !EMAIL_REGEX.test(String(email).trim())) {
    return next(new AppError('Địa chỉ email không hợp lệ', 400));
  }
  if (password && String(password).length < 6) {
    return next(new AppError('Mật khẩu mới phải từ 6 ký tự trở lên', 400));
  }
  if (role !== undefined && !VALID_ROLES.includes(role)) {
    return next(new AppError('Vai trò người dùng không hợp lệ', 400));
  }

  return next();
};
