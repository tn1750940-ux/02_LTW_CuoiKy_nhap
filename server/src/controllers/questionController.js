import { Question } from '../models/Question.js';
import { Subject } from '../models/Subject.js';
import { Exam } from '../models/Exam.js';
import { countQuestionsByDifficulty } from '../services/examBuilderService.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parsePaginationParams, buildPaginationMeta } from '../utils/pagination.js';

/**
 * GET /api/questions — Ngân hàng câu hỏi (chỉ Giảng viên & Admin được phép truy cập)
 * Hỗ trợ tìm kiếm ($regex), lọc theo môn, độ khó ($in), loại câu hỏi và phân trang.
 */
export const getQuestions = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePaginationParams(req.query, 10, 200);
  const { keyword = '', subject = '', difficulty = '', type = '' } = req.query;

  const filter = {};

  if (subject) {
    filter.subject = subject;
  }

  if (difficulty) {
    const levels = difficulty.split(',').filter(Boolean);
    filter.difficulty = { $in: levels };
  }

  if (type && ['single', 'multiple'].includes(type)) {
    filter.type = type;
  }

  if (keyword.trim()) {
    const escaped = keyword.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.content = { $regex: escaped, $options: 'i' };
  }

  const [questions, total] = await Promise.all([
    Question.find(filter)
      .populate('subject', 'code name')
      .populate('createdBy', 'fullName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Question.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      items: questions,
      pagination: buildPaginationMeta({ total, page, limit }),
    },
  });
});

/**
 * GET /api/questions/stats/:subjectId — Thống kê số lượng câu hỏi theo từng độ khó của 1 môn
 */
export const getSubjectQuestionStats = asyncHandler(async (req, res) => {
  const { subjectId } = req.params;
  const counts = await countQuestionsByDifficulty(subjectId);

  res.status(200).json({
    success: true,
    data: { counts },
  });
});

/**
 * POST /api/questions — Thêm câu hỏi mới vào ngân hàng
 */
export const createQuestion = asyncHandler(async (req, res) => {
  const payload = req.validatedQuestion;

  const subjectExists = await Subject.findById(payload.subject);
  if (!subjectExists) {
    throw new AppError('Môn học được chọn không tồn tại', 404);
  }

  const created = await Question.create({
    ...payload,
    createdBy: req.user._id,
  });

  const populated = await Question.findById(created._id)
    .populate('subject', 'code name')
    .populate('createdBy', 'fullName');

  res.status(201).json({
    success: true,
    message: 'Thêm câu hỏi vào ngân hàng thành công',
    data: { question: populated },
  });
});

/**
 * POST /api/questions/import — Nhập hàng loạt câu hỏi từ file Excel / CSV
 */
export const importQuestionsBulk = asyncHandler(async (req, res) => {
  const validatedList = req.validatedQuestions;

  const uniqueSubjectIds = [...new Set(validatedList.map((q) => q.subject.toString()))];
  const validSubjects = await Subject.countDocuments({ _id: { $in: uniqueSubjectIds } });
  if (validSubjects !== uniqueSubjectIds.length) {
    throw new AppError('Có mã môn học không tồn tại trong danh sách nhập', 400);
  }

  const docsToInsert = validatedList.map((item) => ({
    ...item,
    createdBy: req.user._id,
  }));

  const inserted = await Question.insertMany(docsToInsert);

  res.status(201).json({
    success: true,
    message: `Đã nhập thành công ${inserted.length} câu hỏi vào ngân hàng`,
    data: { importedCount: inserted.length },
  });
});

/**
 * PUT /api/questions/:id — Cập nhật câu hỏi
 */
export const updateQuestion = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id);
  if (!question) {
    throw new AppError('Không tìm thấy câu hỏi', 404);
  }

  const payload = req.validatedQuestion;
  question.subject = payload.subject;
  question.content = payload.content;
  question.type = payload.type;
  question.difficulty = payload.difficulty;
  question.options = payload.options;
  question.explanation = payload.explanation;

  await question.save();

  const updated = await Question.findById(question._id)
    .populate('subject', 'code name')
    .populate('createdBy', 'fullName');

  res.status(200).json({
    success: true,
    message: 'Cập nhật câu hỏi thành công',
    data: { question: updated },
  });
});

/**
 * DELETE /api/questions/:id — Xóa câu hỏi khỏi ngân hàng
 */
export const deleteQuestion = asyncHandler(async (req, res) => {
  const question = await Question.findById(req.params.id);
  if (!question) {
    throw new AppError('Không tìm thấy câu hỏi', 404);
  }

  const usedInManualExam = await Exam.countDocuments({ questions: question._id });
  if (usedInManualExam > 0) {
    throw new AppError(
      `Câu hỏi đang nằm trong ${usedInManualExam} đề thi cố định, vui lòng gỡ khỏi đề thi trước khi xóa`,
      400
    );
  }

  await question.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Đã xóa câu hỏi khỏi ngân hàng',
  });
});
