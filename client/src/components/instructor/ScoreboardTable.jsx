import { Link } from 'react-router-dom';
import { Eye, Medal, AlertTriangle } from 'lucide-react';
import { Badge } from '../common/Badge';
import { formatDateTime, formatDurationText } from '../../utils/formatters';

const renderRankBadge = (rank) => {
  if (rank === 1) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
        <Medal className="w-3.5 h-3.5" /> #1
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
        #2
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300">
        #3
      </span>
    );
  }
  return <span className="text-xs font-bold text-slate-500">#{rank}</span>;
};

export const ScoreboardTable = ({
  items = [],
  passScore = 5,
  showInstructorColumns = false,
}) => (
  <div className="card-surface overflow-hidden">
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse text-sm">
        <thead>
          <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <th className="py-3.5 px-4 font-bold">Hạng</th>
            <th className="py-3.5 px-4 font-bold">Thí sinh</th>
            <th className="py-3.5 px-4 font-bold">Điểm số</th>
            <th className="py-3.5 px-4 font-bold">Số câu đúng</th>
            <th className="py-3.5 px-4 font-bold">Thời gian làm</th>
            {showInstructorColumns && <th className="py-3.5 px-4 font-bold">Rời tab</th>}
            <th className="py-3.5 px-4 font-bold">Thời điểm nộp</th>
            {showInstructorColumns && <th className="py-3.5 px-4 font-bold text-right">Chi tiết</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {items.map((row) => {
            const passed = row.score >= passScore;
            return (
              <tr
                key={row.attemptId || row._id}
                className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition"
              >
                <td className="py-3.5 px-4">{renderRankBadge(row.rank)}</td>
                <td className="py-3.5 px-4">
                  <p className="font-bold text-slate-900 dark:text-white">
                    {row.student?.fullName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {row.student?.studentCode ? `${row.student.studentCode} • ` : ''}
                    {row.student?.email}
                  </p>
                </td>
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-extrabold text-indigo-600 dark:text-indigo-400">
                      {row.score}
                    </span>
                    <Badge variant={passed ? 'emerald' : 'rose'}>
                      {passed ? 'Đạt' : 'Chưa đạt'}
                    </Badge>
                  </div>
                </td>
                <td className="py-3.5 px-4 font-semibold text-slate-700 dark:text-slate-300">
                  {row.correctCount}/{row.totalQuestions}
                </td>
                <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                  {formatDurationText(row.durationSeconds)}
                </td>
                {showInstructorColumns && (
                  <td className="py-3.5 px-4">
                    {row.tabSwitchCount > 0 ? (
                      <Badge variant="amber">
                        <AlertTriangle className="w-3 h-3" />
                        {row.tabSwitchCount} lần
                      </Badge>
                    ) : (
                      <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                        0 lần
                      </span>
                    )}
                  </td>
                )}
                <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400">
                  {formatDateTime(row.submittedAt)}
                </td>
                {showInstructorColumns && (
                  <td className="py-3.5 px-4 text-right">
                    <Link
                      to={`/attempts/${row.attemptId || row._id}/result`}
                      className="btn-secondary !py-1.5 !px-2.5 text-xs"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Xem bài</span>
                    </Link>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  </div>
);
