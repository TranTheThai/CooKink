import { NavLink, Outlet } from 'react-router-dom';
import { Sparkles, Moon, Sun } from 'lucide-react';
import logoHeader from '../assets/logo.png';
import authPreviewFeed from '../assets/auth-preview-feed.svg';
import authPreviewRecipes from '../assets/auth-preview-recipes.svg';
import authPreviewAssistant from '../assets/auth-preview-assistant.svg';
import { useTheme } from '../contexts/ThemeContext';

export default function AuthLayout() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="auth-shell">
      <header className="auth-topbar">
        <NavLink to="/" className="auth-brand-inline">
          <span className="brand-mark logo-mark">
            <img src={logoHeader} alt="CooKink logo" />
          </span>
          <span className="brand-name">CooKink</span>
        </NavLink>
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
          <NavLink to="/auth" className="btn-outline">
            Đăng nhập
          </NavLink>
          <NavLink to="/register" className="btn">
            Đăng ký
          </NavLink>
        </div>
      </header>
      <div className="auth-card-shell">
        <Outlet />
      </div>
      <section className="auth-showcase">
        <div className="auth-showcase-head">
          <h3>Khám phá nhanh CooKink</h3>
          <p>Từ feed cộng đồng đến gợi ý AI, mọi trải nghiệm đều tối ưu cho người nấu ăn tại nhà.</p>
        </div>
        <div className="auth-showcase-grid">
          <article className="auth-showcase-card">
            <img src={authPreviewFeed} alt="Giao diện feed cộng đồng CooKink" className="auth-showcase-thumb" />
            <div className="auth-showcase-body">
              <h4>Feed cộng đồng</h4>
              <p>Cập nhật công thức mới, mẹo bếp và bài chia sẻ từ tác giả bạn theo dõi.</p>
            </div>
          </article>
          <article className="auth-showcase-card">
            <img src={authPreviewRecipes} alt="Kho công thức và bộ sưu tập món ăn" className="auth-showcase-thumb" />
            <div className="auth-showcase-body">
              <h4>Kho công thức</h4>
              <p>Lưu món yêu thích theo bộ sưu tập và truy cập lại nhanh trên mọi thiết bị.</p>
            </div>
          </article>
          <article className="auth-showcase-card">
            <img src={authPreviewAssistant} alt="Trợ lý AI gợi ý thực đơn cho CooKink" className="auth-showcase-thumb" />
            <div className="auth-showcase-body">
              <h4>Trợ lý AI</h4>
              <p>Nhận gợi ý món ăn linh hoạt theo nguyên liệu sẵn có và khẩu vị gia đình.</p>
            </div>
          </article>
        </div>
      </section>
      <footer className="auth-page-footer">CooKink © 2026. Cook smarter, share warmer.</footer>
    </div>
  );
}
