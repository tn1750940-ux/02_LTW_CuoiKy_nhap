import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Subject } from '../models/Subject.js';
import { Question } from '../models/Question.js';
import { Exam } from '../models/Exam.js';
import { Attempt } from '../models/Attempt.js';
import { DEMO_USERS } from './usersSeed.js';
import { DEMO_SUBJECTS } from './subjectsSeed.js';
import { DEMO_QUESTIONS } from './questionsSeed.js';

/**
 * Tạo một lượt làm bài mẫu đã nộp có điểm số và đáp án thực tế để phục vụ thống kê Phổ điểm.
 */
const createSampleSubmittedAttempt = ({
  exam,
  student,
  questionDocs,
  targetCorrectCount,
  durationSeconds,
  attemptNumber = 1,
  tabSwitchCount = 0,
  minutesAgo = 60,
}) => {
  const questionSnapshots = questionDocs.map((q) => ({
    question: q._id,
    optionOrder: q.options.map((opt) => opt.optionId),
  }));

  let correctCount = 0;
  const answers = questionDocs.map((q, idx) => {
    const shouldBeCorrect = idx < targetCorrectCount;
    const correctIds = q.options.filter((o) => o.isCorrect).map((o) => o.optionId);
    const wrongIds = q.options.filter((o) => !o.isCorrect).map((o) => o.optionId);

    const selectedOptionIds = shouldBeCorrect
      ? correctIds
      : wrongIds.length > 0
        ? [wrongIds[0]]
        : [];

    if (shouldBeCorrect) {
      correctCount += 1;
    }

    return {
      question: q._id,
      selectedOptionIds,
      isFlagged: false,
      isCorrect: shouldBeCorrect,
    };
  });

  const totalQuestions = questionDocs.length;
  const score = Math.round(((correctCount / totalQuestions) * 10) * 100) / 100;
  const submittedAt = new Date(Date.now() - minutesAgo * 60 * 1000);
  const startedAt = new Date(submittedAt.getTime() - durationSeconds * 1000);
  const expiresAt = new Date(startedAt.getTime() + exam.durationMinutes * 60 * 1000);

  return {
    exam: exam._id,
    student: student._id,
    attemptNumber,
    status: 'submitted',
    startedAt,
    expiresAt,
    submittedAt,
    durationSeconds,
    questionSnapshots,
    answers,
    score,
    correctCount,
    totalQuestions,
    tabSwitchCount,
    autoSubmitted: false,
  };
};

/**
 * Khởi tạo dữ liệu mẫu cho toàn bộ 5 Collections.
 * @param {Object} options
 * @param {boolean} options.forceReset - Xóa sạch dữ liệu cũ trước khi nạp lại
 */
