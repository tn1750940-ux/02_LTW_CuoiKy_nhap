import { Router } from 'express';
import {
  getQuestions,
  getSubjectQuestionStats,
  createQuestion,
  importQuestionsBulk,
  updateQuestion,
  deleteQuestion,
} from '../controllers/questionController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { authorizeRoles } from '../middlewares/roleMiddleware.js';
import {
  validateQuestionInput,
  validateBulkImportQuestions,
} from '../validators/questionValidator.js';

const router = Router();

// Ngân hàng câu hỏi có chứa đáp án đúng -> chỉ Giảng viên & Admin được phép truy cập
router.use(authenticate, authorizeRoles('instructor', 'admin'));

router.get('/', getQuestions);
router.get('/stats/:subjectId', getSubjectQuestionStats);
router.post('/', validateQuestionInput, createQuestion);
router.post('/import', validateBulkImportQuestions, importQuestionsBulk);
router.put('/:id', validateQuestionInput, updateQuestion);
router.delete('/:id', deleteQuestion);

export default router;
