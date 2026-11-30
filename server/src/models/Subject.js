import mongoose from 'mongoose';

/**
 * Collection 2: Subjects (Danh mục môn học - liên kết người tạo User)
 */
const subjectSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Mã môn học là bắt buộc'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: [true, 'Tên môn học là bắt buộc'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    credits: {
      type: Number,
      min: 1,
      max: 10,
      default: 3,
    },
    isActive: {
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

export const Subject = mongoose.model('Subject', subjectSchema);
