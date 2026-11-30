import { Subject } from '../models/Subject.js';
import { Question } from '../models/Question.js';
import { Exam } from '../models/Exam.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parsePaginationParams, buildPaginationMeta } from '../utils/pagination.js';

/**
 * GET /api/subjects — Lấy danh sách môn học kèm thống kê số câu hỏi & số đề thi
 */
export const getSubjects = asyncHandler(async (req, res) => {
  const { keyword = '', all = 'false' } = req.query;
  const filter = {};

  if (keyword.trim()) {
    const escaped = keyword.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { code: { $regex: escaped, $options: 'i' } },
      { name: { $regex: escaped, $options: 'i' } },
    ];
  }

  // Nếu lấy cho dropdown chọn môn học (all=true) thì trả hết môn đang hoạt động
  if (all === 'true') {
    const subjects = await Subject.find({ ...filter, isActive: true })
      .sort({ code: 1 })
      .lean();
    return res.status(200).json({
      success: true,
      data: { items: subjects },
    });
  }

  const { page, limit, skip } = parsePaginationParams(req.query, 10);

  const [subjects, total, questionCounts, examCounts] = await Promise.all([
    Subject.find(filter)
      .populate('createdBy', 'fullName email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Subject.countDocuments(filter),
    Question.aggregate([{ $group: { _id: '$subject', count: { $sum: 1 } } }]),
    Exam.aggregate([{ $group: { _id: '$subject', count: { $sum: 1 } } }]),
  ]);

  const qMap = new Map(questionCounts.map((item) => [item._id.toString(), item.count]));
  const eMap = new Map(examCounts.map((item) => [item._id.toString(), item.count]));

  const enriched = subjects.map((sub) => ({
    ...sub,
    questionCount: qMap.get(sub._id.toString()) || 0,
    examCount: eMap.get(sub._id.toString()) || 0,
  }));

  return res.status(200).json({
    success: true,
    data: {
      items: enriched,
      pagination: buildPaginationMeta({ total, page, limit }),
    },
  });
});

/**
 * POST /api/subjects — Admin thêm môn học mới
 */
export const createSubject = asyncHandler(async (req, res) => {
  const { code, name, description = '', credits = 3, isActive = true } = req.body;
  const normalizedCode = String(code).trim().toUpperCase();

  const existing = await Subject.findOne({ code: normalizedCode });
  if (existing) {
    throw new AppError(`Mã môn học "${normalizedCode}" đã tồn tại`, 400);
  }

  const subject = await Subject.create({
    code: normalizedCode,
    name: String(name).trim(),
    description: String(description).trim(),
    credits: Number(credits) || 3,
    isActive: Boolean(isActive),
    createdBy: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: 'Thêm môn học thành công',
    data: { subject },
  });
});

/**
 * PUT /api/subjects/:id — Admin cập nhật môn học
 */
export const updateSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.findById(req.params.id);
  if (!subject) {
    throw new AppError('Không tìm thấy môn học', 404);
  }

  const { code, name, description, credits, isActive } = req.body;
  if (code !== undefined) subject.code = String(code).trim().toUpperCase();
  if (name !== undefined) subject.name = String(name).trim();
  if (description !== undefined) subject.description = String(description).trim();
  if (credits !== undefined) subject.credits = Number(credits);
  if (isActive !== undefined) subject.isActive = Boolean(isActive);

  await subject.save();

  res.status(200).json({
    success: true,
    message: 'Cập nhật môn học thành công',
    data: { subject },
  });
});

/**
 * DELETE /api/subjects/:id — Admin xóa môn học (chặn nếu đã có câu hỏi hoặc đề thi)
 */
export const deleteSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.findById(req.params.id);
  if (!subject) {
    throw new AppError('Không tìm thấy môn học', 404);
  }

  const [linkedQuestions, linkedExams] = await Promise.all([
    Question.countDocuments({ subject: subject._id }),
    Exam.countDocuments({ subject: subject._id }),
  ]);

  if (linkedQuestions > 0 || linkedExams > 0) {
    throw new AppError(
      `Không thể xóa môn học đang có ${linkedQuestions} câu hỏi và ${linkedExams} đề thi liên kết`,
      400
    );
  }

  await subject.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Đã xóa môn học thành công',
  });
});
