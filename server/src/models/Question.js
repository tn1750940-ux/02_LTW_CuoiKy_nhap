import mongoose from 'mongoose';

/**
 * Subdocument: Phương án trả lời lồng bên trong mỗi câu hỏi
 */
const optionSubSchema = new mongoose.Schema(
  {
    optionId: {
      type: String,
      required: true,
      trim: true,
    },
    text: {
      type: String,
      required: [true, 'Nội dung phương án không được để trống'],
      trim: true,
    },
    isCorrect: {
      type: Boolean,
      required: true,
      default: false,
    },
  },
  { _id: false }
);

/**
 * Collection 3: Questions (Ngân hàng câu hỏi theo môn học và độ khó)
 * Hỗ trợ câu hỏi 1 đáp án đúng ('single') và nhiều đáp án đúng ('multiple').
 */
const questionSchema = new mongoose.Schema(
  {
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: [true, 'Môn học là bắt buộc'],
      index: true,
    },
    content: {
      type: String,
      required: [true, 'Nội dung câu hỏi là bắt buộc'],
      trim: true,
    },
    type: {
      type: String,
      enum: ['single', 'multiple'],
      default: 'single',
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium',
      index: true,
    },
    options: {
      type: [optionSubSchema],
      validate: {
        validator: (opts) => Array.isArray(opts) && opts.length >= 2 && opts.length <= 6,
        message: 'Mỗi câu hỏi phải có từ 2 đến 6 phương án lựa chọn',
      },
    },
    explanation: {
      type: String,
      trim: true,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

export const Question = mongoose.model('Question', questionSchema);
