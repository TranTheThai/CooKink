import React, { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { adminApi, type AdminRecipeItem, type AdminContentAction } from '../../../services/admin';
import AdminDataTable, { type AdminDataTableColumn } from '../components/AdminDataTable';
import AdminStatusBadge from '../components/AdminStatusBadge';
import AdminPagination from '../components/AdminPagination';
import AdminFilterBar, { type FilterConfig } from '../components/AdminFilterBar';
import AdminDetailDrawer from '../components/AdminDetailDrawer';
import AdminBulkActionBar, { type AdminBulkAction } from '../components/AdminBulkActionBar';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import {
  CheckCircle,
  EyeOff,
  Trash2,
  Eye,
  Star,
  Flag,
  Globe,
  Lock,
  Calendar,
  Clock,
  BookOpen,
} from 'lucide-react';

const formatDateTime = (value?: string | null) => {
  if (!value) return '-';
  return new Intl.DateTimeFormat('vi-VN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
};

const AdminRecipesPage: React.FC = () => {
  const { t } = useTranslation();
  const { token } = useAuth();
  const { showToast } = useToast();

  const [recipes, setRecipes] = useState<AdminRecipeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [stats, setStats] = useState<{ total: number; pending: number } | null>(null);

  // Pagination State
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);

  const [searchQuery, setSearchQuery] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortOrder, setSortOrder] = useState('updated_desc');

  // Selection & Drawer State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedRecipe, setSelectedRecipe] = useState<AdminRecipeItem | null>(null);

  // Confirm Dialog State
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    title: string;
    description: string;
    action: AdminContentAction | null;
  }>({
    open: false,
    title: '',
    description: '',
    action: null,
  });

  // Fetch Stats (Dashboard data)
  useEffect(() => {
    let cancelled = false;
    const loadStats = async () => {
      if (!token) return;
      try {
        const dashboard = await adminApi.getDashboard(token);
        if (!cancelled && dashboard?.stats) {
          setStats({
            total: dashboard.stats.totalRecipes,
            pending: dashboard.stats.pendingRecipes,
          });
        }
      } catch (error) {
        // silently ignore stat errors
      }
    };
    void loadStats();
    return () => {
      cancelled = true;
    };
  }, [token]);

  // Fetch Recipes
  const fetchRecipes = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    let cancelled = false;

    try {
      const data = await adminApi.listRecipes(
        {
          page,
          limit: pageSize,
          search: searchQuery,
          visibility: visibilityFilter || undefined,
          status: statusFilter || undefined,
          sort: sortOrder,
        },
        token,
      );

      if (!cancelled) {
        setRecipes(data.items || []);
        setTotalPages(data.totalPages || 1);
      }
    } catch (error: any) {
      if (!cancelled) {
        showToast({
          title: t('admin.recipes.loadErrorTitle'),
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
  }, [page, pageSize, searchQuery, visibilityFilter, statusFilter, sortOrder, token, showToast, t]);

  useEffect(() => {
    const cleanup = fetchRecipes();
    return () => {
      cleanup.then((cancel) => cancel && cancel());
    };
  }, [fetchRecipes]);

  // Handlers
  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    setPage(1);
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setPage(1);
  };

  const handleSortChange = (newSort: string) => {
    setSortOrder(newSort);
    setPage(1);
  };

  const handleVisibilityChange = (val: string) => {
    setVisibilityFilter(val);
    setPage(1);
  };

  const handleStatusChange = (val: string) => {
    setStatusFilter(val);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setVisibilityFilter('');
    setStatusFilter('');
    setSortOrder('updated_desc');
    setPage(1);
  };

  const handleUIOnlyAction = (actionName: string) => {
    showToast({
      title: 'Chức năng đang phát triển',
      message: `Tính năng "${actionName}" hiện chưa được hỗ trợ.`,
      variant: 'info',
    });
  };

  const handleRecipeAction = async (action: AdminContentAction) => {
    if (!selectedRecipe || !token) return;

    setActionLoading(true);
    try {
      const res = await adminApi.actionRecipe(selectedRecipe._id, action, token);
      showToast({ title: 'Thành công', message: res.message, variant: 'success' });
      setSelectedRecipe(null);
      setConfirmDialog((prev) => ({ ...prev, open: false }));
      fetchRecipes();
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

  const openConfirmDialog = (action: AdminContentAction) => {
    let title = '';
    let description = '';
    if (action === 'hide') {
      title = 'Ẩn công thức';
      description = `Bạn có chắc chắn muốn ẩn công thức "${selectedRecipe?.title}" không? Công thức này sẽ không còn hiển thị với người dùng khác.`;
    } else if (action === 'restore') {
      title = selectedRecipe?.status === 'hidden' ? 'Bỏ ẩn công thức' : 'Khôi phục công thức';
      description =
        selectedRecipe?.status === 'hidden'
          ? `Bạn có chắc chắn muốn bỏ ẩn công thức "${selectedRecipe?.title}" không? Công thức sẽ hiển thị trở lại trên bảng tin.`
          : `Bạn có chắc chắn muốn khôi phục công thức "${selectedRecipe?.title}" không?`;
    } else if (action === 'delete') {
      title = 'Xóa mềm công thức';
      description = `Bạn có chắc chắn muốn xóa mềm công thức "${selectedRecipe?.title}" không?`;
    }

    setConfirmDialog({
      open: true,
      title,
      description,
      action,
    });
  };

  const filters: FilterConfig[] = [
    {
      key: 'visibility',
      label: 'Hiển thị',
      value: visibilityFilter,
      onChange: handleVisibilityChange,
      options: [
        { value: '', label: 'Tất cả' },
        { value: 'public', label: 'Công khai' },
        { value: 'private', label: 'Riêng tư' },
      ],
    },
    {
      key: 'status',
      label: 'Trạng thái',
      value: statusFilter,
      onChange: handleStatusChange,
      options: [
        { value: '', label: 'Tất cả' },
        { value: 'approved', label: 'Đã duyệt' },
        { value: 'pending', label: 'Chờ duyệt' },
        { value: 'reported', label: 'Bị báo cáo' },
        { value: 'hidden', label: 'Đã ẩn' },
      ],
    },
    {
      key: 'sort',
      label: 'Sắp xếp',
      value: sortOrder,
      onChange: handleSortChange,
      options: [
        { value: 'updated_desc', label: 'Mới cập nhật' },
        { value: 'updated_asc', label: 'Cũ cập nhật' },
        { value: 'views_desc', label: 'Nhiều lượt xem' },
        { value: 'views_asc', label: 'Ít lượt xem' },
        { value: 'rating_desc', label: 'Rating cao nhất' },
        { value: 'rating_asc', label: 'Rating thấp nhất' },
        { value: 'reports_desc', label: 'Nhiều báo cáo nhất' },
      ],
    },
  ];

  const renderSortableHeader = (
    label: string,
    ascValue: string,
    descValue: string,
    isDefaultDesc = true,
  ) => {
    const isAsc = sortOrder === ascValue;
    const isDesc = sortOrder === descValue;
    const isActive = isAsc || isDesc;

    return (
      <div
        className="flex items-center gap-1.5 cursor-pointer select-none group"
        onClick={() => {
          if (isActive) {
            handleSortChange(isAsc ? descValue : ascValue);
          } else {
            handleSortChange(isDefaultDesc ? descValue : ascValue);
          }
        }}
      >
        <span>{label}</span>
        <div className="flex flex-col -space-y-0.5">
          <span
            className={`text-[10px] ${isAsc ? 'text-violet-600' : 'text-slate-300 group-hover:text-slate-400'}`}
          >
            ▲
          </span>
          <span
            className={`text-[10px] ${isDesc ? 'text-violet-600' : 'text-slate-300 group-hover:text-slate-400'}`}
          >
            ▼
          </span>
        </div>
      </div>
    );
  };

  const columns: AdminDataTableColumn<AdminRecipeItem>[] = [
    {
      key: 'recipe',
      header: t('admin.recipes.columns.recipe'),
      render: (row) => (
        <div className="min-w-0 max-w-sm">
          <p className="truncate font-semibold text-slate-900" title={row.title}>
            {row.title}
          </p>
          {row.description && (
            <p className="truncate text-xs text-slate-500 mt-0.5" title={row.description}>
              {row.description}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'author',
      header: 'Tác giả',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.authorName}</p>
          <p className="text-xs text-slate-500">{row.author}</p>
        </div>
      ),
    },
    {
      key: 'metrics',
      header: renderSortableHeader('Tương tác', 'views_asc', 'views_desc'),
      render: (row) => (
        <div className="flex flex-col gap-1 text-xs text-slate-600">
          <span className="flex items-center gap-1">
            <Eye size={12} /> {row.views.toLocaleString('vi-VN')}
          </span>
          <span className="flex items-center gap-1">
            <Star size={12} /> {row.averageRating.toFixed(1)} ({row.ratingCount})
          </span>
        </div>
      ),
    },
    {
      key: 'visibility',
      header: 'Hiển thị',
      render: (row) => (
        <div className="flex items-center gap-1 text-sm font-medium">
          {row.isPublic ? (
            <span className="text-green-600 flex items-center gap-1">
              <Globe size={14} /> Công khai
            </span>
          ) : (
            <span className="text-slate-500 flex items-center gap-1">
              <Lock size={14} /> Riêng tư
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: t('admin.common.columns.status'),
      render: (row) => <AdminStatusBadge status={row.status} />,
    },
    {
      key: 'updatedAt',
      header: renderSortableHeader(
        t('admin.common.columns.updated'),
        'updated_asc',
        'updated_desc',
      ),
      render: (row) => (
        <span className="text-slate-500">{formatDateTime(row.updatedAt || row.createdAt)}</span>
      ),
    },
  ];

  const bulkActions: AdminBulkAction[] = [
    {
      label: 'Duyệt',
      icon: <CheckCircle size={16} />,
      variant: 'primary',
      onClick: () => handleUIOnlyAction('Duyệt nhiều công thức'),
    },
    {
      label: 'Ẩn',
      icon: <EyeOff size={16} />,
      variant: 'warning',
      onClick: () => handleUIOnlyAction('Ẩn nhiều công thức'),
    },
    {
      label: 'Xóa mềm',
      icon: <Trash2 size={16} />,
      variant: 'danger',
      onClick: () => handleUIOnlyAction('Xóa nhiều công thức'),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">{t('admin.recipes.title')}</h2>
          <p className="text-sm text-slate-500 mt-1">
            Xem, kiểm duyệt và quản lý các công thức do người dùng đăng tải.
          </p>
        </div>
        {stats && (
          <div className="flex gap-4">
            <div className="bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm flex flex-col items-center">
              <span className="text-xs font-semibold text-slate-500">Tổng số</span>
              <span className="text-lg font-bold text-slate-900">
                {stats.total.toLocaleString('vi-VN')}
              </span>
            </div>
            <div className="bg-orange-50 px-4 py-2 rounded-xl border border-orange-200 shadow-sm flex flex-col items-center">
              <span className="text-xs font-semibold text-orange-600">Chờ duyệt</span>
              <span className="text-lg font-bold text-orange-700">
                {stats.pending.toLocaleString('vi-VN')}
              </span>
            </div>
          </div>
        )}
      </div>

      <AdminFilterBar
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        searchPlaceholder="Tìm theo tên công thức..."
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
        rows={recipes}
        keyExtractor={(row) => row._id}
        loading={loading}
        selectable={true}
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        onRowClick={(row) => setSelectedRecipe(row)}
        emptyMessage={loading ? t('admin.common.loading') : t('admin.common.noData')}
      />

      <AdminBulkActionBar
        selectedCount={selectedIds.length}
        onClearSelection={() => setSelectedIds([])}
        actions={bulkActions}
      />

      <AdminDetailDrawer
        isOpen={!!selectedRecipe}
        onClose={() => setSelectedRecipe(null)}
        title="Chi tiết công thức"
        footer={
          <div className="flex items-center justify-end gap-3">
            {selectedRecipe?.status === 'hidden' ? (
              <button
                onClick={() => openConfirmDialog('restore')}
                disabled={actionLoading}
                className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50"
              >
                <Eye size={16} /> Bỏ ẩn
              </button>
            ) : selectedRecipe?.status === 'deleted' ? (
              <button
                onClick={() => openConfirmDialog('restore')}
                disabled={actionLoading}
                className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50"
              >
                <CheckCircle size={16} /> Khôi phục
              </button>
            ) : (
              <button
                onClick={() => handleUIOnlyAction('Duyệt công thức')}
                className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50"
              >
                <CheckCircle size={16} /> Duyệt
              </button>
            )}

            {selectedRecipe?.status !== 'hidden' && selectedRecipe?.status !== 'deleted' && (
              <button
                onClick={() => openConfirmDialog('hide')}
                disabled={actionLoading}
                className="flex items-center gap-2 rounded-xl bg-orange-100 px-4 py-2.5 text-sm font-semibold text-orange-700 transition hover:bg-orange-200 disabled:opacity-50"
              >
                <EyeOff size={16} /> Ẩn
              </button>
            )}

            <button
              onClick={() => openConfirmDialog('delete')}
              disabled={actionLoading || selectedRecipe?.status === 'deleted'}
              className="flex items-center gap-2 rounded-xl bg-red-100 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-200 disabled:opacity-50"
            >
              <Trash2 size={16} /> Xóa mềm
            </button>
          </div>
        }
      >
        {selectedRecipe && (
          <div className="flex flex-col gap-6">
            <div className="flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-600">
                <BookOpen size={32} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900">{selectedRecipe.title}</h3>
                <p className="text-sm font-medium text-slate-500 mt-1">
                  Bởi {selectedRecipe.authorName} ({selectedRecipe.author})
                </p>
                <div className="mt-3 flex gap-2">
                  <AdminStatusBadge status={selectedRecipe.status} />
                  {selectedRecipe.isPublic ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700">
                      <Globe size={12} /> Công khai
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      <Lock size={12} /> Riêng tư
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-5">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                Mô tả
              </p>
              <p className="text-sm text-slate-900 whitespace-pre-wrap">
                {selectedRecipe.description || 'Không có mô tả.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-100 p-4">
                <p className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-1 mb-1">
                  <Eye size={14} /> Lượt xem
                </p>
                <p className="text-lg font-bold text-slate-900">
                  {selectedRecipe.views.toLocaleString('vi-VN')}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-4">
                <p className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-1 mb-1">
                  <Star size={14} /> Đánh giá
                </p>
                <p className="text-lg font-bold text-slate-900">
                  {selectedRecipe.averageRating.toFixed(1)}{' '}
                  <span className="text-sm font-medium text-slate-500">
                    ({selectedRecipe.ratingCount})
                  </span>
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-4 col-span-2">
                <p className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-1 mb-1">
                  <Flag size={14} /> Bị báo cáo
                </p>
                <p
                  className={`text-lg font-bold ${selectedRecipe.reportCount > 0 ? 'text-red-600' : 'text-slate-900'}`}
                >
                  {selectedRecipe.reportCount} lần
                </p>
              </div>
            </div>

            <div className="grid gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <Calendar size={14} /> Ngày tạo
                  </p>
                  <p className="text-sm font-medium text-slate-900">
                    {formatDateTime(selectedRecipe.createdAt)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <Globe size={14} /> Ngày đăng
                  </p>
                  <p className="text-sm font-medium text-slate-900">
                    {formatDateTime(selectedRecipe.publishedAt)}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                  <Clock size={14} /> Cập nhật gần nhất
                </p>
                <p className="text-sm font-medium text-slate-900">
                  {formatDateTime(selectedRecipe.updatedAt)}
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
        variant={
          confirmDialog.action === 'delete' || confirmDialog.action === 'hide'
            ? 'danger'
            : 'success'
        }
        confirmLabel="Xác nhận"
        isLoading={actionLoading}
        onConfirm={() => confirmDialog.action && handleRecipeAction(confirmDialog.action)}
        onCancel={() => setConfirmDialog((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
};

export default AdminRecipesPage;
