import { Flag } from 'lucide-react';

/**
 * Bảng điều hướng câu hỏi (Question Palette):
 * Thể hiện rõ 3 trạng thái: Đã làm (xanh), Chưa làm (xám), Đánh dấu xem lại (vàng cam).
 */
export const QuestionPalette = ({
  questions,
  currentIndex,
  answersMap,
  flaggedMap,
  onSelectQuestion,
  stats,
}) => (
  <aside className="card-surface p-5 space-y-4">
    <div>
      <h2 className="text-sm font-bold text-slate-900 dark:text-white">
        Bảng điều hướng câu hỏi
      </h2>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
        Bấm vào số thứ tự câu để chuyển nhanh
      </p>
    </div>

    <div className="grid grid-cols-5 gap-2">
      {questions.map((question, idx) => {
        const selected = answersMap[question._id] || [];
        const isAnswered = selected.length > 0;
        const isFlagged = Boolean(flaggedMap[question._id]);
        const isCurrent = idx === currentIndex;

        let buttonColor =
          'bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400';

        if (isAnswered) {
          buttonColor =
            'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700';
        }
        if (isFlagged && !isAnswered) {
          buttonColor =
            'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-400';
        }

        return (
          <button
            key={question._id}
            type="button"
            onClick={() => onSelectQuestion(idx)}
            className={`relative h-10 rounded-xl text-xs font-bold border transition-all flex items-center justify-center ${buttonColor} ${
              isCurrent ? 'ring-2 ring-indigo-600 ring-offset-2 dark:ring-offset-slate-900 scale-105' : ''
            }`}
          >
            <span>{idx + 1}</span>
            {isFlagged && (
              <span
                className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-amber-500 text-white flex items-center justify-center shadow"
                title="Đánh dấu xem lại"
              >
                <Flag className="w-2 h-2 fill-current" />
              </span>
            )}
          </button>
        );
      })}
    </div>

    {/* Chú giải trạng thái trực quan */}
    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-2 text-[11px] font-medium text-slate-600 dark:text-slate-400">
      <div className="flex items-center gap-1.5">
        <span className="w-3 h-3 rounded bg-emerald-600 inline-block shrink-0" />
        <span>Đã làm ({stats.answered})</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-3 h-3 rounded border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 inline-block shrink-0" />
        <span>Chưa làm ({stats.unanswered})</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-3 h-3 rounded bg-amber-500 inline-block shrink-0" />
        <span>Xem lại ({stats.flagged})</span>
      </div>
    </div>
  </aside>
);
