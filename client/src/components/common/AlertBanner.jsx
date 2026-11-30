import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';

const STYLES = {
  error: {
    box: 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/50 dark:border-rose-900 dark:text-rose-200',
    Icon: AlertCircle,
  },
  success: {
    box: 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-900 dark:text-emerald-200',
    Icon: CheckCircle2,
  },
  warning: {
    box: 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/50 dark:border-amber-900 dark:text-amber-200',
    Icon: AlertTriangle,
  },
  info: {
    box: 'bg-indigo-50 border-indigo-200 text-indigo-800 dark:bg-indigo-950/50 dark:border-indigo-900 dark:text-indigo-200',
    Icon: Info,
  },
};

export const AlertBanner = ({ type = 'info', message, onClose }) => {
  if (!message) return null;
  const { box, Icon } = STYLES[type] || STYLES.info;

  return (
    <div role="alert" className={`flex items-start gap-3 p-4 rounded-xl border text-sm ${box}`}>
      <Icon className="w-5 h-5 shrink-0 mt-0.5" />
      <p className="flex-1 font-medium leading-relaxed">{message}</p>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="p-0.5 rounded-lg opacity-70 hover:opacity-100 transition"
          aria-label="Đóng thông báo"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
