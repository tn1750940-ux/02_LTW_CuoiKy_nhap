/**
 * Bao bọc ô nhập liệu chuẩn HTML ngữ nghĩa (<label htmlFor="..."> + thông báo lỗi bên dưới).
 */
export const FormField = ({ id, label, required = false, error = '', hint = '', children }) => (
  <div className="space-y-1.5">
    {label && (
      <label
        htmlFor={id}
        className="block text-sm font-semibold text-slate-700 dark:text-slate-200"
      >
        {label}
        {required && <span className="text-rose-500 ml-1">*</span>}
      </label>
    )}
    {children}
    {hint && !error && <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
    {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}
  </div>
);
