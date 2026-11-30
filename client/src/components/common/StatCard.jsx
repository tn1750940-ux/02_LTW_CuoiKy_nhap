const COLOR_MAP = {
  indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400',
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/70 dark:text-amber-400',
  rose: 'bg-rose-50 text-rose-600 dark:bg-rose-950/70 dark:text-rose-400',
  violet: 'bg-violet-50 text-violet-600 dark:bg-violet-950/70 dark:text-violet-400',
};

export const StatCard = ({ icon: Icon, label, value, subtext = '', color = 'indigo' }) => (
  <div className="card-surface p-5 flex items-start justify-between gap-4">
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1.5">{value}</p>
      {subtext && (
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{subtext}</p>
      )}
    </div>
    {Icon && (
      <div
        className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
          COLOR_MAP[color] || COLOR_MAP.indigo
        }`}
      >
        <Icon className="w-5 h-5" />
      </div>
    )}
  </div>
);
