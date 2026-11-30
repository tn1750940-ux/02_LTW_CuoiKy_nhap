import { Link } from 'react-router-dom';
import {
  Clock,
  HelpCircle,
  Calendar,
  Trophy,
  Play,
  RotateCw,
  Shuffle,
  KeyRound,
} from 'lucide-react';
import { Badge } from '../common/Badge';
import { formatDateTime, WINDOW_STATUS_META } from '../../utils/formatters';

export const ExamCard = ({ exam, userRole, onOpenJoinModal, onResumeAttempt }) => {
  const statusInfo = WINDOW_STATUS_META[exam.windowStatus] || WINDOW_STATUS_META.open;
  const isStudent = userRole === 'student';
  const usedAttempts = exam.myUsedAttempts || 0;
  const outOfAttempts = isStudent && usedAttempts >= exam.maxAttempts && !exam.myActiveAttemptId;

  return (
    <article className="card-surface p-5 flex flex-col justify-between gap-4 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <Badge variant="indigo">{exam.subject?.code || 'MÔN HỌC'}</Badge>
          <div className="flex items-center gap-1.5">
            {exam.selectionMode === 'random' && (
              <Badge variant="violet">
                <Shuffle className="w-3 h-3" />
                Đề ngẫu nhiên
              </Badge>
            )}
            <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
          </div>
        </div>

        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug">
            {exam.title}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {exam.subject?.name} • GV: {exam.createdBy?.fullName || 'Hệ thống'}
          </p>
        </div>

        {exam.description && (
          <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
            {exam.description}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/70 px-2.5 py-2 rounded-xl">
            <KeyRound className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <span>
              Mã đề: <strong className="font-mono text-indigo-600 dark:text-indigo-400">{exam.examCode}</strong>
            </span>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/70 px-2.5 py-2 rounded-xl">
            <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>
              Thời gian: <strong>{exam.durationMinutes} phút</strong>
            </span>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/70 px-2.5 py-2 rounded-xl">
            <HelpCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>
              Số câu: <strong>{exam.totalQuestionCount} câu</strong>
            </span>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/70 px-2.5 py-2 rounded-xl">
            <RotateCw className="w-3.5 h-3.5 text-violet-500 shrink-0" />
            <span>
              Lượt thi:{' '}
              <strong>
                {isStudent ? `${usedAttempts}/${exam.maxAttempts}` : `Tối đa ${exam.maxAttempts}`}
              </strong>
            </span>
          </div>
        </div>

        <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-0.5 pt-1 border-t border-slate-100 dark:border-slate-800">
          <p className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>Mở: {formatDateTime(exam.startTime)}</span>
          </p>
          <p className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>Đóng: {formatDateTime(exam.endTime)}</span>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 pt-1">
        <Link
          to={`/exams/${exam._id}/leaderboard`}
          className="btn-secondary !px-3 !py-2 text-xs"
          title="Xem bảng xếp hạng"
        >
          <Trophy className="w-4 h-4 text-amber-500" />
          <span>Xếp hạng ({exam.submissionCount || 0})</span>
        </Link>

        {exam.myActiveAttemptId ? (
          <button
            type="button"
            onClick={() => onResumeAttempt(exam._id, exam.myActiveAttemptId)}
            className="btn-primary flex-1 !py-2 text-xs !bg-emerald-600 hover:!bg-emerald-700"
          >
            <Play className="w-4 h-4" />
            <span>Tiếp tục làm bài</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={exam.windowStatus !== 'open' || outOfAttempts}
            onClick={() => onOpenJoinModal(exam)}
            className="btn-primary flex-1 !py-2 text-xs"
          >
            <Play className="w-4 h-4" />
            <span>
              {outOfAttempts
                ? 'Hết lượt thi'
                : exam.windowStatus === 'open'
                  ? 'Vào thi'
                  : exam.windowStatus === 'upcoming'
                    ? 'Chưa mở'
                    : 'Đã đóng'}
            </span>
          </button>
        )}
      </div>
    </article>
  );
};
