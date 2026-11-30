import { Link, useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  Sun,
  Moon,
  LogOut,
  UserCircle2,
  Menu,
  X,
  LogIn,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Badge } from '../common/Badge';
import { ROLE_META } from '../../utils/formatters';

export const Header = ({ mobileMenuOpen, onToggleMobileMenu }) => {
  const { user, isAuthenticated, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const roleInfo = user ? ROLE_META[user.role] || ROLE_META.student : null;

  return (
    <header className="sticky top-0 z-40 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleMobileMenu}
            className="md:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Mở thanh điều hướng"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <span className="block text-base font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">
                EduExam <span className="text-indigo-600 dark:text-indigo-400">Pro</span>
              </span>
              <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                Thi Trắc Nghiệm Trực Tuyến
              </span>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
            aria-label="Chuyển đổi giao diện Sáng / Tối"
            title={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          {isAuthenticated ? (
            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                to="/profile"
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <UserCircle2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                    {user.fullName}
                  </p>
                  <div className="mt-0.5">
                    <Badge variant={roleInfo.variant} className="!px-2 !py-0 !text-[10px]">
                      {roleInfo.label}
                    </Badge>
                  </div>
                </div>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="btn-secondary !px-3 !py-2 text-rose-600 dark:text-rose-400"
                title="Đăng xuất"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden lg:inline">Đăng xuất</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className="btn-secondary !py-2">
                <LogIn className="w-4 h-4" />
                <span>Đăng nhập</span>
              </Link>
              <Link to="/register" className="btn-primary !py-2 hidden sm:inline-flex">
                <UserPlus className="w-4 h-4" />
                <span>Đăng ký</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
