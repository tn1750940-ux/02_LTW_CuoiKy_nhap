import { useState, useCallback } from 'react';
import {
  UserPlus,
  Users,
  GraduationCap,
  BookOpen,
  ShieldCheck,
  Pencil,
  Lock,
  Unlock,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDebounce } from '../../hooks/useDebounce';
import { useFetch } from '../../hooks/useFetch';
import {
  fetchUsersApi,
  createUserApi,
  updateUserApi,
  toggleUserStatusApi,
  deleteUserApi,
} from '../../services/userService';
import { StatCard } from '../../components/common/StatCard';
import { SearchFilterBar } from '../../components/common/SearchFilterBar';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { Badge } from '../../components/common/Badge';
import { AlertBanner } from '../../components/common/AlertBanner';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { UserFormModal } from '../../components/admin/UserFormModal';
import { formatDateTime, ROLE_META } from '../../utils/formatters';

export const AdminUsersPage = () => {
  const { user: currentAdmin } = useAuth();

  const [keyword, setKeyword] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [deletingUser, setDeletingUser] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [banner, setBanner] = useState({ type: '', message: '' });

  const debouncedKeyword = useDebounce(keyword, 350);

  const fetchUsers = useCallback(
    () =>
      fetchUsersApi({
        page,
        limit: 8,
        keyword: debouncedKeyword,
        role: roleFilter,
        status: statusFilter,
      }),
    [page, debouncedKeyword, roleFilter, statusFilter]
  );

  const { data, loading, error, refetch } = useFetch(fetchUsers, [
    page,
    debouncedKeyword,
    roleFilter,
    statusFilter,
  ]);

  const handleSaveUser = async (payload) => {
    if (editingUser) {
      await updateUserApi(editingUser._id, payload);
      setBanner({ type: 'success', message: 'Đã cập nhật thông tin tài khoản!' });
    } else {
      await createUserApi(payload);
      setBanner({ type: 'success', message: 'Đã tạo tài khoản mới thành công!' });
    }
    refetch();
  };

  const handleToggleLock = async (targetUser) => {
    try {
      const res = await toggleUserStatusApi(targetUser._id);
      setBanner({
        type: 'success',
        message: res.user.isActive
          ? `Đã mở khóa tài khoản ${targetUser.email}`
          : `Đã khóa tài khoản ${targetUser.email}`,
      });
      refetch();
    } catch (err) {
      setBanner({ type: 'error', message: err.message || 'Thao tác thất bại' });
    }
  };

  const handleDeleteUser = async () => {
    if (!deletingUser) return;
    setDeleting(true);
    try {
      await deleteUserApi(deletingUser._id);
      setDeletingUser(null);
      setBanner({ type: 'success', message: 'Đã xóa tài khoản khỏi hệ thống' });
      refetch();
    } catch (err) {
      setBanner({ type: 'error', message: err.message || 'Không thể xóa tài khoản' });
      setDeletingUser(null);
    } finally {
      setDeleting(false);
    }
  };

  const counts = data?.roleCounts || { student: 0, instructor: 0, admin: 0 };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Quản lý Tài khoản Người dùng
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Cấp quyền Thí sinh / Giảng viên / Admin, khóa hoặc mở khóa tài khoản
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingUser(null);
            setModalOpen(true);
          }}
          className="btn-primary"
        >
          <UserPlus className="w-4 h-4" />
          <span>Tạo tài khoản</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={GraduationCap}
          label="Tài khoản Thí sinh"
          value={counts.student}
          color="indigo"
        />
        <StatCard
          icon={BookOpen}
          label="Tài khoản Giảng viên"
          value={counts.instructor}
          color="violet"
        />
        <StatCard
          icon={ShieldCheck}
          label="Quản trị viên (Admin)"
          value={counts.admin}
          color="rose"
        />
      </div>

      <AlertBanner
        type={banner.type}
        message={banner.message}
        onClose={() => setBanner({ type: '', message: '' })}
      />
      <AlertBanner type="error" message={error} />

      <SearchFilterBar
        searchId="admin-user-search"
        keyword={keyword}
        onKeywordChange={(val) => {
          setKeyword(val);
          setPage(1);
        }}
        placeholder="Tìm theo họ tên, email hoặc mã sinh viên..."
        onReset={() => {
          setKeyword('');
          setRoleFilter('');
          setStatusFilter('');
          setPage(1);
        }}
      >
        <label htmlFor="admin-role-filter" className="sr-only">
          Vai trò
        </label>
        <select
          id="admin-role-filter"
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          className="input-field sm:w-44"
        >
          <option value="">Tất cả vai trò</option>
          <option value="student">Thí sinh</option>
          <option value="instructor">Giảng viên</option>
          <option value="admin">Admin</option>
        </select>

        <label htmlFor="admin-status-filter" className="sr-only">
          Trạng thái
        </label>
        <select
          id="admin-status-filter"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="input-field sm:w-44"
        >
          <option value="">Mọi trạng thái</option>
          <option value="active">Đang hoạt động</option>
          <option value="locked">Đang bị khóa</option>
        </select>
      </SearchFilterBar>

      {loading ? (
        <LoadingState label="Đang tải danh sách tài khoản..." />
      ) : !data?.items?.length ? (
        <EmptyState icon={Users} title="Không tìm thấy tài khoản nào" />
      ) : (
        <>
          <div className="card-surface overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4 font-bold">Họ tên &amp; Email</th>
                    <th className="py-3.5 px-4 font-bold">Mã định danh</th>
                    <th className="py-3.5 px-4 font-bold">Vai trò</th>
                    <th className="py-3.5 px-4 font-bold">Trạng thái</th>
                    <th className="py-3.5 px-4 font-bold">Ngày tạo</th>
                    <th className="py-3.5 px-4 font-bold text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {data.items.map((u) => {
                    const roleInfo = ROLE_META[u.role] || ROLE_META.student;
                    const isSelf = u._id === currentAdmin?._id;
                    return (
                      <tr
                        key={u._id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition"
                      >
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-slate-900 dark:text-white">{u.fullName}</p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs font-semibold">
                          {u.studentCode || '—'}
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge variant={roleInfo.variant}>{roleInfo.label}</Badge>
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge variant={u.isActive ? 'emerald' : 'rose'}>
                            {u.isActive ? 'Hoạt động' : 'Đã khóa'}
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-500">
                          {formatDateTime(u.createdAt)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingUser(u);
                                setModalOpen(true);
                              }}
                              className="btn-secondary !py-1.5 !px-2.5 text-xs"
                              title="Chỉnh sửa"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>

                            {!isSelf && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleToggleLock(u)}
                                  className="btn-secondary !py-1.5 !px-2.5 text-xs"
                                  title={u.isActive ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                                >
                                  {u.isActive ? (
                                    <Lock className="w-3.5 h-3.5 text-amber-600" />
                                  ) : (
                                    <Unlock className="w-3.5 h-3.5 text-emerald-600" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeletingUser(u)}
                                  className="btn-secondary !py-1.5 !px-2.5 text-xs text-rose-600"
                                  title="Xóa tài khoản"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination pagination={data.pagination} onPageChange={setPage} />
        </>
      )}

      <UserFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialUser={editingUser}
        onSave={handleSaveUser}
      />

      <ConfirmModal
        isOpen={Boolean(deletingUser)}
        onClose={() => setDeletingUser(null)}
        onConfirm={handleDeleteUser}
        title="Xóa tài khoản"
        confirmLabel="Xóa tài khoản"
        loading={deleting}
        message={`Bạn có chắc muốn xóa tài khoản "${deletingUser?.fullName}" (${deletingUser?.email})?`}
      />
    </div>
  );
};
