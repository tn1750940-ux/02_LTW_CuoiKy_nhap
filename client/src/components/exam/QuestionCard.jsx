import { Flag, ChevronLeft, ChevronRight, CheckSquare, CircleDot } from 'lucide-react';
import { Badge } from '../common/Badge';
import { DIFFICULTY_META } from '../../utils/formatters';

export const QuestionCard = ({
  question,
  questionIndex,
  totalQuestions,
  selectedOptionIds = [],
  isFlagged = false,
  onSelectOption,
  onToggleFlag,
  onPrev,
  onNext,
}) => {
  if (!question) return null;

  const isMultiple = question.type === 'multiple';
  const diffMeta = DIFFICULTY_META[question.difficulty] || DIFFICULTY_META.medium;

  return (
    <section className="card-surface p-6 sm:p-7 space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-3 py-1 rounded-xl text-xs font-extrabold bg-indigo-600 text-white">
            Câu {questionIndex + 1} / {totalQuestions}
          </span>
          <Badge variant={diffMeta.variant}>Mức {diffMeta.label}</Badge>
          <Badge variant={isMultiple ? 'violet' : 'slate'}>
            {isMultiple ? (
              <>
                <CheckSquare className="w-3 h-3" />
                Chọn nhiều đáp án
              </>
            ) : (
              <>
                <CircleDot className="w-3 h-3" />
                Chọn 1 đáp án đúng
              </>
            )}
          </Badge>
        </div>

        <button
          type="button"
          onClick={() => onToggleFlag(question._id)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
            isFlagged
              ? 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
          }`}
        >
          <Flag className={`w-3.5 h-3.5 ${isFlagged ? 'fill-current text-amber-500' : ''}`} />
          <span>{isFlagged ? 'Đã đánh dấu xem lại' : 'Đánh dấu xem lại'}</span>
        </button>
      </div>

      <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-relaxed">
        {question.content}
      </h2>

      <div className="space-y-3">
        {question.options.map((opt, idx) => {
          const isChecked = selectedOptionIds.includes(opt.optionId);
          const displayLabel = String.fromCharCode(65 + idx);

          return (
            <button
              key={opt.optionId}
              type="button"
              onClick={() => onSelectOption(question._id, opt.optionId, question.type)}
              className={`w-full text-left p-4 rounded-xl border-2 transition-all flex items-start gap-3.5 ${
                isChecked
                  ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/50 dark:border-indigo-500 shadow-xs'
                  : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900'
              }`}
            >
              <span
                className={`w-7 h-7 rounded-lg text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 transition ${
                  isChecked
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {displayLabel}
              </span>
              <span className="text-sm sm:text-base font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
                {opt.text}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
        <button
          type="button"
          onClick={onPrev}
          disabled={questionIndex === 0}
          className="btn-secondary"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Câu trước</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          disabled={questionIndex >= totalQuestions - 1}
          className="btn-primary"
        >
          <span>Câu tiếp theo</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
};
