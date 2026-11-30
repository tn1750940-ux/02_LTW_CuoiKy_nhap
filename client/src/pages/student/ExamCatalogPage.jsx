import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Play, Sparkles, BookOpenCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDebounce } from '../../hooks/useDebounce';
import { useFetch } from '../../hooks/useFetch';
import { fetchExamsApi } from '../../services/examService';
import { fetchSubjectsApi } from '../../services/subjectService';
import { startExamAttemptApi } from '../../services/attemptService';
import { SearchFilterBar } from '../../components/common/SearchFilterBar';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { AlertBanner } from '../../components/common/AlertBanner';
import { ExamCard } from '../../components/exam/ExamCard';
import { JoinExamModal } from '../../components/exam/JoinExamModal';

export const ExamCatalogPage = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [keyword, setKeyword] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [statusFilter, setStatusFilter] = useState('open');
  const [page, setPage] = useState(1);

  const [quickCode, setQuickCode] = useState('');
  const [quickError, setQuickError] = useState('');
  const [startingExam, setStartingExam] = useState(false);
  const [selectedExamForModal, setSelectedExamForModal] = useState(null);
  const [joinModalOpen, setJoinModalOpen] = useState(false);

  const debouncedKeyword = useDebounce(keyword, 350);

  const { data: subjectData } = useFetch(() => fetchSubjectsApi({ all: 'true' }), []);
  const subjects = subjectData?.items || [];

  const fetchExamsCallback = useCallback(
    () =>
      fetchExamsApi({
        page,
        limit: 6,
        keyword: debouncedKeyword,
        subject: subjectId,
        status: statusFilter,
      }),
    [page, debouncedKeyword, subjectId, statusFilter]
  );

  const { data: examData, loading, error } = useFetch(fetchExamsCallback, [
    page,
    debouncedKeyword,
    subjectId,
    statusFilter,
  ]);

  const ensureStudentLoggedIn = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return false;
    }
    if (user.role !== 'student') {
      setQuickError(
        'Tài khoản Giảng viên / Admin dùng để ra đề và chấm thống kê. Hãy đăng nhập tài khoản Thí sinh để vào làm bài!'
      );
      return false;
    }
    return true;
  };

  const handleStartByExamCode = async (codeToJoin) => {
    if (!ensureStudentLoggedIn()) return;

    setStartingExam(true);
    setQuickError('');
    try {
      const result = await startExamAttemptApi(codeToJoin);
      const session = result.session;
      setJoinModalOpen(false);
      navigate(`/exams/${session.exam._id}/room/${session.attemptId}`);
    } finally {
      setStartingExam(false);
    }
  };

  const handleQuickFormSubmit = async (e) => {
    e.preventDefault();
    const cleaned = quickCode.trim().toUpperCase();
    if (!cleaned) {
      setQuickError('Vui lòng nhập mã đề thi (ví dụ: WEB2026)');
      return;
    }
    try {
      await handleStartByExamCode(cleaned);
    } catch (err) {
      setQuickError(err.message || 'Không thể vào thi với mã đề này');
    }
  };

  const handleOpenJoinModal = (exam) => {
    if (!ensureStudentLoggedIn()) return;
    setSelectedExamForModal(exam);
    setJoinModalOpen(true);
  };

  const handleResumeAttempt = (examId, attemptId) => {
    navigate(`/exams/${examId}/room/${attemptId}`);
  };

  const handleResetFilters = () => {
    setKeyword('');
    setSubjectId('');
    setStatusFilter('open');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Khung Hero nhập nhanh Mã đề thi */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 text-white p-6 sm:p-8 shadow-lg">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/15 backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Hệ thống Thi Trắc Nghiệm Chuẩn Thời Gian Thực
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Danh sách Kỳ thi &amp; Phòng thi Trực tuyến
            </h1>
            <p className="text-sm text-indigo-100 leading-relaxed">
              Nhập trực tiếp mã đề do giảng viên cung cấp hoặc chọn kỳ thi đang mở bên dưới để bắt đầu làm bài.
            </p>
          </div>

          <form
            onSubmit={handleQuickFormSubmit}
            className="w-full lg:w-96 bg-white/10 backdrop-blur-md border border-white/20 p-4 rounded-2xl space-y-3"
          >
            <label htmlFor="quick-exam-code" className="block text-xs font-bold uppercase tracking-wider text-indigo-100">
              Vào thi nhanh bằng Mã đề
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="quick-exam-code"
                  type="text"
                  value={quickCode}
                  onChange={(e) => setQuickCode(e.target.value.toUpperCase())}
                  placeholder="VD: WEB2026"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl text-sm font-mono font-bold uppercase bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-300"
                />
              </div>
              <button
                type="submit"
                disabled={startingExam}
                className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm inline-flex items-center gap-1.5 transition shrink-0"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{startingExam ? 'Đang mở...' : 'Vào thi'}</span>
              </button>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-indigo-100">
              <span>Mã đề mẫu:</span>
              {['WEB2026', 'JSREACT01', 'MONGO99'].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setQuickCode(sample)}
                  className="px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 font-mono font-bold transition"
                >
                  {sample}
                </button>
              ))}
            </div>
          </form>
        </div>
      </section>

      <AlertBanner type="error" message={quickError} onClose={() => setQuickError('')} />
      <AlertBanner type="error" message={error} />

      {/* Thanh tìm kiếm debounce & lọc kỳ thi */}
      <SearchFilterBar
        searchId="catalog-search"
        keyword={keyword}
        onKeywordChange={(val) => {
          setKeyword(val);
          setPage(1);
        }}
        placeholder="Tìm kỳ thi theo tên hoặc mã đề..."
        onReset={handleResetFilters}
      >
        <label htmlFor="catalog-subject-filter" className="sr-only">
          Lọc môn học
        </label>
        <select
          id="catalog-subject-filter"
          value={subjectId}
          onChange={(e) => {
            setSubjectId(e.target.value);
            setPage(1);
          }}
          className="input-field sm:w-52"
        >
          <option value="">Tất cả môn học</option>
          {subjects.map((sub) => (
            <option key={sub._id} value={sub._id}>
              {sub.code} - {sub.name}
            </option>
          ))}
        </select>

        <label htmlFor="catalog-status-filter" className="sr-only">
          Trạng thái mở đề
        </label>
        <select
          id="catalog-status-filter"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="input-field sm:w-44"
        >
          <option value="open">Đang mở thi</option>
          <option value="">Tất cả trạng thái</option>
          <option value="upcoming">Sắp mở</option>
          <option value="closed">Đã đóng</option>
        </select>
      </SearchFilterBar>

      {loading ? (
        <LoadingState label="Đang tải danh sách kỳ thi..." />
      ) : !examData?.items?.length ? (
        <EmptyState
          icon={BookOpenCheck}
          title="Không có kỳ thi nào phù hợp"
          description="Thử chuyển bộ lọc trạng thái sang Tất cả trạng thái hoặc đặt lại từ khóa tìm kiếm."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {examData.items.map((exam) => (
              <ExamCard
                key={exam._id}
                exam={exam}
                userRole={user?.role}
                onOpenJoinModal={handleOpenJoinModal}
                onResumeAttempt={handleResumeAttempt}
              />
            ))}
          </div>

          <Pagination pagination={examData.pagination} onPageChange={setPage} />
        </>
      )}

      <JoinExamModal
        isOpen={joinModalOpen}
        onClose={() => setJoinModalOpen(false)}
        preselectedExam={selectedExamForModal}
        onConfirmJoin={handleStartByExamCode}
        loading={startingExam}
      />
    </div>
  );
};
