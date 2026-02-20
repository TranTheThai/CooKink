import { Link } from 'react-router-dom';
import { Mail, Lock, ArrowRight, BookMarked, Sparkles, Users } from 'lucide-react';

export default function SignInPage() {
  return (
    <section className="auth-card">
      <div className="auth-panel">
        <div className="auth-card-head">
          <p className="auth-kicker">Đăng nhập</p>
          <h2>Chào mừng bạn quay lại</h2>
          <p>Đăng nhập để tiếp tục quản lý công thức và tương tác cùng cộng đồng CooKink.</p>
        </div>
        <form className="auth-card-body" onSubmit={(event) => event.preventDefault()}>
          <div className="auth-field">
            <span className="auth-field-label">Email</span>
            <label className="auth-input">
              <Mail size={18} />
              <input placeholder="you@example.com" type="email" />
            </label>
          </div>
          <div className="auth-field">
            <span className="auth-field-label">Mật khẩu</span>
            <label className="auth-input">
              <Lock size={18} />
              <input placeholder="Nhập mật khẩu" type="password" />
            </label>
          </div>
          <div className="auth-row">
            <label className="auth-check">
              <input type="checkbox" />
              <span>Giữ đăng nhập trong 7 ngày</span>
            </label>
            <button className="auth-inline-link" type="button">
              Quên mật khẩu?
            </button>
          </div>
          <button className="btn auth-submit" type="submit">
            Đăng nhập
            <ArrowRight size={18} />
          </button>
          <p className="auth-note muted">Dữ liệu tài khoản của bạn luôn được bảo mật theo tiêu chuẩn nền tảng.</p>
          <div className="auth-footer">
            <span className="muted">Chưa có tài khoản?</span>
            <Link to="/register">Đăng ký</Link>
          </div>
        </form>
      </div>
      <aside className="auth-aside">
        <span className="auth-aside-tag">CooKink Workspace</span>
        <h3>Mọi thứ cho căn bếp cá nhân</h3>
        <p>Theo dõi món đã lưu, công thức tự tạo và hoạt động cộng đồng ở cùng một nơi.</p>
        <div className="auth-aside-list">
          <div className="auth-aside-item">
            <BookMarked size={18} />
            Kho công thức cá nhân luôn đồng bộ.
          </div>
          <div className="auth-aside-item">
            <Sparkles size={18} />
            Gợi ý thực đơn hằng ngày bằng AI.
          </div>
          <div className="auth-aside-item">
            <Users size={18} />
            Kết nối với người cùng sở thích nấu ăn.
          </div>
        </div>
        <div className="auth-aside-box">
          <p>Mẹo nhỏ</p>
          <strong>Lưu công thức theo bộ sưu tập để tìm lại nhanh hơn khi nấu.</strong>
        </div>
      </aside>
    </section>
  );
}
