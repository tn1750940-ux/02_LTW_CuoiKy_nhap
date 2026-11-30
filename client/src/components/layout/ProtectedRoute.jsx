import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LoadingState } from '../common/LoadingState';

/**
 * Bảo vệ Route bằng <Navigate />:
 * - Nếu chưa đăng nhập -> chuyển hướng về /login kèm vị trí trang cũ.
 * - Nếu không thuộc vai trò cho phép -> chuyển hướng về trang danh sách kỳ thi.
 */
export const ProtectedRoute = ({ allowedRoles = [] }) => {
  const { user, initializing, isAuthenticated } = useAuth();
  const location = useLocation();

  if (initializing) {
    return <LoadingState label="Đang xác thực phiên đăng nhập..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to="/exams" replace />;
  }

  return <Outlet />;
};
