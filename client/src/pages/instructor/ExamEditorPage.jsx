import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Save, ArrowLeft, Dices, CheckSquare, Shuffle } from 'lucide-react';
import { fetchSubjectsApi } from '../../services/subjectService';
import {
  fetchQuestionsApi,
  fetchSubjectQuestionStatsApi,
} from '../../services/questionService';
import {
  fetchExamByIdApi,
  createExamApi,
  updateExamApi,
} from '../../services/examService';
import { FormField } from '../../components/common/FormField';
import { AlertBanner } from '../../components/common/AlertBanner';
import { LoadingState } from '../../components/common/LoadingState';
import { ManualQuestionSelector } from '../../components/instructor/ManualQuestionSelector';
import { RandomQuestionConfigurator } from '../../components/instructor/RandomQuestionConfigurator';
import { toDateTimeLocalValue } from '../../utils/formatters';
import { validateExamForm } from '../../utils/validators';

const generateRandomExamCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'EXAM';
  for (let i = 0; i < 4; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
};

export const ExamEditorPage = () => {
  const { examId } = useParams();
  const isEditMode = Boolean(examId);
  const navigate = useNavigate();

  const now = new Date();
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [subjects, setSubjects] = useState([]);
  const [subjectQuestions, setSubjectQuestions] = useState([]);
  const [difficultyStats, setDifficultyStats] = useState({ easy: 0, medium: 0, hard: 0 });

  const [form, setForm] = useState({
    title: '',
    examCode: generateRandomExamCode(),
    description: '',
    subject: '',
    selectionMode: 'manual',
    questions: [],
    randomConfig: { easy: 2, medium: 2, hard: 1 },
    durationMinutes: 20,
    startTime: toDateTimeLocalValue(now),
    endTime: toDateTimeLocalValue(nextWeek),
    maxAttempts: 2,
    passScore: 5,
    shuffleQuestions: true,
    shuffleOptions: true,
    isPublished: true,
  });

  const [loadingPage, setLoadingPage] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');

  // 1. Tải danh sách môn học và chi tiết đề thi (nếu ở chế độ chỉnh sửa)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const subRes = await fetchSubjectsApi({ all: 'true' });
        if (!active) return;
        const subList = subRes.items || [];
        setSubjects(subList);

        if (isEditMode) {
          const examRes = await fetchExamByIdApi(examId);
          if (!active) return;
          const ex = examRes.exam;
          setForm({
            title: ex.title || '',
            examCode: ex.examCode || '',
            description: ex.description || '',
            subject: ex.subject?._id || ex.subject || '',
            selectionMode: ex.selectionMode || 'manual',
            questions: (ex.questions || []).map((q) => q._id || q),
            randomConfig: ex.randomConfig || { easy: 0, medium: 0, hard: 0 },
            durationMinutes: ex.durationMinutes || 20,
            startTime: toDateTimeLocalValue(ex.startTime),
            endTime: toDateTimeLocalValue(ex.endTime),
            maxAttempts: ex.maxAttempts || 2,
            passScore: ex.passScore ?? 5,
            shuffleQuestions: ex.shuffleQuestions !== false,
            shuffleOptions: ex.shuffleOptions !== false,
            isPublished: ex.isPublished !== false,
          });
        } else if (subList[0]?._id) {
          setForm((prev) => ({ ...prev, subject: subList[0]._id }));
        }
      } catch (err) {
        if (active) setApiError(err.message || 'Không thể tải dữ liệu biểu mẫu');
      } finally {
        if (active) setLoadingPage(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [examId, isEditMode]);

  // 2. Khi đổi môn học -> tải danh sách câu hỏi và thống kê số câu theo độ khó của môn đó
  useEffect(() => {
    if (!form.subject) return undefined;
    let active = true;

    (async () => {
      try {
        const [qRes, statsRes] = await Promise.all([
          fetchQuestionsApi({ subject: form.subject, limit: 200 }),
          fetchSubjectQuestionStatsApi(form.subject),
        ]);
        if (!active) return;
        setSubjectQuestions(qRes.items || []);
        setDifficultyStats(statsRes.counts || { easy: 0, medium: 0, hard: 0 });
      } catch {
        // ignore
      }
    })();

    return () => {
      active = false;
    };
  }, [form.subject]);

  const handleSubjectChange = (nextSubjectId) => {
    setForm((prev) => ({
      ...prev,
      subject: nextSubjectId,
      questions: [],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateExamForm(form);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setApiError('');
    setSaving(true);

    try {
      const payload = {
        ...form,
        startTime: new Date(form.startTime).toISOString(),
        endTime: new Date(form.endTime).toISOString(),
        durationMinutes: Number(form.durationMinutes),
        maxAttempts: Number(form.maxAttempts),
        passScore: Number(form.passScore),
      };

      if (isEditMode) {
        await updateExamApi(examId, payload);
      } else {
        await createExamApi(payload);
      }

      // Chuyển hướng bằng useNavigate sau khi lưu thành công
      navigate('/instructor/exams');
    } catch (err) {
      setApiError(err.message || 'Lưu đề thi thất bại');
    } finally {
      setSaving(false);
    }
  };

  if (loadingPage) {
    return <LoadingState label="Đang tải cấu hình đề thi..." />;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <Link to="/instructor/exams" className="btn-secondary !py-1.5 !px-3 text-xs mb-3">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Quay lại Quản lý đề thi</span>
        </Link>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          {isEditMode ? 'Chỉnh sửa Đề thi' : 'Tạo Đề thi Trực tuyến Mới'}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Thiết lập khung giờ mở/đóng, số lượt thi tối đa, chọn câu hỏi thủ công hoặc bốc ngẫu nhiên
        </p>
      </div>

      <AlertBanner type="error" message={apiError} onClose={() => setApiError('')} />

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Phần 1: Thông tin cơ bản & Thời gian */}
        <section className="card-surface p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2.5">
            1. Thông tin chung &amp; Thời gian mở đề
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <FormField id="exam-title" label="Tên kỳ thi / Đề thi" required error={errors.title}>
                <input
                  id="exam-title"
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="VD: Kiểm tra Giữa kỳ Lập trình Web"
                  className="input-field"
                />
              </FormField>
            </div>

            <FormField id="exam-code" label="Mã đề vào thi" required error={errors.examCode}>
              <div className="flex gap-1.5">
                <input
                  id="exam-code"
                  type="text"
                  value={form.examCode}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, examCode: e.target.value.toUpperCase() }))
                  }
                  className="input-field font-mono uppercase font-bold"
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({ ...prev, examCode: generateRandomExamCode() }))
                  }
                  className="btn-secondary !px-3"
                  title="Sinh mã ngẫu nhiên"
                >
                  <Dices className="w-4 h-4" />
                </button>
              </div>
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <FormField id="exam-subject" label="Môn học" required error={errors.subject}>
                <select
                  id="exam-subject"
                  value={form.subject}
                  onChange={(e) => handleSubjectChange(e.target.value)}
                  className="input-field"
                >
                  <option value="">-- Chọn môn học --</option>
                  {subjects.map((sub) => (
                    <option key={sub._id} value={sub._id}>
                      {sub.code} - {sub.name}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <FormField
              id="exam-duration"
              label="Thời gian làm (phút)"
              required
              error={errors.durationMinutes}
            >
              <input
                id="exam-duration"
                type="number"
                min={1}
                max={300}
                value={form.durationMinutes}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, durationMinutes: e.target.value }))
                }
                className="input-field font-bold"
              />
            </FormField>

            <FormField id="exam-max-attempts" label="Số lần thi tối đa" required>
              <input
                id="exam-max-attempts"
                type="number"
                min={1}
                max={20}
                value={form.maxAttempts}
                onChange={(e) => setForm((prev) => ({ ...prev, maxAttempts: e.target.value }))}
                className="input-field font-bold"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField id="exam-start" label="Giờ mở đề" required error={errors.startTime}>
              <input
                id="exam-start"
                type="datetime-local"
                value={form.startTime}
                onChange={(e) => setForm((prev) => ({ ...prev, startTime: e.target.value }))}
                className="input-field"
              />
            </FormField>

            <FormField id="exam-end" label="Giờ đóng đề" required error={errors.endTime}>
              <input
                id="exam-end"
                type="datetime-local"
                value={form.endTime}
                onChange={(e) => setForm((prev) => ({ ...prev, endTime: e.target.value }))}
                className="input-field"
              />
            </FormField>

            <FormField id="exam-pass-score" label="Điểm đạt (thang 10)">
              <input
                id="exam-pass-score"
                type="number"
                step="0.5"
                min={0}
                max={10}
                value={form.passScore}
                onChange={(e) => setForm((prev) => ({ ...prev, passScore: e.target.value }))}
                className="input-field"
              />
            </FormField>
          </div>

          <FormField id="exam-desc" label="Mô tả / Hướng dẫn thí sinh">
            <textarea
              id="exam-desc"
              rows={2}
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Ghi chú nội dung ôn tập hoặc quy định làm bài..."
              className="input-field resize-y"
            />
          </FormField>

          <div className="flex flex-wrap items-center gap-6 pt-2">
            <label htmlFor="chk-shuffle-q" className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                id="chk-shuffle-q"
                type="checkbox"
                checked={form.shuffleQuestions}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, shuffleQuestions: e.target.checked }))
                }
                className="w-4 h-4 rounded text-indigo-600"
              />
              <span>Trộn thứ tự câu hỏi cho mỗi thí sinh</span>
            </label>

            <label htmlFor="chk-shuffle-opt" className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                id="chk-shuffle-opt"
                type="checkbox"
                checked={form.shuffleOptions}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, shuffleOptions: e.target.checked }))
                }
                className="w-4 h-4 rounded text-indigo-600"
              />
              <span>Trộn thứ tự đáp án A/B/C/D</span>
            </label>
          </div>
        </section>

        {/* Phần 2: Nguồn câu hỏi (Chọn tay vs Bốc ngẫu nhiên) */}
        <section className="card-surface p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              2. Phương thức chọn câu hỏi vào đề
            </h2>

            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, selectionMode: 'manual' }))}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                  form.selectionMode === 'manual'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>Chọn tay câu hỏi</span>
              </button>

              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, selectionMode: 'random' }))}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                  form.selectionMode === 'random'
                    ? 'bg-white dark:bg-slate-900 text-violet-600 dark:text-violet-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Bốc ngẫu nhiên theo độ khó</span>
              </button>
            </div>
          </div>

          {form.selectionMode === 'manual' ? (
            <ManualQuestionSelector
              availableQuestions={subjectQuestions}
              selectedIds={form.questions}
              onChangeSelectedIds={(ids) => setForm((prev) => ({ ...prev, questions: ids }))}
              error={errors.questions}
            />
          ) : (
            <RandomQuestionConfigurator
              randomConfig={form.randomConfig}
              availableCounts={difficultyStats}
              onChangeConfig={(cfg) => setForm((prev) => ({ ...prev, randomConfig: cfg }))}
              error={errors.randomConfig}
            />
          )}
        </section>

        <div className="flex items-center justify-end gap-3">
          <Link to="/instructor/exams" className="btn-secondary">
            Hủy bỏ
          </Link>
          <button type="submit" disabled={saving} className="btn-primary !px-6">
            <Save className="w-4 h-4" />
            <span>{saving ? 'Đang lưu đề thi...' : isEditMode ? 'Lưu cập nhật đề thi' : 'Tạo đề thi'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
