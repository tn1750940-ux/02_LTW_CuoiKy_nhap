import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { signAccessToken } from '../utils/jwtHelper.js';

/**
 * POST /api/auth/register — Đăng ký tài khoản thí sinh mới
 */
export const register = asyncHandler(async (req, res) => {
  const { fullName, email, password, studentCode = '' } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new AppError('Email này đã được đăng ký sử dụng', 400);
  }

  const newUser = await User.create({
    fullName: String(fullName).trim(),
    email: normalizedEmail,
    password,
    role: 'student',
    studentCode: String(studentCode).trim(),
  });

  const token = signAccessToken(newUser);

  res.status(201).json({
    success: true,
    message: 'Đăng ký tài khoản thành công',
    data: {
      token,
      user: newUser.toSafeObject(),
    },
  });
});

/**
 * POST /api/auth/login — Đăng nhập và cấp JWT có thời hạn
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user) {
    throw new AppError('Email hoặc mật khẩu không chính xác', 401);
  }

  const isMatched = await user.comparePassword(password);
  if (!isMatched) {
    throw new AppError('Email hoặc mật khẩu không chính xác', 401);
  }

  if (!user.isActive) {
    throw new AppError('Tài khoản này hiện đang bị khóa. Vui lòng liên hệ Admin', 403);
  }

  const token = signAccessToken(user);

  res.status(200).json({
    success: true,
    message: 'Đăng nhập thành công',
    data: {
      token,
      user: user.toSafeObject(),
    },
  });
});

/**
 * GET /api/auth/me — Lấy thông tin người dùng hiện tại từ JWT
 */
export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      user: req.user.toSafeObject(),
    },
  });
});

/**
 * PUT /api/auth/profile — Cập nhật thông tin cá nhân hoặc đổi mật khẩu
 */
export const updateProfile = asyncHandler(async (req, res) => {
  const { fullName, studentCode, currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  if (fullName !== undefined) {
    if (String(fullName).trim().length < 2) {
      throw new AppError('Họ và tên phải có ít nhất 2 ký tự', 400);
    }
    user.fullName = String(fullName).trim();
  }

  if (studentCode !== undefined) {
    user.studentCode = String(studentCode).trim();
  }

  if (newPassword) {
    if (String(newPassword).length < 6) {
      throw new AppError('Mật khẩu mới phải từ 6 ký tự trở lên', 400);
    }
    if (!currentPassword || !(await user.comparePassword(currentPassword))) {
      throw new AppError('Mật khẩu hiện tại không chính xác', 400);
    }
    user.password = newPassword;
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Cập nhật hồ sơ thành công',
    data: { user: user.toSafeObject() },
  });
});
