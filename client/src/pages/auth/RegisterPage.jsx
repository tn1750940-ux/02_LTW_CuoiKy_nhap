import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { FormField } from '../../components/common/FormField';
import { AlertBanner } from '../../components/common/AlertBanner';
import { validateRegisterForm } from '../../utils/validators';

export const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    studentCode: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateRegisterForm(form);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setApiError('');
    setSubmitting(true);

    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        studentCode: form.studentCode.trim(),
        password: form.password,
      });
      navigate('/exams', { replace: true });
    } catch (err) {
      setApiError(err.message || 'Đăng ký tài khoản thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-6">
      <div className="card-surface p-7 sm:p-8 space-y-6">
        <div className="text-center space-y-1.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-emerald-500 text-white flex items-center justify-center mx-auto shadow-md">
            <UserPlus className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Đăng ký tài khoản Thí sinh
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Tham gia các kỳ thi trực tuyến và theo dõi kết quả ngay lập tức
          </p>
        </div>

        <AlertBanner type="error" message={apiError} onClose={() => setApiError('')} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField id="reg-fullname" label="Họ và tên" required error={errors.fullName}>
            <input
              id="reg-fullname"
              type="text"
              value={form.fullName}
              onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))}
              placeholder="Nguyễn Hữu Thành"
              className="input-field"
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <FormField id="reg-email" label="Email" required error={errors.email}>
              <input
                id="reg-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                placeholder="sv@ptit.edu.vn"
                className="input-field"
              />
            </FormField>

            <FormField id="reg-code" label="Mã sinh viên">
              <input
                id="reg-code"
                type="text"
                value={form.studentCode}
                onChange={(e) => setForm((prev) => ({ ...prev, studentCode: e.target.value }))}
                placeholder="B25DCCC208"
                className="input-field font-mono uppercase"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <FormField id="reg-password" label="Mật khẩu" required error={errors.password}>
              <input
                id="reg-password"
                type="password"
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                placeholder="Ít nhất 6 ký tự"
                className="input-field"
              />
            </FormField>

            <FormField
              id="reg-confirm"
              label="Nhập lại mật khẩu"
              required
              error={errors.confirmPassword}
            >
              <input
                id="reg-confirm"
                type="password"
                value={form.confirmPassword}
                onChange={(e) => setForm((prev) => ({ ...prev, confirmPassword: e.target.value }))}
                placeholder="Xác nhận mật khẩu"
                className="input-field"
              />
            </FormField>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full !py-3">
            <UserPlus className="w-4 h-4" />
            <span>{submitting ? 'Đang tạo tài khoản...' : 'Hoàn tất đăng ký'}</span>
          </button>
        </form>

        <p className="text-center text-xs text-slate-500 dark:text-slate-400">
          Đã có tài khoản?{' '}
          <Link to="/login" className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline">
            Đăng nhập tại đây
          </Link>
        </p>
      </div>
    </div>
  );
};
