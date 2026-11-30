import { Link } from 'react-router-dom';
import { Compass, Home } from 'lucide-react';

export const NotFoundPage = () => (
  <div className="py-16 text-center max-w-md mx-auto space-y-5">
    <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
      <Compass className="w-8 h-8" />
    </div>
    <div className="space-y-1.5">
      <p className="text-sm font-extrabold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
        Lỗi 404
      </p>
      <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
        Trang không tồn tại
      </h1>
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Đường dẫn bạn truy cập không đúng hoặc tài nguyên đã được di chuyển.
      </p>
    </div>
    <div>
      <Link to="/exams" className="btn-primary">
        <Home className="w-4 h-4" />
        <span>Quay về Danh sách kỳ thi</span>
      </Link>
    </div>
  </div>
);
