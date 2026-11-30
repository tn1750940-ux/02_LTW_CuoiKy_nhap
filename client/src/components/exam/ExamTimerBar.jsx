import { Clock, Send, CheckCircle2 } from 'lucide-react';
import { formatCountdown } from '../../utils/formatters';

export const ExamTimerBar = ({
  examTitle,
  examCode,
  attemptNumber,
  remainingSeconds,
  answeredCount,
  totalQuestions,
  syncingDraft,
  submitting,
  onClickSubmit,
}) => {
  const isDanger = remainingSeconds <= 60;
  const isWarning = remainingSeconds > 60 && remainingSeconds <= 180;
  const progressPercent =
    totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;

  return (
    <div className="sticky top-16 z-30 card-surface p-4 mb-5 border-indigo-200/80 dark:border-indigo-900/60 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2 py-0.5 rounded-md text-xs font-mono font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              {examCode}
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Lần thi #{attemptNumber}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {syncingDraft ? 'Đang lưu nháp...' : 'Đã lưu nháp tự động'}
            </span>
          </div>
          <h1 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white truncate mt-1">
            {examTitle}
          </h1>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
          <div
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-mono text-lg font-extrabold border transition-colors ${
              isDanger
                ? 'bg-rose-50 text-rose-600 border-rose-300 animate-pulse dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800'
                : isWarning
                  ? 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800'
                  : 'bg-slate-900 text-white border-slate-800 dark:bg-indigo-950 dark:text-indigo-200 dark:border-indigo-800'
            }`}
            title="Đồng hồ đếm ngược theo thời gian thực của Server"
          >
            <Clock className="w-5 h-5" />
            <span>{formatCountdown(remainingSeconds)}</span>
          </div>

          <button
            type="button"
            onClick={onClickSubmit}
            disabled={submitting}
            className="btn-primary !px-5 !py-2.5"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Đang nộp...' : 'Nộp bài'}</span>
          </button>
        </div>
      </div>

      {/* Thanh tiến độ số câu đã hoàn thành */}
      <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-3">
        <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-indigo-600 to-emerald-500 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <span className="text-xs font-bold text-slate-600 dark:text-slate-300 shrink-0">
          Đã làm {answeredCount}/{totalQuestions} câu ({progressPercent}%)
        </span>
      </div>
    </div>
  );
};
