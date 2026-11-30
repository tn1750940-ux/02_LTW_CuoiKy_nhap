import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LogIn, Sparkles, GraduationCap, ShieldCheck, BookOpen } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { FormField } from '../../components/common/FormField';
import { AlertBanner } from '../../components/common/AlertBanner';
import { validateLoginForm } from '../../utils/validators';

const QUICK_ACCOUNTS = [
  {
    label: 'Thí sinh',
    sub: 'thisinh@eduexam.vn',
    email: 'thisinh@eduexam.vn',
    password: '123456',
    icon: GraduationCap,
    color: 'border-indigo-200 hover:border-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/30 dark:border-indigo-900',
  },
  {
    label: 'Giảng viên',
    sub: 'giangvien@eduexam.vn',
    email: 'giangvien@eduexam.vn',
    password: '123456',
    icon: BookOpen,
    color: 'border-violet-200 hover:border-violet-500 bg-violet-50/60 dark:bg-violet-950/30 dark:border-violet-900',
  },
  {
    label: 'Admin',
    sub: 'admin@eduexam.vn',
    email: 'admin@eduexam.vn',
    password: '123456',
    icon: ShieldCheck,
    color: 'border-rose-200 hover:border-rose-500 bg-rose-50/60 dark:bg-rose-950/30 dark:border-rose-900',
  },
];

export const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectAfterLogin = (role) => {
    const intendedPath = location.state?.from;
    if (intendedPath && intendedPath !== '/login') {
      navigate(intendedPath, { replace: true });
      return;
    }
    if (role === 'admin') navigate('/admin/users', { replace: true });
    else if (role === 'instructor') navigate('/instructor/exams', { replace: true });
    else navigate('/exams', { replace: true });
  };

  const performLogin = async (credentials) => {
    const validation = validateLoginForm(credentials);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setApiError('');
    setSubmitting(true);

    try {
      const loggedUser = await login(credentials);
      redirectAfterLogin(loggedUser.role);
    } catch (err) {
      setApiError(err.message || 'Đăng nhập thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    performLogin(form);
  };

  const handleQuickDemoLogin = (acc) => {
    const nextCreds = { email: acc.email, password: acc.password };
    setForm(nextCreds);
    performLogin(nextCreds);
  };

  return (
    <div className="max-w-md mx-auto py-6">
      <div className="card-surface p-7 sm:p-8 space-y-6">
        <div className="text-center space-y-1.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center mx-auto shadow-md">
            <LogIn className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Đăng nhập hệ thống
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Vào phòng thi trực tuyến, quản lý câu hỏi &amp; thống kê phổ điểm
          </p>
        </div>

        <AlertBanner type="error" message={apiError} onClose={() => setApiError('')} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField id="login-email" label="Địa chỉ Email" required error={errors.email}>
            <input
              id="login-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
              placeholder="thisinh@eduexam.vn"
              className="input-field"
            />
          </FormField>

          <FormField id="login-password" label="Mật khẩu" required error={errors.password}>
            <input
              id="login-password"
              type="password"
              value={form.password}
              onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
              placeholder="Nhập mật khẩu..."
              className="input-field"
            />
          </FormField>

          <button type="submit" disabled={submitting} className="btn-primary w-full !py-3">
            <LogIn className="w-4 h-4" />
            <span>{submitting ? 'Đang xác thực...' : 'Đăng nhập'}</span>
          </button>
        </form>

        {/* Chọn nhanh tài khoản Demo 3 vai trò phục vụ chấm & bảo vệ */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
          <p className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            Đăng nhập nhanh 1-Click tài khoản Demo (MK: 123456):
          </p>
          <div className="grid grid-cols-3 gap-2">
            {QUICK_ACCOUNTS.map((acc) => {
              const Icon = acc.icon;
              return (
                <button
                  key={acc.email}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleQuickDemoLogin(acc)}
                  className={`p-2.5 rounded-xl border text-left transition ${acc.color}`}
                >
                  <Icon className="w-4 h-4 text-slate-700 dark:text-slate-200 mb-1" />
                  <span className="block text-xs font-extrabold text-slate-900 dark:text-white">
                    {acc.label}
                  </span>
                  <span className="block text-[10px] text-slate-500 truncate">{acc.sub}</span>
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-center text-xs text-slate-500 dark:text-slate-400">
          Chưa có tài khoản thí sinh?{' '}
          <Link to="/register" className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline">
            Đăng ký ngay
          </Link>
        </p>
      </div>
    </div>
  );
};
