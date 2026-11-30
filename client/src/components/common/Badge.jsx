const VARIANT_CLASSES = {
  indigo:
    'bg-indigo-50 text-indigo-700 ring-indigo-600/20 dark:bg-indigo-950/70 dark:text-indigo-300 dark:ring-indigo-400/25',
  violet:
    'bg-violet-50 text-violet-700 ring-violet-600/20 dark:bg-violet-950/70 dark:text-violet-300 dark:ring-violet-400/25',
  emerald:
    'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/70 dark:text-emerald-300 dark:ring-emerald-400/25',
  amber:
    'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-950/70 dark:text-amber-300 dark:ring-amber-400/25',
  rose:
    'bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-950/70 dark:text-rose-300 dark:ring-rose-400/25',
  slate:
    'bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-600/30',
};

export const Badge = ({ children, variant = 'slate', className = '' }) => {
  const colorClasses = VARIANT_CLASSES[variant] || VARIANT_CLASSES.slate;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ring-1 ring-inset ${colorClasses} ${className}`}
    >
      {children}
    </span>
  );
};
