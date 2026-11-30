import { useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Users,
  TrendingUp,
  Award,
  CheckCircle2,
  Pencil,
} from 'lucide-react';
import { useDebounce } from '../../hooks/useDebounce';
import { useFetch } from '../../hooks/useFetch';
import { fetchExamAnalyticsApi } from '../../services/examService';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { StatCard } from '../../components/common/StatCard';
import { SearchFilterBar } from '../../components/common/SearchFilterBar';
import { Pagination } from '../../components/common/Pagination';
import { AlertBanner } from '../../components/common/AlertBanner';
import { Badge } from '../../components/common/Badge';
import { ScoreDistributionChart } from '../../components/instructor/ScoreDistributionChart';
import { ScoreboardTable } from '../../components/instructor/ScoreboardTable';

export const ExamAnalyticsPage = () => {
  const { examId } = useParams();

  const [keyword, setKeyword] = useState('');
  const [sortBy, setSortBy] = useState('score');
  const [bestOnly, setBestOnly] = useState('false');
  const [page, setPage] = useState(1);

  const debouncedKeyword = useDebounce(keyword, 350);

  const fetchAnalytics = useCallback(
    () =>
      fetchExamAnalyticsApi(examId, {
        page,
        limit: 10,
        sortBy,
        sortOrder: sortBy === 'durationSeconds' ? 'asc' : 'desc',
        bestOnly,
        keyword: debouncedKeyword,
      }),
    [examId, page, sortBy, bestOnly, debouncedKeyword]
  );

  const { data, loading, error } = useFetch(fetchAnalytics, [
    examId,
    page,
    sortBy,
    bestOnly,
    debouncedKeyword,
  ]);

  if (loading && !data) {
    return <LoadingState label="Đang tổng hợp phổ điểm bằng MongoDB Aggregation Pipeline..." />;
  }

  if (error || !data) {
    return <AlertBanner type="error" message={error || 'Không thể tải dữ liệu thống kê'} />;
  }

  const { exam, summary, scoreDistribution, scoreboard } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link to="/instructor/exams" className="btn-secondary !py-1.5 !px-3 text-xs mb-3">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại Quản lý đề thi</span>
          </Link>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="indigo">{exam.subject?.code}</Badge>
            <span className="text-xs font-mono font-bold text-slate-500">
              Mã đề: {exam.examCode}
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Thống kê Bảng điểm &amp; Phổ điểm: {exam.title}
          </h1>
        </div>

        <Link to={`/instructor/exams/${exam._id}/edit`} className="btn-secondary shrink-0">
          <Pencil className="w-4 h-4" />
          <span>Chỉnh sửa đề</span>
        </Link>
      </div>

      {/* 4 Chỉ số thống kê tổng hợp từ Aggregation Pipeline */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={TrendingUp}
          label="Điểm trung bình"
          value={`${summary.averageScore} / 10`}
          subtext={`Thấp nhất: ${summary.lowestScore} • Cao nhất: ${summary.highestScore}`}
          color="indigo"
        />
        <StatCard
          icon={CheckCircle2}
          label="Tỷ lệ đạt yêu cầu"
          value={`${summary.passRate}%`}
          subtext={`${summary.passedCount}/${summary.totalAttempts} lượt đạt (>= ${exam.passScore}đ)`}
          color="emerald"
        />
        <StatCard
          icon={Users}
          label="Tổng lượt nộp bài"
          value={summary.totalAttempts}
          subtext={`${summary.uniqueStudents} thí sinh tham gia`}
          color="violet"
        />
        <StatCard
          icon={Award}
          label="Cảnh báo rời tab"
          value={`${summary.flaggedTabAttempts} bài`}
          subtext="Số lượt thi có ghi nhận rời màn hình"
          color="amber"
        />
      </div>

      {/* Biểu đồ cột phổ điểm */}
      <ScoreDistributionChart
        distribution={scoreDistribution}
        averageScore={summary.averageScore}
      />

      {/* Bảng điểm chi tiết có sắp xếp & phân trang tại Server */}
      <div className="space-y-4">
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
          Bảng điểm chi tiết của thí sinh
        </h2>

        <SearchFilterBar
          searchId="analytics-student-search"
          keyword={keyword}
          onKeywordChange={(val) => {
            setKeyword(val);
            setPage(1);
          }}
          placeholder="Tìm theo tên, email hoặc mã sinh viên..."
          onReset={() => {
            setKeyword('');
            setSortBy('score');
            setBestOnly('false');
            setPage(1);
          }}
        >
          <label htmlFor="analytics-mode" className="sr-only">
            Chế độ hiển thị
          </label>
          <select
            id="analytics-mode"
            value={bestOnly}
            onChange={(e) => {
              setBestOnly(e.target.value);
              setPage(1);
            }}
            className="input-field sm:w-52"
          >
            <option value="false">Tất cả các lượt nộp bài</option>
            <option value="true">Chỉ lấy điểm cao nhất / SV</option>
          </select>

          <label htmlFor="analytics-sort" className="sr-only">
            Sắp xếp theo
          </label>
          <select
            id="analytics-sort"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
            className="input-field sm:w-52"
          >
            <option value="score">Sắp xếp: Điểm cao → thấp</option>
            <option value="durationSeconds">Sắp xếp: Làm nhanh nhất</option>
            <option value="submittedAt">Sắp xếp: Nộp mới nhất</option>
            <option value="tabSwitchCount">Sắp xếp: Rời tab nhiều nhất</option>
          </select>
        </SearchFilterBar>

        {!scoreboard?.items?.length ? (
          <EmptyState
            icon={Users}
            title="Chưa có bài nộp nào"
            description="Khi thí sinh hoàn thành và nộp bài, bảng điểm sẽ hiển thị tại đây."
          />
        ) : (
          <>
            <ScoreboardTable
              items={scoreboard.items}
              passScore={exam.passScore ?? 5}
              showInstructorColumns
            />
            <Pagination pagination={scoreboard.pagination} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
};
