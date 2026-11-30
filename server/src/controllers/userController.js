import { User } from '../models/User.js';
import { Exam } from '../models/Exam.js';
import { Attempt } from '../models/Attempt.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parsePaginationParams, buildPaginationMeta } from '../utils/pagination.js';

/**
 * GET /api/users — Danh sách tài khoản có tìm kiếm ($regex), lọc vai trò ($in) và phân trang
 */
export const getUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePaginationParams(req.query, 10);
  const { keyword = '', role = '', status = '' } = req.query;

  const filter = {};

  if (keyword.trim()) {
    const escaped = keyword.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { fullName: { $regex: escaped, $options: 'i' } },
      { email: { $regex: escaped, $options: 'i' } },
      { studentCode: { $regex: escaped, $options: 'i' } },
    ];
  }

  if (role) {
    const roles = role.split(',').filter(Boolean);
    filter.role = { $in: roles };
  }

  if (status === 'active') filter.isActive = true;
  if (status === 'locked') filter.isActive = false;

  const [users, total, roleBreakdown] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
  ]);

  const roleCounts = { student: 0, instructor: 0, admin: 0 };
  roleBreakdown.forEach(({ _id, count }) => {
    if (roleCounts[_id] !== undefined) roleCounts[_id] = count;
  });

  res.status(200).json({
    success: true,
    data: {
      items: users,
      roleCounts,
      pagination: buildPaginationMeta({ total, page, limit }),
    },
  });
});

/**
 * POST /api/users — Admin tạo tài khoản mới (Thí sinh / Giảng viên / Admin)
 */
export const createUser = asyncHandler(async (req, res) => {
  const { fullName, email, password, role = 'student', studentCode = '', isActive = true } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();

  const existed = await User.findOne({ email: normalizedEmail });
  if (existed) {
    throw new AppError('Địa chỉ email này đã tồn tại trong hệ thống', 400);
  }

  const created = await User.create({
    fullName: String(fullName).trim(),
    email: normalizedEmail,
    password,
    role,
    studentCode: String(studentCode).trim(),
    isActive: Boolean(isActive),
  });

  res.status(201).json({
    success: true,
    message: 'Tạo tài khoản thành công',
    data: { user: created.toSafeObject() },
  });
});

/**
 * PUT /api/users/:id — Admin cập nhật thông tin hoặc đặt lại mật khẩu tài khoản
 */
export const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { fullName, email, password, role, studentCode, isActive } = req.body;

  const targetUser = await User.findById(id).select('+password');
  if (!targetUser) {
    throw new AppError('Không tìm thấy tài khoản người dùng', 404);
  }

  if (targetUser._id.equals(req.user._id) && isActive === false) {
    throw new AppError('Bạn không thể tự khóa tài khoản của chính mình', 400);
  }
  if (targetUser._id.equals(req.user._id) && role && role !== 'admin') {
    throw new AppError('Bạn không thể tự hạ quyền Admin của chính mình', 400);
  }

  if (fullName !== undefined) targetUser.fullName = String(fullName).trim();
  if (email !== undefined) targetUser.email = String(email).trim().toLowerCase();
  if (role !== undefined) targetUser.role = role;
  if (studentCode !== undefined) targetUser.studentCode = String(studentCode).trim();
  if (isActive !== undefined) targetUser.isActive = Boolean(isActive);
  if (password && String(password).trim()) targetUser.password = password;

  await targetUser.save();

  res.status(200).json({
    success: true,
    message: 'Cập nhật tài khoản thành công',
    data: { user: targetUser.toSafeObject() },
  });
});

/**
 * PATCH /api/users/:id/status — Khóa hoặc mở khóa nhanh tài khoản
 */
export const toggleUserStatus = asyncHandler(async (req, res) => {
  const targetUser = await User.findById(req.params.id);
  if (!targetUser) {
    throw new AppError('Không tìm thấy tài khoản người dùng', 404);
  }

  if (targetUser._id.equals(req.user._id)) {
    throw new AppError('Bạn không thể tự khóa tài khoản đang đăng nhập', 400);
  }

  targetUser.isActive = !targetUser.isActive;
  await targetUser.save();

  res.status(200).json({
    success: true,
    message: targetUser.isActive ? 'Đã mở khóa tài khoản' : 'Đã khóa tài khoản',
    data: { user: targetUser.toSafeObject() },
  });
});

/**
 * DELETE /api/users/:id — Xóa tài khoản người dùng
 */
export const deleteUser = asyncHandler(async (req, res) => {
  const targetUser = await User.findById(req.params.id);
  if (!targetUser) {
    throw new AppError('Không tìm thấy tài khoản người dùng', 404);
  }

  if (targetUser._id.equals(req.user._id)) {
    throw new AppError('Bạn không thể tự xóa tài khoản của chính mình', 400);
  }

  const examCount = await Exam.countDocuments({ createdBy: targetUser._id });
  if (examCount > 0) {
    throw new AppError(
      `Không thể xóa giảng viên đang sở hữu ${examCount} đề thi. Hãy khóa tài khoản thay vì xóa`,
      400
    );
  }

  await Attempt.deleteMany({ student: targetUser._id });
  await targetUser.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Đã xóa tài khoản thành công',
  });
});
