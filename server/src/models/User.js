import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

/**
 * Collection 1: Users (Tài khoản người dùng - 3 vai trò: student, instructor, admin)
 */
const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Họ và tên là bắt buộc'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email là bắt buộc'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Mật khẩu là bắt buộc'],
      minlength: [6, 'Mật khẩu phải từ 6 ký tự trở lên'],
      select: false,
    },
    role: {
      type: String,
      enum: ['student', 'instructor', 'admin'],
      default: 'student',
    },
    studentCode: {
      type: String,
      trim: true,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Tự động mã hóa mật khẩu bằng bcrypt trước khi lưu
userSchema.pre('save', async function hashPasswordBeforeSave(next) {
  if (!this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  return next();
});

// Đối chiếu mật khẩu đăng nhập với mật khẩu đã mã hóa
userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Trả về đối tượng user sạch không chứa trường password
userSchema.methods.toSafeObject = function toSafeObject() {
  const { password: _removed, __v: _version, ...safeUser } = this.toObject();
  return safeUser;
};

export const User = mongoose.model('User', userSchema);
