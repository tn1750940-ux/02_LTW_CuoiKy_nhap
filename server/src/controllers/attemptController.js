import { Attempt } from '../models/Attempt.js';
import { Exam } from '../models/Exam.js';
import { Question } from '../models/Question.js';
import {
  resolveQuestionsForAttempt,
  buildQuestionSnapshots,
} from '../services/examBuilderService.js';
import {
  sanitizeAttemptForExamRoom,
  gradeSubmittedAttempt,
  buildSubmittedResultDetail,
} from '../services/gradingService.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parsePaginationParams, buildPaginationMeta } from '../utils/pagination.js';

// Độ trễ mạng tối đa (6 giây) cho phép yêu cầu tự động nộp bài khi đồng hồ chạm 00:00
const AUTO_SUBMIT_NETWORK_BUFFER_MS = 6000;

/**
 * Tải Map câu hỏi từ danh sách questionSnapshots của lượt thi.
 */
const loadQuestionMapForAttempt = async (attemptDoc) => {
  const questionIds = attemptDoc.questionSnapshots.map((s) => s.question);
  const questionDocs = await Question.find({ _id: { $in: questionIds } }).lean();
  return new Map(questionDocs.map((q) => [q._id.toString(), q]));
};

/**
 * Tự động chốt các lượt làm bài cũ đã quá hạn mà thí sinh tắt trình duyệt chưa nộp.
 */
const finalizeExpiredInProgressAttempts = async (studentId, examId, now) => {
  const staleAttempts = await Attempt.find({
    student: studentId,
    exam: examId,
    status: 'in_progress',
    expiresAt: { $lte: now },
  });

  for (const stale of staleAttempts) {
    const qMap = await loadQuestionMapForAttempt(stale);
    const graded = gradeSubmittedAttempt({
      attemptDoc: stale,
      questionMap: qMap,
      submittedAnswers: stale.answers,
    });
    stale.answers = graded.gradedAnswers;
    stale.correctCount = graded.correctCount;
    stale.score = graded.score;
    stale.status = 'submitted';
    stale.autoSubmitted = true;
    stale.submittedAt = stale.expiresAt;
    stale.durationSeconds = Math.max(
      1,
      Math.round((stale.expiresAt.getTime() - stale.startedAt.getTime()) / 1000)
    );
    await stale.save();
  }
};

/**
 * POST /api/attempts — Thí sinh vào thi bằng Mã đề (examCode).
 * Nếu đang có bài thi dở chưa hết giờ -> khôi phục đúng phiên đó (không reset đồng hồ!).
 */
export const startOrResumeAttempt = asyncHandler(async (req, res) => {
  const normalizedCode = String(req.body.examCode).trim().toUpperCase();
  const now = new Date();

  const exam = await Exam.findOne({ examCode: normalizedCode, isPublished: true }).populate(
    'subject',
    'code name'
  );
  if (!exam) {
    throw new AppError(`Không tìm thấy kỳ thi nào với mã đề "${normalizedCode}"`, 404);
  }

  // Chốt các phiên cũ đã hết hạn trước khi kiểm tra lượt thi
  await finalizeExpiredInProgressAttempts(req.user._id, exam._id, now);

  // Kiểm tra phiên làm bài đang diễn ra còn thời gian
  const activeAttempt = await Attempt.findOne({
    student: req.user._id,
    exam: exam._id,
    status: 'in_progress',
    expiresAt: { $gt: now },
  });

  if (activeAttempt && now <= new Date(exam.endTime)) {
    const questionMap = await loadQuestionMapForAttempt(activeAttempt);
    return res.status(200).json({
      success: true,
      message: 'Đang tiếp tục phiên làm bài hiện tại của bạn',
      data: {
        resumed: true,
        session: sanitizeAttemptForExamRoom(activeAttempt, exam, questionMap),
      },
    });
  }

  // Kiểm tra khung giờ mở / đóng đề nghiêm ngặt
  if (now < new Date(exam.startTime)) {
    throw new AppError('Kỳ thi hiện chưa đến giờ mở đề, vui lòng quay lại sau', 400);
  }
  if (now > new Date(exam.endTime)) {
    throw new AppError('Kỳ thi đã đóng, không thể bắt đầu làm bài mới', 400);
  }

  // Kiểm tra giới hạn số lần thi tối đa
  const usedCount = await Attempt.countDocuments({
    student: req.user._id,
    exam: exam._id,
  });

  if (usedCount >= exam.maxAttempts) {
    throw new AppError(
      `Bạn đã sử dụng hết số lượt thi tối đa (${exam.maxAttempts} lần) của kỳ thi này`,
      400
    );
  }

  // Chọn câu hỏi (chọn tay hoặc bốc ngẫu nhiên theo độ khó) & trộn thứ tự riêng cho thí sinh
  const rawQuestionDocs = await resolveQuestionsForAttempt(exam);
  const questionSnapshots = buildQuestionSnapshots(rawQuestionDocs, {
    shuffleQuestions: exam.shuffleQuestions,
    shuffleOptions: exam.shuffleOptions,
  });

  const durationMs = exam.durationMinutes * 60 * 1000;
  const calculatedExpiry = new Date(
    Math.min(now.getTime() + durationMs, new Date(exam.endTime).getTime())
  );

  const initialAnswers = questionSnapshots.map((snap) => ({
    question: snap.question,
    selectedOptionIds: [],
    isFlagged: false,
    isCorrect: false,
  }));

  const newAttempt = await Attempt.create({
    exam: exam._id,
    student: req.user._id,
    attemptNumber: usedCount + 1,
    status: 'in_progress',
    startedAt: now,
    expiresAt: calculatedExpiry,
    questionSnapshots,
    answers: initialAnswers,
    totalQuestions: questionSnapshots.length,
  });

  const questionMap = new Map(rawQuestionDocs.map((q) => [q._id.toString(), q]));

  return res.status(201).json({
    success: true,
    message: 'Bắt đầu làm bài thi thành công',
    data: {
      resumed: false,
      session: sanitizeAttemptForExamRoom(newAttempt, exam, questionMap),
    },
  });
});

