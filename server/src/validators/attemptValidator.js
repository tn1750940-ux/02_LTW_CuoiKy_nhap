import { AppError } from '../utils/AppError.js';

export const validateStartAttemptInput = (req, _res, next) => {
  const { examCode } = req.body || {};

  if (!examCode || String(examCode).trim().length < 2) {
    return next(new AppError('Vui lòng nhập mã đề thi hợp lệ để vào phòng thi', 400));
  }

  return next();
};

export const validateDraftOrSubmitInput = (req, _res, next) => {
  const { answers, tabSwitchCount } = req.body || {};

  if (answers !== undefined && !Array.isArray(answers)) {
    return next(new AppError('Danh sách câu trả lời phải là một mảng', 400));
  }
  if (tabSwitchCount !== undefined && (Number.isNaN(Number(tabSwitchCount)) || Number(tabSwitchCount) < 0)) {
    return next(new AppError('Số lần chuyển tab không hợp lệ', 400));
  }

  return next();
};
