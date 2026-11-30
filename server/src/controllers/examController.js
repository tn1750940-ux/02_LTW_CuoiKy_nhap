import { Exam } from '../models/Exam.js';
import { Subject } from '../models/Subject.js';
import { Question } from '../models/Question.js';
import { Attempt } from '../models/Attempt.js';
import { countQuestionsByDifficulty } from '../services/examBuilderService.js';
import { computeExamAnalytics, queryExamScoreboard } from '../services/analyticsService.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parsePaginationParams, buildPaginationMeta } from '../utils/pagination.js';

/**
 * Xác định trạng thái thời gian của kỳ thi so với giờ Server hiện tại.
 */
const resolveExamWindowStatus = (exam, now = new Date()) => {
  const start = new Date(exam.startTime);
  const end = new Date(exam.endTime);
  if (now < start) return 'upcoming';
  if (now > end) return 'closed';
  return 'open';
};

/**
 * Kiểm tra ngân hàng câu hỏi có đủ số lượng theo cấu hình đề thi hay không.
 */
const verifyExamQuestionSource = async ({ subjectId, selectionMode, questions, randomConfig }) => {
  if (selectionMode === 'manual') {
    const uniqueIds = [...new Set(questions.map(String))];
    const foundCount = await Question.countDocuments({
      _id: { $in: uniqueIds },
      subject: subjectId,
    });
    if (foundCount !== uniqueIds.length) {
      throw new AppError(
        'Một số câu hỏi được chọn không tồn tại hoặc không thuộc môn học đã chọn',
        400
      );
    }
    return {
      questions: uniqueIds,
      randomConfig: { easy: 0, medium: 0, hard: 0 },
      totalQuestionCount: uniqueIds.length,
    };
  }

  const easy = Math.max(0, Number.parseInt(randomConfig.easy, 10) || 0);
  const medium = Math.max(0, Number.parseInt(randomConfig.medium, 10) || 0);
  const hard = Math.max(0, Number.parseInt(randomConfig.hard, 10) || 0);

  const available = await countQuestionsByDifficulty(subjectId);
  if (easy > available.easy || medium > available.medium || hard > available.hard) {
    throw new AppError(
      `Ngân hàng môn này hiện chỉ có: ${available.easy} câu Dễ, ${available.medium} câu Trung bình, ${available.hard} câu Khó`,
      400
    );
  }

  return {
    questions: [],
    randomConfig: { easy, medium, hard },
    totalQuestionCount: easy + medium + hard,
  };
};

/**
 * GET /api/exams — Danh sách kỳ thi (có tìm kiếm $regex, lọc trạng thái mở/đóng bằng $lte/$gte, phân trang)
 */
