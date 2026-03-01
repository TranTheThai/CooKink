import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Mail, Lock, ArrowRight, BookMarked, Sparkles, Users } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export default function SignInPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({
    email: '',
    password: '',
    remember: false,
  });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = (key: keyof typeof form, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (!form.email || !form.password) {
      setError('Vui lòng nhập email và mật khẩu.');
      return;
    }

    try {
      setIsSubmitting(true);
      const response = await api.post('/auth/login', {
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
      if (response.data?.token) {
        login(response.data.token, response.data?.user ?? null);
      }
      navigate('/');
    } catch (err: any) {
      const message =
        err?.response?.data?.message || err?.message || 'Đăng nhập thất bại. Vui lòng thử lại.';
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
            Đăng nhập
          </p>
          <h2 className="mt-2 text-[33px] font-bold">Chào mừng bạn quay lại</h2>
          <p className="mt-2 text-[15px] leading-[1.65] text-muted">
            Đăng nhập để tiếp tục quản lý công thức và tương tác cùng cộng đồng CooKink.
          </p>
        </div>
        <form className="grid gap-4 p-8" onSubmit={handleSubmit}>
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
          <div className="grid gap-2">
            <span className="text-[14px] font-bold text-muted">Mật khẩu</span>
            <label className="flex items-center gap-2 rounded-[12px] border border-line bg-surface px-3 py-3 text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.68)] transition focus-within:border-primary focus-within:shadow-[0_0_0_3px_rgba(77,123,255,0.2),0_10px_22px_rgba(41,64,122,0.12)]">
              <Lock size={18} />
              <input
                placeholder="Nhập mật khẩu"
                type="password"
                className="w-full bg-transparent text-[16px] text-ink outline-none"
                value={form.password}
                autoComplete="current-password"
                onChange={(event) => updateField('password', event.target.value)}
              />
            </label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-start gap-2 text-[14px] text-muted">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 accent-[var(--primary)]"
                checked={form.remember}
                onChange={(event) => updateField('remember', event.target.checked)}
              />
              <span>Giữ đăng nhập trong 7 ngày</span>
            </label>
            <button className="text-[14px] font-bold text-primary" type="button">
              Quên mật khẩu?
            </button>
          </div>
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
            {isSubmitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
            <ArrowRight size={18} />
          </button>
          <p className="text-[14px] leading-[1.6] text-muted">
            Dữ liệu tài khoản của bạn luôn được bảo mật theo tiêu chuẩn nền tảng.
          </p>
          <div className="flex items-center justify-center gap-2 text-[14px]">
            <span className="text-muted">Chưa có tài khoản?</span>
            <Link to="/register" className="font-bold text-primary">
              Đăng ký
            </Link>
          </div>
        </form>
      </div>
      <aside className="flex flex-col gap-4 bg-[linear-gradient(160deg,#4877ff_0%,#5f65f4_56%,#844ce9_100%)] p-8 text-white">
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/30 bg-white/20 px-3 py-1 text-[12px] font-bold tracking-[0.03em]">
          CooKink Workspace
        </span>
        <h3 className="text-[28px] font-bold leading-[1.28]">Mọi thứ cho căn bếp cá nhân</h3>
        <p className="text-white/90">
          Theo dõi món đã lưu, công thức tự tạo và hoạt động cộng đồng ở cùng một nơi.
        </p>
        <div className="grid gap-2">
          <div className="flex items-start gap-2 rounded-[12px] border border-white/30 bg-white/15 p-3 text-[15px]">
            <BookMarked size={18} />
            Kho công thức cá nhân luôn đồng bộ.
          </div>
          <div className="flex items-start gap-2 rounded-[12px] border border-white/30 bg-white/15 p-3 text-[15px]">
            <Sparkles size={18} />
            Gợi ý thực đơn hằng ngày bằng AI.
          </div>
          <div className="flex items-start gap-2 rounded-[12px] border border-white/30 bg-white/15 p-3 text-[15px]">
            <Users size={18} />
            Kết nối với người cùng sở thích nấu ăn.
          </div>
        </div>
        <div className="mt-auto rounded-[12px] border border-white/40 bg-white/15 p-4">
          <p className="text-[12px] font-bold uppercase tracking-[0.04em] text-white/80">Mẹo nhỏ</p>
          <strong className="text-[15px] leading-[1.5]">
            Lưu công thức theo bộ sưu tập để tìm lại nhanh hơn khi nấu.
          </strong>
        </div>
      </aside>
    </section>
  );
}
