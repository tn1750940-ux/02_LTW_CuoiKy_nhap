import mongoose from 'mongoose';
import { Attempt } from '../models/Attempt.js';
import { buildPaginationMeta } from '../utils/pagination.js';

const SCORE_BANDS = [
  { min: 0, label: '0 - <2', description: 'Kém' },
  { min: 2, label: '2 - <4', description: 'Yếu' },
  { min: 4, label: '4 - <6', description: 'Trung bình' },
  { min: 6, label: '6 - <8', description: 'Khá' },
  { min: 8, label: '8 - <9', description: 'Giỏi' },
  { min: 9, label: '9 - 10', description: 'Xuất sắc' },
];

/**
 * Thống kê điểm trung bình, tỷ lệ đạt và phổ điểm của đề thi
 * bằng MongoDB Aggregation Pipeline ($match, $facet, $group, $bucket).
 */
export const computeExamAnalytics = async (examId, passScore = 5) => {
  const examObjectId = new mongoose.Types.ObjectId(examId);

  const [aggResult] = await Attempt.aggregate([
    {
      $match: {
        exam: examObjectId,
        status: 'submitted',
      },
    },
    {
      $facet: {
        summary: [
          {
            $group: {
              _id: null,
              totalAttempts: { $sum: 1 },
              uniqueStudentsSet: { $addToSet: '$student' },
              averageScore: { $avg: '$score' },
              highestScore: { $max: '$score' },
              lowestScore: { $min: '$score' },
              averageDurationSeconds: { $avg: '$durationSeconds' },
              passedCount: {
                $sum: {
                  $cond: [{ $gte: ['$score', passScore] }, 1, 0],
                },
              },
              flaggedTabAttempts: {
                $sum: {
                  $cond: [{ $gt: ['$tabSwitchCount', 0] }, 1, 0],
                },
              },
            },
          },
        ],
        spectrum: [
          {
            $bucket: {
              groupBy: '$score',
              boundaries: [0, 2, 4, 6, 8, 9, 10.01],
              default: 'other',
              output: {
                count: { $sum: 1 },
              },
            },
          },
        ],
      },
    },
  ]);

  const rawSummary = aggResult?.summary?.[0];
  const totalAttempts = rawSummary?.totalAttempts || 0;
  const passedCount = rawSummary?.passedCount || 0;

  const summary = {
    totalAttempts,
    uniqueStudents: rawSummary?.uniqueStudentsSet?.length || 0,
    averageScore: rawSummary ? Math.round(rawSummary.averageScore * 100) / 100 : 0,
    highestScore: rawSummary ? Math.round(rawSummary.highestScore * 100) / 100 : 0,
    lowestScore: rawSummary ? Math.round(rawSummary.lowestScore * 100) / 100 : 0,
    averageDurationSeconds: rawSummary ? Math.round(rawSummary.averageDurationSeconds) : 0,
    passedCount,
    passRate: totalAttempts > 0 ? Math.round((passedCount / totalAttempts) * 1000) / 10 : 0,
    flaggedTabAttempts: rawSummary?.flaggedTabAttempts || 0,
  };

  const bucketMap = new Map(
    (aggResult?.spectrum || []).map((b) => [Number(b._id), b.count])
  );

  const scoreDistribution = SCORE_BANDS.map((band) => {
    const count = bucketMap.get(band.min) || 0;
    const percentage = totalAttempts > 0 ? Math.round((count / totalAttempts) * 1000) / 10 : 0;
    return {
      range: band.label,
      level: band.description,
      count,
      percentage,
    };
  });

  return { summary, scoreDistribution };
};

/**
 * Truy vấn Bảng điểm / Bảng xếp hạng của đề thi có phân trang và sắp xếp tại Server.
 * - bestOnly = true: Xếp hạng điểm cao nhất của mỗi thí sinh (Leaderboard).
 * - bestOnly = false: Bảng điểm toàn bộ các lượt nộp bài dành cho Giảng viên.
 */
