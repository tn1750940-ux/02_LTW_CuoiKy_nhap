import { Router } from 'express';
import {
  startOrResumeAttempt,
  getMyAttempts,
  getAttemptDetail,
  saveAttemptDraft,
  submitAttempt,
} from '../controllers/attemptController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { authorizeRoles } from '../middlewares/roleMiddleware.js';
import {
  validateStartAttemptInput,
  validateDraftOrSubmitInput,
} from '../validators/attemptValidator.js';

const router = Router();

router.use(authenticate);

// Thí sinh xem lịch sử thi & bắt đầu làm bài bằng mã đề
router.get('/', authorizeRoles('student'), getMyAttempts);
router.post('/', authorizeRoles('student'), validateStartAttemptInput, startOrResumeAttempt);

// Xem phiên đang thi (ẩn đáp án) hoặc xem kết quả sau khi nộp (Thí sinh sở hữu / Giảng viên / Admin)
router.get('/:id', getAttemptDetail);

// Lưu nháp & nộp bài chấm điểm tại Server
router.patch('/:id/draft', authorizeRoles('student'), validateDraftOrSubmitInput, saveAttemptDraft);
router.post('/:id/submit', authorizeRoles('student'), validateDraftOrSubmitInput, submitAttempt);

export default router;
