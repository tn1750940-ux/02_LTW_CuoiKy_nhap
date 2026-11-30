import { useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Trophy, ArrowLeft } from 'lucide-react';
import { useDebounce } from '../../hooks/useDebounce';
import { useFetch } from '../../hooks/useFetch';
import { fetchExamLeaderboardApi } from '../../services/examService';
import { SearchFilterBar } from '../../components/common/SearchFilterBar';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { AlertBanner } from '../../components/common/AlertBanner';
import { Badge } from '../../components/common/Badge';
import { ScoreboardTable } from '../../components/instructor/ScoreboardTable';

export const LeaderboardPage = () => {
  const { examId } = useParams();
  const [keyword, setKeyword] = useState('');
  const [sortBy, setSortBy] = useState('score');
  const [page, setPage] = useState(1);

  const debouncedKeyword = useDebounce(keyword, 350);

  const fetchBoard = useCallback(
    () =>
      fetchExamLeaderboardApi(examId, {
        page,
        limit: 10,
        sortBy,
        sortOrder: sortBy === 'durationSeconds' ? 'asc' : 'desc',
        keyword: debouncedKeyword,
      }),
    [examId, page, sortBy, debouncedKeyword]
  );

  const { data, loading, error } = useFetch(fetchBoard, [examId, page, sortBy, debouncedKeyword]);

  return (
    <div className="space-y-6">
      <div>
        <Link to="/exams" className="btn-secondary !py-1.5 !px-3 text-xs mb-3">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Quay lại Danh sách kỳ thi</span>
        </Link>

        {data?.exam && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="indigo">{data.exam.subject?.code}</Badge>
                <span className="text-xs font-mono font-bold text-slate-500">
                  Mã đề: {data.exam.examCode}
                </span>
              </div>
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Trophy className="w-6 h-6 text-amber-500 shrink-0" />
                <span>Bảng xếp hạng: {data.exam.title}</span>
              </h1>
            </div>
          </div>
        )}
      </div>

      <AlertBanner type="error" message={error} />

      <SearchFilterBar
        searchId="leaderboard-search"
        keyword={keyword}
        onKeywordChange={(val) => {
          setKeyword(val);
          setPage(1);
        }}
        placeholder="Tìm thí sinh theo họ tên hoặc mã sinh viên..."
        onReset={() => {
          setKeyword('');
          setSortBy('score');
          setPage(1);
        }}
      >
        <label htmlFor="leaderboard-sort" className="sr-only">
          Sắp xếp theo
        </label>
        <select
          id="leaderboard-sort"
          value={sortBy}
          onChange={(e) => {
            setSortBy(e.target.value);
            setPage(1);
          }}
          className="input-field sm:w-56"
        >
          <option value="score">Điểm cao nhất trước</option>
          <option value="durationSeconds">Làm bài nhanh nhất trước</option>
          <option value="submittedAt">Nộp gần đây nhất</option>
        </select>
      </SearchFilterBar>

      {loading ? (
        <LoadingState label="Đang tải bảng xếp hạng..." />
      ) : !data?.items?.length ? (
        <EmptyState
          icon={Trophy}
          title="Chưa có thí sinh nào trên bảng xếp hạng"
          description="Hãy là người đầu tiên hoàn thành kỳ thi này để dẫn đầu bảng vàng!"
        />
      ) : (
        <>
          <ScoreboardTable
            items={data.items}
            passScore={data.exam?.passScore ?? 5}
            showInstructorColumns={false}
          />
          <Pagination pagination={data.pagination} onPageChange={setPage} />
        </>
      )}
    </div>
  );
};
