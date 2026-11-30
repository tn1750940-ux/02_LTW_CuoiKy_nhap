import mongoose from 'mongoose';
import { Question } from '../models/Question.js';
import { AppError } from '../utils/AppError.js';
import { shuffleArray } from '../utils/shuffle.js';

/**
 * Thống kê số lượng câu hỏi hiện có của một môn học theo từng độ khó
 * bằng MongoDB Aggregation Pipeline ($match + $group).
 */
export const countQuestionsByDifficulty = async (subjectId) => {
  const objectId = new mongoose.Types.ObjectId(subjectId);

  const grouped = await Question.aggregate([
    { $match: { subject: objectId } },
    { $group: { _id: '$difficulty', count: { $sum: 1 } } },
  ]);

  const counts = { easy: 0, medium: 0, hard: 0, total: 0 };
  grouped.forEach(({ _id, count }) => {
    if (counts[_id] !== undefined) {
      counts[_id] = count;
      counts.total += count;
    }
  });

  return counts;
};

/**
 * Bốc ngẫu nhiên N câu hỏi của một môn theo độ khó bằng toán tử $sample.
 */
const sampleQuestionsByDifficulty = async (subjectId, difficulty, size) => {
  if (!size || size <= 0) {
    return [];
  }

  const objectId = new mongoose.Types.ObjectId(subjectId);
  const sampled = await Question.aggregate([
    { $match: { subject: objectId, difficulty } },
    { $sample: { size } },
  ]);

  if (sampled.length < size) {
    throw new AppError(
      `Ngân hàng câu hỏi không đủ câu mức "${difficulty}" (cần ${size}, hiện có ${sampled.length})`,
      400
    );
  }

  return sampled;
};

/**
 * Lấy danh sách câu hỏi cho một lượt thi mới:
 * - Nếu đề thi ở chế độ 'manual': lấy đúng danh sách câu hỏi giảng viên đã chọn.
 * - Nếu đề thi ở chế độ 'random': bốc ngẫu nhiên N câu theo từng độ khó cho thí sinh.
 */
export const resolveQuestionsForAttempt = async (examDoc) => {
  if (examDoc.selectionMode === 'random') {
    const { easy = 0, medium = 0, hard = 0 } = examDoc.randomConfig || {};
    const [easyDocs, mediumDocs, hardDocs] = await Promise.all([
      sampleQuestionsByDifficulty(examDoc.subject, 'easy', easy),
      sampleQuestionsByDifficulty(examDoc.subject, 'medium', medium),
      sampleQuestionsByDifficulty(examDoc.subject, 'hard', hard),
    ]);

    const combined = [...easyDocs, ...mediumDocs, ...hardDocs];
    if (combined.length === 0) {
      throw new AppError('Cấu hình bốc câu hỏi ngẫu nhiên của đề thi đang trống', 400);
    }
    return combined;
  }

  // Chế độ chọn tay ('manual')
  const questionDocs = await Question.find({ _id: { $in: examDoc.questions } }).lean();
  if (questionDocs.length === 0) {
    throw new AppError('Đề thi hiện chưa có câu hỏi nào hợp lệ', 400);
  }

  // Giữ nguyên thứ tự gốc giảng viên đã sắp xếp trước khi xét trộn
  const docMap = new Map(questionDocs.map((q) => [q._id.toString(), q]));
  return examDoc.questions
    .map((id) => docMap.get(id.toString()))
    .filter(Boolean);
};

/**
 * Sinh snapshot câu hỏi và đáp án riêng cho từng lượt làm bài của thí sinh.
 * Hỗ trợ trộn thứ tự câu hỏi và trộn thứ tự đáp án (tính năng nâng cao).
 */
export const buildQuestionSnapshots = (questionDocs, { shuffleQuestions, shuffleOptions }) => {
  const orderedQuestions = shuffleQuestions ? shuffleArray(questionDocs) : [...questionDocs];

  return orderedQuestions.map((qDoc) => {
    const rawOptionIds = qDoc.options.map((opt) => opt.optionId);
    const optionOrder = shuffleOptions ? shuffleArray(rawOptionIds) : rawOptionIds;

    return {
      question: qDoc._id,
      optionOrder,
    };
  });
};
