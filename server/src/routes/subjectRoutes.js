import { Router } from 'express';
import {
  getSubjects,
  createSubject,
  updateSubject,
  deleteSubject,
} from '../controllers/subjectController.js';
import { authenticate, optionalAuthenticate } from '../middlewares/authMiddleware.js';
import { authorizeRoles } from '../middlewares/roleMiddleware.js';
import { validateSubjectInput } from '../validators/subjectValidator.js';

const router = Router();

// Ai cũng có thể xem danh mục môn học để lọc kỳ thi; chỉ Admin được thêm/sửa/xóa
router.get('/', optionalAuthenticate, getSubjects);
router.post('/', authenticate, authorizeRoles('admin'), validateSubjectInput, createSubject);
router.put('/:id', authenticate, authorizeRoles('admin'), validateSubjectInput, updateSubject);
router.delete('/:id', authenticate, authorizeRoles('admin'), deleteSubject);

export default router;
