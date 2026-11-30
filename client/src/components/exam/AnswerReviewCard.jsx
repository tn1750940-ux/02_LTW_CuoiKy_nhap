import { CheckCircle2, XCircle, Lightbulb } from 'lucide-react';
import { Badge } from '../common/Badge';
import { DIFFICULTY_META } from '../../utils/formatters';

export const AnswerReviewCard = ({ question, index }) => {
  const diffMeta = DIFFICULTY_META[question.difficulty] || DIFFICULTY_META.medium;
  const selectedSet = new Set(question.selectedOptionIds || []);
  const unanswered = selectedSet.size === 0;

  return (
    <article className="card-surface p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
            Câu {index + 1}
          </span>
          <Badge variant={diffMeta.variant}>{diffMeta.label}</Badge>
          {question.type === 'multiple' && <Badge variant="violet">Nhiều đáp án</Badge>}
        </div>

        {question.isCorrect ? (
          <Badge variant="emerald">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Trả lời đúng
          </Badge>
        ) : (
          <Badge variant="rose">
            <XCircle className="w-3.5 h-3.5" />
            {unanswered ? 'Bỏ trống' : 'Trả lời sai'}
          </Badge>
        )}
      </div>

      <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-relaxed">
        {question.content}
      </h3>

      <div className="space-y-2">
        {question.options.map((opt, idx) => {
          const isPicked = selectedSet.has(opt.optionId);
          const isRight = Boolean(opt.isCorrect);
          const letter = String.fromCharCode(65 + idx);

          let rowClass =
            'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900 text-slate-700 dark:text-slate-300';
          if (isRight) {
            rowClass =
              'border-emerald-400 bg-emerald-50/80 dark:bg-emerald-950/40 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200';
          } else if (isPicked && !isRight) {
            rowClass =
              'border-rose-400 bg-rose-50/80 dark:bg-rose-950/40 dark:border-rose-700 text-rose-900 dark:text-rose-200';
          }

          return (
            <div
              key={opt.optionId}
              className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 text-sm ${rowClass}`}
            >
              <div className="flex items-start gap-2.5">
                <span className="font-mono font-bold">{letter}.</span>
                <span className="font-medium">{opt.text}</span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 text-xs font-bold">
                {isPicked && (
                  <span className="px-2 py-0.5 rounded bg-white/80 dark:bg-slate-800 border border-current/20">
                    Bạn chọn
                  </span>
                )}
                {isRight && <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
                {isPicked && !isRight && <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />}
              </div>
            </div>
          );
        })}
      </div>

      {question.explanation && (
        <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-900/60 flex items-start gap-2.5 text-xs sm:text-sm text-indigo-900 dark:text-indigo-200">
          <Lightbulb className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Giải thích đáp án: </span>
            <span>{question.explanation}</span>
          </div>
        </div>
      )}
    </article>
  );
};
