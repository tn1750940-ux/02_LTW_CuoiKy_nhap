import { Shuffle } from 'lucide-react';
import { FormField } from '../common/FormField';

/**
 * Bộ cấu hình bốc ngẫu nhiên N câu theo từng mức độ khó (Easy / Medium / Hard).
 */
export const RandomQuestionConfigurator = ({
  randomConfig,
  availableCounts = { easy: 0, medium: 0, hard: 0 },
  onChangeConfig,
  error = '',
}) => {
  const handleNumberChange = (level, rawVal) => {
    const parsed = Math.max(0, Number.parseInt(rawVal, 10) || 0);
    onChangeConfig({
      ...randomConfig,
      [level]: parsed,
    });
  };

  const totalRandom =
    (Number(randomConfig.easy) || 0) +
    (Number(randomConfig.medium) || 0) +
    (Number(randomConfig.hard) || 0);

  return (
    <div className="p-5 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-200/80 dark:border-violet-900/60 space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 text-sm font-bold text-violet-900 dark:text-violet-200">
          <Shuffle className="w-4 h-4 text-violet-600 dark:text-violet-400" />
          <span>Cấu hình số câu bốc ngẫu nhiên theo độ khó</span>
        </div>
        <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-violet-600 text-white">
          Tổng số câu đề thi: {totalRandom} câu
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <FormField
          id="rand-easy"
          label={`Số câu Dễ (Kho có: ${availableCounts.easy})`}
          error={
            randomConfig.easy > availableCounts.easy
              ? `Vượt quá ${availableCounts.easy} câu hiện có`
              : ''
          }
        >
          <input
            id="rand-easy"
            type="number"
            min={0}
            max={availableCounts.easy}
            value={randomConfig.easy}
            onChange={(e) => handleNumberChange('easy', e.target.value)}
            className="input-field font-bold"
          />
        </FormField>

        <FormField
          id="rand-medium"
          label={`Số câu Trung bình (Kho có: ${availableCounts.medium})`}
          error={
            randomConfig.medium > availableCounts.medium
              ? `Vượt quá ${availableCounts.medium} câu hiện có`
              : ''
          }
        >
          <input
            id="rand-medium"
            type="number"
            min={0}
            max={availableCounts.medium}
            value={randomConfig.medium}
            onChange={(e) => handleNumberChange('medium', e.target.value)}
            className="input-field font-bold"
          />
        </FormField>

        <FormField
          id="rand-hard"
          label={`Số câu Khó (Kho có: ${availableCounts.hard})`}
          error={
            randomConfig.hard > availableCounts.hard
              ? `Vượt quá ${availableCounts.hard} câu hiện có`
              : ''
          }
        >
          <input
            id="rand-hard"
            type="number"
            min={0}
            max={availableCounts.hard}
            value={randomConfig.hard}
            onChange={(e) => handleNumberChange('hard', e.target.value)}
            className="input-field font-bold"
          />
        </FormField>
      </div>

      <p className="text-xs text-slate-600 dark:text-slate-400">
        Mỗi khi thí sinh bắt đầu làm bài, hệ thống sử dụng toán tử <code>$sample</code> trong MongoDB để rút ngẫu nhiên bộ câu hỏi riêng theo đúng cơ cấu trên.
      </p>

      {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  );
};
