import { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { History, Eye, Play } from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { fetchMyAttemptsApi } from '../../services/attemptService';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { Badge } from '../../components/common/Badge';
import { AlertBanner } from '../../components/common/AlertBanner';
import { formatDateTime, formatDurationText } from '../../utils/formatters';

export const AttemptHistoryPage = () => {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');

  const fetchHistory = useCallback(
    () => fetchMyAttemptsApi({ page, limit: 8, status: statusFilter }),
    [page, statusFilter]
  );

  const { data, loading, error } = useFetch(fetchHistory, [page, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Lịch sử các lần thi của tôi
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Theo dõi toàn bộ điểm số, thời gian làm bài và xem lại đáp án chi tiết
          </p>
        </div>

        <div>
          <label htmlFor="history-status-filter" className="sr-only">
            Lọc trạng thái bài thi
          </label>
          <select
            id="history-status-filter"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="input-field sm:w-48"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="submitted">Đã nộp bài</option>
            <option value="in_progress">Đang làm dở</option>
          </select>
        </div>
      </div>

      <AlertBanner type="error" message={error} />

      {loading ? (
        <LoadingState label="Đang tải lịch sử các lần thi..." />
      ) : !data?.items?.length ? (
        <EmptyState
          icon={History}
          title="Chưa có lịch sử làm bài"
          description="Bạn chưa tham gia kỳ thi nào. Hãy chọn một kỳ thi đang mở để bắt đầu!"
          action={
            <Link to="/exams" className="btn-primary">
              Khám phá kỳ thi đang mở
            </Link>
          }
        />
      ) : (
        <>
          <div className="card-surface overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4 font-bold">Kỳ thi</th>
                    <th className="py-3.5 px-4 font-bold">Lần thi</th>
                    <th className="py-3.5 px-4 font-bold">Trạng thái</th>
                    <th className="py-3.5 px-4 font-bold">Điểm số</th>
                    <th className="py-3.5 px-4 font-bold">Thời gian</th>
                    <th className="py-3.5 px-4 font-bold">Ngày thực hiện</th>
                    <th className="py-3.5 px-4 font-bold text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {data.items.map((att) => (
                    <tr
                      key={att._id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition"
                    >
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-slate-900 dark:text-white">
                          {att.exam?.title || 'Đề thi đã xóa'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {att.exam?.subject?.code} • Mã đề:{' '}
                          <span className="font-mono font-semibold">{att.exam?.examCode}</span>
                        </p>
                      </td>
                      <td className="py-3.5 px-4 font-semibold">Lần #{att.attemptNumber}</td>
                      <td className="py-3.5 px-4">
                        {att.status === 'submitted' ? (
                          <Badge variant={att.passed ? 'emerald' : 'rose'}>
                            {att.passed ? 'Đã nộp • Đạt' : 'Đã nộp • Chưa đạt'}
                          </Badge>
                        ) : (
                          <Badge variant="amber">Đang làm bài</Badge>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        {att.status === 'submitted' ? (
                          <span className="text-base font-extrabold text-indigo-600 dark:text-indigo-400">
                            {att.score}{' '}
                            <span className="text-xs font-normal text-slate-500">
                              ({att.correctCount}/{att.totalQuestions})
                            </span>
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">Chưa chấm</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                        {att.status === 'submitted'
                          ? formatDurationText(att.durationSeconds)
                          : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500">
                        {formatDateTime(att.submittedAt || att.startedAt)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {att.status === 'in_progress' && !att.isExpired ? (
                          <Link
                            to={`/exams/${att.exam?._id}/room/${att._id}`}
                            className="btn-primary !py-1.5 !px-3 text-xs !bg-emerald-600"
                          >
                            <Play className="w-3.5 h-3.5" />
                            <span>Làm tiếp</span>
                          </Link>
                        ) : (
                          <Link
                            to={`/attempts/${att._id}/result`}
                            className="btn-secondary !py-1.5 !px-3 text-xs"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Xem đáp án</span>
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination pagination={data.pagination} onPageChange={setPage} />
        </>
      )}
    </div>
  );
};
