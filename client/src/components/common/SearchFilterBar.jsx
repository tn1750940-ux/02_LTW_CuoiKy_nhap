import { Search, RotateCcw } from 'lucide-react';

export const SearchFilterBar = ({
  searchId = 'search-keyword',
  keyword,
  onKeywordChange,
  placeholder = 'Tìm kiếm...',
  onReset,
  children,
}) => (
  <div className="card-surface p-4 flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
    <div className="relative flex-1">
      <label htmlFor={searchId} className="sr-only">
        {placeholder}
      </label>
      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        id={searchId}
        type="text"
        value={keyword}
        onChange={(e) => onKeywordChange(e.target.value)}
        placeholder={placeholder}
        className="input-field !pl-10"
      />
    </div>

    {children && <div className="flex flex-wrap items-center gap-2.5">{children}</div>}

    {onReset && (
      <button
        type="button"
        onClick={onReset}
        className="btn-secondary shrink-0"
        title="Đặt lại bộ lọc"
      >
        <RotateCcw className="w-4 h-4" />
        <span className="sm:inline">Đặt lại</span>
      </button>
    )}
  </div>
);
