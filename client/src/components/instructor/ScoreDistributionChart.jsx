import { useMemo } from 'react';
import { BarChart3 } from 'lucide-react';

const BAR_COLORS = [
  'from-rose-500 to-rose-400',
  'from-orange-500 to-amber-400',
  'from-amber-500 to-yellow-400',
  'from-sky-500 to-indigo-500',
  'from-indigo-600 to-violet-500',
  'from-emerald-600 to-teal-400',
];

/**
 * Biểu đồ cột Phổ điểm trực quan (dùng `useMemo` tính tỷ lệ chiều cao cột theo đỉnh lớn nhất).
 */
export const ScoreDistributionChart = ({ distribution = [], averageScore = 0 }) => {
  const maxCount = useMemo(
    () => Math.max(1, ...distribution.map((item) => item.count || 0)),
    [distribution]
  );

  return (
    <section className="card-surface p-6 space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Biểu đồ Phổ điểm kỳ thi
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tổng hợp bằng MongoDB Aggregation Pipeline (<code>$bucket</code> &amp; <code>$group</code>)
            </p>
          </div>
        </div>

        <div className="px-3.5 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-xs font-bold text-indigo-700 dark:text-indigo-300">
          Điểm trung bình: <span className="text-base font-extrabold">{averageScore}</span> / 10
        </div>
      </div>

      <div className="grid grid-cols-6 gap-2.5 sm:gap-4 items-end h-56 pt-8 px-2 border-b border-slate-200 dark:border-slate-800">
        {distribution.map((bucket, idx) => {
          const heightPercent = bucket.count > 0 ? Math.max(10, Math.round((bucket.count / maxCount) * 100)) : 3;
          const gradient = BAR_COLORS[idx] || BAR_COLORS[3];

          return (
            <div key={bucket.range} className="h-full flex flex-col items-center justify-end group">
              <div className="text-center mb-1.5">
                <span className="block text-xs font-extrabold text-slate-800 dark:text-slate-100">
                  {bucket.count}
                </span>
                <span className="block text-[10px] text-slate-400">({bucket.percentage}%)</span>
              </div>

              <div
                className={`w-full max-w-14 rounded-t-xl bg-gradient-to-t ${gradient} transition-all duration-500 group-hover:opacity-90 shadow-xs`}
                style={{ height: `${heightPercent}%` }}
                title={`${bucket.range} điểm (${bucket.level}): ${bucket.count} bài (${bucket.percentage}%)`}
              />
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-6 gap-2 text-center">
        {distribution.map((bucket) => (
          <div key={`label-${bucket.range}`}>
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{bucket.range}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{bucket.level}</p>
          </div>
        ))}
      </div>
    </section>
  );
};