export const queryExamScoreboard = async ({
  examId,
  page = 1,
  limit = 10,
  sortBy = 'score',
  sortOrder = 'desc',
  bestOnly = false,
  keyword = '',
}) => {
  const examObjectId = new mongoose.Types.ObjectId(examId);
  const skip = (page - 1) * limit;
  const direction = sortOrder === 'asc' ? 1 : -1;

  const sortFieldMap = {
    score: { score: direction, durationSeconds: 1, submittedAt: 1 },
    durationSeconds: { durationSeconds: direction, score: -1 },
    submittedAt: { submittedAt: direction },
    tabSwitchCount: { tabSwitchCount: direction, score: -1 },
  };
  const sortStage = sortFieldMap[sortBy] || sortFieldMap.score;

  const pipeline = [
    {
      $match: {
        exam: examObjectId,
        status: 'submitted',
      },
    },
  ];

  // Nếu là Bảng xếp hạng chung, gom nhóm lấy lần thi tốt nhất của mỗi thí sinh
  if (bestOnly) {
    pipeline.push(
      { $sort: { score: -1, durationSeconds: 1, submittedAt: 1 } },
      {
        $group: {
          _id: '$student',
          attemptId: { $first: '$_id' },
          student: { $first: '$student' },
          score: { $first: '$score' },
          correctCount: { $first: '$correctCount' },
          totalQuestions: { $first: '$totalQuestions' },
          durationSeconds: { $first: '$durationSeconds' },
          submittedAt: { $first: '$submittedAt' },
          attemptNumber: { $first: '$attemptNumber' },
          tabSwitchCount: { $first: '$tabSwitchCount' },
          totalStudentAttempts: { $sum: 1 },
        },
      }
    );
  } else {
    pipeline.push({
      $project: {
        attemptId: '$_id',
        student: 1,
        score: 1,
        correctCount: 1,
        totalQuestions: 1,
        durationSeconds: 1,
        submittedAt: 1,
        attemptNumber: 1,
        tabSwitchCount: 1,
        autoSubmitted: 1,
      },
    });
  }

  // Kết nối sang collection users để lấy thông tin thí sinh
  pipeline.push(
    {
      $lookup: {
        from: 'users',
        localField: 'student',
        foreignField: '_id',
        as: 'studentInfo',
      },
    },
    { $unwind: '$studentInfo' }
  );

  // Tìm kiếm theo tên, email hoặc mã sinh viên bằng $regex
  if (keyword.trim()) {
    const escaped = keyword.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    pipeline.push({
      $match: {
        $or: [
          { 'studentInfo.fullName': { $regex: escaped, $options: 'i' } },
          { 'studentInfo.studentCode': { $regex: escaped, $options: 'i' } },
          { 'studentInfo.email': { $regex: escaped, $options: 'i' } },
        ],
      },
    });
  }

  pipeline.push(
    {
      $project: {
        _id: '$attemptId',
        attemptId: 1,
        score: 1,
        correctCount: 1,
        totalQuestions: 1,
        durationSeconds: 1,
        submittedAt: 1,
        attemptNumber: 1,
        tabSwitchCount: 1,
        autoSubmitted: 1,
        totalStudentAttempts: 1,
        student: {
          _id: '$studentInfo._id',
          fullName: '$studentInfo.fullName',
          email: '$studentInfo.email',
          studentCode: '$studentInfo.studentCode',
        },
      },
    },
    { $sort: sortStage },
    {
      $facet: {
        items: [{ $skip: skip }, { $limit: limit }],
        meta: [{ $count: 'total' }],
      },
    }
  );

  const [result] = await Attempt.aggregate(pipeline);
  const items = (result?.items || []).map((row, idx) => ({
    ...row,
    rank: skip + idx + 1,
  }));
  const total = result?.meta?.[0]?.total || 0;

  return {
    items,
    pagination: buildPaginationMeta({ total, page, limit }),
  };
};
