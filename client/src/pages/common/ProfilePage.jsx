import { useState } from 'react';
import { Save, KeyRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { updateProfileApi } from '../../services/authService';
import { FormField } from '../../components/common/FormField';
import { AlertBanner } from '../../components/common/AlertBanner';
import { Badge } from '../../components/common/Badge';
import { ROLE_META } from '../../utils/formatters';

export const ProfilePage = () => {
  const { user, updateUserState } = useAuth();
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    studentCode: user?.studentCode || '',
    currentPassword: '',
    newPassword: '',
  });
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [saving, setSaving] = useState(false);

  const roleMeta = ROLE_META[user?.role] || ROLE_META.student;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      setFeedback({ type: 'error', message: 'Họ và tên phải từ 2 ký tự trở lên' });
      return;
    }

    setSaving(true);
    setFeedback({ type: '', message: '' });

    try {
      const data = await updateProfileApi({
        fullName: form.fullName.trim(),
        studentCode: form.studentCode.trim(),
        ...(form.newPassword
          ? { currentPassword: form.currentPassword, newPassword: form.newPassword }
          : {}),
      });
      updateUserState(data.user);
      setForm((prev) => ({ ...prev, currentPassword: '', newPassword: '' }));
      setFeedback({ type: 'success', message: 'Đã cập nhật hồ sơ cá nhân thành công!' });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Cập nhật thất bại' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Hồ sơ cá nhân</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Quản lý thông tin định danh và bảo mật mật khẩu tài khoản
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card-surface p-6 sm:p-7 space-y-5">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-base font-bold text-slate-900 dark:text-white">{user?.email}</p>
            <p className="text-xs text-slate-500">Email đăng nhập cố định</p>
          </div>
          <Badge variant={roleMeta.variant}>{roleMeta.label}</Badge>
        </div>

        <AlertBanner
          type={feedback.type}
          message={feedback.message}
          onClose={() => setFeedback({ type: '', message: '' })}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField id="prof-name" label="Họ và tên" required>
            <input
              id="prof-name"
              type="text"
              value={form.fullName}
              onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))}
              className="input-field"
            />
          </FormField>

          <FormField id="prof-code" label="Mã sinh viên / Mã cán bộ">
            <input
              id="prof-code"
              type="text"
              value={form.studentCode}
              onChange={(e) => setForm((prev) => ({ ...prev, studentCode: e.target.value }))}
              className="input-field font-mono"
            />
          </FormField>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-4">
          <p className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-indigo-500" />
            Đổi mật khẩu (để trống nếu không thay đổi)
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField id="prof-cur-pwd" label="Mật khẩu hiện tại">
              <input
                id="prof-cur-pwd"
                type="password"
                value={form.currentPassword}
                onChange={(e) => setForm((prev) => ({ ...prev, currentPassword: e.target.value }))}
                placeholder="Nhập mật khẩu cũ..."
                className="input-field"
              />
            </FormField>

            <FormField id="prof-new-pwd" label="Mật khẩu mới">
              <input
                id="prof-new-pwd"
                type="password"
                value={form.newPassword}
                onChange={(e) => setForm((prev) => ({ ...prev, newPassword: e.target.value }))}
                placeholder="Tối thiểu 6 ký tự..."
                className="input-field"
              />
            </FormField>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="w-4 h-4" />
            <span>{saving ? 'Đang lưu...' : 'Lưu thông tin'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
