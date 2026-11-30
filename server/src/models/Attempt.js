import mongoose from 'mongoose';

/**
 * Snapshot thứ tự câu hỏi và phương án riêng của từng lượt thi
 * (giúp trộn đề cho mỗi thí sinh và giữ nguyên thứ tự khi thí sinh nhấn F5).
 */
const questionSnapshotSchema = new mongoose.Schema(
  {
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true,
    },
    optionOrder: {
      type: [String],
      required: true,
    },
  },
  { _id: false }
);

/**
 * Đáp án thí sinh đã chọn và kết quả chấm từng câu
 */
const answerItemSchema = new mongoose.Schema(
  {
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true,
    },
    selectedOptionIds: {
      type: [String],
      default: [],
    },
    isFlagged: {
      type: Boolean,
      default: false,
    },
    isCorrect: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

/**
 * Collection 5: Attempts (Phiên làm bài & Kết quả thi của thí sinh)
 * Lưu startedAt và expiresAt tại Server để F5 không reset đồng hồ đếm ngược.
 */
const attemptSchema = new mongoose.Schema(
  {
    exam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exam',
      required: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    attemptNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    status: {
      type: String,
      enum: ['in_progress', 'submitted'],
      default: 'in_progress',
      index: true,
    },
    startedAt: {
      type: Date,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    submittedAt: {
      type: Date,
      default: null,
    },
    durationSeconds: {
      type: Number,
      default: 0,
    },
    questionSnapshots: {
      type: [questionSnapshotSchema],
      required: true,
    },
    answers: {
      type: [answerItemSchema],
      default: [],
    },
    score: {
      type: Number,
      default: 0,
    },
    correctCount: {
      type: Number,
      default: 0,
    },
    totalQuestions: {
      type: Number,
      required: true,
    },
    tabSwitchCount: {
      type: Number,
      default: 0,
    },
    autoSubmitted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

export const Attempt = mongoose.model('Attempt', attemptSchema);
