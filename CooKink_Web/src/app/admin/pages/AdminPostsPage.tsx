import React, { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { adminApi, type AdminPostItem, type AdminContentAction } from '../../../services/admin';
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
  Heart,
  MessageSquare,
  Eye,
  Flag,
  Clock,
  Calendar,
  FileText,
  AlertTriangle,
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

const AdminPostsPage: React.FC = () => {
  const { t } = useTranslation();
  const { token } = useAuth();
  const { showToast } = useToast();

  const [posts, setPosts] = useState<AdminPostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [stats, setStats] = useState<{ total: number; reported: number } | null>(null);

  // Pagination State
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);

  // Filter & Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState(''); // Visual only
  const [sortOrder, setSortOrder] = useState(''); // Visual only

  // Selection & Drawer State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedPost, setSelectedPost] = useState<AdminPostItem | null>(null);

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
            total: dashboard.stats.totalPosts,
            reported: dashboard.stats.reportedPosts,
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

  // Fetch Posts
  const fetchPosts = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    let cancelled = false;

    try {
      const data = await adminApi.listPosts(
        {
          page,
          limit: pageSize,
          search: searchQuery,
          // Explicitly not passing status or sort because backend doesn't support it
        },
        token,
      );

      if (!cancelled) {
        setPosts(data.items || []);
        setTotalPages(data.totalPages || 1);
      }
    } catch (error: any) {
      if (!cancelled) {
        showToast({
          title: t('admin.posts.loadErrorTitle'),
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
  }, [page, pageSize, searchQuery, token, showToast, t]);

  useEffect(() => {
    const cleanup = fetchPosts();
    return () => {
      cleanup.then((cancel) => cancel && cancel());
    };
  }, [fetchPosts]);

  // Handlers
  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    setPage(1);
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('');
    setSortOrder('');
    setPage(1);
  };

  const handleUIOnlyAction = (actionName: string) => {
    showToast({
      title: 'Chức năng đang phát triển',
      message: `Tính năng "${actionName}" hiện chưa được hỗ trợ.`,
      variant: 'info',
    });
  };

  const handlePostAction = async (action: AdminContentAction) => {
    if (!selectedPost || !token) return;

    setActionLoading(true);
    try {
      const res = await adminApi.actionPost(selectedPost._id, action, token);
      showToast({ title: 'Thành công', message: res.message, variant: 'success' });
      setSelectedPost(null);
      setConfirmDialog((prev) => ({ ...prev, open: false }));
      fetchPosts();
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
      title = 'Ẩn bài đăng';
      description = `Bạn có chắc chắn muốn ẩn bài đăng này không? Nội dung sẽ không còn hiển thị với người dùng khác.`;
    } else if (action === 'restore') {
      title = selectedPost?.status === 'hidden' ? 'Bỏ ẩn bài đăng' : 'Khôi phục bài đăng';
      description =
        selectedPost?.status === 'hidden'
          ? `Bạn có chắc chắn muốn bỏ ẩn bài đăng này không? Nội dung sẽ hiển thị trở lại trên bảng tin.`
          : `Bạn có chắc chắn muốn khôi phục bài đăng này không?`;
    } else if (action === 'delete') {
      title = 'Xóa mềm bài đăng';
      description = `Bạn có chắc chắn muốn xóa mềm bài đăng này không?`;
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
      key: 'status',
      label: 'Trạng thái',
      value: statusFilter,
      onChange: setStatusFilter,
      isUnsupported: true, // Show toast instead of filtering
      options: [
        { value: 'approved', label: 'Đã duyệt' },
        { value: 'pending', label: 'Chờ duyệt' },
        { value: 'reported', label: 'Bị báo cáo' },
      ],
    },
    {
      key: 'sort',
      label: 'Sắp xếp',
      value: sortOrder,
      onChange: setSortOrder,
      isUnsupported: true, // Show toast instead of sorting
      options: [
        { value: 'newest', label: 'Mới nhất' },
        { value: 'most_liked', label: 'Nhiều lượt thích' },
      ],
    },
  ];

  const columns: AdminDataTableColumn<AdminPostItem>[] = [
    {
      key: 'content',
      header: 'Nội dung',
      render: (row) => {
        const textPreview = row.caption || row.content || 'Không có nội dung';
        return (
          <div className="min-w-0 max-w-sm">
            <p className="line-clamp-2 text-sm text-slate-900" title={textPreview}>
              {textPreview}
            </p>
          </div>
        );
      },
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
      key: 'interactions',
      header: 'Tương tác',
      render: (row) => (
        <div className="flex flex-col gap-1 text-xs text-slate-600">
          <span className="flex items-center gap-1">
            <Heart size={12} /> {row.likeCount?.toLocaleString('vi-VN') || 0}
          </span>
          <span className="flex items-center gap-1">
            <MessageSquare size={12} /> {row.commentCount?.toLocaleString('vi-VN') || 0}
          </span>
          <span className="flex items-center gap-1">
            <Eye size={12} /> {row.viewCount?.toLocaleString('vi-VN') || 0}
          </span>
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
      header: t('admin.common.columns.updated'),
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
      onClick: () => handleUIOnlyAction('Duyệt nhiều bài đăng'),
    },
    {
      label: 'Ẩn',
      icon: <EyeOff size={16} />,
      variant: 'warning',
      onClick: () => handleUIOnlyAction('Ẩn nhiều bài đăng'),
    },
    {
      label: 'Xóa mềm',
      icon: <Trash2 size={16} />,
      variant: 'danger',
      onClick: () => handleUIOnlyAction('Xóa nhiều bài đăng'),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">{t('admin.posts.title')}</h2>
          <p className="text-sm text-slate-500 mt-1">
            Quản lý và kiểm duyệt các bài viết cộng đồng.
          </p>
        </div>
        {stats && (
          <div className="flex gap-4">
            <div className="bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm flex flex-col items-center">
              <span className="text-xs font-semibold text-slate-500">Tổng số bài</span>
              <span className="text-lg font-bold text-slate-900">
                {stats.total.toLocaleString('vi-VN')}
              </span>
            </div>
            <div className="bg-red-50 px-4 py-2 rounded-xl border border-red-200 shadow-sm flex flex-col items-center">
              <span className="text-xs font-semibold text-red-600">Bị báo cáo</span>
              <span className="text-lg font-bold text-red-700">
                {stats.reported.toLocaleString('vi-VN')}
              </span>
            </div>
          </div>
        )}
      </div>

      <AdminFilterBar
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        searchPlaceholder="Tìm kiếm nội dung bài viết..."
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
        rows={posts}
        keyExtractor={(row) => row._id}
        loading={loading}
        selectable={true}
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        onRowClick={(row) => setSelectedPost(row)}
        emptyMessage={loading ? t('admin.common.loading') : t('admin.common.noData')}
      />

      <AdminBulkActionBar
        selectedCount={selectedIds.length}
        onClearSelection={() => setSelectedIds([])}
        actions={bulkActions}
      />

      <AdminDetailDrawer
        isOpen={!!selectedPost}
        onClose={() => setSelectedPost(null)}
        title="Chi tiết bài đăng"
        footer={
          <div className="flex items-center justify-end gap-3">
            {selectedPost?.status === 'hidden' ? (
              <button
                onClick={() => openConfirmDialog('restore')}
                disabled={actionLoading}
                className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50"
              >
                <Eye size={16} /> Bỏ ẩn
              </button>
            ) : selectedPost?.status === 'deleted' ? (
              <button
                onClick={() => openConfirmDialog('restore')}
                disabled={actionLoading}
                className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50"
              >
                <CheckCircle size={16} /> Khôi phục
              </button>
            ) : (
              <button
                onClick={() => handleUIOnlyAction('Duyệt bài đăng')}
                className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50"
              >
                <CheckCircle size={16} /> Duyệt
              </button>
            )}

            {selectedPost?.status !== 'hidden' && selectedPost?.status !== 'deleted' && (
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
              disabled={actionLoading || selectedPost?.status === 'deleted'}
              className="flex items-center gap-2 rounded-xl bg-red-100 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-200 disabled:opacity-50"
            >
              <Trash2 size={16} /> Xóa mềm
            </button>
          </div>
        }
      >
        {selectedPost && (
          <div className="flex flex-col gap-6">
            <div className="flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-600">
                <FileText size={32} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  Bài viết từ {selectedPost.authorName}
                </h3>
                <p className="text-sm font-medium text-slate-500 mt-1">
                  ID Tác giả: {selectedPost.author}
                </p>
                <div className="mt-3 flex gap-2">
                  <AdminStatusBadge status={selectedPost.status} />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-5">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                Nội dung
              </p>
              <p className="text-sm text-slate-900 whitespace-pre-wrap leading-relaxed">
                {selectedPost.caption || selectedPost.content || (
                  <span className="italic text-slate-400">Không có nội dung.</span>
                )}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="rounded-xl border border-slate-100 p-4 text-center">
                <p className="text-xs font-semibold text-slate-500 uppercase flex items-center justify-center gap-1 mb-1">
                  <Heart size={14} /> Thích
                </p>
                <p className="text-lg font-bold text-slate-900">
                  {selectedPost.likeCount?.toLocaleString('vi-VN') || 0}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-4 text-center">
                <p className="text-xs font-semibold text-slate-500 uppercase flex items-center justify-center gap-1 mb-1">
                  <MessageSquare size={14} /> Bình luận
                </p>
                <p className="text-lg font-bold text-slate-900">
                  {selectedPost.commentCount?.toLocaleString('vi-VN') || 0}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-4 text-center">
                <p className="text-xs font-semibold text-slate-500 uppercase flex items-center justify-center gap-1 mb-1">
                  <Eye size={14} /> Lượt xem
                </p>
                <p className="text-lg font-bold text-slate-900">
                  {selectedPost.viewCount?.toLocaleString('vi-VN') || 0}
                </p>
              </div>
            </div>

            <div className="grid gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <Flag size={14} /> Bị báo cáo
                  </p>
                  <p
                    className={`text-sm font-medium ${selectedPost.reportCount > 0 ? 'text-red-600' : 'text-slate-900'}`}
                  >
                    {selectedPost.reportCount} lần
                  </p>
                </div>
                {selectedPost.reportedAt && (
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                      <AlertTriangle size={14} /> Lần báo cáo cuối
                    </p>
                    <p className="text-sm font-medium text-red-600">
                      {formatDateTime(selectedPost.reportedAt)}
                    </p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4 mt-2 pt-4 border-t border-slate-200">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <Calendar size={14} /> Ngày tạo
                  </p>
                  <p className="text-sm font-medium text-slate-900">
                    {formatDateTime(selectedPost.createdAt)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <Clock size={14} /> Cập nhật gần nhất
                  </p>
                  <p className="text-sm font-medium text-slate-900">
                    {formatDateTime(selectedPost.updatedAt)}
                  </p>
                </div>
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
        onConfirm={() => confirmDialog.action && handlePostAction(confirmDialog.action)}
        onCancel={() => setConfirmDialog((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
};

export default AdminPostsPage;
