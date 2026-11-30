import { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { FormField } from '../common/FormField';
import { AlertBanner } from '../common/AlertBanner';
import { validateSubjectForm } from '../../utils/validators';

export const SubjectFormModal = ({ isOpen, onClose, initialSubject = null, onSave }) => {
  const isEditMode = Boolean(initialSubject);
  const [form, setForm] = useState({
    code: '',
    name: '',
    credits: 3,
    description: '',
    isActive: true,
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    setApiError('');

    if (initialSubject) {
      setForm({
        code: initialSubject.code || '',
        name: initialSubject.name || '',
        credits: initialSubject.credits || 3,
        description: initialSubject.description || '',
        isActive: initialSubject.isActive !== false,
      });
    } else {
      setForm({
        code: '',
        name: '',
        credits: 3,
        description: '',
        isActive: true,
      });
    }
  }, [isOpen, initialSubject]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateSubjectForm(form);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setApiError('');
    setSaving(true);

    try {
      await onSave({
        ...form,
        code: form.code.trim().toUpperCase(),
        credits: Number(form.credits),
      });
      onClose();
    } catch (err) {
      setApiError(err.message || 'Không thể lưu môn học');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditMode ? 'Chỉnh sửa môn học' : 'Thêm môn học mới'}
      subtitle="Quản lý học phần phục vụ ngân hàng câu hỏi và đề thi"
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <AlertBanner type="error" message={apiError} onClose={() => setApiError('')} />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <FormField id="sub-code" label="Mã học phần" required error={errors.code}>
            <input
              id="sub-code"
              type="text"
              value={form.code}
              onChange={(e) => setForm((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))}
              placeholder="INT1434"
              className="input-field font-mono uppercase font-bold"
            />
          </FormField>

          <div className="sm:col-span-2">
            <FormField id="sub-name" label="Tên môn học" required error={errors.name}>
              <input
                id="sub-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Lập trình Web Full-stack"
                className="input-field"
              />
            </FormField>
          </div>
        </div>

        <FormField id="sub-credits" label="Số tín chỉ" required error={errors.credits}>
          <input
            id="sub-credits"
            type="number"
            min={1}
            max={10}
            value={form.credits}
            onChange={(e) => setForm((prev) => ({ ...prev, credits: e.target.value }))}
            className="input-field sm:w-40"
          />
        </FormField>

        <FormField id="sub-desc" label="Mô tả tóm tắt nội dung môn học">
          <textarea
            id="sub-desc"
            rows={3}
            value={form.description}
            onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
            placeholder="Nhập mô tả nội dung kiến thức của học phần..."
            className="input-field resize-y"
          />
        </FormField>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button type="button" onClick={onClose} disabled={saving} className="btn-secondary">
            Hủy
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Đang lưu...' : isEditMode ? 'Lưu cập nhật' : 'Tạo môn học'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
