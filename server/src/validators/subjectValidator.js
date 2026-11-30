import { AppError } from '../utils/AppError.js';

export const validateSubjectInput = (req, _res, next) => {
  const { code, name, credits } = req.body || {};

  if (!code || String(code).trim().length < 2) {
    return next(new AppError('Mã môn học phải có ít nhất 2 ký tự', 400));
  }
  if (!name || String(name).trim().length < 3) {
    return next(new AppError('Tên môn học phải có ít nhất 3 ký tự', 400));
  }
  if (credits !== undefined) {
    const parsedCredits = Number(credits);
    if (Number.isNaN(parsedCredits) || parsedCredits < 1 || parsedCredits > 10) {
      return next(new AppError('Số tín chỉ phải nằm trong khoảng từ 1 đến 10', 400));
    }
  }

  return next();
};
