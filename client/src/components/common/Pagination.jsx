import { ChevronLeft, ChevronRight } from 'lucide-react';

export const Pagination = ({ pagination, onPageChange }) => {
  if (!pagination || pagination.totalPages <= 1) return null;

  const { page, totalPages, total } = pagination;
  const pageNumbers = Array.from({ length: totalPages }, (_, idx) => idx + 1).filter(
    (num) => num === 1 || num === totalPages || Math.abs(num - page) <= 1
  );

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4">
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
        Trang <span className="font-bold text-slate-800 dark:text-slate-200">{page}</span> /{' '}
        {totalPages} — Tổng cộng <span className="font-bold">{total}</span> bản ghi
      </p>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="btn-secondary !px-2.5 !py-1.5"
          aria-label="Trang trước"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {pageNumbers.map((num, idx) => {
          const prevNum = pageNumbers[idx - 1];
          const showDots = prevNum && num - prevNum > 1;
          return (
            <span key={`page-item-${num}`} className="inline-flex items-center gap-1.5">
              {showDots && <span className="px-1 text-slate-400">…</span>}
              <button
                type="button"
                onClick={() => onPageChange(num)}
                className={`min-w-8 h-8 px-2.5 rounded-lg text-xs font-bold transition ${
                  num === page
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
              >
                {num}
              </button>
            </span>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="btn-secondary !px-2.5 !py-1.5"
          aria-label="Trang sau"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
