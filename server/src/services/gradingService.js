/**
 * Kiểm tra hai mảng mã đáp án có khớp nhau hoàn toàn hay không
 * (áp dụng cho cả câu 1 đáp án đúng và câu nhiều đáp án đúng).
 */
export const isExactOptionMatch = (selectedIds = [], correctIds = []) => {
  const uniqueSelected = [...new Set(selectedIds)].sort();
  const uniqueCorrect = [...new Set(correctIds)].sort();

  if (uniqueSelected.length === 0 || uniqueSelected.length !== uniqueCorrect.length) {
    return false;
  }

  return uniqueSelected.every((optId, idx) => optId === uniqueCorrect[idx]);
};

/**
 * Chuẩn bị dữ liệu phòng thi trả về cho trình duyệt khi đang làm bài.
 * YÊU CẦU BẢO MẬT: Tuyệt đối loại bỏ trường `isCorrect` và `explanation` trước khi nộp bài!
 */
export const sanitizeAttemptForExamRoom = (attemptDoc, examDoc, questionMap) => {
  const answerLookup = new Map(
    (attemptDoc.answers || []).map((ans) => [ans.question.toString(), ans])
  );

  const sanitizedQuestions = attemptDoc.questionSnapshots
    .map((snap, index) => {
      const qDoc = questionMap.get(snap.question.toString());
      if (!qDoc) return null;

      const optionLookup = new Map(qDoc.options.map((opt) => [opt.optionId, opt]));
      const orderedOptions = snap.optionOrder
        .map((optId) => optionLookup.get(optId))
        .filter(Boolean)
        .map((opt) => ({
          optionId: opt.optionId,
          text: opt.text,
          // Không gửi isCorrect về client!
        }));

      const savedAnswer = answerLookup.get(qDoc._id.toString());

      return {
        _id: qDoc._id,
        orderNumber: index + 1,
        content: qDoc.content,
        type: qDoc.type,
        difficulty: qDoc.difficulty,
        options: orderedOptions,
        selectedOptionIds: savedAnswer?.selectedOptionIds || [],
        isFlagged: Boolean(savedAnswer?.isFlagged),
      };
    })
    .filter(Boolean);

  return {
    attemptId: attemptDoc._id,
    attemptNumber: attemptDoc.attemptNumber,
    status: attemptDoc.status,
    startedAt: attemptDoc.startedAt,
    expiresAt: attemptDoc.expiresAt,
    serverNow: new Date().toISOString(),
    tabSwitchCount: attemptDoc.tabSwitchCount || 0,
    exam: {
      _id: examDoc._id,
      title: examDoc.title,
      examCode: examDoc.examCode,
      durationMinutes: examDoc.durationMinutes,
      subject: examDoc.subject,
      maxAttempts: examDoc.maxAttempts,
    },
    questions: sanitizedQuestions,
  };
};

/**
 * Chấm điểm bài thi hoàn toàn tại Server trên thang điểm 10.
 */
export const gradeSubmittedAttempt = ({ attemptDoc, questionMap, submittedAnswers = [] }) => {
  const incomingMap = new Map();

  // Ưu tiên lấy đáp án gửi lên lúc nộp; nếu không gửi kèm thì dùng bản nháp đã lưu ở server
  const baseAnswers =
    Array.isArray(submittedAnswers) && submittedAnswers.length > 0
      ? submittedAnswers
      : attemptDoc.answers || [];

  baseAnswers.forEach((item) => {
    const qId = (item.questionId || item.question || '').toString();
    if (qId) {
      incomingMap.set(qId, {
        selectedOptionIds: Array.isArray(item.selectedOptionIds)
          ? [...new Set(item.selectedOptionIds.map(String))]
          : [],
        isFlagged: Boolean(item.isFlagged),
      });
    }
  });

  let correctCount = 0;
  const gradedAnswers = [];

  attemptDoc.questionSnapshots.forEach((snap) => {
    const qId = snap.question.toString();
    const qDoc = questionMap.get(qId);
    if (!qDoc) return;

    const validOptionIds = new Set(qDoc.options.map((o) => o.optionId));
    const rawStudentInput = incomingMap.get(qId) || { selectedOptionIds: [], isFlagged: false };
    const filteredSelected = rawStudentInput.selectedOptionIds.filter((id) =>
      validOptionIds.has(id)
    );

    const correctOptionIds = qDoc.options
      .filter((opt) => opt.isCorrect)
      .map((opt) => opt.optionId);

    const isCorrect = isExactOptionMatch(filteredSelected, correctOptionIds);
    if (isCorrect) {
      correctCount += 1;
    }

    gradedAnswers.push({
      question: qDoc._id,
      selectedOptionIds: filteredSelected,
      isFlagged: rawStudentInput.isFlagged,
      isCorrect,
    });
  });

  const totalQuestions = attemptDoc.questionSnapshots.length || 1;
  const rawScore = (correctCount / totalQuestions) * 10;
  const score = Math.round(rawScore * 100) / 100;

  return {
    gradedAnswers,
    correctCount,
    totalQuestions,
    score,
  };
};

/**
 * Đóng gói chi tiết kết quả + đáp án đúng + giải thích CHỈ SAU KHI ĐÃ NỘP BÀI.
 */
export const buildSubmittedResultDetail = (attemptDoc, examDoc, questionMap) => {
  const answerLookup = new Map(
    (attemptDoc.answers || []).map((ans) => [ans.question.toString(), ans])
  );

  const reviewQuestions = attemptDoc.questionSnapshots
    .map((snap, index) => {
      const qDoc = questionMap.get(snap.question.toString());
      if (!qDoc) return null;

      const optionLookup = new Map(qDoc.options.map((opt) => [opt.optionId, opt]));
      const orderedOptions = snap.optionOrder
        .map((optId) => optionLookup.get(optId))
        .filter(Boolean)
        .map((opt) => ({
          optionId: opt.optionId,
          text: opt.text,
          isCorrect: opt.isCorrect,
        }));

      const gradedAns = answerLookup.get(qDoc._id.toString());

      return {
        _id: qDoc._id,
        orderNumber: index + 1,
        content: qDoc.content,
        type: qDoc.type,
        difficulty: qDoc.difficulty,
        explanation: qDoc.explanation || '',
        options: orderedOptions,
        selectedOptionIds: gradedAns?.selectedOptionIds || [],
        isCorrect: Boolean(gradedAns?.isCorrect),
      };
    })
    .filter(Boolean);

  return {
    attemptId: attemptDoc._id,
    attemptNumber: attemptDoc.attemptNumber,
    status: attemptDoc.status,
    score: attemptDoc.score,
    correctCount: attemptDoc.correctCount,
    totalQuestions: attemptDoc.totalQuestions,
    passed: attemptDoc.score >= (examDoc.passScore ?? 5),
    startedAt: attemptDoc.startedAt,
    submittedAt: attemptDoc.submittedAt,
    durationSeconds: attemptDoc.durationSeconds,
    tabSwitchCount: attemptDoc.tabSwitchCount || 0,
    autoSubmitted: Boolean(attemptDoc.autoSubmitted),
    student: attemptDoc.student,
    exam: {
      _id: examDoc._id,
      title: examDoc.title,
      examCode: examDoc.examCode,
      durationMinutes: examDoc.durationMinutes,
      passScore: examDoc.passScore ?? 5,
      subject: examDoc.subject,
    },
    questions: reviewQuestions,
  };
};
