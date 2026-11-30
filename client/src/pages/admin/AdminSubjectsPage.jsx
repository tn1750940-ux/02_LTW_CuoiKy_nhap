import { useState, useCallback } from 'react';
import { Plus, Layers, Pencil, Trash2 } from 'lucide-react';
import { useDebounce } from '../../hooks/useDebounce';
import { useFetch } from '../../hooks/useFetch';
import {
  fetchSubjectsApi,
  createSubjectApi,
  updateSubjectApi,
  deleteSubjectApi,
} from '../../services/subjectService';
import { SearchFilterBar } from '../../components/common/SearchFilterBar';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { Badge } from '../../components/common/Badge';
import { AlertBanner } from '../../components/common/AlertBanner';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { SubjectFormModal } from '../../components/admin/SubjectFormModal';

export const AdminSubjectsPage = () => {
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [deletingSubject, setDeletingSubject] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [banner, setBanner] = useState({ type: '', message: '' });

  const debouncedKeyword = useDebounce(keyword, 350);

  const fetchSubjects = useCallback(
    () => fetchSubjectsApi({ page, limit: 8, keyword: debouncedKeyword }),
    [page, debouncedKeyword]
  );

  const { data, loading, error, refetch } = useFetch(fetchSubjects, [page, debouncedKeyword]);

  const handleSaveSubject = async (payload) => {
    if (editingSubject) {
      await updateSubjectApi(editingSubject._id, payload);
      setBanner({ type: 'success', message: 'Đã cập nhật thông tin môn học!' });
    } else {
      await createSubjectApi(payload);
      setBanner({ type: 'success', message: 'Đã thêm môn học mới!' });
    }
    refetch();
  };

  const handleDeleteSubject = async () => {
    if (!deletingSubject) return;
    setDeleting(true);
    try {
      await deleteSubjectApi(deletingSubject._id);
      setDeletingSubject(null);
      setBanner({ type: 'success', message: 'Đã xóa môn học thành công' });
      refetch();
    } catch (err) {
      setBanner({ type: 'error', message: err.message || 'Không thể xóa môn học' });
      setDeletingSubject(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Quản lý Danh mục Môn học
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Tổ chức học phần liên kết với ngân hàng câu hỏi và các kỳ thi trực tuyến
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingSubject(null);
            setModalOpen(true);
          }}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm môn học</span>
        </button>
      </div>

      <AlertBanner
        type={banner.type}
        message={banner.message}
        onClose={() => setBanner({ type: '', message: '' })}
      />
      <AlertBanner type="error" message={error} />

      <SearchFilterBar
        searchId="admin-subject-search"
        keyword={keyword}
        onKeywordChange={(val) => {
          setKeyword(val);
          setPage(1);
        }}
        placeholder="Tìm theo mã học phần hoặc tên môn học..."
        onReset={() => {
          setKeyword('');
          setPage(1);
        }}
      />

      {loading ? (
        <LoadingState label="Đang tải danh mục môn học..." />
      ) : !data?.items?.length ? (
        <EmptyState icon={Layers} title="Chưa có môn học nào" />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.items.map((sub) => (
              <article key={sub._id} className="card-surface p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="indigo" className="font-mono">
                      {sub.code}
                    </Badge>
                    <Badge variant="slate">{sub.credits} tín chỉ</Badge>
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">{sub.name}</h2>
                  {sub.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {sub.description}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <span>{sub.questionCount || 0} câu hỏi</span>
                    <span>•</span>
                    <span>{sub.examCount || 0} đề thi</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSubject(sub);
                        setModalOpen(true);
                      }}
                      className="btn-secondary !py-1.5 !px-3 text-xs"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Sửa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingSubject(sub)}
                      className="btn-secondary !py-1.5 !px-3 text-xs text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xóa</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <Pagination pagination={data.pagination} onPageChange={setPage} />
        </>
      )}

      <SubjectFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialSubject={editingSubject}
        onSave={handleSaveSubject}
      />

      <ConfirmModal
        isOpen={Boolean(deletingSubject)}
        onClose={() => setDeletingSubject(null)}
        onConfirm={handleDeleteSubject}
        title="Xóa môn học"
        confirmLabel="Xóa môn học"
        loading={deleting}
        message={`Bạn có chắc muốn xóa môn học "${deletingSubject?.code} - ${deletingSubject?.name}"?`}
      />
    </div>
  );
};
