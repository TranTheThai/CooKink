import React, { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { adminApi, type AdminUserItem, type AdminUserAction } from '../../../services/admin';
import AdminDataTable, { type AdminDataTableColumn } from '../components/AdminDataTable';
import AdminStatusBadge from '../components/AdminStatusBadge';
import AdminPagination from '../components/AdminPagination';
import AdminFilterBar, { type FilterConfig } from '../components/AdminFilterBar';
import AdminDetailDrawer from '../components/AdminDetailDrawer';
import AdminBulkActionBar, { type AdminBulkAction } from '../components/AdminBulkActionBar';
import UserAvatar from '../../../components/ui/UserAvatar';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import { Lock, Unlock, Trash2, Calendar, AlertTriangle, Clock } from 'lucide-react';

const formatDate = (value?: string | null) => {
  if (!value) return '-';
  return new Intl.DateTimeFormat('vi-VN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
};

const AdminUsersPage: React.FC = () => {
  const { t } = useTranslation();
  const { token } = useAuth();
  const { showToast } = useToast();

  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Pagination State
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);

  // Filter & Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState(''); // Visual only

  // Selection & Drawer State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedUser, setSelectedUser] = useState<AdminUserItem | null>(null);

  // Confirm Dialog State
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    title: string;
    description: string;
    action: AdminUserAction | null;
  }>({
    open: false,
    title: '',
    description: '',
    action: null,
  });

  const fetchUsers = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    let cancelled = false;

    try {
      const data = await adminApi.listUsers(
        {
          page,
          limit: pageSize,
          search: searchQuery,
          role: roleFilter as 'user' | 'admin' | undefined,
        },
        token,
      );

      if (!cancelled) {
        setUsers(data.items || []);
        setTotalPages(data.totalPages || 1);
      }
    } catch (error: any) {
      if (!cancelled) {
        showToast({
          title: t('admin.users.loadErrorTitle'),
          variant: 'error',
        });
      }
    } finally {
      if (!cancelled) {
        setLoading(false);
      }
    }

    return () => {
      cancelled = true;
    };
  }, [page, pageSize, searchQuery, roleFilter, token, showToast, t]);

  useEffect(() => {
    const cleanup = fetchUsers();
    return () => {
      cleanup.then((cancel) => cancel && cancel());
    };
  }, [fetchUsers]);

  // Handlers to reset page on filter change
  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    setPage(1);
  };

  const handleRoleChange = (role: string) => {
    setRoleFilter(role);
    setPage(1);
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setRoleFilter('');
    setStatusFilter('');
    setPage(1);
  };

  const handleUIOnlyAction = (actionName: string) => {
    showToast({
      title: 'Chức năng đang phát triển',
      message: `Tính năng "${actionName}" hiện chưa khả dụng.`,
      variant: 'info',
    });
  };

  const handleUserAction = async (action: AdminUserAction) => {
    if (!selectedUser || !token) return;

    // Prevent blocking admin or self-blocking logic can also be validated in UI
    if (selectedUser.role === 'admin') {
      showToast({
        title: 'Cảnh báo',
        message: 'Không thể thao tác trên tài khoản Admin.',
        variant: 'error',
      });
      setConfirmDialog((prev) => ({ ...prev, open: false }));
      return;
    }

    setActionLoading(true);
    try {
      const res = await adminApi.actionUser(selectedUser._id, action, token);
      showToast({ title: 'Thành công', message: res.message, variant: 'success' });
      setSelectedUser(null);
      setConfirmDialog((prev) => ({ ...prev, open: false }));
      fetchUsers();
    } catch (error: any) {
      showToast({
        title: 'Thất bại',
        message: error.response?.data?.message || 'Có lỗi xảy ra',
        variant: 'error',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const openConfirmDialog = (action: AdminUserAction) => {
    if (action === 'block') {
      setConfirmDialog({
        open: true,
        title: 'Khóa tài khoản',
        description: `Bạn có chắc chắn muốn khóa tài khoản "${selectedUser?.name}" không? Người dùng sẽ không thể đăng nhập hay tương tác trên hệ thống.`,
        action: 'block',
      });
    } else {
      setConfirmDialog({
        open: true,
        title: 'Mở khóa tài khoản',
        description: `Bạn có chắc chắn muốn mở khóa tài khoản "${selectedUser?.name}" không? Người dùng sẽ có thể đăng nhập lại bình thường.`,
        action: 'unblock',
      });
    }
  };

  const filters: FilterConfig[] = [
    {
      key: 'role',
      label: 'Vai trò',
      value: roleFilter,
      onChange: handleRoleChange,
      options: [
        { value: 'user', label: 'Người dùng' },
        { value: 'admin', label: 'Quản trị viên' },
      ],
    },
    {
      key: 'status',
      label: 'Trạng thái',
      value: statusFilter,
      onChange: (val) => setStatusFilter(val),
      isUnsupported: true, // Will show toast instead of filtering
      options: [
        { value: 'active', label: 'Hoạt động' },
        { value: 'blocked', label: 'Bị khóa' },
      ],
    },
  ];

  const columns: AdminDataTableColumn<AdminUserItem>[] = [
    {
      key: 'user',
      header: t('admin.users.columns.name'),
      render: (row) => (
        <div className="flex items-center gap-3">
          <UserAvatar
            src={row.avatarUrl}
            name={row.name}
            size="md"
            className="h-10 w-10 shrink-0"
          />
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-900">{row.name}</p>
            <p className="truncate text-xs text-slate-500">
              {row.username ? `@${row.username}` : row.email}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: t('admin.users.columns.role'),
      render: (row) => <AdminStatusBadge status={row.role} />,
    },
    {
      key: 'status',
      header: t('admin.common.columns.status'),
      render: (row) => <AdminStatusBadge status={row.status} />,
    },
    {
      key: 'warning',
      header: 'Cảnh cáo',
      className: 'text-center',
      render: (row) => (
        <span
          className={`inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs font-medium ${
            row.warningCount > 0 ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-600'
          }`}
        >
          {row.warningCount}
        </span>
      ),
    },
    {
      key: 'joinedAt',
      header: t('admin.users.columns.joined'),
      render: (row) => <span className="text-slate-500">{formatDate(row.joinedAt)}</span>,
    },
  ];

  const bulkActions: AdminBulkAction[] = [
    {
      label: 'Khóa tài khoản',
      icon: <Lock size={16} />,
      variant: 'warning',
      onClick: () => handleUIOnlyAction('Khóa nhiều tài khoản'),
    },
    {
      label: 'Xóa người dùng',
      icon: <Trash2 size={16} />,
      variant: 'danger',
      onClick: () => handleUIOnlyAction('Xóa nhiều tài khoản'),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{t('admin.users.title')}</h2>
        <p className="text-sm text-slate-500 mt-1">
          Giám sát và quản lý tài khoản người dùng trong hệ thống CooKink.
        </p>
      </div>

      <AdminFilterBar
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        searchPlaceholder="Tìm theo tên, email, username..."
        filters={filters}
        onReset={handleResetFilters}
        disabled={loading}
      />

      <AdminPagination
        page={page}
        totalPages={totalPages}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={handlePageSizeChange}
        disabled={loading}
      />

      <AdminDataTable
        columns={columns}
        rows={users}
        keyExtractor={(row) => row._id}
        loading={loading}
        selectable={true}
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        onRowClick={(row) => setSelectedUser(row)}
        emptyMessage={loading ? t('admin.common.loading') : t('admin.common.noData')}
      />

      <AdminBulkActionBar
        selectedCount={selectedIds.length}
        onClearSelection={() => setSelectedIds([])}
        actions={bulkActions}
      />

      <AdminDetailDrawer
        isOpen={!!selectedUser}
        onClose={() => setSelectedUser(null)}
        title="Chi tiết người dùng"
        footer={
          <div className="flex items-center justify-end gap-3">
            {selectedUser?.status === 'active' ? (
              <button
                onClick={() => openConfirmDialog('block')}
                disabled={actionLoading || selectedUser?.role === 'admin'}
                className="flex items-center gap-2 rounded-xl bg-orange-100 px-4 py-2.5 text-sm font-semibold text-orange-700 transition hover:bg-orange-200 disabled:opacity-50"
              >
                <Lock size={16} /> Khóa
              </button>
            ) : (
              <button
                onClick={() => openConfirmDialog('unblock')}
                disabled={actionLoading || selectedUser?.role === 'admin'}
                className="flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 disabled:opacity-50"
              >
                <Unlock size={16} /> Mở khóa
              </button>
            )}
            <button
              onClick={() => handleUIOnlyAction('Xóa người dùng')}
              className="flex items-center gap-2 rounded-xl bg-red-100 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-200 disabled:opacity-50"
            >
              <Trash2 size={16} /> Xóa mềm
            </button>
          </div>
        }
      >
        {selectedUser && (
          <div className="flex flex-col gap-6">
            <div className="flex items-center gap-4">
              <UserAvatar
                src={selectedUser.avatarUrl}
                name={selectedUser.name}
                size="xl"
                className="h-20 w-20 ring-4 ring-slate-50"
              />
              <div>
                <h3 className="text-xl font-bold text-slate-900">{selectedUser.name}</h3>
                <p className="text-sm font-medium text-slate-500">
                  @{selectedUser.username || selectedUser._id.slice(-6)}
                </p>
                <div className="mt-2 flex gap-2">
                  <AdminStatusBadge status={selectedUser.role} />
                  <AdminStatusBadge status={selectedUser.status} />
                </div>
              </div>
            </div>

            <div className="grid gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-5">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Email
                </p>
                <p className="text-sm font-medium text-slate-900">{selectedUser.email}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <AlertTriangle size={14} /> Cảnh báo
                  </p>
                  <p className="text-sm font-medium text-slate-900">
                    {selectedUser.warningCount} lần
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <Calendar size={14} /> Tham gia
                  </p>
                  <p className="text-sm font-medium text-slate-900">
                    {formatDate(selectedUser.joinedAt)}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                  <Clock size={14} /> Cập nhật gần nhất
                </p>
                <p className="text-sm font-medium text-slate-900">
                  {formatDate(selectedUser.updatedAt)}
                </p>
              </div>
            </div>
          </div>
        )}
      </AdminDetailDrawer>
      <ConfirmDialog
        open={confirmDialog.open}
        title={confirmDialog.title}
        description={confirmDialog.description}
        variant={confirmDialog.action === 'block' ? 'danger' : 'success'}
        confirmLabel="Xác nhận"
        isLoading={actionLoading}
        onConfirm={() => confirmDialog.action && handleUserAction(confirmDialog.action)}
        onCancel={() => setConfirmDialog((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
};

export default AdminUsersPage;
