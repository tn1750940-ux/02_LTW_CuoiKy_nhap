import { createSlice } from '@reduxjs/toolkit';

const getDraftStorageKey = (attemptId) => `eduexam_draft_${attemptId}`;

/**
 * Đọc bản nháp lưu trong localStorage của một phiên thi cụ thể.
 */
const readDraftFromStorage = (attemptId) => {
  if (!attemptId) return null;
  try {
    const raw = window.localStorage.getItem(getDraftStorageKey(attemptId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

/**
 * Ghi ngay bản nháp bài đang làm xuống localStorage để nhấn F5 không mất đáp án đã chọn.
 */
const persistDraftToStorage = (state) => {
  if (!state.attemptId) return;
  try {
    const snapshot = {
      answersMap: state.answersMap,
      flaggedMap: state.flaggedMap,
      currentIndex: state.currentIndex,
      tabSwitchCount: state.tabSwitchCount,
      updatedAt: Date.now(),
    };
    window.localStorage.setItem(getDraftStorageKey(state.attemptId), JSON.stringify(snapshot));
  } catch {
    // Bỏ qua lỗi bộ nhớ trình duyệt
  }
};

const initialState = {
  attemptId: null,
  attemptNumber: 1,
  exam: null,
  questions: [],
  answersMap: {},
  flaggedMap: {},
  currentIndex: 0,
  startedAt: null,
  expiresAt: null,
  clockOffsetMs: 0,
  tabSwitchCount: 0,
  dirtyVersion: 0,
};

const examSessionSlice = createSlice({
  name: 'examSession',
  initialState,
  reducers: {
    hydrateExamSession: (state, action) => {
      const session = action.payload;
      const localDraft = readDraftFromStorage(session.attemptId);

      const mergedAnswers = {};
      const mergedFlags = {};

      (session.questions || []).forEach((q) => {
        const qId = q._id;
        const localSelected = localDraft?.answersMap?.[qId];
        const serverSelected = q.selectedOptionIds || [];

        mergedAnswers[qId] =
          Array.isArray(localSelected) && localSelected.length > 0
            ? localSelected
            : Array.isArray(localSelected) && localDraft
              ? localSelected
              : serverSelected;

        mergedFlags[qId] =
          localDraft?.flaggedMap?.[qId] !== undefined
            ? Boolean(localDraft.flaggedMap[qId])
            : Boolean(q.isFlagged);
      });

      const serverTimeMs = session.serverNow
        ? new Date(session.serverNow).getTime()
        : Date.now();

      state.attemptId = session.attemptId;
      state.attemptNumber = session.attemptNumber || 1;
      state.exam = session.exam;
      state.questions = session.questions || [];
      state.answersMap = mergedAnswers;
      state.flaggedMap = mergedFlags;
      state.currentIndex = Math.min(
        Math.max(0, localDraft?.currentIndex || 0),
        Math.max(0, (session.questions?.length || 1) - 1)
      );
      state.startedAt = session.startedAt;
      state.expiresAt = session.expiresAt;
      state.clockOffsetMs = serverTimeMs - Date.now();
      state.tabSwitchCount = Math.max(
        session.tabSwitchCount || 0,
        localDraft?.tabSwitchCount || 0
      );
      state.dirtyVersion = 0;

      persistDraftToStorage(state);
    },

    selectSingleAnswer: (state, action) => {
      const { questionId, optionId } = action.payload;
      state.answersMap[questionId] = [optionId];
      state.dirtyVersion += 1;
      persistDraftToStorage(state);
    },

    toggleMultipleAnswer: (state, action) => {
      const { questionId, optionId } = action.payload;
      const current = state.answersMap[questionId] || [];
      const exists = current.includes(optionId);
      state.answersMap[questionId] = exists
        ? current.filter((id) => id !== optionId)
        : [...current, optionId];
      state.dirtyVersion += 1;
      persistDraftToStorage(state);
    },

    toggleQuestionFlag: (state, action) => {
      const questionId = action.payload;
      state.flaggedMap[questionId] = !state.flaggedMap[questionId];
      state.dirtyVersion += 1;
      persistDraftToStorage(state);
    },

    setCurrentQuestionIndex: (state, action) => {
      const nextIdx = Number(action.payload);
      if (nextIdx >= 0 && nextIdx < state.questions.length) {
        state.currentIndex = nextIdx;
        persistDraftToStorage(state);
      }
    },

    incrementTabSwitch: (state) => {
      state.tabSwitchCount += 1;
      state.dirtyVersion += 1;
      persistDraftToStorage(state);
    },

    clearExamSession: (state, action) => {
      const targetId = action.payload || state.attemptId;
      if (targetId) {
        try {
          window.localStorage.removeItem(getDraftStorageKey(targetId));
        } catch {
          // ignore
        }
      }
      return { ...initialState };
    },
  },
});

export const {
  hydrateExamSession,
  selectSingleAnswer,
  toggleMultipleAnswer,
  toggleQuestionFlag,
  setCurrentQuestionIndex,
  incrementTabSwitch,
  clearExamSession,
} = examSessionSlice.actions;

/**
 * Chuyển đổi state Redux thành mảng answers chuẩn gửi lên API lưu nháp / nộp bài.
 */
export const buildAnswersPayloadFromState = (examSession) =>
  (examSession.questions || []).map((q) => ({
    questionId: q._id,
    selectedOptionIds: examSession.answersMap[q._id] || [],
    isFlagged: Boolean(examSession.flaggedMap[q._id]),
  }));

export default examSessionSlice.reducer;
