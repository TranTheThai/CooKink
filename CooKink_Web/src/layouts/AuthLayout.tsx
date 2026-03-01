import { NavLink, Outlet } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import logoHeader from '../assets/logo.png';
import authPreviewFeed from '../assets/auth-preview-feed.svg';
import authPreviewRecipes from '../assets/auth-preview-recipes.svg';
import authPreviewAssistant from '../assets/auth-preview-assistant.svg';
import { useTheme } from '../contexts/ThemeContext';

export default function AuthLayout() {
  const { isDark, toggleTheme } = useTheme();

  const layoutBackground = isDark
    ? 'bg-[radial-gradient(circle_at_12%_8%,rgba(85,110,255,0.18),transparent_40%),radial-gradient(circle_at_92%_80%,rgba(122,95,231,0.18),transparent_45%),linear-gradient(180deg,#0f1428_0%,#1b2444_48%,#141c34_100%)]'
    : 'bg-[radial-gradient(circle_at_12%_8%,rgba(47,111,246,0.2),transparent_38%),radial-gradient(circle_at_92%_80%,rgba(123,97,255,0.2),transparent_42%),linear-gradient(180deg,#edf3ff_0%,#f4eeff_46%,#eef4ff_100%)]';

  return (
    <div
      className={`flex min-h-screen w-full flex-col items-center px-6 pb-[38px] pt-6 ${layoutBackground}`}
    >
      <header className="mb-7 flex w-full max-w-[1160px] items-center justify-between gap-4">
        <NavLink to="/" className="inline-flex items-center gap-3">
          <span className="h-[42px] w-[42px] overflow-hidden rounded-[14px]">
            <img src={logoHeader} alt="CooKink logo" className="h-full w-full object-cover" />
          </span>
          <span className="font-['Sora'] text-[22px] font-bold tracking-[0.4px] text-transparent bg-gradient-to-br from-[#3b2fff] via-[#7b61ff] to-[#2f6ff6] bg-clip-text">
            CooKink
          </span>
        </NavLink>
        <div className="flex items-center gap-3">
          <button
            className="inline-flex items-center gap-2 rounded-full border border-line bg-glass px-4 py-2.5 font-bold text-ink shadow-[0_0_0_1px_rgba(28,40,70,0.04)] backdrop-blur transition duration-200 hover:-translate-y-0.5 hover:shadow-app active:scale-[0.98]"
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
            <span>{isDark ? 'Light' : 'Dark'}</span>
          </button>
          <NavLink
            to="/auth"
            className="inline-flex items-center gap-2 rounded-full border border-line bg-glass px-4 py-2.5 font-semibold text-ink shadow-[0_0_0_1px_rgba(28,40,70,0.04)] backdrop-blur transition duration-200 hover:-translate-y-0.5 hover:shadow-app active:scale-[0.98]"
          >
            Đăng nhập
          </NavLink>
          <NavLink
            to="/register"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--primary-2)] px-4 py-2.5 font-semibold text-white shadow-app transition duration-200 hover:-translate-y-0.5 hover:shadow-app active:scale-[0.98]"
          >
            Đăng ký
          </NavLink>
        </div>
      </header>
      <div className="flex w-full justify-center">
        <Outlet />
      </div>
      <section className="mt-6 grid w-full max-w-[1160px] gap-3.5">
        <div className="grid gap-1 text-ink">
          <h3 className="text-[24px] font-bold tracking-[-0.02em]">Khám phá nhanh CooKink</h3>
          <p className="text-muted leading-[1.6]">
            Từ feed cộng đồng đến gợi ý AI, mọi trải nghiệm đều tối ưu cho người nấu ăn tại nhà.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
          <article className="flex flex-col overflow-hidden rounded-[18px] border border-line bg-surface shadow-[0_14px_30px_rgba(32,47,83,0.12)]">
            <img
              src={authPreviewFeed}
              alt="Giao diện feed cộng đồng CooKink"
              className="aspect-[16/10] w-full object-cover"
            />
            <div className="grid gap-1.5 p-[14px_14px_16px]">
              <h4 className="text-[18px] font-bold text-ink">Feed cộng đồng</h4>
              <p className="text-[14px] leading-[1.55] text-muted">
                Cập nhật công thức mới, mẹo bếp và bài chia sẻ từ tác giả bạn theo dõi.
              </p>
            </div>
          </article>
          <article className="flex flex-col overflow-hidden rounded-[18px] border border-line bg-surface shadow-[0_14px_30px_rgba(32,47,83,0.12)]">
            <img
              src={authPreviewRecipes}
              alt="Kho công thức và bộ sưu tập món ăn"
              className="aspect-[16/10] w-full object-cover"
            />
            <div className="grid gap-1.5 p-[14px_14px_16px]">
              <h4 className="text-[18px] font-bold text-ink">Kho công thức</h4>
              <p className="text-[14px] leading-[1.55] text-muted">
                Lưu món yêu thích theo bộ sưu tập và truy cập lại nhanh trên mọi thiết bị.
              </p>
            </div>
          </article>
          <article className="flex flex-col overflow-hidden rounded-[18px] border border-line bg-surface shadow-[0_14px_30px_rgba(32,47,83,0.12)]">
            <img
              src={authPreviewAssistant}
              alt="Trợ lý AI gợi ý thực đơn cho CooKink"
              className="aspect-[16/10] w-full object-cover"
            />
            <div className="grid gap-1.5 p-[14px_14px_16px]">
              <h4 className="text-[18px] font-bold text-ink">Trợ lý AI</h4>
              <p className="text-[14px] leading-[1.55] text-muted">
                Nhận gợi ý món ăn linh hoạt theo nguyên liệu sẵn có và khẩu vị gia đình.
              </p>
            </div>
          </article>
        </div>
      </section>
      <footer className="mt-6 w-full max-w-[1160px] border-t border-[rgba(191,203,225,0.8)] px-2 py-[18px] text-center text-[16px] text-muted">
        CooKink © 2026. Cook smarter, share warmer.
      </footer>
    </div>
  );
}
