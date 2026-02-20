import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  Home,
  Search,
  Bookmark,
  PlusCircle,
  User,
  Settings,
  MessageSquare,
  Sparkles,
  ChevronsLeft,
  ChevronsRight,
  Moon,
  Sun,
} from 'lucide-react';
import { mockLibraryStats } from '../MOCK_DATA/sidebar';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import logoSidebar from '../assets/logoWithoutNameApp.png';

const AppLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const { isAuthenticated } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const navItems = [
    { label: 'Trang', to: '/', icon: <Home size={24} /> },
    { label: 'Tìm kiếm', to: '/search', icon: <Search size={24} /> },
    { label: 'Trợ lý AI', to: '/assistant', icon: <Sparkles size={24} /> },
    { label: 'Kho món', to: '/saved', icon: <Bookmark size={24} /> },
    { label: 'Tạo món', to: '/create', icon: <PlusCircle size={24} /> },
    { label: 'Cá nhân', to: '/profile', icon: <User size={24} /> },
    { label: 'Cài đặt', to: '/settings', icon: <Settings size={24} /> },
    { label: 'Tương tác', to: '', icon: <MessageSquare size={24} />, disabled: true },
  ];

  return (
    <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="sidebar-header">
            <div className="brand-mark logo-mark">
              <img src={logoSidebar} alt="CooKink logo" />
            </div>
            <div className="brand-name">CooKink</div>
          </div>
          <button
            className="collapse-btn"
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label="Toggle sidebar"
          >
            {collapsed ? <ChevronsRight size={20} /> : <ChevronsLeft size={20} />}
          </button>
        </div>

        <div className="sidebar-scroll">
          <div className="sidebar-search">
            <Search size={18} />
            <input placeholder="Tìm trong kho món ngon" />
          </div>

          <nav className="sidebar-nav">
            {navItems.map((item) =>
              item.to ? (
                <NavLink
                  key={item.label}
                  to={item.to}
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                >
                  <span className="nav-icon">{item.icon}</span>
                  <span className="nav-label">{item.label}</span>
                </NavLink>
              ) : (
                <div key={item.label} className="nav-item disabled">
                  <span className="nav-icon">{item.icon}</span>
                  <span className="nav-label">{item.label}</span>
                </div>
              ),
            )}
          </nav>

          <div className="sidebar-section">
            <div className="sidebar-title">Kho món ngon của bạn</div>
            <div className="sidebar-list">
              {mockLibraryStats.map((item) => (
                <NavLink key={item.label} to={item.to} className="sidebar-row clickable">
                  <span className="nav-icon">{item.icon}</span>
                  <div>
                    <div className="sidebar-row-title">{item.label}</div>
                    <div className="muted">{item.count} món</div>
                  </div>
                </NavLink>
              ))}
            </div>
          </div>
        </div>
      </aside>

      <div className="app-content">
        <header className="page-topbar">
          <div />
          <div className="actions">
            <button
              className="theme-toggle"
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
              <span>{isDark ? 'Light' : 'Dark'}</span>
            </button>
            <NavLink to="/assistant" className="btn-gradient">
              <Sparkles size={18} />
              Trợ lý AI
            </NavLink>
            {isAuthenticated ? (
              <>
                <NavLink to="/profile" className="avatar clickable" aria-label="Trang cá nhân" />
                <NavLink to="/create" className="btn">
                  Tạo món mới
                </NavLink>
              </>
            ) : (
              <>
                <NavLink to="/auth" className="btn-outline">
                  Đăng nhập
                </NavLink>
                <NavLink to="/register" className="btn">
                  Đăng ký
                </NavLink>
              </>
            )}
          </div>
        </header>

        <main className="app-main">
          <div className="container">
            <Outlet />
          </div>
        </main>
        <footer className="footer">CooKink © 2026. Crafted for home cooks.</footer>
      </div>
    </div>
  );
};

export default AppLayout;
