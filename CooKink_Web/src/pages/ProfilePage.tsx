import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const menu = [
  'Bếp cá nhân',
  'Các bạn bếp',
  'Món vừa xem',
  'Cài đặt',
  'Câu hỏi thường gặp',
  'Gửi góp ý',
];

export default function ProfilePage() {
  const navigate = useNavigate();
  const { isAuthenticated, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  return (
    <div className="rounded-[20px] border border-line bg-surface p-6 shadow-app">
      <div className="flex items-center gap-4">
        <div className="h-16 w-16 rounded-full border border-line bg-soft" />
        <div>
          <h3>Trần Thế Thái</h3>
          <div className="text-muted">@cook_115353451</div>
        </div>
      </div>
      <div className="mt-5 divide-y divide-[var(--line)]">
        {menu.map((item) => (
          <div key={item} className="py-3 text-[16px] font-semibold text-ink">
            {item}
          </div>
        ))}
      </div>
      <div className="mt-6 border-t border-line pt-4">
        {isAuthenticated ? (
          <button
            className="w-full rounded-[12px] border border-red-200 bg-red-50 px-4 py-3 text-left text-[16px] font-semibold text-red-600 transition hover:-translate-y-0.5 hover:shadow-[0_10px_20px_rgba(255,90,90,0.2)]"
            type="button"
            onClick={handleLogout}
          >
            Đăng xuất
          </button>
        ) : (
          <Link
            to="/auth"
            className="block w-full rounded-[12px] border border-line bg-soft px-4 py-3 text-center text-[16px] font-semibold text-ink transition hover:-translate-y-0.5 hover:shadow-app"
          >
            Đăng nhập
          </Link>
        )}
      </div>
    </div>
  );
}
