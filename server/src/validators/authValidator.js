import { AppError } from '../utils/AppError.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validateRegisterInput = (req, _res, next) => {
  const { fullName, email, password } = req.body || {};

  if (!fullName || String(fullName).trim().length < 2) {
    return next(new AppError('Họ và tên phải có ít nhất 2 ký tự', 400));
  }
  if (!email || !EMAIL_REGEX.test(String(email).trim())) {
    return next(new AppError('Địa chỉ email không hợp lệ', 400));
  }
  if (!password || String(password).length < 6) {
    return next(new AppError('Mật khẩu phải có tối thiểu 6 ký tự', 400));
  }

  return next();
};

export const validateLoginInput = (req, _res, next) => {
  const { email, password } = req.body || {};

  if (!email || !EMAIL_REGEX.test(String(email).trim())) {
    return next(new AppError('Vui lòng nhập địa chỉ email hợp lệ', 400));
  }
  if (!password) {
    return next(new AppError('Vui lòng nhập mật khẩu', 400));
  }

  return next();
};
