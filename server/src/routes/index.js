import { Router } from 'express';
import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';
import subjectRoutes from './subjectRoutes.js';
import questionRoutes from './questionRoutes.js';
import examRoutes from './examRoutes.js';
import attemptRoutes from './attemptRoutes.js';

const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'EduExam Pro API đang hoạt động ổn định',
    serverTime: new Date().toISOString(),
  });
});

// Phân tách Router theo từng tài nguyên với URL danh từ số nhiều chuẩn RESTful
apiRouter.use('/auth', authRoutes);
apiRouter.use('/users', userRoutes);
apiRouter.use('/subjects', subjectRoutes);
apiRouter.use('/questions', questionRoutes);
apiRouter.use('/exams', examRoutes);
apiRouter.use('/attempts', attemptRoutes);

export default apiRouter;
