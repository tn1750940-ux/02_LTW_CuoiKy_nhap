import { useState, useRef } from 'react';
import { Upload, Download, FileSpreadsheet, CheckCircle2 } from 'lucide-react';
import { Modal } from '../common/Modal';
import { FormField } from '../common/FormField';
import { AlertBanner } from '../common/AlertBanner';
import { Badge } from '../common/Badge';
import {
  downloadQuestionTemplate,
  parseQuestionSpreadsheetFile,
} from '../../utils/spreadsheetParser';
import { DIFFICULTY_META } from '../../utils/formatters';

/**
 * Hộp thoại nhập câu hỏi hàng loạt từ file Excel (.xlsx, .xls) hoặc CSV (.csv).
 * Dùng `useRef` điều khiển ô chọn file ẩn.
 */
export const QuestionImportModal = ({
  isOpen,
  onClose,
  subjects = [],
  defaultSubjectId = '',
  onImportConfirm,
}) => {
  const [subjectId, setSubjectId] = useState(defaultSubjectId || subjects[0]?.id || '');
  const [parsedQuestions, setParsedQuestions] = useState([]);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef(null);

  const handleSelectFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setFileName(file.name);

    try {
      const items = await parseQuestionSpreadsheetFile(file);
      setParsedQuestions(items);
    } catch (err) {
      setParsedQuestions([]);
      setError(err.message || 'Không thể đọc dữ liệu từ file đã chọn');
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirm = async (e) => {
    e.preventDefault();
    const targetSub = subjectId || defaultSubjectId || subjects[0]?._id;
    if (!targetSub) {
      setError('Vui lòng chọn môn học để lưu các câu hỏi nhập vào');
      return;
    }
    if (parsedQuestions.length === 0) {
      setError('Vui lòng tải lên file Excel hoặc CSV hợp lệ trước khi nhập');
      return;
    }

    setImporting(true);
    setError('');
    try {
      await onImportConfirm({ subject: targetSub, questions: parsedQuestions });
      setParsedQuestions([]);
      setFileName('');
      onClose();
    } catch (err) {
      setError(err.message || 'Nhập câu hỏi thất bại');
    } finally {
      setImporting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Nhập câu hỏi từ file Excel / CSV"
      subtitle="Tính năng nâng cao: Hỗ trợ định dạng .xlsx, .xls và .csv"
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleConfirm} className="space-y-4">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-slate-600 dark:text-slate-300">
            <p className="font-bold text-slate-800 dark:text-white">Chưa có file đúng chuẩn cột?</p>
            <p>Tải file mẫu có sẵn dữ liệu minh họa để điền nhanh câu hỏi:</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => downloadQuestionTemplate('xlsx')}
              className="btn-secondary !py-1.5 !px-3 text-xs"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              <span>Mẫu Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={() => downloadQuestionTemplate('csv')}
              className="btn-secondary !py-1.5 !px-3 text-xs"
            >
              <Download className="w-3.5 h-3.5 text-indigo-600" />
              <span>Mẫu CSV (.csv)</span>
            </button>
          </div>
        </div>

        <FormField id="import-subject-select" label="Nhập vào Môn học" required>
          <select
            id="import-subject-select"
            value={subjectId || defaultSubjectId || subjects[0]?._id || ''}
            onChange={(e) => setSubjectId(e.target.value)}
            className="input-field"
          >
            {subjects.map((sub) => (
              <option key={sub._id} value={sub._id}>
                {sub.code} - {sub.name}
              </option>
            ))}
          </select>
        </FormField>

        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleSelectFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-7 px-4 rounded-2xl border-2 border-dashed border-indigo-300 dark:border-indigo-800 hover:border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/20 flex flex-col items-center justify-center gap-2 transition"
          >
            <FileSpreadsheet className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
            <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
              {fileName ? `Đã chọn: ${fileName}` : 'Bấm để chọn file Excel (.xlsx) hoặc CSV (.csv)'}
            </span>
            <span className="text-xs text-slate-500">
              Các cột: content, type, difficulty, optionA..optionD, correctAnswers, explanation
            </span>
          </button>
        </div>

        {parsedQuestions.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Đã đọc hợp lệ {parsedQuestions.length} câu hỏi sẵn sàng nhập:
            </p>
            <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
              {parsedQuestions.map((q, idx) => (
                <div key={`preview-${idx}-${q.content.slice(0, 12)}`} className="p-3 text-xs flex items-start justify-between gap-3">
                  <span className="font-medium text-slate-800 dark:text-slate-200 line-clamp-1">
                    {idx + 1}. {q.content}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Badge variant={DIFFICULTY_META[q.difficulty]?.variant || 'slate'}>
                      {DIFFICULTY_META[q.difficulty]?.label || q.difficulty}
                    </Badge>
                    <Badge variant="indigo">{q.options.length} ĐA</Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button type="button" onClick={onClose} disabled={importing} className="btn-secondary">
            Đóng
          </button>
          <button
            type="submit"
            disabled={importing || parsedQuestions.length === 0}
            className="btn-primary"
          >
            <Upload className="w-4 h-4" />
            <span>
              {importing ? 'Đang nhập...' : `Nhập ${parsedQuestions.length} câu hỏi`}
            </span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
