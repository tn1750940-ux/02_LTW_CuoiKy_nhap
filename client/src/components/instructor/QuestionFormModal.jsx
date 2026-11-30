import { useState, useEffect } from 'react';
import { Plus, Trash2, Check } from 'lucide-react';
import { Modal } from '../common/Modal';
import { FormField } from '../common/FormField';
import { AlertBanner } from '../common/AlertBanner';
import { validateQuestionForm } from '../../utils/validators';

const createDefaultOptions = () => [
  { optionId: 'A', text: '', isCorrect: true },
  { optionId: 'B', text: '', isCorrect: false },
  { optionId: 'C', text: '', isCorrect: false },
  { optionId: 'D', text: '', isCorrect: false },
];

export const QuestionFormModal = ({
  isOpen,
  onClose,
  subjects = [],
  initialQuestion = null,
  defaultSubjectId = '',
  onSave,
}) => {
  const [form, setForm] = useState({
    subject: '',
    content: '',
    type: 'single',
    difficulty: 'medium',
    options: createDefaultOptions(),
    explanation: '',
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    setApiError('');

    if (initialQuestion) {
      setForm({
        subject: initialQuestion.subject?._id || initialQuestion.subject || '',
        content: initialQuestion.content || '',
        type: initialQuestion.type || 'single',
        difficulty: initialQuestion.difficulty || 'medium',
        options:
          initialQuestion.options?.length >= 2
            ? initialQuestion.options.map((o, idx) => ({
                optionId: o.optionId || String.fromCharCode(65 + idx),
                text: o.text,
                isCorrect: Boolean(o.isCorrect),
              }))
            : createDefaultOptions(),
        explanation: initialQuestion.explanation || '',
      });
    } else {
      setForm({
        subject: defaultSubjectId || subjects[0]?._id || '',
        content: '',
        type: 'single',
        difficulty: 'medium',
        options: createDefaultOptions(),
        explanation: '',
      });
    }
  }, [isOpen, initialQuestion, defaultSubjectId, subjects]);

  const handleTypeChange = (nextType) => {
    setForm((prev) => {
      if (nextType === 'single') {
        const firstCorrectIdx = Math.max(
          0,
          prev.options.findIndex((o) => o.isCorrect)
        );
        return {
          ...prev,
          type: 'single',
          options: prev.options.map((opt, idx) => ({
            ...opt,
            isCorrect: idx === firstCorrectIdx,
          })),
        };
      }
      return { ...prev, type: 'multiple' };
    });
  };

  const handleToggleCorrect = (targetIdx) => {
    setForm((prev) => ({
      ...prev,
      options: prev.options.map((opt, idx) => {
        if (prev.type === 'single') {
          return { ...opt, isCorrect: idx === targetIdx };
        }
        return idx === targetIdx ? { ...opt, isCorrect: !opt.isCorrect } : opt;
      }),
    }));
  };

  const handleOptionTextChange = (targetIdx, value) => {
    setForm((prev) => ({
      ...prev,
      options: prev.options.map((opt, idx) =>
        idx === targetIdx ? { ...opt, text: value } : opt
      ),
    }));
  };

  const handleAddOption = () => {
    if (form.options.length >= 6) return;
    setForm((prev) => {
      const nextLetter = String.fromCharCode(65 + prev.options.length);
      return {
        ...prev,
        options: [...prev.options, { optionId: nextLetter, text: '', isCorrect: false }],
      };
    });
  };

  const handleRemoveOption = (removeIdx) => {
    if (form.options.length <= 2) return;
    setForm((prev) => {
      const remaining = prev.options
        .filter((_, idx) => idx !== removeIdx)
        .map((opt, idx) => ({ ...opt, optionId: String.fromCharCode(65 + idx) }));
      return { ...prev, options: remaining };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateQuestionForm(form);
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
      setApiError(err.message || 'Không thể lưu câu hỏi');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialQuestion ? 'Chỉnh sửa câu hỏi' : 'Thêm câu hỏi mới'}
      subtitle="Hỗ trợ câu hỏi 1 đáp án đúng hoặc nhiều đáp án đúng theo môn và độ khó"
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <AlertBanner type="error" message={apiError} onClose={() => setApiError('')} />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <FormField id="q-subject" label="Môn học" required error={errors.subject}>
            <select
              id="q-subject"
              value={form.subject}
              onChange={(e) => setForm((prev) => ({ ...prev, subject: e.target.value }))}
              className="input-field"
            >
              <option value="">-- Chọn môn học --</option>
              {subjects.map((sub) => (
                <option key={sub._id} value={sub._id}>
                  {sub.code} - {sub.name}
                </option>
              ))}
            </select>
          </FormField>

          <FormField id="q-difficulty" label="Độ khó" required>
            <select
              id="q-difficulty"
              value={form.difficulty}
              onChange={(e) => setForm((prev) => ({ ...prev, difficulty: e.target.value }))}
              className="input-field"
            >
              <option value="easy">Dễ (Easy)</option>
              <option value="medium">Trung bình (Medium)</option>
              <option value="hard">Khó (Hard)</option>
            </select>
          </FormField>

          <FormField id="q-type" label="Loại câu hỏi" required>
            <select
              id="q-type"
              value={form.type}
              onChange={(e) => handleTypeChange(e.target.value)}
              className="input-field"
            >
              <option value="single">Một đáp án đúng</option>
              <option value="multiple">Nhiều đáp án đúng</option>
            </select>
          </FormField>
        </div>

        <FormField id="q-content" label="Nội dung câu hỏi" required error={errors.content}>
          <textarea
            id="q-content"
            rows={3}
            value={form.content}
            onChange={(e) => setForm((prev) => ({ ...prev, content: e.target.value }))}
            placeholder="Nhập nội dung câu hỏi trắc nghiệm..."
            className="input-field resize-y"
          />
        </FormField>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Các phương án trả lời <span className="text-rose-500">*</span>
              <span className="ml-2 text-xs font-normal text-slate-500">
                (Bấm nút chữ cái để chọn đáp án đúng)
              </span>
            </span>
            {form.options.length < 6 && (
              <button
                type="button"
                onClick={handleAddOption}
                className="text-xs font-bold text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1 hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                Thêm phương án
              </button>
            )}
          </div>

          {form.options.map((opt, idx) => (
            <div key={opt.optionId} className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleToggleCorrect(idx)}
                className={`w-9 h-9 rounded-xl text-xs font-extrabold flex items-center justify-center shrink-0 border transition ${
                  opt.isCorrect
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
                title={opt.isCorrect ? 'Đáp án đúng' : 'Đánh dấu là đáp án đúng'}
              >
                {opt.isCorrect ? <Check className="w-4 h-4" /> : opt.optionId}
              </button>

              <label htmlFor={`q-option-${opt.optionId}`} className="sr-only">
                Phương án {opt.optionId}
              </label>
              <input
                id={`q-option-${opt.optionId}`}
                type="text"
                value={opt.text}
                onChange={(e) => handleOptionTextChange(idx, e.target.value)}
                placeholder={`Nội dung phương án ${opt.optionId}...`}
                className="input-field flex-1"
              />

              {form.options.length > 2 && (
                <button
                  type="button"
                  onClick={() => handleRemoveOption(idx)}
                  className="p-2 text-slate-400 hover:text-rose-600 transition"
                  aria-label={`Xóa phương án ${opt.optionId}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}

          {errors.options && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{errors.options}</p>
          )}
        </div>

        <FormField
          id="q-explanation"
          label="Lời giải thích đáp án (hiển thị sau khi thí sinh nộp bài)"
        >
          <textarea
            id="q-explanation"
            rows={2}
            value={form.explanation}
            onChange={(e) => setForm((prev) => ({ ...prev, explanation: e.target.value }))}
            placeholder="Giải thích ngắn gọn lý do đáp án đúng..."
            className="input-field resize-y"
          />
        </FormField>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button type="button" onClick={onClose} disabled={saving} className="btn-secondary">
            Hủy
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Đang lưu...' : initialQuestion ? 'Lưu cập nhật' : 'Thêm vào ngân hàng'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
