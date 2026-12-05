import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, FileText, Flag, Users } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import {
  adminApi,
  type AdminDashboardResponse,
  type AdminUserItem,
} from '../../../services/admin';
import { reportReasonLabelMap } from '../../../utils/reportUtils';
import NewUsersTable from '../components/NewUsersTable';
import OverviewChart from '../components/OverviewChart';
import RecentReports from '../components/RecentReports';
import StatCard from '../components/StatCard';

const formatNumber = (value: number) => value.toLocaleString('vi-VN');

const formatDate = (value?: string | null) => {
  if (!value) return '-';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';

  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
};

const toRoleLabel = (role: AdminUserItem['role']) =>
  role === 'admin' ? 'Quản trị viên' : 'Người dùng';

const toStatusLabel = (status: AdminUserItem['status']) =>
  status === 'blocked' ? 'Bị chặn' : 'Hoạt động';

const AdminDashboardPage: React.FC = () => {
  const { token } = useAuth();
  const { error: showError } = useToast();
  const [dashboard, setDashboard] = useState<AdminDashboardResponse | null>(null);
  const [newUsers, setNewUsers] = useState<AdminUserItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadDashboard = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const [dashboardData, userData] = await Promise.all([
          adminApi.getDashboard(token),
          adminApi.listUsers({ page: 1, limit: 4 }, token),
        ]);

        if (!cancelled) {
          setDashboard(dashboardData);
          setNewUsers(userData.items || []);
        }
      } catch (error: any) {
        if (!cancelled) {
          showError({
            title: error?.response?.data?.message || 'Không thể tải dữ liệu admin.',
            message: 'Vui lòng kiểm tra kết nối hoặc quyền tài khoản admin.',
          });
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [showError, token]);

  const stats = dashboard?.stats;

  const statCards = useMemo(
    () => [
      {
        title: 'Người dùng',
        value: formatNumber(stats?.totalUsers ?? 0),
        change: dashboard?.trends.activeUsers || 'Chưa có dữ liệu',
        trend: 'up' as const,
        tone: 'positive' as const,
        icon: <Users size={22} />,
      },
      {
        title: 'Công thức',
        value: formatNumber(stats?.totalRecipes ?? 0),
        change: dashboard?.trends.pendingRecipes || 'Chưa có dữ liệu',
        trend: 'neutral' as const,
        tone: 'neutral' as const,
        icon: <BookOpen size={22} />,
      },
      {
        title: 'Bài viết',
        value: formatNumber(stats?.totalPosts ?? 0),
        change: `${formatNumber(stats?.reportedPosts ?? 0)} bài bị báo cáo`,
        trend: (stats?.reportedPosts ?? 0) > 0 ? ('down' as const) : ('neutral' as const),
        tone: (stats?.reportedPosts ?? 0) > 0 ? ('negative' as const) : ('neutral' as const),
        icon: <FileText size={22} />,
      },
      {
        title: 'Báo cáo',
        value: formatNumber(stats?.openReports ?? 0),
        change: dashboard?.trends.openReports || 'Chưa có dữ liệu',
        trend: (stats?.openReports ?? 0) > 0 ? ('down' as const) : ('neutral' as const),
        tone: (stats?.openReports ?? 0) > 0 ? ('negative' as const) : ('neutral' as const),
        icon: <Flag size={22} />,
      },
    ],
    [dashboard, stats],
  );

  const chartData = useMemo(
    () => [
      { label: 'Người dùng', value: stats?.totalUsers ?? 0 },
      { label: 'Công thức', value: stats?.totalRecipes ?? 0 },
      { label: 'Bài viết', value: stats?.totalPosts ?? 0 },
      { label: 'Báo cáo', value: stats?.openReports ?? 0 },
    ],
    [stats],
  );

  const recentReports = useMemo(
    () =>
      (dashboard?.incomingReports || []).slice(0, 3).map((report) => {
        const reason =
          reportReasonLabelMap[report.action as keyof typeof reportReasonLabelMap] || report.action;

        return {
          title: report.target,
          description: `${reason} - ${report.actor}`,
          time: report.time || '-',
        };
      }),
    [dashboard],
  );

  const users = useMemo(
    () =>
      newUsers.map((user) => ({
        name: user.name,
        email: user.email,
        joinedAt: formatDate(user.joinedAt),
        role: toRoleLabel(user.role),
        status: toStatusLabel(user.status),
      })),
    [newUsers],
  );

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((item) => (
          <StatCard
            key={item.title}
            title={item.title}
            value={item.value}
            change={item.change}
            trend={item.trend}
            tone={item.tone}
            icon={item.icon}
            loading={loading}
          />
        ))}
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <OverviewChart data={chartData} loading={loading} />
        <RecentReports reports={recentReports} loading={loading} />
      </section>

      <NewUsersTable users={users} loading={loading} />
    </div>
  );
};

export default AdminDashboardPage;