export const getExams = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePaginationParams(req.query, 9);
  const { keyword = '', subject = '', status = '', manage = 'false' } = req.query;
  const now = new Date();

  const isInstructorOrAdmin =
    req.user && ['instructor', 'admin'].includes(req.user.role) && manage === 'true';

  const filter = isInstructorOrAdmin ? {} : { isPublished: true };

  if (subject) {
    filter.subject = subject;
  }

  if (keyword.trim()) {
    const escaped = keyword.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { title: { $regex: escaped, $options: 'i' } },
      { examCode: { $regex: escaped, $options: 'i' } },
    ];
  }

  // Lọc kỳ thi theo khung giờ mở/đóng bằng toán tử $lte, $gte, $gt, $lt của MongoDB
  if (status === 'open') {
    filter.startTime = { $lte: now };
    filter.endTime = { $gte: now };
  } else if (status === 'upcoming') {
    filter.startTime = { $gt: now };
  } else if (status === 'closed') {
    filter.endTime = { $lt: now };
  }

  const [exams, total] = await Promise.all([
    Exam.find(filter)
      .select('-questions') // Không trả danh sách câu hỏi ra danh sách chung
      .populate('subject', 'code name')
      .populate('createdBy', 'fullName')
      .sort({ startTime: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Exam.countDocuments(filter),
  ]);

  const examIds = exams.map((e) => e._id);

  // Đếm tổng số lượt nộp của từng đề thi
  const submissionStats = await Attempt.aggregate([
    { $match: { exam: { $in: examIds }, status: 'submitted' } },
    { $group: { _id: '$exam', count: { $sum: 1 }, avgScore: { $avg: '$score' } } },
  ]);
  const statMap = new Map(submissionStats.map((s) => [s._id.toString(), s]));

  // Nếu người gọi là Thí sinh đang đăng nhập, đếm số lượt đã thi & phiên đang làm dở
  let studentAttemptMap = new Map();
  if (req.user && req.user.role === 'student' && examIds.length > 0) {
    const myAttempts = await Attempt.find({
      student: req.user._id,
      exam: { $in: examIds },
    })
      .select('exam status expiresAt')
      .lean();

    myAttempts.forEach((att) => {
      const key = att.exam.toString();
      const entry = studentAttemptMap.get(key) || { usedCount: 0, activeAttemptId: null };
      if (att.status === 'in_progress' && new Date(att.expiresAt) > now) {
        entry.activeAttemptId = att._id;
      } else {
        entry.usedCount += 1;
      }
      studentAttemptMap.set(key, entry);
    });
  }

  const items = exams.map((exam) => {
    const stat = statMap.get(exam._id.toString());
    const myInfo = studentAttemptMap.get(exam._id.toString()) || {
      usedCount: 0,
      activeAttemptId: null,
    };

    return {
      ...exam,
      windowStatus: resolveExamWindowStatus(exam, now),
      submissionCount: stat?.count || 0,
      averageScore: stat?.avgScore ? Math.round(stat.avgScore * 100) / 100 : null,
      myUsedAttempts: myInfo.usedCount,
      myActiveAttemptId: myInfo.activeAttemptId,
    };
  });

  res.status(200).json({
    success: true,
    data: {
      items,
      serverNow: now.toISOString(),
      pagination: buildPaginationMeta({ total, page, limit }),
    },
  });
});

/**
 * GET /api/exams/:id — Chi tiết cấu hình đề thi
 * Chỉ trả danh sách câu hỏi cho Giảng viên / Admin; Thí sinh chỉ nhận thông tin mô tả kỳ thi.
 */
export const getExamById = asyncHandler(async (req, res) => {
  const isStaff = req.user && ['instructor', 'admin'].includes(req.user.role);

  const query = Exam.findById(req.params.id)
    .populate('subject', 'code name')
    .populate('createdBy', 'fullName');

  if (!isStaff) {
    query.select('-questions');
  } else {
    query.populate('questions', 'content type difficulty options');
  }

  const exam = await query.lean();
  if (!exam) {
    throw new AppError('Không tìm thấy đề thi', 404);
  }

  res.status(200).json({
    success: true,
    data: {
      exam: {
        ...exam,
        windowStatus: resolveExamWindowStatus(exam),
      },
    },
  });
});

/**
 * POST /api/exams — Giảng viên / Admin tạo đề thi mới
 */
export const createExam = asyncHandler(async (req, res) => {
  const {
    title,
    examCode,
    description = '',
    subject,
    selectionMode = 'manual',
    questions = [],
    randomConfig = {},
    durationMinutes,
    startTime,
    endTime,
    maxAttempts = 2,
    passScore = 5,
    shuffleQuestions = true,
    shuffleOptions = true,
    isPublished = true,
  } = req.body;

  const normalizedCode = String(examCode).trim().toUpperCase();
  const codeExists = await Exam.findOne({ examCode: normalizedCode });
  if (codeExists) {
    throw new AppError(`Mã đề thi "${normalizedCode}" đã được sử dụng`, 400);
  }

  const subjectDoc = await Subject.findById(subject);
  if (!subjectDoc) {
    throw new AppError('Môn học không tồn tại', 404);
  }

  const resolvedSource = await verifyExamQuestionSource({
    subjectId: subject,
    selectionMode,
    questions,
    randomConfig,
  });

  const created = await Exam.create({
    title: String(title).trim(),
    examCode: normalizedCode,
    description: String(description).trim(),
    subject,
    selectionMode,
    ...resolvedSource,
    durationMinutes: Number(durationMinutes),
    startTime: new Date(startTime),
    endTime: new Date(endTime),
    maxAttempts: Number(maxAttempts),
    passScore: Number(passScore),
    shuffleQuestions: Boolean(shuffleQuestions),
    shuffleOptions: Boolean(shuffleOptions),
    isPublished: Boolean(isPublished),
    createdBy: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: 'Tạo đề thi mới thành công',
    data: { exam: created },
  });
});

