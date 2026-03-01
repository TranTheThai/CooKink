import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { User, Mail, Lock, ArrowRight, ChefHat, Heart, Sparkles } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export default function SignUpPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = (key: keyof typeof form, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (!form.name || !form.email || !form.password || !form.confirmPassword) {
      setError('Vui lòng điền đầy đủ thông tin.');
      return;
    }
    if (!form.acceptTerms) {
      setError('Bạn cần đồng ý với điều khoản sử dụng.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }
    if (form.password.length < 8) {
      setError('Mật khẩu cần tối thiểu 8 ký tự.');
      return;
    }

    try {
      setIsSubmitting(true);
      const name = form.name.trim();
      const email = form.email.trim().toLowerCase();
      const response = await api.post('/auth/register', {
        name,
        email,
        password: form.password,
      });
      if (response.data?.token) {
        login(response.data.token, response.data?.user ?? null);
      }
      navigate('/');
    } catch (err: any) {
      const message =
        err?.response?.data?.message ||
        err?.message ||
        'Đăng ký thất bại. Vui lòng thử lại.';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="grid w-full max-w-[1020px] grid-cols-1 overflow-hidden rounded-[24px] border border-[rgba(219,226,240,0.86)] bg-surface shadow-[0_24px_56px_rgba(22,34,67,0.16)] md:grid-cols-[minmax(0,1.06fr)_minmax(0,0.94fr)]">
      <div className="border-b border-line bg-[linear-gradient(180deg,var(--surface)_0%,var(--soft)_100%)] md:border-b-0 md:border-r">
        <div className="border-b border-line bg-[linear-gradient(135deg,rgba(77,123,255,0.12),rgba(123,97,255,0.08))] p-8">
          <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-muted">
            Đăng ký miễn phí
          </p>
          <h2 className="mt-2 text-[33px] font-bold">Tạo tài khoản CooKink</h2>
          <p className="mt-2 text-[15px] leading-[1.65] text-muted">
            Tham gia để lưu món yêu thích, đăng công thức mới và theo dõi cộng đồng nấu ăn mỗi ngày.
          </p>
        </div>
        <form className="grid gap-4 p-8" onSubmit={handleSubmit}>
          <div className="grid gap-2">
            <span className="text-[14px] font-bold text-muted">Họ và tên</span>
            <label className="flex items-center gap-2 rounded-[12px] border border-line bg-surface px-3 py-3 text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.68)] transition focus-within:border-primary focus-within:shadow-[0_0_0_3px_rgba(77,123,255,0.2),0_10px_22px_rgba(41,64,122,0.12)]">
              <User size={18} />
              <input
                placeholder="Ví dụ: Trần Thế Thái"
                className="w-full bg-transparent text-[16px] text-ink outline-none"
                value={form.name}
                autoComplete="name"
                onChange={(event) => updateField('name', event.target.value)}
              />
            </label>
          </div>
          <div className="grid gap-2">
            <span className="text-[14px] font-bold text-muted">Email</span>
            <label className="flex items-center gap-2 rounded-[12px] border border-line bg-surface px-3 py-3 text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.68)] transition focus-within:border-primary focus-within:shadow-[0_0_0_3px_rgba(77,123,255,0.2),0_10px_22px_rgba(41,64,122,0.12)]">
              <Mail size={18} />
              <input
                placeholder="you@example.com"
                type="email"
                className="w-full bg-transparent text-[16px] text-ink outline-none"
                value={form.email}
                autoComplete="email"
                onChange={(event) => updateField('email', event.target.value)}
              />
            </label>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <span className="text-[14px] font-bold text-muted">Mật khẩu</span>
              <label className="flex items-center gap-2 rounded-[12px] border border-line bg-surface px-3 py-3 text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.68)] transition focus-within:border-primary focus-within:shadow-[0_0_0_3px_rgba(77,123,255,0.2),0_10px_22px_rgba(41,64,122,0.12)]">
                <Lock size={18} />
                <input
                  placeholder="Tối thiểu 8 ký tự"
                  type="password"
                  className="w-full bg-transparent text-[16px] text-ink outline-none"
                  value={form.password}
                  autoComplete="new-password"
                  onChange={(event) => updateField('password', event.target.value)}
                />
              </label>
            </div>
            <div className="grid gap-2">
              <span className="text-[14px] font-bold text-muted">Nhập lại mật khẩu</span>
              <label className="flex items-center gap-2 rounded-[12px] border border-line bg-surface px-3 py-3 text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.68)] transition focus-within:border-primary focus-within:shadow-[0_0_0_3px_rgba(77,123,255,0.2),0_10px_22px_rgba(41,64,122,0.12)]">
                <Lock size={18} />
                <input
                  placeholder="Xác nhận mật khẩu"
                  type="password"
                  className="w-full bg-transparent text-[16px] text-ink outline-none"
                  value={form.confirmPassword}
                  autoComplete="new-password"
                  onChange={(event) => updateField('confirmPassword', event.target.value)}
                />
              </label>
            </div>
          </div>
          <label className="flex items-start gap-2 text-[14px] text-muted">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4 accent-[var(--primary)]"
              checked={form.acceptTerms}
              onChange={(event) => updateField('acceptTerms', event.target.checked)}
            />
            <span>Tôi đồng ý với điều khoản sử dụng và chính sách bảo mật của CooKink.</span>
          </label>
          {error && (
            <div className="rounded-[12px] border border-red-200 bg-red-50 px-3 py-2 text-[14px] text-red-600">
              {error}
            </div>
          )}
          <button
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--primary-2)] px-4 py-3 font-semibold text-white shadow-app transition duration-200 hover:-translate-y-0.5 hover:shadow-app active:scale-[0.98]"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Đang đăng ký...' : 'Tạo tài khoản'}
            <ArrowRight size={18} />
          </button>
          <p className="text-[14px] leading-[1.6] text-muted">
            Bạn có thể cập nhật hồ sơ và cài đặt riêng tư sau khi đăng ký.
          </p>
          <div className="flex items-center justify-center gap-2 text-[14px]">
            <span className="text-muted">Đã có tài khoản?</span>
            <Link to="/auth" className="font-bold text-primary">
              Đăng nhập
            </Link>
          </div>
        </form>
      </div>
      <aside className="flex flex-col gap-4 bg-[linear-gradient(160deg,#4877ff_0%,#5f65f4_56%,#844ce9_100%)] p-8 text-white">
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/30 bg-white/20 px-3 py-1 text-[12px] font-bold tracking-[0.03em]">
          Bắt đầu cùng CooKink
        </span>
        <h3 className="text-[28px] font-bold leading-[1.28]">Mở gian bếp của riêng bạn</h3>
        <p className="text-white/90">
          Tạo tài khoản để viết công thức, lưu món ngon và xây dựng cộng đồng theo phong cách của
          bạn.
        </p>
        <div className="grid gap-2">
          <div className="flex items-start gap-2 rounded-[12px] border border-white/30 bg-white/15 p-3 text-[15px]">
            <ChefHat size={18} />
            Đăng món mới với bố cục dễ theo dõi.
          </div>
          <div className="flex items-start gap-2 rounded-[12px] border border-white/30 bg-white/15 p-3 text-[15px]">
            <Heart size={18} />
            Lưu món yêu thích thành bộ sưu tập.
          </div>
          <div className="flex items-start gap-2 rounded-[12px] border border-white/30 bg-white/15 p-3 text-[15px]">
            <Sparkles size={18} />
            Nhận gợi ý từ AI theo nguyên liệu sẵn có.
          </div>
        </div>
        <div className="mt-auto rounded-[12px] border border-white/40 bg-white/15 p-4">
          <p className="text-[12px] font-bold uppercase tracking-[0.04em] text-white/80">Gợi ý</p>
          <strong className="text-[15px] leading-[1.5]">
            Hoàn thiện hồ sơ ngay sau đăng ký để tăng độ tin cậy khi chia sẻ công thức.
          </strong>
        </div>
      </aside>
    </section>
  );
}