/**
 * GET /api/attempts — Lịch sử các lần thi của thí sinh (có lọc & phân trang tại Server)
 */
export const getMyAttempts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePaginationParams(req.query, 10);
  const { examId = '', status = '', minScore = '' } = req.query;
  const now = new Date();

  const filter = { student: req.user._id };
  if (examId) filter.exam = examId;
  if (status && ['in_progress', 'submitted'].includes(status)) filter.status = status;
  if (minScore !== '' && !Number.isNaN(Number(minScore))) {
    filter.score = { $gte: Number(minScore) };
  }

  const [attempts, total] = await Promise.all([
    Attempt.find(filter)
      .select('-questionSnapshots -answers')
      .populate({
        path: 'exam',
        select: 'title examCode durationMinutes passScore subject startTime endTime',
        populate: { path: 'subject', select: 'code name' },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Attempt.countDocuments(filter),
  ]);

  const formatted = attempts.map((att) => ({
    ...att,
    isExpired: att.status === 'in_progress' && new Date(att.expiresAt) <= now,
    passed: att.status === 'submitted' && att.score >= (att.exam?.passScore ?? 5),
  }));

  res.status(200).json({
    success: true,
    data: {
      items: formatted,
      pagination: buildPaginationMeta({ total, page, limit }),
    },
  });
});

/**
 * GET /api/attempts/:id — Lấy thông tin phiên làm bài (ẩn đáp án) HOẶC kết quả chi tiết (nếu đã nộp)
 */
export const getAttemptDetail = asyncHandler(async (req, res) => {
  const attempt = await Attempt.findById(req.params.id).populate(
    'student',
    'fullName email studentCode'
  );

  if (!attempt) {
    throw new AppError('Không tìm thấy bài làm', 404);
  }

  const isOwner = attempt.student._id.equals(req.user._id);
  const isStaff = ['instructor', 'admin'].includes(req.user.role);

  if (!isOwner && !isStaff) {
    throw new AppError('Bạn không có quyền xem bài thi của thí sinh khác', 403);
  }

  const exam = await Exam.findById(attempt.exam).populate('subject', 'code name');
  if (!exam) {
    throw new AppError('Đề thi gốc của lượt làm bài này không còn tồn tại', 404);
  }

  const questionMap = await loadQuestionMapForAttempt(attempt);
  const now = new Date();

  // Nếu bài đang làm dở nhưng đã quá hạn (ví dụ thí sinh vừa mở lại sau khi hết giờ), tự động nộp theo nháp
  if (attempt.status === 'in_progress' && now > new Date(attempt.expiresAt)) {
    const graded = gradeSubmittedAttempt({
      attemptDoc: attempt,
      questionMap,
      submittedAnswers: attempt.answers,
    });
    attempt.answers = graded.gradedAnswers;
    attempt.correctCount = graded.correctCount;
    attempt.score = graded.score;
    attempt.status = 'submitted';
    attempt.autoSubmitted = true;
    attempt.submittedAt = attempt.expiresAt;
    attempt.durationSeconds = Math.max(
      1,
      Math.round((attempt.expiresAt.getTime() - attempt.startedAt.getTime()) / 1000)
    );
    await attempt.save();
  }

  if (attempt.status === 'in_progress') {
    if (!isOwner) {
      throw new AppError('Bài thi đang trong quá trình làm bài, chưa thể xem kết quả', 400);
    }
    return res.status(200).json({
      success: true,
      data: {
        mode: 'exam_room',
        session: sanitizeAttemptForExamRoom(attempt, exam, questionMap),
      },
    });
  }

  return res.status(200).json({
    success: true,
    data: {
      mode: 'result',
      result: buildSubmittedResultDetail(attempt, exam, questionMap),
    },
  });
});

/**
 * PATCH /api/attempts/:id/draft — Đồng bộ nháp đáp án & số lần rời tab lên Server khi đang làm bài
 */
