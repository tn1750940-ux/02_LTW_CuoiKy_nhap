import { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  BarChart3,
  Pencil,
  Trash2,
  Copy,
  Check,
  FileSpreadsheet,
  Shuffle,
} from 'lucide-react';
import { useDebounce } from '../../hooks/useDebounce';
import { useFetch } from '../../hooks/useFetch';
import { fetchExamsApi, deleteExamApi } from '../../services/examService';
import { fetchSubjectsApi } from '../../services/subjectService';
import { SearchFilterBar } from '../../components/common/SearchFilterBar';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { Badge } from '../../components/common/Badge';
import { AlertBanner } from '../../components/common/AlertBanner';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { formatDateTime, WINDOW_STATUS_META } from '../../utils/formatters';

export const InstructorExamsPage = () => {
  const [keyword, setKeyword] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [copiedCode, setCopiedCode] = useState('');
  const [deletingExam, setDeletingExam] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [banner, setBanner] = useState({ type: '', message: '' });

  const debouncedKeyword = useDebounce(keyword, 350);

  const { data: subjectData } = useFetch(() => fetchSubjectsApi({ all: 'true' }), []);
  const subjects = subjectData?.items || [];

  const fetchExams = useCallback(
    () =>
      fetchExamsApi({
        page,
        limit: 8,
        manage: 'true',
        keyword: debouncedKeyword,
        subject: subjectFilter,
        status: statusFilter,
      }),
    [page, debouncedKeyword, subjectFilter, statusFilter]
  );

  const { data, loading, error, refetch } = useFetch(fetchExams, [
    page,
    debouncedKeyword,
    subjectFilter,
    statusFilter,
  ]);

  const handleCopyCode = (code) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 1800);
  };

  const handleDeleteExam = async () => {
    if (!deletingExam) return;
    setDeleting(true);
    try {
      await deleteExamApi(deletingExam._id);
      setDeletingExam(null);
      setBanner({ type: 'success', message: 'Đã xóa đề thi thành công!' });
      refetch();
    } catch (err) {
      setBanner({ type: 'error', message: err.message || 'Xóa đề thi thất bại' });
      setDeletingExam(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Quản lý Đề thi &amp; Kỳ thi
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Tạo đề chọn tay hoặc bốc ngẫu nhiên, cấu hình giờ mở/đóng và xem thống kê phổ điểm
          </p>
        </div>

        <Link to="/instructor/exams/new" className="btn-primary">
          <Plus className="w-4 h-4" />
          <span>Tạo đề thi mới</span>
        </Link>
      </div>

      <AlertBanner
        type={banner.type}
        message={banner.message}
        onClose={() => setBanner({ type: '', message: '' })}
      />
      <AlertBanner type="error" message={error} />

      <SearchFilterBar
        searchId="inst-exam-search"
        keyword={keyword}
        onKeywordChange={(val) => {
          setKeyword(val);
          setPage(1);
        }}
        placeholder="Tìm theo tên kỳ thi hoặc mã đề..."
        onReset={() => {
          setKeyword('');
          setSubjectFilter('');
          setStatusFilter('');
          setPage(1);
        }}
      >
        <label htmlFor="inst-exam-sub" className="sr-only">
          Môn học
        </label>
        <select
          id="inst-exam-sub"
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

        <label htmlFor="inst-exam-status" className="sr-only">
          Trạng thái
        </label>
        <select
          id="inst-exam-status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="input-field sm:w-44"
        >
          <option value="">Mọi trạng thái</option>
          <option value="open">Đang mở</option>
          <option value="upcoming">Sắp mở</option>
          <option value="closed">Đã đóng</option>
        </select>
      </SearchFilterBar>

      {loading ? (
        <LoadingState label="Đang tải danh sách đề thi..." />
      ) : !data?.items?.length ? (
        <EmptyState
          icon={FileSpreadsheet}
          title="Chưa có đề thi nào"
          description="Bấm Tạo đề thi mới để thiết lập đề từ ngân hàng câu hỏi."
        />
      ) : (
        <>
          <div className="card-surface overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4 font-bold">Đề thi &amp; Môn học</th>
                    <th className="py-3.5 px-4 font-bold">Mã đề</th>
                    <th className="py-3.5 px-4 font-bold">Cấu hình</th>
                    <th className="py-3.5 px-4 font-bold">Khung giờ mở/đóng</th>
                    <th className="py-3.5 px-4 font-bold">Bài nộp / ĐTB</th>
                    <th className="py-3.5 px-4 font-bold text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {data.items.map((exam) => {
                    const statusInfo =
                      WINDOW_STATUS_META[exam.windowStatus] || WINDOW_STATUS_META.open;
                    return (
                      <tr
                        key={exam._id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition"
                      >
                        <td className="py-3.5 px-4 max-w-xs">
                          <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                            <Badge variant="indigo">{exam.subject?.code}</Badge>
                            <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                          </div>
                          <p className="font-bold text-slate-900 dark:text-white line-clamp-2">
                            {exam.title}
                          </p>
                        </td>

                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => handleCopyCode(exam.examCode)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 transition"
                            title="Sao chép mã đề"
                          >
                            <span>{exam.examCode}</span>
                            {copiedCode === exam.examCode ? (
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-slate-400" />
                            )}
                          </button>
                        </td>

                        <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                          <p>
                            <strong>{exam.totalQuestionCount} câu</strong> • {exam.durationMinutes} phút
                          </p>
                          <p className="flex items-center gap-1 text-slate-500">
                            {exam.selectionMode === 'random' ? (
                              <>
                                <Shuffle className="w-3 h-3 text-violet-500" />
                                <span>Bốc ngẫu nhiên</span>
                              </>
                            ) : (
                              <span>Chọn tay cố định</span>
                            )}
                            <span>• Tối đa {exam.maxAttempts} lần</span>
                          </p>
                        </td>

                        <td className="py-3.5 px-4 text-xs text-slate-500 space-y-0.5">
                          <p>Mở: {formatDateTime(exam.startTime)}</p>
                          <p>Đóng: {formatDateTime(exam.endTime)}</p>
                        </td>

                        <td className="py-3.5 px-4">
                          <p className="font-bold text-slate-800 dark:text-slate-200">
                            {exam.submissionCount || 0} lượt
                          </p>
                          {exam.averageScore !== null && (
                            <p className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold">
                              ĐTB: {exam.averageScore}
                            </p>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              to={`/instructor/exams/${exam._id}/analytics`}
                              className="btn-primary !py-1.5 !px-3 text-xs"
                              title="Xem bảng điểm & phổ điểm"
                            >
                              <BarChart3 className="w-3.5 h-3.5" />
                              <span>Thống kê</span>
                            </Link>
                            <Link
                              to={`/instructor/exams/${exam._id}/edit`}
                              className="btn-secondary !py-1.5 !px-2.5 text-xs"
                              title="Sửa đề thi"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => setDeletingExam(exam)}
                              className="btn-secondary !py-1.5 !px-2.5 text-xs text-rose-600"
                              title="Xóa đề thi"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination pagination={data.pagination} onPageChange={setPage} />
        </>
      )}

      <ConfirmModal
        isOpen={Boolean(deletingExam)}
        onClose={() => setDeletingExam(null)}
        onConfirm={handleDeleteExam}
        title="Xóa đề thi"
        confirmLabel="Xóa vĩnh viễn"
        loading={deleting}
        message={`Xóa đề thi "${deletingExam?.title}" sẽ xóa luôn toàn bộ lịch sử bài nộp của đề này. Bạn có chắc chắn không?`}
      />
    </div>
  );
};