/**
 * PUT /api/exams/:id — Cập nhật đề thi
 */
export const updateExam = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.id);
  if (!exam) {
    throw new AppError('Không tìm thấy đề thi', 404);
  }

  const {
    title,
    examCode,
    description = '',
    subject,
    selectionMode = 'manual',
    questions = [],
    randomConfig = {},
    durationMinutes,
    startTime,
    endTime,
    maxAttempts = 2,
    passScore = 5,
    shuffleQuestions = true,
    shuffleOptions = true,
    isPublished = true,
  } = req.body;

  const normalizedCode = String(examCode).trim().toUpperCase();
  const duplicateCode = await Exam.findOne({
    examCode: normalizedCode,
    _id: { $ne: exam._id },
  });
  if (duplicateCode) {
    throw new AppError(`Mã đề thi "${normalizedCode}" đã thuộc về đề thi khác`, 400);
  }

  const resolvedSource = await verifyExamQuestionSource({
    subjectId: subject,
    selectionMode,
    questions,
    randomConfig,
  });

  exam.title = String(title).trim();
  exam.examCode = normalizedCode;
  exam.description = String(description).trim();
  exam.subject = subject;
  exam.selectionMode = selectionMode;
  exam.questions = resolvedSource.questions;
  exam.randomConfig = resolvedSource.randomConfig;
  exam.totalQuestionCount = resolvedSource.totalQuestionCount;
  exam.durationMinutes = Number(durationMinutes);
  exam.startTime = new Date(startTime);
  exam.endTime = new Date(endTime);
  exam.maxAttempts = Number(maxAttempts);
  exam.passScore = Number(passScore);
  exam.shuffleQuestions = Boolean(shuffleQuestions);
  exam.shuffleOptions = Boolean(shuffleOptions);
  exam.isPublished = Boolean(isPublished);

  await exam.save();

  res.status(200).json({
    success: true,
    message: 'Cập nhật đề thi thành công',
    data: { exam },
  });
});

/**
 * DELETE /api/exams/:id — Xóa đề thi và các lượt làm bài liên quan
 */
export const deleteExam = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.id);
  if (!exam) {
    throw new AppError('Không tìm thấy đề thi', 404);
  }

  await Attempt.deleteMany({ exam: exam._id });
  await exam.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Đã xóa đề thi thành công',
  });
});

/**
 * GET /api/exams/:id/leaderboard — Bảng xếp hạng công khai của kỳ thi (phân trang & sắp xếp ở server)
 */
export const getExamLeaderboard = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.id)
    .select('title examCode subject durationMinutes passScore startTime endTime')
    .populate('subject', 'code name')
    .lean();

  if (!exam) {
    throw new AppError('Không tìm thấy kỳ thi', 404);
  }

  const { page, limit } = parsePaginationParams(req.query, 10);
  const { sortBy = 'score', sortOrder = 'desc', keyword = '' } = req.query;

  const board = await queryExamScoreboard({
    examId: exam._id,
    page,
    limit,
    sortBy,
    sortOrder,
    bestOnly: true,
    keyword,
  });

  res.status(200).json({
    success: true,
    data: {
      exam,
      ...board,
    },
  });
});

/**
 * GET /api/exams/:id/analytics — Thống kê điểm trung bình, phổ điểm (Aggregation Pipeline) & bảng điểm chi tiết
 */
export const getExamAnalytics = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.id)
    .select('-questions')
    .populate('subject', 'code name')
    .lean();

  if (!exam) {
    throw new AppError('Không tìm thấy kỳ thi', 404);
  }

  const { page, limit } = parsePaginationParams(req.query, 10);
  const {
    sortBy = 'score',
    sortOrder = 'desc',
    bestOnly = 'false',
    keyword = '',
  } = req.query;

  const [analytics, scoreboard] = await Promise.all([
    computeExamAnalytics(exam._id, exam.passScore ?? 5),
    queryExamScoreboard({
      examId: exam._id,
      page,
      limit,
      sortBy,
      sortOrder,
      bestOnly: bestOnly === 'true',
      keyword,
    }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      exam,
      ...analytics,
      scoreboard,
    },
  });
});
