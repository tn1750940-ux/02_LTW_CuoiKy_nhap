import { Loader2 } from 'lucide-react';

export const LoadingState = ({ label = 'Đang tải dữ liệu...' }) => (
  <div className="flex flex-col items-center justify-center py-16 text-slate-500 dark:text-slate-400">
    <Loader2 className="w-8 h-8 text-indigo-600 dark:text-indigo-400 animate-spin mb-3" />
    <p className="text-sm font-medium">{label}</p>
  </div>
);