export const seedDatabase = async ({ forceReset = false } = {}) => {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0 && !forceReset) {
    return { seeded: false };
  }

  await Promise.all([
    Attempt.deleteMany({}),
    Exam.deleteMany({}),
    Question.deleteMany({}),
    Subject.deleteMany({}),
    User.deleteMany({}),
  ]);

  // 1. Tạo tài khoản người dùng (dùng User.create từng bản ghi để chạy middleware mã hóa bcrypt)
  const userMap = {};
  for (const rawUser of DEMO_USERS) {
    const { key, ...userData } = rawUser;
    const created = await User.create(userData);
    userMap[key] = created;
  }

  // 2. Tạo danh mục môn học
  const subjectMap = {};
  for (const rawSub of DEMO_SUBJECTS) {
    const { key, ...subData } = rawSub;
    const created = await Subject.create({
      ...subData,
      createdBy: userMap.admin._id,
    });
    subjectMap[key] = created;
  }

  // 3. Tạo ngân hàng câu hỏi
  const questionsBySubject = { web: [], db: [], js: [], sec: [] };
  for (const rawQ of DEMO_QUESTIONS) {
    const { subjectKey, ...qData } = rawQ;
    const creator = subjectKey === 'db' ? userMap.gv2._id : userMap.gv1._id;
    const created = await Question.create({
      ...qData,
      subject: subjectMap[subjectKey]._id,
      createdBy: creator,
    });
    questionsBySubject[subjectKey].push(created);
  }

  const now = Date.now();
  const oneDayMs = 24 * 60 * 60 * 1000;

  // 4. Tạo 4 Đề thi mẫu (Chọn tay, Bốc ngẫu nhiên theo độ khó, Thi nhanh, Đã đóng)
  const webQuestions = questionsBySubject.web;
  const dbQuestions = questionsBySubject.db;
  const secQuestions = questionsBySubject.sec;

  const examWeb = await Exam.create({
    title: 'Thi Cuối Kỳ Lập Trình Web Full-Stack (React, Express & MongoDB)',
    examCode: 'WEB2026',
    description:
      'Đề thi tổng hợp kiến thức HTML5 ngữ nghĩa, React Hooks, Redux Toolkit, RESTful API và bảo mật JWT.',
    subject: subjectMap.web._id,
    selectionMode: 'manual',
    questions: webQuestions.map((q) => q._id),
    randomConfig: { easy: 0, medium: 0, hard: 0 },
    totalQuestionCount: webQuestions.length,
    durationMinutes: 25,
    startTime: new Date(now - 3 * oneDayMs),
    endTime: new Date(now + 30 * oneDayMs),
    maxAttempts: 3,
    passScore: 5,
    shuffleQuestions: true,
    shuffleOptions: true,
    isPublished: true,
    createdBy: userMap.gv1._id,
  });

  const examJsRandom = await Exam.create({
    title: 'Đánh Giá Năng Lực JavaScript ES6+ & Custom Hooks (Đề Bốc Ngẫu Nhiên)',
    examCode: 'JSREACT01',
    description:
      'Hệ thống tự động bốc ngẫu nhiên câu hỏi theo cấu trúc độ khó (2 Dễ - 2 Trung bình - 1 Khó) riêng cho mỗi lượt thi.',
    subject: subjectMap.js._id,
    selectionMode: 'random',
    questions: [],
    randomConfig: { easy: 2, medium: 2, hard: 1 },
    totalQuestionCount: 5,
    durationMinutes: 15,
    startTime: new Date(now - 2 * oneDayMs),
    endTime: new Date(now + 30 * oneDayMs),
    maxAttempts: 3,
    passScore: 5,
    shuffleQuestions: true,
    shuffleOptions: true,
    isPublished: true,
    createdBy: userMap.gv1._id,
  });

  const examDb = await Exam.create({
    title: 'Kiểm Tra Chuyên Đề Cơ Sở Dữ Liệu MongoDB & Aggregation Pipeline',
    examCode: 'MONGO99',
    description:
      'Kiểm tra kỹ năng truy vấn $regex, $in, nối bảng $lookup và thống kê phổ điểm bằng $bucket.',
    subject: subjectMap.db._id,
    selectionMode: 'manual',
    questions: dbQuestions.map((q) => q._id),
    randomConfig: { easy: 0, medium: 0, hard: 0 },
    totalQuestionCount: dbQuestions.length,
    durationMinutes: 15,
    startTime: new Date(now - 2 * oneDayMs),
    endTime: new Date(now + 20 * oneDayMs),
    maxAttempts: 2,
    passScore: 5,
    shuffleQuestions: true,
    shuffleOptions: true,
    isPublished: true,
    createdBy: userMap.gv2._id,
  });

  const examSecClosed = await Exam.create({
    title: 'Kiểm Tra Bảo Mật Web, JWT & Phân Quyền RBAC (Đợt 1 - Đã Đóng)',
    examCode: 'SEC2025',
    description: 'Kỳ thi đã kết thúc giờ mở đề (dùng để kiểm thử tính năng chặn vào thi ngoài giờ).',
    subject: subjectMap.sec._id,
    selectionMode: 'manual',
    questions: secQuestions.map((q) => q._id),
    randomConfig: { easy: 0, medium: 0, hard: 0 },
    totalQuestionCount: secQuestions.length,
    durationMinutes: 10,
    startTime: new Date(now - 10 * oneDayMs),
    endTime: new Date(now - 2 * oneDayMs),
    maxAttempts: 1,
    passScore: 5,
    shuffleQuestions: true,
    shuffleOptions: true,
    isPublished: true,
    createdBy: userMap.gv1._id,
  });

  // 5. Tạo các lượt làm bài mẫu đa dạng mức điểm để biểu đồ Phổ điểm & Bảng xếp hạng sống động
  const sampleAttempts = [
    // Phổ điểm đề WEB2026 (10 câu): điểm trải đều 3.0, 5.0, 7.0, 8.0, 9.0, 10.0
    createSampleSubmittedAttempt({
      exam: examWeb,
      student: userMap.sv1,
      questionDocs: webQuestions,
      targetCorrectCount: 9,
      durationSeconds: 615,
      attemptNumber: 1,
      tabSwitchCount: 0,
      minutesAgo: 180,
    }),
    createSampleSubmittedAttempt({
      exam: examWeb,
      student: userMap.sv2,
      questionDocs: webQuestions,
      targetCorrectCount: 10,
      durationSeconds: 740,
      attemptNumber: 1,
      tabSwitchCount: 0,
      minutesAgo: 150,
    }),
    createSampleSubmittedAttempt({
      exam: examWeb,
      student: userMap.sv3,
      questionDocs: webQuestions,
      targetCorrectCount: 8,
      durationSeconds: 680,
      attemptNumber: 1,
      tabSwitchCount: 1,
      minutesAgo: 120,
    }),
    createSampleSubmittedAttempt({
      exam: examWeb,
      student: userMap.sv4,
      questionDocs: webQuestions,
      targetCorrectCount: 7,
      durationSeconds: 820,
      attemptNumber: 1,
      tabSwitchCount: 0,
      minutesAgo: 95,
    }),
    createSampleSubmittedAttempt({
      exam: examWeb,
      student: userMap.sv5,
      questionDocs: webQuestions,
      targetCorrectCount: 5,
      durationSeconds: 910,
      attemptNumber: 1,
      tabSwitchCount: 2,
      minutesAgo: 70,
    }),
    createSampleSubmittedAttempt({
      exam: examWeb,
      student: userMap.sv6,
      questionDocs: webQuestions,
      targetCorrectCount: 3,
      durationSeconds: 540,
      attemptNumber: 1,
      tabSwitchCount: 3,
      minutesAgo: 45,
    }),
    // Lượt thi cho đề MONGO99 (6 câu)
    createSampleSubmittedAttempt({
      exam: examDb,
      student: userMap.sv1,
      questionDocs: dbQuestions,
      targetCorrectCount: 5,
      durationSeconds: 410,
      attemptNumber: 1,
      tabSwitchCount: 0,
      minutesAgo: 210,
    }),
    createSampleSubmittedAttempt({
      exam: examDb,
      student: userMap.sv3,
      questionDocs: dbQuestions,
      targetCorrectCount: 6,
      durationSeconds: 390,
      attemptNumber: 1,
      tabSwitchCount: 0,
      minutesAgo: 160,
    }),
    createSampleSubmittedAttempt({
      exam: examDb,
      student: userMap.sv4,
      questionDocs: dbQuestions,
      targetCorrectCount: 4,
      durationSeconds: 495,
      attemptNumber: 1,
      tabSwitchCount: 1,
      minutesAgo: 110,
    }),
    // Lượt thi của kỳ thi đã đóng SEC2025
    createSampleSubmittedAttempt({
      exam: examSecClosed,
      student: userMap.sv2,
      questionDocs: secQuestions,
      targetCorrectCount: 3,
      durationSeconds: 280,
      attemptNumber: 1,
      tabSwitchCount: 0,
      minutesAgo: 4500,
    }),
  ];

  await Attempt.insertMany(sampleAttempts);

  return {
    seeded: true,
    summary: {
      users: DEMO_USERS.length,
      subjects: DEMO_SUBJECTS.length,
      questions: DEMO_QUESTIONS.length,
      exams: 4,
      attempts: sampleAttempts.length,
    },
  };
};

// Cho phép chạy độc lập bằng lệnh `npm run seed`
const isDirectExecution =
  process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('seed/seedRunner.js');

if (isDirectExecution) {
  (async () => {
    try {
      await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 4000 });
      console.log(`[Seed CLI] Đã kết nối tới MongoDB: ${env.mongoUri}`);
      const result = await seedDatabase({ forceReset: true });
      console.log('[Seed CLI] Đã làm mới dữ liệu mẫu thành công:', result.summary);
      await mongoose.disconnect();
      process.exit(0);
    } catch (error) {
      console.error(
        '[Seed CLI] Không thể kết nối dịch vụ MongoDB độc lập (Lưu ý: khi chạy `npm start`, hệ thống sẽ tự bật MongoMemoryServer và tự động nạp seed!):',
        error.message
      );
      process.exit(1);
    }
  })();
}
