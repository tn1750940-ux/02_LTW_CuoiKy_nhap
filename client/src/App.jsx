import { Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from './components/layout/MainLayout';
import { ProtectedRoute } from './components/layout/ProtectedRoute';

import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ProfilePage } from './pages/common/ProfilePage';
import { NotFoundPage } from './pages/common/NotFoundPage';

import { ExamCatalogPage } from './pages/student/ExamCatalogPage';
import { ExamRoomPage } from './pages/student/ExamRoomPage';
import { AttemptResultPage } from './pages/student/AttemptResultPage';
import { AttemptHistoryPage } from './pages/student/AttemptHistoryPage';
import { LeaderboardPage } from './pages/student/LeaderboardPage';

import { QuestionBankPage } from './pages/instructor/QuestionBankPage';
import { InstructorExamsPage } from './pages/instructor/InstructorExamsPage';
import { ExamEditorPage } from './pages/instructor/ExamEditorPage';
import { ExamAnalyticsPage } from './pages/instructor/ExamAnalyticsPage';

import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminSubjectsPage } from './pages/admin/AdminSubjectsPage';

/**
 * Định tuyến SPA bằng React Router v6:
 * - Nested Routes với <MainLayout /> + <Outlet />
 * - Dynamic Routes với useParams (:examId, :attemptId)
 * - Route bảo vệ bằng <ProtectedRoute /> & <Navigate />
 * - Trang 404 NotFoundPage
 */
export const App = () => (
  <Routes>
    <Route path="/" element={<MainLayout />}>
      <Route index element={<Navigate to="/exams" replace />} />

      {/* Các trang công khai */}
      <Route path="login" element={<LoginPage />} />
      <Route path="register" element={<RegisterPage />} />
      <Route path="exams" element={<ExamCatalogPage />} />
      <Route path="exams/:examId/leaderboard" element={<LeaderboardPage />} />

      {/* Route yêu cầu đăng nhập chung */}
      <Route element={<ProtectedRoute />}>
        <Route path="profile" element={<ProfilePage />} />
        <Route path="attempts/:attemptId/result" element={<AttemptResultPage />} />
      </Route>

      {/* Route dành riêng cho Thí sinh (student) */}
      <Route element={<ProtectedRoute allowedRoles={['student']} />}>
        <Route path="exams/:examId/room/:attemptId" element={<ExamRoomPage />} />
        <Route path="my-attempts" element={<AttemptHistoryPage />} />
      </Route>

      {/* Route dành cho Giảng viên & Admin */}
      <Route element={<ProtectedRoute allowedRoles={['instructor', 'admin']} />}>
        <Route path="instructor/questions" element={<QuestionBankPage />} />
        <Route path="instructor/exams" element={<InstructorExamsPage />} />
        <Route path="instructor/exams/new" element={<ExamEditorPage />} />
        <Route path="instructor/exams/:examId/edit" element={<ExamEditorPage />} />
        <Route path="instructor/exams/:examId/analytics" element={<ExamAnalyticsPage />} />
      </Route>

      {/* Route dành riêng cho Admin */}
      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route path="admin/users" element={<AdminUsersPage />} />
        <Route path="admin/subjects" element={<AdminSubjectsPage />} />
      </Route>

      {/* Trang 404 khi không khớp đường dẫn */}
      <Route path="*" element={<NotFoundPage />} />
    </Route>
  </Routes>
);

export default App;
