import { useState, useMemo, useCallback } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Clock,
  EyeOff,
  ArrowLeft,
  Trophy,
} from 'lucide-react';
import { useFetch } from '../../hooks/useFetch';
import { fetchAttemptDetailApi } from '../../services/attemptService';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';
import { Badge } from '../../components/common/Badge';
import { StatCard } from '../../components/common/StatCard';
import { AnswerReviewCard } from '../../components/exam/AnswerReviewCard';
import { formatDateTime, formatDurationText } from '../../utils/formatters';

export const AttemptResultPage = () => {
  const { attemptId } = useParams();
  const [filterStatus, setFilterStatus] = useState('all');

  const fetchDetail = useCallback(() => fetchAttemptDetailApi(attemptId), [attemptId]);
  const { data, loading, error } = useFetch(fetchDetail, [attemptId]);

  const result = data?.result;

  const filteredQuestions = useMemo(() => {
    const list = result?.questions || [];
    if (filterStatus === 'correct') return list.filter((q) => q.isCorrect);
    if (filterStatus === 'wrong') return list.filter((q) => !q.isCorrect);
    return list;
  }, [result, filterStatus]);

  if (loading) {
    return <LoadingState label="Đang tải kết quả chấm điểm và đáp án chi tiết..." />;
  }

  if (data?.mode === 'exam_room') {
    return <Navigate to={`/exams/${data.session.exam._id}/room/${attemptId}`} replace />;
  }

  if (error || !result) {
    return <AlertBanner type="error" message={error || 'Không tìm thấy kết quả bài thi'} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <Link to="/exams" className="btn-secondary !py-2">
          <ArrowLeft className="w-4 h-4" />
          <span>Danh sách kỳ thi</span>
        </Link>

        <Link to={`/exams/${result.exam._id}/leaderboard`} className="btn-primary !py-2">
          <Trophy className="w-4 h-4" />
          <span>Xem bảng xếp hạng kỳ thi</span>
        </Link>
      </div>

      {/* Thẻ tổng quan điểm số */}
      <section className="card-surface p-6 sm:p-8 bg-gradient-to-br from-white to-indigo-50/40 dark:from-slate-900 dark:to-indigo-950/20">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="indigo">{result.exam.subject?.code}</Badge>
              <Badge variant={result.passed ? 'emerald' : 'rose'}>
                {result.passed ? 'ĐẠT YÊU CẦU' : 'CHƯA ĐẠT'}
              </Badge>
              {result.autoSubmitted && (
                <Badge variant="amber">Hệ thống tự nộp khi hết giờ</Badge>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              {result.exam.title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Thí sinh: <strong>{result.student?.fullName}</strong> • Lần thi #{result.attemptNumber} • Nộp lúc{' '}
              {formatDateTime(result.submittedAt)}
            </p>
          </div>

          <div className="flex items-center gap-4 px-6 py-4 rounded-2xl bg-indigo-600 text-white shadow-md shrink-0">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-100">
                Điểm số đạt được
              </p>
              <p className="text-4xl font-extrabold leading-none mt-1">
                {result.score} <span className="text-lg font-normal text-indigo-200">/ 10</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={CheckCircle2}
          label="Số câu trả lời đúng"
          value={`${result.correctCount} / ${result.totalQuestions}`}
          subtext={`Độ chính xác ${Math.round((result.correctCount / result.totalQuestions) * 100)}%`}
          color="emerald"
        />
        <StatCard
          icon={Clock}
          label="Thời gian hoàn thành"
          value={formatDurationText(result.durationSeconds)}
          subtext={`Thời lượng đề: ${result.exam.durationMinutes} phút`}
          color="indigo"
        />
        <StatCard
          icon={result.tabSwitchCount > 0 ? EyeOff : Award}
          label="Giám sát rời màn hình"
          value={`${result.tabSwitchCount} lần`}
          subtext={
            result.tabSwitchCount === 0
              ? 'Làm bài nghiêm túc, không chuyển tab'
              : 'Đã ghi nhận cảnh báo rời tab'
          }
          color={result.tabSwitchCount > 0 ? 'amber' : 'violet'}
        />
      </div>

      {/* Bộ lọc xem lại từng câu hỏi & đáp án */}
      <div className="flex items-center justify-between gap-3 flex-wrap pt-2">
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
          Chi tiết Đáp án &amp; Giải thích ({filteredQuestions.length} câu)
        </h2>

        <div className="flex items-center gap-1.5">
          {[
            { key: 'all', label: `Tất cả (${result.totalQuestions})` },
            { key: 'correct', label: `Câu đúng (${result.correctCount})` },
            {
              key: 'wrong',
              label: `Câu sai (${result.totalQuestions - result.correctCount})`,
            },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilterStatus(tab.key)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                filterStatus === tab.key
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {filteredQuestions.map((q) => (
          <AnswerReviewCard key={q._id} question={q} index={q.orderNumber - 1} />
        ))}
      </div>
    </div>
  );
};
