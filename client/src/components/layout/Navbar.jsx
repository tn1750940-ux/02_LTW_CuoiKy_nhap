import { NavLink } from 'react-router-dom';
import {
  BookOpenCheck,
  History,
  Database,
  FileSpreadsheet,
  PlusSquare,
  Users,
  Layers,
  UserCog,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const buildNavItemsByRole = (user) => {
  const items = [
    { to: '/exams', label: 'Kỳ thi đang mở', icon: BookOpenCheck, end: true },
  ];

  if (!user) return items;

  if (user.role === 'student') {
    items.push({ to: '/my-attempts', label: 'Lịch sử thi', icon: History });
  }

  if (['instructor', 'admin'].includes(user.role)) {
    items.push(
      { to: '/instructor/questions', label: 'Ngân hàng câu hỏi', icon: Database },
      { to: '/instructor/exams', label: 'Quản lý đề thi', icon: FileSpreadsheet, end: true },
      { to: '/instructor/exams/new', label: 'Tạo đề mới', icon: PlusSquare }
    );
  }

  if (user.role === 'admin') {
    items.push(
      { to: '/admin/users', label: 'Tài khoản', icon: Users },
      { to: '/admin/subjects', label: 'Môn học', icon: Layers }
    );
  }

  items.push({ to: '/profile', label: 'Hồ sơ cá nhân', icon: UserCog });

  return items;
};

export const Navbar = ({ mobileMenuOpen, onCloseMobileMenu }) => {
  const { user } = useAuth();
  const navItems = buildNavItemsByRole(user);

  const renderNavLink = ({ to, label, icon: Icon, end }) => (
    <NavLink
      key={to}
      to={to}
      end={end}
      onClick={onCloseMobileMenu}
      className={({ isActive }) =>
        `inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all ${
          isActive
            ? 'bg-indigo-600 text-white shadow-sm'
            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
        }`
      }
    >
      <Icon className="w-4 h-4 shrink-0" />
      <span>{label}</span>
    </NavLink>
  );

  return (
    <nav
      aria-label="Điều hướng chính"
      className="bg-white dark:bg-slate-900/95 border-b border-slate-200/80 dark:border-slate-800"
    >
      {/* Thanh điều hướng máy tính */}
      <div className="hidden md:flex max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 items-center gap-1.5 overflow-x-auto">
        {navItems.map(renderNavLink)}
      </div>

      {/* Menu mở rộng trên điện thoại */}
      {mobileMenuOpen && (
        <div className="md:hidden px-4 py-3 flex flex-col gap-1.5 border-t border-slate-100 dark:border-slate-800">
          {navItems.map(renderNavLink)}
        </div>
      )}
    </nav>
  );
};
