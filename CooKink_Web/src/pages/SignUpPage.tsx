import { Link } from 'react-router-dom';
import { User, Mail, Lock, ArrowRight, ChefHat, Heart, Sparkles } from 'lucide-react';

export default function SignUpPage() {
  return (
    <section className="auth-card">
      <div className="auth-panel">
        <div className="auth-card-head">
          <p className="auth-kicker">Đăng ký miễn phí</p>
          <h2>Tạo tài khoản CooKink</h2>
          <p>Tham gia để lưu món yêu thích, đăng công thức mới và theo dõi cộng đồng nấu ăn mỗi ngày.</p>
        </div>
        <form className="auth-card-body" onSubmit={(event) => event.preventDefault()}>
          <div className="auth-field">
            <span className="auth-field-label">Họ và tên</span>
            <label className="auth-input">
              <User size={18} />
              <input placeholder="Ví dụ: Trần Thế Thái" />
            </label>
          </div>
          <div className="auth-field">
            <span className="auth-field-label">Email</span>
            <label className="auth-input">
              <Mail size={18} />
              <input placeholder="you@example.com" type="email" />
            </label>
          </div>
          <div className="auth-grid-2">
            <div className="auth-field">
              <span className="auth-field-label">Mật khẩu</span>
              <label className="auth-input">
                <Lock size={18} />
                <input placeholder="Tối thiểu 8 ký tự" type="password" />
              </label>
            </div>
            <div className="auth-field">
              <span className="auth-field-label">Nhập lại mật khẩu</span>
              <label className="auth-input">
                <Lock size={18} />
                <input placeholder="Xác nhận mật khẩu" type="password" />
              </label>
            </div>
          </div>
          <label className="auth-check">
            <input type="checkbox" />
            <span>Tôi đồng ý với điều khoản sử dụng và chính sách bảo mật của CooKink.</span>
          </label>
          <button className="btn auth-submit" type="submit">
            Tạo tài khoản
            <ArrowRight size={18} />
          </button>
          <p className="auth-note muted">Bạn có thể cập nhật hồ sơ và cài đặt riêng tư sau khi đăng ký.</p>
          <div className="auth-footer">
            <span className="muted">Đã có tài khoản?</span>
            <Link to="/auth">Đăng nhập</Link>
          </div>
        </form>
      </div>
      <aside className="auth-aside">
        <span className="auth-aside-tag">Bắt đầu cùng CooKink</span>
        <h3>Mở gian bếp của riêng bạn</h3>
        <p>Tạo tài khoản để viết công thức, lưu món ngon và xây dựng cộng đồng theo phong cách của bạn.</p>
        <div className="auth-aside-list">
          <div className="auth-aside-item">
            <ChefHat size={18} />
            Đăng món mới với bố cục dễ theo dõi.
          </div>
          <div className="auth-aside-item">
            <Heart size={18} />
            Lưu món yêu thích thành bộ sưu tập.
          </div>
          <div className="auth-aside-item">
            <Sparkles size={18} />
            Nhận gợi ý từ AI theo nguyên liệu sẵn có.
          </div>
        </div>
        <div className="auth-aside-box">
          <p>Gợi ý</p>
          <strong>Hoàn thiện hồ sơ ngay sau đăng ký để tăng độ tin cậy khi chia sẻ công thức.</strong>
        </div>
      </aside>
    </section>
  );
}
