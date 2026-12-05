import React, { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { adminApi } from '../../../services/admin';
import { getAdminReports, resolveReport } from '../../../services/reports';
import {
  reportReasonLabelMap,
  reportTargetTypeLabelMap,
  reportStatusLabelMap,
  adminActionLabelMap,
} from '../../../utils/reportUtils';
import AdminDataTable, { type AdminDataTableColumn } from '../components/AdminDataTable';
import AdminPagination from '../components/AdminPagination';
import AdminFilterBar, { type FilterConfig } from '../components/AdminFilterBar';
import AdminDetailDrawer from '../components/AdminDetailDrawer';
import { EyeOff, Trash2, Clock, AlertTriangle, ShieldAlert } from 'lucide-react';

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

const AdminReportsPage: React.FC = () => {
  const { t } = useTranslation();
  const { token } = useAuth();
  const { showToast } = useToast();

  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [resolving, setResolving] = useState(false);
  const [stats, setStats] = useState<{ open: number; moderation: number } | null>(null);

  // Pagination State
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  // Filter State
  const [statusFilter, setStatusFilter] = useState('pending');
  const [targetTypeFilter, setTargetTypeFilter] = useState('');
  const [reasonFilter, setReasonFilter] = useState('');

  // Drawer State
  const [selectedReport, setSelectedReport] = useState<any | null>(null);
  const [adminNote, setAdminNote] = useState('');

  // Fetch Stats (Dashboard data)
  const fetchStats = useCallback(async () => {
    if (!token) return;
    try {
      const dashboard = await adminApi.getDashboard(token);
      if (dashboard?.stats) {
        setStats({
          open: dashboard.stats.openReports,
          moderation: dashboard.stats.moderationTasks,
        });
      }
    } catch (error) {
      // silently ignore
    }
  }, [token]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  // Fetch Reports
  const fetchReports = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    let cancelled = false;

    try {
      const data = await getAdminReports(
        {
          status: statusFilter,
          targetType: targetTypeFilter || undefined,
          reason: reasonFilter || undefined,
          page,
          limit: pageSize,
        },
        token,
      );

      if (!cancelled) {
        setReports(data.reports || []);
        setTotalPages(data.totalPages || 1);
      }
    } catch (error: any) {
      if (!cancelled) {
        showToast({
          title: t('admin.reports.loadErrorTitle'),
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
  }, [page, pageSize, statusFilter, targetTypeFilter, reasonFilter, token, showToast, t]);

  useEffect(() => {
    const cleanup = fetchReports();
    return () => {
      cleanup.then((cancel) => cancel && cancel());
    };
  }, [fetchReports]);

  // Handlers
  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setPage(1);
  };

  const handleResetFilters = () => {
    setStatusFilter('');
    setTargetTypeFilter('');
    setReasonFilter('');
    setPage(1);
  };

  const handleResolve = async (action: 'reject' | 'hide' | 'delete') => {
    if (!selectedReport || !token) return;

    let finalNote = adminNote.trim();
    if (!finalNote) {
      if (action === 'reject') finalNote = 'Báo cáo không đủ căn cứ xử lý.';
      else if (action === 'hide') finalNote = 'Nội dung bị ẩn sau khi admin xem xét báo cáo.';
      else if (action === 'delete') finalNote = 'Nội dung bị xóa sau khi admin xác nhận vi phạm.';
    }

    setResolving(true);
    try {
      await resolveReport(
        selectedReport._id,
        {
          adminAction: action,
          adminNote: finalNote,
        },
        token,
      );
      showToast({ title: t('admin.reports.resolvedSuccessTitle'), variant: 'success' });
      
      // Cleanup UI
      setSelectedReport(null);
      setAdminNote('');
      
      // Refresh Data
      fetchReports();
      fetchStats();
    } catch (error: any) {
      showToast({
        title: error.response?.data?.message || t('admin.reports.resolveErrorTitle'),
        variant: 'error',
      });
    } finally {
      setResolving(false);
    }
  };

  const filters: FilterConfig[] = [
    {
      key: 'status',
      label: 'Trạng thái',
      value: statusFilter,
      onChange: (v) => { setStatusFilter(v); setPage(1); },
      options: [
        { value: 'pending', label: 'Chờ xử lý' },
        { value: 'resolved', label: 'Đã xử lý' },
        { value: 'rejected', label: 'Bị từ chối' },
      ],
    },
    {
      key: 'targetType',
      label: 'Loại',
      value: targetTypeFilter,
      onChange: (v) => { setTargetTypeFilter(v); setPage(1); },
      options: [
        { value: 'post', label: 'Bài viết' },
        { value: 'recipe', label: 'Công thức' },
        { value: 'comment', label: 'Bình luận' },
        { value: 'rating', label: 'Đánh giá' },
      ],
    },
    {
      key: 'reason',
      label: 'Lý do',
      value: reasonFilter,
      onChange: (v) => { setReasonFilter(v); setPage(1); },
      options: Object.entries(reportReasonLabelMap).map(([val, label]) => ({
        value: val,
        label: label as string,
      })),
    },
  ];

  const renderPreview = (targetType: string, preview: any) => {
    if (!preview) return <span className="italic text-slate-400">Không có bản xem trước.</span>;
    if (targetType === 'post') return <p className="line-clamp-2">{preview.content || preview.caption || 'Nội dung trống'}</p>;
    if (targetType === 'recipe') return <p className="line-clamp-2"><span className="font-semibold">{preview.title}</span> - {preview.description}</p>;
    if (targetType === 'comment') return <p className="line-clamp-2">{preview.content}</p>;
    if (targetType === 'rating') return <p className="line-clamp-2">Đánh giá {preview.ratingValue} sao: {preview.content}</p>;
    return <span className="italic text-slate-400">Không thể xem trước loại này.</span>;
  };

  const columns: AdminDataTableColumn<any>[] = [
    {
      key: 'type',
      header: 'Loại / Lý do',
      render: (row) => (
        <div>
          <span className="inline-block rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
            {reportReasonLabelMap[row.reportReason] || row.reportReason}
          </span>
          <p className="mt-1 text-xs font-medium text-slate-500">
            {reportTargetTypeLabelMap[row.reportTargetType] || row.reportTargetType}
          </p>
        </div>
      ),
    },
    {
      key: 'preview',
      header: 'Nội dung bị báo cáo',
      render: (row) => (
        <div className="max-w-xs min-w-[200px] text-sm text-slate-900">
          {renderPreview(row.reportTargetType, row.targetPreview)}
        </div>
      ),
    },
    {
      key: 'reporter',
      header: 'Người báo cáo',
      render: (row) => (
        <span className="text-sm font-medium text-slate-700">
          {row.reporter?.displayName || row.reporter?.name || row.reporter?.username || 'Ẩn danh'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (row) => {
        let color = 'bg-slate-100 text-slate-700';
        if (row.reportStatus === 'pending') color = 'bg-orange-100 text-orange-700';
        if (row.reportStatus === 'resolved') color = 'bg-green-100 text-green-700';
        if (row.reportStatus === 'rejected') color = 'bg-slate-200 text-slate-800';

        return (
          <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${color}`}>
            {reportStatusLabelMap[row.reportStatus] || row.reportStatus}
          </span>
        );
      },
    },
    {
      key: 'createdAt',
      header: 'Ngày tạo',
      render: (row) => <span className="text-sm text-slate-500">{formatDateTime(row.createdAt)}</span>,
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">{t('admin.reports.title')}</h2>
          <p className="text-sm text-slate-500 mt-1">{t('admin.reports.subtitle')}</p>
        </div>
        {stats && (
          <div className="flex gap-4">
            <div className="bg-orange-50 px-4 py-2 rounded-xl border border-orange-200 shadow-sm flex flex-col items-center">
              <span className="text-xs font-semibold text-orange-600">Báo cáo mở</span>
              <span className="text-lg font-bold text-orange-700">{stats.open.toLocaleString('vi-VN')}</span>
            </div>
          </div>
        )}
      </div>

      <AdminFilterBar
        hideSearch={true}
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
        pageSizeOptions={[10, 20, 50]}
        disabled={loading}
      />

      <AdminDataTable
        columns={columns}
        rows={reports}
        keyExtractor={(row) => row._id}
        loading={loading}
        onRowClick={(row) => {
          setSelectedReport(row);
          setAdminNote('');
        }}
        emptyMessage={loading ? t('admin.common.loading') : t('admin.reports.empty')}
      />

      <AdminDetailDrawer
        isOpen={!!selectedReport}
        onClose={() => !resolving && setSelectedReport(null)}
        title="Chi tiết Báo cáo"
        footer={
          selectedReport?.reportStatus === 'pending' ? (
            <div className="flex flex-col gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Ghi chú của Admin (Tùy chọn)
                </label>
                <textarea
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  disabled={resolving}
                  placeholder="Ghi chú về quyết định xử lý..."
                  rows={2}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-violet-500 disabled:opacity-50"
                />
              </div>
              <div className="flex items-center justify-end gap-3">
                <button
                  onClick={() => handleResolve('reject')}
                  disabled={resolving}
                  className="flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 disabled:opacity-50"
                >
                  Bỏ qua
                </button>
                <button
                  onClick={() => handleResolve('hide')}
                  disabled={resolving}
                  className="flex items-center gap-2 rounded-xl bg-orange-100 px-4 py-2.5 text-sm font-semibold text-orange-700 transition hover:bg-orange-200 disabled:opacity-50"
                >
                  <EyeOff size={16} /> Ẩn
                </button>
                <button
                  onClick={() => handleResolve('delete')}
                  disabled={resolving}
                  className="flex items-center gap-2 rounded-xl bg-red-100 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-200 disabled:opacity-50"
                >
                  <Trash2 size={16} /> Xóa
                </button>
              </div>
            </div>
          ) : null
        }
      >
        {selectedReport && (
          <div className="flex flex-col gap-6">
            <div className="flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
                <ShieldAlert size={32} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  {reportReasonLabelMap[selectedReport.reportReason] || selectedReport.reportReason}
                </h3>
                <p className="text-sm font-medium text-slate-500 mt-1">
                  Loại nội dung: <span className="text-slate-900">{reportTargetTypeLabelMap[selectedReport.reportTargetType] || selectedReport.reportTargetType}</span>
                </p>
                <div className="mt-2">
                  <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${
                    selectedReport.reportStatus === 'pending' ? 'bg-orange-100 text-orange-700' :
                    selectedReport.reportStatus === 'resolved' ? 'bg-green-100 text-green-700' :
                    'bg-slate-200 text-slate-800'
                  }`}>
                    {reportStatusLabelMap[selectedReport.reportStatus] || selectedReport.reportStatus}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-5">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Bản xem trước nội dung</p>
              <div className="text-sm text-slate-900 whitespace-pre-wrap leading-relaxed">
                {renderPreview(selectedReport.reportTargetType, selectedReport.targetPreview)}
              </div>
            </div>
            
            <div className="grid gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                    Người báo cáo
                  </p>
                  <p className="text-sm font-medium text-slate-900">
                    {selectedReport.reporter?.displayName || selectedReport.reporter?.name || selectedReport.reporter?.username || 'Ẩn danh'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                    Người bị báo cáo
                  </p>
                  <p className="text-sm font-medium text-slate-900">
                    {selectedReport.reportedUser?.displayName || selectedReport.reportedUser?.name || selectedReport.reportedUser?.username || 'Không xác định'}
                  </p>
                  {selectedReport.reportedUser?.warningCount > 0 && (
                    <p className="text-xs text-red-600 mt-0.5 font-medium flex items-center gap-1">
                      <AlertTriangle size={12}/> {selectedReport.reportedUser.warningCount} cảnh báo
                    </p>
                  )}
                </div>
              </div>
              
              <div className="border-t border-slate-200 pt-4">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                  <Clock size={14} /> Thời gian báo cáo
                </p>
                <p className="text-sm font-medium text-slate-900">{formatDateTime(selectedReport.createdAt)}</p>
              </div>
            </div>

            {selectedReport.reportStatus !== 'pending' && (
              <div className="rounded-2xl border border-green-100 bg-green-50 p-5">
                <h4 className="text-sm font-bold text-green-800 mb-3">Thông tin xử lý</h4>
                <div className="space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-green-700 uppercase tracking-wider mb-1">Người xử lý</p>
                    <p className="text-sm font-medium text-green-900">
                      {selectedReport.handledBy?.name || selectedReport.handledBy?.username || 'Admin'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-green-700 uppercase tracking-wider mb-1">Hành động</p>
                    <p className="text-sm font-medium text-green-900">
                      {adminActionLabelMap[selectedReport.adminAction] || selectedReport.adminAction}
                    </p>
                  </div>
                  {selectedReport.adminNote && (
                    <div>
                      <p className="text-xs font-semibold text-green-700 uppercase tracking-wider mb-1">Ghi chú</p>
                      <p className="text-sm font-medium text-green-900">{selectedReport.adminNote}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </AdminDetailDrawer>
    </div>
  );
};

export default AdminReportsPage;
