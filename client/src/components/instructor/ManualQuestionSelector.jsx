import { useState, useMemo } from 'react';
import { Search, CheckSquare, Square, Sparkles } from 'lucide-react';
import { Badge } from '../common/Badge';
import { DIFFICULTY_META } from '../../utils/formatters';

/**
 * Bộ chọn câu hỏi thủ công cho Đề thi (sử dụng `useMemo` lọc danh sách mượt mà).
 */
export const ManualQuestionSelector = ({
  availableQuestions = [],
  selectedIds = [],
  onChangeSelectedIds,
  error = '',
}) => {
  const [keyword, setKeyword] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('');

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const filteredQuestions = useMemo(() => {
    return availableQuestions.filter((q) => {
      if (difficultyFilter && q.difficulty !== difficultyFilter) return false;
      if (keyword.trim() && !q.content.toLowerCase().includes(keyword.trim().toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [availableQuestions, keyword, difficultyFilter]);

  const toggleOne = (questionId) => {
    if (selectedSet.has(questionId)) {
      onChangeSelectedIds(selectedIds.filter((id) => id !== questionId));
    } else {
      onChangeSelectedIds([...selectedIds, questionId]);
    }
  };

  const handleSelectAllFiltered = () => {
    const merged = new Set([...selectedIds, ...filteredQuestions.map((q) => q._id)]);
    onChangeSelectedIds([...merged]);
  };

  const handleClearAll = () => {
    onChangeSelectedIds([]);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
          Đã chọn:{' '}
          <span className="text-indigo-600 dark:text-indigo-400">{selectedIds.length}</span> /{' '}
          {availableQuestions.length} câu hỏi của môn học
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSelectAllFiltered}
            className="btn-secondary !py-1.5 !px-3 text-xs"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            <span>Chọn tất cả đang lọc</span>
          </button>
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="btn-secondary !py-1.5 !px-3 text-xs text-rose-600"
            >
              Bỏ chọn hết
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <label htmlFor="manual-q-search" className="sr-only">
            Lọc câu hỏi theo nội dung
          </label>
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="manual-q-search"
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm nội dung câu hỏi trong môn..."
            className="input-field !pl-9 !py-2"
          />
        </div>

        <label htmlFor="manual-q-diff" className="sr-only">
          Lọc độ khó
        </label>
        <select
          id="manual-q-diff"
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
          className="input-field sm:w-44 !py-2"
        >
          <option value="">Tất cả độ khó</option>
          <option value="easy">Dễ</option>
          <option value="medium">Trung bình</option>
          <option value="hard">Khó</option>
        </select>
      </div>

      <div className="max-h-80 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
        {filteredQuestions.length === 0 ? (
          <p className="p-6 text-center text-xs text-slate-500">
            Không có câu hỏi nào khớp bộ lọc trong môn học này.
          </p>
        ) : (
          filteredQuestions.map((q) => {
            const checked = selectedSet.has(q._id);
            const diffMeta = DIFFICULTY_META[q.difficulty] || DIFFICULTY_META.medium;
            return (
              <div
                key={q._id}
                onClick={() => toggleOne(q._id)}
                className={`p-3.5 flex items-start gap-3 cursor-pointer transition ${
                  checked
                    ? 'bg-indigo-50/70 dark:bg-indigo-950/30'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                {checked ? (
                  <CheckSquare className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-100 leading-snug">
                    {q.content}
                  </p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <Badge variant={diffMeta.variant}>{diffMeta.label}</Badge>
                    <Badge variant="slate">
                      {q.type === 'multiple' ? 'Nhiều đáp án' : '1 đáp án'}
                    </Badge>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  );
};
