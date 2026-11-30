import { Inbox } from 'lucide-react';

export const EmptyState = ({
  icon: CustomIcon = Inbox,
  title = 'Chưa có dữ liệu',
  description = 'Không tìm thấy bản ghi nào phù hợp với điều kiện lọc hiện tại.',
  action = null,
}) => (
  <div className="card-surface flex flex-col items-center justify-center text-center py-14 px-6">
    <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4">
      <CustomIcon className="w-7 h-7" />
    </div>
    <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">{title}</h3>
    <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mb-5">{description}</p>
    {action}
  </div>
);
