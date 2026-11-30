import { AppError } from '../utils/AppError.js';

const VALID_TYPES = ['single', 'multiple'];
const VALID_DIFFICULTIES = ['easy', 'medium', 'hard'];

/**
 * Chuẩn hóa và kiểm tra cấu trúc 1 câu hỏi đơn lẻ.
 * Trả về dữ liệu câu hỏi đã chuẩn hóa hoặc ném lỗi AppError.
 */
export const normalizeAndValidateSingleQuestion = (payload = {}, rowLabel = '') => {
  const prefix = rowLabel ? `[${rowLabel}] ` : '';
  const { subject, content, type = 'single', difficulty = 'medium', options, explanation = '' } = payload;

  if (!subject) {
    throw new AppError(`${prefix}Vui lòng chọn môn học cho câu hỏi`, 400);
  }
  if (!content || String(content).trim().length < 5) {
    throw new AppError(`${prefix}Nội dung câu hỏi phải có tối thiểu 5 ký tự`, 400);
  }
  if (!VALID_TYPES.includes(type)) {
    throw new AppError(`${prefix}Loại câu hỏi phải là "single" hoặc "multiple"`, 400);
  }
  if (!VALID_DIFFICULTIES.includes(difficulty)) {
    throw new AppError(`${prefix}Độ khó phải là "easy", "medium" hoặc "hard"`, 400);
  }
  if (!Array.isArray(options) || options.length < 2 || options.length > 6) {
    throw new AppError(`${prefix}Câu hỏi phải có từ 2 đến 6 phương án trả lời`, 400);
  }

  const normalizedOptions = options.map((opt, idx) => {
    const text = String(opt?.text ?? '').trim();
    if (!text) {
      throw new AppError(`${prefix}Phương án thứ ${idx + 1} không được để trống`, 400);
    }
    return {
      optionId: String(opt.optionId || String.fromCharCode(65 + idx)),
      text,
      isCorrect: Boolean(opt.isCorrect),
    };
  });

  const correctCount = normalizedOptions.filter((o) => o.isCorrect).length;
  if (correctCount === 0) {
    throw new AppError(`${prefix}Phải đánh dấu ít nhất 1 phương án đúng`, 400);
  }
  if (type === 'single' && correctCount !== 1) {
    throw new AppError(`${prefix}Câu hỏi 1 đáp án đúng chỉ được phép có đúng 1 phương án đúng`, 400);
  }
  if (type === 'multiple' && correctCount < 2) {
    throw new AppError(
      `${prefix}Câu hỏi nhiều đáp án đúng phải có từ 2 phương án đúng trở lên (hoặc đổi sang loại 1 đáp án)`,
      400
    );
  }

  return {
    subject,
    content: String(content).trim(),
    type,
    difficulty,
    options: normalizedOptions,
    explanation: String(explanation || '').trim(),
  };
};

export const validateQuestionInput = (req, _res, next) => {
  try {
    req.validatedQuestion = normalizeAndValidateSingleQuestion(req.body);
    return next();
  } catch (err) {
    return next(err);
  }
};

export const validateBulkImportQuestions = (req, _res, next) => {
  try {
    const { subject, questions } = req.body || {};
    if (!Array.isArray(questions) || questions.length === 0) {
      throw new AppError('Danh sách câu hỏi nhập vào đang trống', 400);
    }
    if (questions.length > 200) {
      throw new AppError('Mỗi lần chỉ nhập tối đa 200 câu hỏi', 400);
    }

    req.validatedQuestions = questions.map((item, idx) =>
      normalizeAndValidateSingleQuestion(
        { ...item, subject: item.subject || subject },
        `Dòng ${idx + 1}`
      )
    );
    return next();
  } catch (err) {
    return next(err);
  }
};
