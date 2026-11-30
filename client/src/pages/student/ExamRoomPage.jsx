import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import {
  hydrateExamSession,
  selectSingleAnswer,
  toggleMultipleAnswer,
  toggleQuestionFlag,
  setCurrentQuestionIndex,
  incrementTabSwitch,
  clearExamSession,
  buildAnswersPayloadFromState,
} from '../../store/examSessionSlice';
import {
  fetchAttemptDetailApi,
  saveAttemptDraftApi,
  submitExamAttemptApi,
} from '../../services/attemptService';
import { useCountdown } from '../../hooks/useCountdown';
import { useTabVisibility } from '../../hooks/useTabVisibility';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { ExamTimerBar } from '../../components/exam/ExamTimerBar';
import { QuestionPalette } from '../../components/exam/QuestionPalette';
import { QuestionCard } from '../../components/exam/QuestionCard';
import { TabWarningBanner } from '../../components/exam/TabWarningBanner';

export const ExamRoomPage = () => {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const examSession = useSelector((state) => state.examSession);
  const latestSessionRef = useRef(examSession);
  latestSessionRef.current = examSession;

  const [loadingRoom, setLoadingRoom] = useState(true);
  const [roomError, setRoomError] = useState('');
  const [syncingDraft, setSyncingDraft] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const submittingGuardRef = useRef(false);

  // 1. Tải thông tin phiên làm bài từ Server (F5 giữ nguyên giờ Server & hợp nhất nháp localStorage)
  useEffect(() => {
    let active = true;
    setLoadingRoom(true);
    setRoomError('');

    (async () => {
      try {
        const data = await fetchAttemptDetailApi(attemptId);
        if (!active) return;

        if (data.mode === 'result') {
          navigate(`/attempts/${attemptId}/result`, { replace: true });
          return;
        }

        dispatch(hydrateExamSession(data.session));
      } catch (err) {
        if (active) {
          setRoomError(err.message || 'Không thể tải dữ liệu phòng thi');
        }
      } finally {
        if (active) {
          setLoadingRoom(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [attemptId, dispatch, navigate]);

  // 2. Tính toán thống kê tiến độ làm bài bằng useMemo
  const paletteStats = useMemo(() => {
    const total = examSession.questions.length;
    let answered = 0;
    let flagged = 0;

    examSession.questions.forEach((q) => {
      if ((examSession.answersMap[q._id] || []).length > 0) {
        answered += 1;
      }
      if (examSession.flaggedMap[q._id]) {
        flagged += 1;
      }
    });

    return {
      total,
      answered,
      unanswered: Math.max(0, total - answered),
      flagged,
    };
  }, [examSession.questions, examSession.answersMap, examSession.flaggedMap]);

  // 3. Hàm nộp bài thi lên Server (dùng chung cho nộp chủ động & hết giờ tự nộp bài)
  const executeSubmitAttempt = useCallback(
    async (isAutoSubmit = false) => {
      if (submittingGuardRef.current) return;
      submittingGuardRef.current = true;
      setSubmitting(true);
      setConfirmOpen(false);

      const snapshot = latestSessionRef.current;
      const answersPayload = buildAnswersPayloadFromState(snapshot);

      try {
        await submitExamAttemptApi(attemptId, {
          answers: answersPayload,
          tabSwitchCount: snapshot.tabSwitchCount,
          autoSubmitted: isAutoSubmit,
        });
        dispatch(clearExamSession(attemptId));
        navigate(`/attempts/${attemptId}/result`, { replace: true });
      } catch (err) {
        submittingGuardRef.current = false;
        setSubmitting(false);
        setRoomError(err.message || 'Nộp bài thất bại');
      }
    },
    [attemptId, dispatch, navigate]
  );

  // 4. Đồng hồ đếm ngược chuẩn thời gian Server — hết giờ tự động nộp bài
  const remainingSeconds = useCountdown({
    expiresAt: examSession.expiresAt,
    clockOffsetMs: examSession.clockOffsetMs,
    enabled: !loadingRoom && Boolean(examSession.attemptId) && !submitting,
    onExpire: () => executeSubmitAttempt(true),
  });

  // 5. Giám sát chuyển tab (visibilitychange) có cleanup tự động
  const handleTabHidden = useCallback(() => {
    dispatch(incrementTabSwitch());
  }, [dispatch]);

  useTabVisibility({
    enabled: !loadingRoom && Boolean(examSession.attemptId) && !submitting,
    onTabHidden: handleTabHidden,
  });

  // 6. Đồng bộ nháp ngầm lên Server mỗi khi thí sinh đổi đáp án / gắn cờ (debounce 1.2s)
  useEffect(() => {
    if (!examSession.attemptId || examSession.dirtyVersion === 0 || submitting) {
      return undefined;
    }

    const timerId = setTimeout(async () => {
      try {
        setSyncingDraft(true);
        const currentSnap = latestSessionRef.current;
        await saveAttemptDraftApi(attemptId, {
          answers: buildAnswersPayloadFromState(currentSnap),
          tabSwitchCount: currentSnap.tabSwitchCount,
        });
      } catch {
        // Nháp vẫn luôn an toàn trong localStorage nếu mạng chập chờn
      } finally {
        setSyncingDraft(false);
      }
    }, 1200);

    return () => clearTimeout(timerId);
  }, [attemptId, examSession.attemptId, examSession.dirtyVersion, submitting]);

  const handleSelectOption = useCallback(
    (questionId, optionId, questionType) => {
      if (questionType === 'multiple') {
        dispatch(toggleMultipleAnswer({ questionId, optionId }));
      } else {
        dispatch(selectSingleAnswer({ questionId, optionId }));
      }
    },
    [dispatch]
  );

  const handleToggleFlag = useCallback(
    (questionId) => {
      dispatch(toggleQuestionFlag(questionId));
    },
    [dispatch]
  );

  if (loadingRoom) {
    return <LoadingState label="Đang chuẩn bị đề thi và đồng bộ đồng hồ từ Server..." />;
  }

  if (roomError && !examSession.attemptId) {
    return (
      <div className="max-w-xl mx-auto py-10 space-y-4">
        <AlertBanner type="error" message={roomError} />
      </div>
    );
  }

  const currentQuestion = examSession.questions[examSession.currentIndex];

  return (
    <div className="space-y-4">
      <ExamTimerBar
        examTitle={examSession.exam?.title}
        examCode={examSession.exam?.examCode}
        attemptNumber={examSession.attemptNumber}
        remainingSeconds={remainingSeconds}
        answeredCount={paletteStats.answered}
        totalQuestions={paletteStats.total}
        syncingDraft={syncingDraft}
        submitting={submitting}
        onClickSubmit={() => setConfirmOpen(true)}
      />

      <TabWarningBanner tabSwitchCount={examSession.tabSwitchCount} />
      <AlertBanner type="error" message={roomError} onClose={() => setRoomError('')} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <QuestionCard
            question={currentQuestion}
            questionIndex={examSession.currentIndex}
            totalQuestions={paletteStats.total}
            selectedOptionIds={examSession.answersMap[currentQuestion?._id] || []}
            isFlagged={Boolean(examSession.flaggedMap[currentQuestion?._id])}
            onSelectOption={handleSelectOption}
            onToggleFlag={handleToggleFlag}
            onPrev={() => dispatch(setCurrentQuestionIndex(examSession.currentIndex - 1))}
            onNext={() => dispatch(setCurrentQuestionIndex(examSession.currentIndex + 1))}
          />
        </div>

        <div className="lg:col-span-4 lg:sticky lg:top-44">
          <QuestionPalette
            questions={examSession.questions}
            currentIndex={examSession.currentIndex}
            answersMap={examSession.answersMap}
            flaggedMap={examSession.flaggedMap}
            onSelectQuestion={(idx) => dispatch(setCurrentQuestionIndex(idx))}
            stats={paletteStats}
          />
        </div>
      </div>

      <ConfirmModal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => executeSubmitAttempt(false)}
        title="Xác nhận nộp bài thi"
        variant="primary"
        confirmLabel="Nộp bài ngay"
        loading={submitting}
        message={
          <div className="space-y-2">
            <p>
              Bạn đã hoàn thành <strong>{paletteStats.answered}</strong> /{' '}
              <strong>{paletteStats.total}</strong> câu hỏi.
            </p>
            {paletteStats.unanswered > 0 && (
              <p className="text-rose-600 dark:text-rose-400 font-semibold">
                Còn {paletteStats.unanswered} câu chưa chọn đáp án!
              </p>
            )}
            {paletteStats.flagged > 0 && (
              <p className="text-amber-600 dark:text-amber-400 font-semibold">
                Có {paletteStats.flagged} câu đang đánh dấu cần xem lại.
              </p>
            )}
            <p>Sau khi nộp bài, hệ thống sẽ chấm điểm ngay lập tức và không thể sửa lại đáp án.</p>
          </div>
        }
      />
    </div>
  );
};
