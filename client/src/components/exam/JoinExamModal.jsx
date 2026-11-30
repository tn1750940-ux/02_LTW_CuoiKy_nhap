import { useState, useEffect, useRef } from 'react';
import { KeyRound, ShieldAlert, Play } from 'lucide-react';
import { Modal } from '../common/Modal';
import { FormField } from '../common/FormField';
import { AlertBanner } from '../common/AlertBanner';

/**
 * Hộp thoại xác nhận vào phòng thi bằng Mã đề.
 * Sử dụng `useRef` để tự động focus vào ô nhập Mã đề ngay khi mở hộp thoại.
 */
export const JoinExamModal = ({ isOpen, onClose, preselectedExam = null, onConfirmJoin, loading }) => {
  const [examCode, setExamCode] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [apiError, setApiError] = useState('');
  const codeInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setExamCode(preselectedExam?.examCode || '');
      setFieldError('');
      setApiError('');
      setTimeout(() => {
        codeInputRef.current?.focus();
      }, 60);
    }
  }, [isOpen, preselectedExam]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = examCode.trim().toUpperCase();

    if (trimmed.length < 3) {
      setFieldError('Vui lòng nhập mã đề thi hợp lệ (ít nhất 3 ký tự)');
      return;
    }

    setFieldError('');
    setApiError('');

    try {
      await onConfirmJoin(trimmed);
    } catch (err) {
      setApiError(err.message || 'Không thể vào phòng thi');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Vào phòng thi trực tuyến"
      subtitle={preselectedExam ? preselectedExam.title : 'Nhập mã đề thi do giảng viên cung cấp'}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <AlertBanner type="error" message={apiError} onClose={() => setApiError('')} />

        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-800 dark:text-amber-200 space-y-1.5">
          <p className="font-bold flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            Quy chế phòng thi trực tuyến:
          </p>
          <ul className="list-disc list-inside space-y-0.5 text-amber-700 dark:text-amber-300">
            <li>Đồng hồ tính giờ ngay tại Server (nhấn F5 không làm reset giờ).</li>
            <li>Đáp án đang chọn tự động lưu nháp xuống trình duyệt và Server.</li>
            <li>Không chuyển sang tab khác trong lúc làm bài (hệ thống sẽ ghi nhận).</li>
          </ul>
        </div>

        <FormField
          id="join-exam-code-input"
          label="Mã đề thi (Exam Code)"
          required
          error={fieldError}
          hint={
            preselectedExam
              ? `Mã đề của kỳ thi này là: ${preselectedExam.examCode}`
              : 'Ví dụ: WEB2026, JSREACT01, MONGO99'
          }
        >
          <div className="relative">
            <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              ref={codeInputRef}
              id="join-exam-code-input"
              type="text"
              value={examCode}
              onChange={(e) => setExamCode(e.target.value.toUpperCase())}
              placeholder="Nhập mã đề (VD: WEB2026)"
              className="input-field !pl-10 font-mono uppercase tracking-wider font-bold"
            />
          </div>
        </FormField>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button type="button" onClick={onClose} disabled={loading} className="btn-secondary">
            Đóng
          </button>
          <button type="submit" disabled={loading} className="btn-primary">
            <Play className="w-4 h-4" />
            <span>{loading ? 'Đang khởi tạo đề...' : 'Bắt đầu làm bài'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
