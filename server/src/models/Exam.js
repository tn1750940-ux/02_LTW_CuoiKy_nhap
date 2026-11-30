import mongoose from 'mongoose';

/**
 * Collection 4: Exams (Đề thi / Kỳ thi trực tuyến)
 * Hỗ trợ 2 chế độ tạo đề:
 * - 'manual': giảng viên chọn tay danh sách câu hỏi (lưu mảng questions)
 * - 'random': bốc ngẫu nhiên N câu theo từng mức độ khó (lưu randomConfig)
 */
const examSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Tên kỳ thi là bắt buộc'],
      trim: true,
    },
    examCode: {
      type: String,
      required: [true, 'Mã đề thi là bắt buộc'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: [true, 'Môn học là bắt buộc'],
      index: true,
    },
    selectionMode: {
      type: String,
      enum: ['manual', 'random'],
      default: 'manual',
    },
    questions: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Question',
      },
    ],
    randomConfig: {
      easy: { type: Number, min: 0, default: 0 },
      medium: { type: Number, min: 0, default: 0 },
      hard: { type: Number, min: 0, default: 0 },
    },
    totalQuestionCount: {
      type: Number,
      required: true,
      min: 1,
    },
    durationMinutes: {
      type: Number,
      required: [true, 'Thời gian làm bài là bắt buộc'],
      min: 1,
      max: 300,
    },
    startTime: {
      type: Date,
      required: [true, 'Giờ mở đề là bắt buộc'],
    },
    endTime: {
      type: Date,
      required: [true, 'Giờ đóng đề là bắt buộc'],
    },
    maxAttempts: {
      type: Number,
      min: 1,
      max: 20,
      default: 2,
    },
    passScore: {
      type: Number,
      min: 0,
      max: 10,
      default: 5,
    },
    shuffleQuestions: {
      type: Boolean,
      default: true,
    },
    shuffleOptions: {
      type: Boolean,
      default: true,
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

export const Exam = mongoose.model('Exam', examSchema);
