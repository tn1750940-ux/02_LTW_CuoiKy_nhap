import { AppError } from '../utils/AppError.js';

export const validateExamInput = (req, _res, next) => {
  const {
    title,
    examCode,
    subject,
    selectionMode = 'manual',
    questions = [],
    randomConfig = {},
    durationMinutes,
    startTime,
    endTime,
    maxAttempts = 1,
    passScore = 5,
  } = req.body || {};

  if (!title || String(title).trim().length < 4) {
    return next(new AppError('Tên kỳ thi phải có ít nhất 4 ký tự', 400));
  }
  if (!examCode || String(examCode).trim().length < 3) {
    return next(new AppError('Mã đề thi phải có ít nhất 3 ký tự', 400));
  }
  if (!subject) {
    return next(new AppError('Vui lòng chọn môn học cho đề thi', 400));
  }

  const duration = Number(durationMinutes);
  if (!Number.isFinite(duration) || duration < 1 || duration > 300) {
    return next(new AppError('Thời gian làm bài phải từ 1 đến 300 phút', 400));
  }

  const parsedStart = new Date(startTime);
  const parsedEnd = new Date(endTime);
  if (Number.isNaN(parsedStart.getTime()) || Number.isNaN(parsedEnd.getTime())) {
    return next(new AppError('Giờ mở đề và giờ đóng đề không hợp lệ', 400));
  }
  if (parsedEnd <= parsedStart) {
    return next(new AppError('Giờ đóng đề phải sau giờ mở đề', 400));
  }

  const attempts = Number(maxAttempts);
  if (!Number.isInteger(attempts) || attempts < 1 || attempts > 20) {
    return next(new AppError('Số lần thi tối đa phải từ 1 đến 20', 400));
  }

  const parsedPass = Number(passScore);
  if (!Number.isFinite(parsedPass) || parsedPass < 0 || parsedPass > 10) {
    return next(new AppError('Điểm đạt phải nằm trong thang 0 đến 10', 400));
  }

  if (!['manual', 'random'].includes(selectionMode)) {
    return next(new AppError('Chế độ chọn câu hỏi không hợp lệ', 400));
  }

  if (selectionMode === 'manual') {
    if (!Array.isArray(questions) || questions.length < 1) {
      return next(new AppError('Vui lòng chọn ít nhất 1 câu hỏi cho đề thi', 400));
    }
  } else {
    const easy = Math.max(0, Number.parseInt(randomConfig.easy, 10) || 0);
    const medium = Math.max(0, Number.parseInt(randomConfig.medium, 10) || 0);
    const hard = Math.max(0, Number.parseInt(randomConfig.hard, 10) || 0);
    if (easy + medium + hard < 1) {
      return next(
        new AppError('Tổng số câu hỏi bốc ngẫu nhiên phải lớn hơn hoặc bằng 1', 400)
      );
    }
  }

  return next();
};
