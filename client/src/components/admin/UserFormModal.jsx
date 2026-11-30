import { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { FormField } from '../common/FormField';
import { AlertBanner } from '../common/AlertBanner';
import { validateUserForm } from '../../utils/validators';

export const UserFormModal = ({ isOpen, onClose, initialUser = null, onSave }) => {
  const isEditMode = Boolean(initialUser);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'student',
    studentCode: '',
    isActive: true,
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    setApiError('');

    if (initialUser) {
      setForm({
        fullName: initialUser.fullName || '',
        email: initialUser.email || '',
        password: '',
        role: initialUser.role || 'student',
        studentCode: initialUser.studentCode || '',
        isActive: Boolean(initialUser.isActive),
      });
    } else {
      setForm({
        fullName: '',
        email: '',
        password: '',
        role: 'student',
        studentCode: '',
        isActive: true,
      });
    }
  }, [isOpen, initialUser]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateUserForm(form, isEditMode);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setApiError('');
    setSaving(true);

    try {
      await onSave(form);
      onClose();
    } catch (err) {
      setApiError(err.message || 'Không thể lưu tài khoản');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditMode ? 'Cập nhật tài khoản' : 'Tạo tài khoản mới'}
      subtitle="Phân quyền vai trò Thí sinh, Giảng viên hoặc Quản trị viên"
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <AlertBanner type="error" message={apiError} onClose={() => setApiError('')} />

        <FormField id="user-fullname" label="Họ và tên" required error={errors.fullName}>
          <input
            id="user-fullname"
            type="text"
            value={form.fullName}
            onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))}
            placeholder="Nguyễn Văn A"
            className="input-field"
          />
        </FormField>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FormField id="user-email" label="Địa chỉ Email" required error={errors.email}>
            <input
              id="user-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
              placeholder="name@eduexam.vn"
              className="input-field"
            />
          </FormField>

          <FormField id="user-code" label="Mã SV / Mã cán bộ">
            <input
              id="user-code"
              type="text"
              value={form.studentCode}
              onChange={(e) => setForm((prev) => ({ ...prev, studentCode: e.target.value }))}
              placeholder="VD: B25DCCC208"
              className="input-field font-mono"
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FormField id="user-role" label="Vai trò hệ thống" required>
            <select
              id="user-role"
              value={form.role}
              onChange={(e) => setForm((prev) => ({ ...prev, role: e.target.value }))}
              className="input-field"
            >
              <option value="student">Thí sinh (student)</option>
              <option value="instructor">Giảng viên (instructor)</option>
              <option value="admin">Quản trị viên (admin)</option>
            </select>
          </FormField>

          <FormField
            id="user-password"
            label={isEditMode ? 'Mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu khởi tạo'}
            required={!isEditMode}
            error={errors.password}
          >
            <input
              id="user-password"
              type="password"
              value={form.password}
              onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
              placeholder="Ít nhất 6 ký tự"
              className="input-field"
            />
          </FormField>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <input
            id="user-active-checkbox"
            type="checkbox"
            checked={form.isActive}
            onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))}
            className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
          />
          <label
            htmlFor="user-active-checkbox"
            className="text-sm font-medium text-slate-700 dark:text-slate-200"
          >
            Cho phép tài khoản hoạt động (mở khóa)
          </label>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button type="button" onClick={onClose} disabled={saving} className="btn-secondary">
            Hủy
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Đang lưu...' : isEditMode ? 'Lưu thay đổi' : 'Tạo tài khoản'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