export const saveAttemptDraft = asyncHandler(async (req, res) => {
  const attempt = await Attempt.findById(req.params.id);
  if (!attempt) {
    throw new AppError('Không tìm thấy phiên làm bài', 404);
  }

  if (!attempt.student.equals(req.user._id)) {
    throw new AppError('Không có quyền cập nhật bài làm của người khác', 403);
  }

  if (attempt.status !== 'in_progress') {
    throw new AppError('Bài thi đã kết thúc, không thể lưu nháp', 400);
  }

  const now = new Date();
  if (now > new Date(attempt.expiresAt)) {
    throw new AppError('Đã hết thời gian làm bài', 400);
  }

  const { answers = [], tabSwitchCount } = req.body;

  if (Array.isArray(answers) && answers.length > 0) {
    const validQuestionSet = new Set(
      attempt.questionSnapshots.map((s) => s.question.toString())
    );
    const incomingMap = new Map();
    answers.forEach((item) => {
      const qId = String(item.questionId || item.question || '');
      if (validQuestionSet.has(qId)) {
        incomingMap.set(qId, {
          selectedOptionIds: Array.isArray(item.selectedOptionIds)
            ? [...new Set(item.selectedOptionIds.map(String))]
            : [],
          isFlagged: Boolean(item.isFlagged),
        });
      }
    });

    attempt.answers = attempt.questionSnapshots.map((snap) => {
      const qId = snap.question.toString();
      const draftItem = incomingMap.get(qId);
      const prevItem = attempt.answers.find((a) => a.question.toString() === qId);
      return {
        question: snap.question,
        selectedOptionIds: draftItem
          ? draftItem.selectedOptionIds
          : prevItem?.selectedOptionIds || [],
        isFlagged: draftItem ? draftItem.isFlagged : Boolean(prevItem?.isFlagged),
        isCorrect: false,
      };
    });
  }

  if (tabSwitchCount !== undefined) {
    attempt.tabSwitchCount = Math.max(attempt.tabSwitchCount || 0, Number(tabSwitchCount) || 0);
  }

  await attempt.save();

  res.status(200).json({
    success: true,
    message: 'Đã lưu nháp bài làm',
    data: { savedAt: now.toISOString() },
  });
});

/**
 * POST /api/attempts/:id/submit — Nộp bài và chấm điểm tại Server.
 * YÊU CẦU KỸ THUẬT: Từ chối bài nộp sau khi hết giờ hoặc ngoài giờ mở đề!
 */
export const submitAttempt = asyncHandler(async (req, res) => {
  const attempt = await Attempt.findById(req.params.id).populate(
    'student',
    'fullName email studentCode'
  );
  if (!attempt) {
    throw new AppError('Không tìm thấy phiên làm bài', 404);
  }

  if (!attempt.student._id.equals(req.user._id)) {
    throw new AppError('Bạn không có quyền nộp bài thi của thí sinh khác', 403);
  }

  if (attempt.status === 'submitted') {
    throw new AppError('Bài thi này đã được nộp trước đó', 400);
  }

  const exam = await Exam.findById(attempt.exam).populate('subject', 'code name');
  if (!exam) {
    throw new AppError('Không tìm thấy đề thi tương ứng', 404);
  }

  const now = new Date();
  const isOutsideExamWindow =
    now < new Date(exam.startTime) ||
    now.getTime() > new Date(exam.endTime).getTime() + AUTO_SUBMIT_NETWORK_BUFFER_MS;
  const isPastAttemptDeadline =
    now.getTime() > new Date(attempt.expiresAt).getTime() + AUTO_SUBMIT_NETWORK_BUFFER_MS;

  if (isOutsideExamWindow) {
    throw new AppError('Từ chối nộp bài: Hiện tại nằm ngoài khung giờ mở đề thi!', 400);
  }

  if (isPastAttemptDeadline) {
    throw new AppError('Từ chối nộp bài: Đã quá thời gian làm bài cho phép!', 400);
  }

  const { answers = [], tabSwitchCount, autoSubmitted = false } = req.body;
  const questionMap = await loadQuestionMapForAttempt(attempt);

  const graded = gradeSubmittedAttempt({
    attemptDoc: attempt,
    questionMap,
    submittedAnswers: answers,
  });

  const effectiveSubmitTime =
    now > new Date(attempt.expiresAt) ? new Date(attempt.expiresAt) : now;
  const elapsedSeconds = Math.max(
    1,
    Math.round((effectiveSubmitTime.getTime() - attempt.startedAt.getTime()) / 1000)
  );

  attempt.answers = graded.gradedAnswers;
  attempt.correctCount = graded.correctCount;
  attempt.totalQuestions = graded.totalQuestions;
  attempt.score = graded.score;
  attempt.status = 'submitted';
  attempt.submittedAt = effectiveSubmitTime;
  attempt.durationSeconds = elapsedSeconds;
  attempt.autoSubmitted = Boolean(autoSubmitted);
  if (tabSwitchCount !== undefined) {
    attempt.tabSwitchCount = Math.max(attempt.tabSwitchCount || 0, Number(tabSwitchCount) || 0);
  }

  await attempt.save();

  res.status(200).json({
    success: true,
    message: 'Nộp bài thành công! Hệ thống đã chấm điểm.',
    data: {
      result: buildSubmittedResultDetail(attempt, exam, questionMap),
    },
  });
});
