import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  FileText,
  LayoutDashboard,
  Settings,
  ShieldAlert,
  Users,
  UtensilsCrossed,
  LayoutGrid,
} from 'lucide-react';
import logoCooKink from '../../../assets/logoCooKink.png';

const menuItems = [
  { label: 'Tổng quan', to: '/admin', icon: LayoutDashboard },
  { label: 'Người dùng', to: '/admin/users', icon: Users },
  { label: 'Công thức', to: '/admin/recipes', icon: UtensilsCrossed },
  // { label: 'Danh mục', to: '/admin/categories', icon: LayoutGrid },
  { label: 'Bài viết', to: '/admin/posts', icon: FileText },
  { label: 'Báo cáo', to: '/admin/reports', icon: ShieldAlert },
  // { label: 'Cài đặt', to: '/admin/settings', icon: Settings },
];

const AdminSidebar: React.FC = () => {
  const { pathname } = useLocation();

  return (
    <aside className="sticky top-0 hidden h-[100dvh] w-[236px] shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-5 shadow-sm dark:border-slate-800 dark:bg-[#0b1220] md:flex">
      <div className="flex items-center gap-3 px-2">
        <Link to="/" className="inline-flex items-center gap-2">
          <img src={logoCooKink} alt="CooKink" className="h-11 w-auto object-contain sm:h-12" />
          <span className="select-none text-[28px] font-['Dancing_Script'] font-bold leading-none sm:text-[32px]">
            <span className="text-[#3b3146]">CooK</span>
            <span className="ml-1 bg-gradient-to-r from-[#6d59e8] via-[#cd8cff] to-[#9fd4ff] bg-clip-text text-transparent">
              ink
            </span>
          </span>
        </Link>
      </div>

      <nav className="mt-8 space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.to === '/admin'
              ? pathname === '/admin' || pathname === '/admin/dashboard'
              : pathname.startsWith(item.to);

          return (
            <Link
              key={item.to}
              to={item.to}
              className={[
                'flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold transition',
                isActive
                  ? 'bg-gradient-to-r from-violet-600 to-blue-500 text-white shadow-md shadow-violet-200'
                  : 'text-slate-600 hover:bg-violet-50 hover:text-violet-700',
              ].join(' ')}
            >
              <Icon size={19} strokeWidth={1.8} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <p className="m-0 text-sm font-bold text-slate-900">CooKink Admin</p>
        <p className="m-0 mt-1 text-xs leading-5 text-slate-500">
          Quản lý người dùng, nội dung và báo cáo.
        </p>
      </div>
    </aside>
  );
};

export default AdminSidebar;
