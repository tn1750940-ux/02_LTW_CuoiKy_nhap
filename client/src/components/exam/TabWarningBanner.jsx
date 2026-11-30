import { EyeOff } from 'lucide-react';

export const TabWarningBanner = ({ tabSwitchCount }) => {
  if (!tabSwitchCount || tabSwitchCount <= 0) return null;

  return (
    <div
      role="status"
      className="mb-4 px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 flex items-center gap-3 text-xs sm:text-sm text-amber-800 dark:text-amber-200"
    >
      <EyeOff className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
      <p>
        <strong>Cảnh báo giám sát phòng thi:</strong> Hệ thống đã ghi nhận bạn rời khỏi tab làm bài{' '}
        <strong className="underline">{tabSwitchCount} lần</strong>. Thông tin này được gửi tới bảng điểm của giảng viên.
      </p>
    </div>
  );
};
