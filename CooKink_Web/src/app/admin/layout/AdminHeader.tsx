import React from 'react';
import { Bell, Moon, Search, Sun } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useTheme } from '../../../context/ThemeContext';
import { useToast } from '../../../context/ToastContext';
import UserAvatar from '../../../components/ui/UserAvatar';

const AdminHeader: React.FC = () => {
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const displayName = user?.displayName || user?.name || 'Admin CooKink';
  const roleLabel = user?.role === 'admin' ? 'Quản trị viên' : 'Người dùng';

  const handleSearchClick = () => {
    showToast({
      title: 'Chức năng tìm kiếm toàn cầu đang phát triển.',
      message: 'Vui lòng sử dụng bộ lọc tìm kiếm bên trong từng trang cụ thể.',
      variant: 'info',
    });
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur-md dark:border-slate-800 dark:bg-[#0f172a]/86">
      <div className="flex flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="min-w-0">
          <p className="m-0 text-sm font-semibold text-slate-500">Admin Dashboard</p>
          <h1 className="m-0 mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Trang quản lý CooKink
          </h1>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div 
            className="relative block w-full sm:w-[360px] lg:w-[420px] cursor-pointer"
            onClick={handleSearchClick}
          >
            <Search
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              readOnly
              placeholder="Tìm kiếm nhanh... (Nhấn để xem)"
              className="h-11 w-full cursor-pointer rounded-2xl border border-slate-200 bg-slate-50/50 py-2 pl-11 pr-4 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-violet-300 hover:bg-white"
            />
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-start">
            <button
              type="button"
              aria-label={isDark ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
              title={isDark ? 'Chế độ sáng' : 'Chế độ tối'}
              onClick={toggleTheme}
              className="grid h-11 w-11 place-items-center rounded-2xl border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:border-violet-200 hover:text-violet-600 hover:shadow-md dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-violet-500/60 dark:hover:text-violet-300"
            >
              {isDark ? <Sun size={19} /> : <Moon size={19} />}
            </button>

            <button
              type="button"
              aria-label="Thông báo"
              className="grid h-11 w-11 place-items-center rounded-2xl border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:border-violet-200 hover:text-violet-600 hover:shadow-md"
            >
              <Bell size={19} />
            </button>

            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-2 shadow-sm transition hover:shadow-md">
              <UserAvatar
                src={user?.avatarUrl || user?.avatar}
                name={displayName}
                size="md"
                className="h-10 w-10 ring-2 ring-violet-100"
              />
              <div className="min-w-0">
                <p className="m-0 truncate text-sm font-bold text-slate-900">{displayName}</p>
                <p className="m-0 truncate text-[11px] font-semibold tracking-wide text-slate-500 uppercase">{roleLabel}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default AdminHeader;
