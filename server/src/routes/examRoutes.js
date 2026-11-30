import { Router } from 'express';
import {
  getExams,
  getExamById,
  createExam,
  updateExam,
  deleteExam,
  getExamLeaderboard,
  getExamAnalytics,
} from '../controllers/examController.js';
import { authenticate, optionalAuthenticate } from '../middlewares/authMiddleware.js';
import { authorizeRoles } from '../middlewares/roleMiddleware.js';
import { validateExamInput } from '../validators/examValidator.js';

const router = Router();

// Danh sách kỳ thi & bảng xếp hạng mở cho khách và thí sinh xem
router.get('/', optionalAuthenticate, getExams);
router.get('/:id/leaderboard', optionalAuthenticate, getExamLeaderboard);

// Thống kê phổ điểm & điểm trung bình chi tiết dành cho Giảng viên / Admin
router.get('/:id/analytics', authenticate, authorizeRoles('instructor', 'admin'), getExamAnalytics);

// Chi tiết cấu hình đề thi & CRUD đề thi
router.get('/:id', optionalAuthenticate, getExamById);
router.post('/', authenticate, authorizeRoles('instructor', 'admin'), validateExamInput, createExam);
router.put('/:id', authenticate, authorizeRoles('instructor', 'admin'), validateExamInput, updateExam);
router.delete('/:id', authenticate, authorizeRoles('instructor', 'admin'), deleteExam);

export default router;
