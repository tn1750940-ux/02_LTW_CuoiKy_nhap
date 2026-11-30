import { useState, useCallback } from 'react';
import { Plus, Upload, Pencil, Trash2, Database, CheckCircle2 } from 'lucide-react';
import { useDebounce } from '../../hooks/useDebounce';
import { useFetch } from '../../hooks/useFetch';
import { fetchSubjectsApi } from '../../services/subjectService';
import {
  fetchQuestionsApi,
  createQuestionApi,
  updateQuestionApi,
  deleteQuestionApi,
  importQuestionsApi,
} from '../../services/questionService';
import { SearchFilterBar } from '../../components/common/SearchFilterBar';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { Badge } from '../../components/common/Badge';
import { AlertBanner } from '../../components/common/AlertBanner';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { QuestionFormModal } from '../../components/instructor/QuestionFormModal';
import { QuestionImportModal } from '../../components/instructor/QuestionImportModal';
import { DIFFICULTY_META } from '../../utils/formatters';

export const QuestionBankPage = () => {
  const [keyword, setKeyword] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [importOpen, setImportOpen] = useState(false);
  const [deletingQuestion, setDeletingQuestion] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [banner, setBanner] = useState({ type: '', message: '' });

  const debouncedKeyword = useDebounce(keyword, 350);

  const { data: subjectData } = useFetch(() => fetchSubjectsApi({ all: 'true' }), []);
  const subjects = subjectData?.items || [];

  const fetchQuestions = useCallback(
    () =>
      fetchQuestionsApi({
        page,
        limit: 8,
        keyword: debouncedKeyword,
        subject: subjectFilter,
        difficulty: difficultyFilter,
        type: typeFilter,
      }),
    [page, debouncedKeyword, subjectFilter, difficultyFilter, typeFilter]
  );

  const { data, loading, error, refetch } = useFetch(fetchQuestions, [
    page,
    debouncedKeyword,
    subjectFilter,
    difficultyFilter,
    typeFilter,
  ]);

  const handleSaveQuestion = async (payload) => {
    if (editingQuestion) {
      await updateQuestionApi(editingQuestion._id, payload);
      setBanner({ type: 'success', message: 'Đã cập nhật câu hỏi thành công!' });
    } else {
      await createQuestionApi(payload);
      setBanner({ type: 'success', message: 'Đã thêm câu hỏi mới vào ngân hàng!' });
    }
    refetch();
  };

  const handleBulkImport = async (payload) => {
    const res = await importQuestionsApi(payload);
    setBanner({
      type: 'success',
      message: `Đã nhập thành công ${res.importedCount} câu hỏi từ file vào ngân hàng!`,
    });
    refetch();
  };

  const handleConfirmDelete = async () => {
    if (!deletingQuestion) return;
    setDeleting(true);
    try {
      await deleteQuestionApi(deletingQuestion._id);
      setDeletingQuestion(null);
      setBanner({ type: 'success', message: 'Đã xóa câu hỏi khỏi ngân hàng' });
      refetch();
    } catch (err) {
      setBanner({ type: 'error', message: err.message || 'Không thể xóa câu hỏi' });
      setDeletingQuestion(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Ngân hàng Câu hỏi
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Quản lý câu hỏi theo môn học, độ khó (Dễ / Trung bình / Khó) và nhập nhanh từ Excel/CSV
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button type="button" onClick={() => setImportOpen(true)} className="btn-secondary">
            <Upload className="w-4 h-4 text-emerald-600" />
            <span>Nhập Excel / CSV</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingQuestion(null);
              setFormOpen(true);
            }}
            className="btn-primary"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm câu hỏi</span>
          </button>
        </div>
      </div>

      <AlertBanner
        type={banner.type}
        message={banner.message}
        onClose={() => setBanner({ type: '', message: '' })}
      />
      <AlertBanner type="error" message={error} />

      <SearchFilterBar
        searchId="qbank-search"
        keyword={keyword}
        onKeywordChange={(val) => {
          setKeyword(val);
          setPage(1);
        }}
        placeholder="Tìm theo nội dung câu hỏi..."
        onReset={() => {
          setKeyword('');
          setSubjectFilter('');
          setDifficultyFilter('');
          setTypeFilter('');
          setPage(1);
        }}
      >
        <label htmlFor="qbank-subject" className="sr-only">
          Môn học
        </label>
        <select
          id="qbank-subject"
          value={subjectFilter}
          onChange={(e) => {
            setSubjectFilter(e.target.value);
            setPage(1);
          }}
          className="input-field sm:w-48"
        >
          <option value="">Tất cả môn học</option>
          {subjects.map((sub) => (
            <option key={sub._id} value={sub._id}>
              {sub.code} - {sub.name}
            </option>
          ))}
        </select>

        <label htmlFor="qbank-diff" className="sr-only">
          Độ khó
        </label>
        <select
          id="qbank-diff"
          value={difficultyFilter}
          onChange={(e) => {
            setDifficultyFilter(e.target.value);
            setPage(1);
          }}
          className="input-field sm:w-40"
        >
          <option value="">Mọi độ khó</option>
          <option value="easy">Dễ</option>
          <option value="medium">Trung bình</option>
          <option value="hard">Khó</option>
        </select>

        <label htmlFor="qbank-type" className="sr-only">
          Loại câu hỏi
        </label>
        <select
          id="qbank-type"
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setPage(1);
          }}
          className="input-field sm:w-44"
        >
          <option value="">Tất cả loại</option>
          <option value="single">Một đáp án</option>
          <option value="multiple">Nhiều đáp án</option>
        </select>
      </SearchFilterBar>

      {loading ? (
        <LoadingState label="Đang tải ngân hàng câu hỏi..." />
      ) : !data?.items?.length ? (
        <EmptyState
          icon={Database}
          title="Chưa có câu hỏi nào khớp bộ lọc"
          description="Bấm Thêm câu hỏi hoặc Nhập Excel / CSV để bổ sung ngân hàng câu hỏi."
        />
      ) : (
        <>
          <div className="space-y-3.5">
            {data.items.map((q) => {
              const diffMeta = DIFFICULTY_META[q.difficulty] || DIFFICULTY_META.medium;
              return (
                <article key={q._id} className="card-surface p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="indigo">{q.subject?.code}</Badge>
                      <Badge variant={diffMeta.variant}>{diffMeta.label}</Badge>
                      <Badge variant={q.type === 'multiple' ? 'violet' : 'slate'}>
                        {q.type === 'multiple' ? 'Nhiều đáp án đúng' : '1 đáp án đúng'}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingQuestion(q);
                          setFormOpen(true);
                        }}
                        className="btn-secondary !py-1.5 !px-2.5 text-xs"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Sửa</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingQuestion(q)}
                        className="btn-secondary !py-1.5 !px-2.5 text-xs text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa</span>
                      </button>
                    </div>
                  </div>

                  <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    {q.content}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt) => (
                      <div
                        key={opt.optionId}
                        className={`px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                          opt.isCorrect
                            ? 'bg-emerald-50/80 border-emerald-300 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200 font-semibold'
                            : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <span>
                          <strong className="font-mono">{opt.optionId}.</strong> {opt.text}
                        </span>
                        {opt.isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>

          <Pagination pagination={data.pagination} onPageChange={setPage} />
        </>
      )}

      <QuestionFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        subjects={subjects}
        initialQuestion={editingQuestion}
        defaultSubjectId={subjectFilter}
        onSave={handleSaveQuestion}
      />

      <QuestionImportModal
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        subjects={subjects}
        defaultSubjectId={subjectFilter}
        onImportConfirm={handleBulkImport}
      />

      <ConfirmModal
        isOpen={Boolean(deletingQuestion)}
        onClose={() => setDeletingQuestion(null)}
        onConfirm={handleConfirmDelete}
        title="Xóa câu hỏi"
        confirmLabel="Xóa câu hỏi"
        loading={deleting}
        message={`Bạn có chắc muốn xóa câu hỏi "${deletingQuestion?.content?.slice(0, 80)}..." khỏi ngân hàng?`}
      />
    </div>
  );
};
