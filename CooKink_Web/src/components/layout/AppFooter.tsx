import React from 'react';
import { Crown, Heart, Smartphone } from 'lucide-react';
import { FaFacebookF, FaTiktok, FaYoutube } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import logoCooKink from '../../assets/logoCooKink.png';

type FooterLinkItem = {
  label: string;
  href: string;
};

type FooterCtaItem = {
  icon: React.ReactNode;
  title: string;
  text: string;
  buttonLabel: string;
  href: string;
};

type SocialLinkItem = {
  label: string;
  href: string;
  icon: React.ReactNode;
};

const quickLinks: FooterLinkItem[] = [
  { label: 'Món ngon', href: '/?tab=recipes' },
  { label: 'Danh mục', href: '#' },
  { label: 'Đề xuất', href: '/recipes/recommended' },
  { label: 'Vừa lên sóng', href: '/recipes/latest' },
  { label: 'Liên hệ', href: '#' },
];

const supportLinks: FooterLinkItem[] = [
  { label: 'Về CooKink', href: '#' },
  { label: 'Trợ lý AI', href: '#' },
  { label: 'Chính sách', href: '#' },
  { label: 'Điều khoản', href: '#' },
  { label: 'Điều khoản sử dụng', href: '#' },
  { label: 'Chính sách bảo mật', href: '#' },
];

const socialLinks: SocialLinkItem[] = [
  {
    label: 'Yêu thích CooKink',
    href: '#',
    icon: <Heart size={17} fill="currentColor" strokeWidth={0} aria-hidden="true" />,
  },
  { label: 'Facebook', href: '#', icon: <FaFacebookF size={17} aria-hidden="true" /> },
  { label: 'TikTok', href: '#', icon: <FaTiktok size={17} aria-hidden="true" /> },
  { label: 'YouTube', href: '#', icon: <FaYoutube size={19} aria-hidden="true" /> },
];

const ctaItems: FooterCtaItem[] = [
  {
    icon: <Crown size={24} strokeWidth={1.8} aria-hidden="true" />,
    title: 'CooKink Premium',
    text: 'Mở khóa nâng cao và nhiều tiện ích hơn',
    buttonLabel: 'Xem Premium',
    href: '/premium',
  },
  {
    icon: <Smartphone size={24} strokeWidth={1.8} aria-hidden="true" />,
    title: 'CooKink Mobile',
    text: 'Mang căn bếp thông minh vào túi của bạn',
    buttonLabel: 'Tải ứng dụng',
    href: '#',
  },
];

const footerLinkClassName =
  'text-[14px] font-semibold leading-6 text-[#667089] transition hover:text-[#6659f4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9d8cff] focus-visible:ring-offset-2 dark:text-[#aebbd6] dark:hover:text-[#d8e4ff] dark:focus-visible:ring-offset-[#0b1220] sm:text-[15px]';

const FooterLink = ({ label, href }: FooterLinkItem) => {
  if (href.startsWith('/')) {
    return (
      <Link to={href} className={footerLinkClassName}>
        {label}
      </Link>
    );
  }

  return (
    <a href={href} className={footerLinkClassName}>
      {label}
    </a>
  );
};

const FooterCtaButton = ({ label, href }: { label: string; href: string }) => {
  const className =
    label === 'Xem Premium'
      ? 'inline-flex h-10 items-center justify-center rounded-[10px] bg-[linear-gradient(135deg,#b35cff,#5a63ff)] px-5 text-[14px] font-bold text-white shadow-[0_8px_18px_rgba(105,96,255,0.18)] transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9d8cff] focus-visible:ring-offset-2 dark:shadow-[0_10px_22px_rgba(2,6,23,0.45)] dark:focus-visible:ring-offset-[#0b1220]'
      : 'inline-flex h-10 items-center justify-center rounded-[10px] border border-[#9b8cff] bg-white/70 px-5 text-[14px] font-bold text-[#7566f4] transition hover:bg-[#f6f2ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9d8cff] focus-visible:ring-offset-2 dark:border-[#53628c] dark:bg-[#172237]/80 dark:text-[#d8e4ff] dark:hover:bg-[#1d2b45] dark:focus-visible:ring-offset-[#0b1220]';

  if (href.startsWith('/')) {
    return (
      <Link to={href} className={className}>
        {label}
      </Link>
    );
  }

  return (
    <a href={href} className={className}>
      {label}
    </a>
  );
};

const AppFooter: React.FC = () => (
  <footer className="relative mt-8 w-full overflow-hidden border-t border-[#dfe3fb] bg-[linear-gradient(180deg,#fbfaff_0%,#f7f8ff_100%)] text-slate-700 dark:border-[#2f3b58] dark:bg-[linear-gradient(180deg,#0b1220_0%,#111827_100%)] dark:text-[#dce6ff]">
    <div className="relative z-10 mx-auto grid w-full max-w-[1680px] grid-cols-1 items-start gap-8 px-6 pb-10 pt-10 sm:px-10 md:grid-cols-2 md:gap-x-12 md:gap-y-8 lg:grid-cols-12 lg:gap-x-9 lg:px-16 lg:pb-11 lg:pt-12 xl:gap-x-14">
      <div className="min-w-0 md:col-span-2 lg:col-span-4">
        <Link
          to="/"
          className="inline-flex items-center gap-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9d8cff] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0b1220]"
          aria-label="CooKink"
        >
          <img
            src={logoCooKink}
            alt=""
            className="h-16 w-16 rounded-[14px] object-contain sm:h-20 sm:w-20"
          />
          <span className="select-none text-[28px] font-['Dancing_Script'] font-bold leading-none sm:text-[32px]">
            <span className="text-[#3b3146] dark:text-[#f4f7ff]">CooK</span>
            <span className="ml-1 bg-gradient-to-r from-[#6d59e8] via-[#cd8cff] to-[#9fd4ff] bg-clip-text text-transparent">
              ink
            </span>
          </span>
        </Link>
        <p className="mt-5 max-w-[410px] text-[14px] font-semibold leading-6 text-[#667089] dark:text-[#aebbd6] sm:text-[15px]">
          CooKink là nền tảng giúp bạn khám phá, lưu lại và chia sẻ công thức nấu ăn mỗi ngày. Tìm
          món ngon, quản lý bộ sưu tập và tận hưởng trải nghiệm nấu ăn thông minh hơn.
        </p>
        <div className="mt-5 flex items-center gap-5">
          {socialLinks.map((item, index) => (
            <a
              key={item.label}
              href={item.href}
              aria-label={item.label}
              className={`inline-flex h-7 w-7 items-center justify-center transition hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9d8cff] focus-visible:ring-offset-2 ${
                index === 0
                  ? 'text-[#c58bff] hover:text-[#8fb6ff] dark:text-[#c7b6ff] dark:hover:text-[#9fd4ff]'
                  : 'text-[#8993ad] hover:text-[#6659f4] dark:text-[#8fa0c4] dark:hover:text-[#d8e4ff]'
              }`}
            >
              {item.icon}
            </a>
          ))}
        </div>
      </div>

      <nav aria-label="Liên kết nhanh" className="min-w-0 lg:col-span-2">
        <h2 className="text-[16px] font-extrabold text-[#6d72ff] dark:text-[#b8c9ff]">
          Liên kết nhanh
        </h2>
        <div className="mt-4 flex flex-col items-start gap-2.5">
          {quickLinks.map((item) => (
            <FooterLink key={item.label} {...item} />
          ))}
        </div>
      </nav>

      <nav aria-label="Hỗ trợ" className="min-w-0 lg:col-span-2">
        <h2 className="text-[16px] font-extrabold text-[#6d72ff] dark:text-[#b8c9ff]">
          Hỗ trợ
        </h2>
        <div className="mt-4 flex flex-col items-start gap-2.5">
          {supportLinks.map((item) => (
            <FooterLink key={item.label} {...item} />
          ))}
        </div>
      </nav>

      <div className="grid w-full gap-4 md:col-span-2 md:grid-cols-2 lg:col-span-4 lg:max-w-[520px] lg:grid-cols-1 lg:justify-self-end">
        {ctaItems.map((item) => (
          <section
            key={item.title}
            className="rounded-[14px] border border-[#e2e6f7] bg-white/40 px-5 py-4 dark:border-[#33415f] dark:bg-[#172237]/70"
            aria-label={item.title}
          >
            <div className="grid items-center gap-4 sm:grid-cols-[56px_1fr_auto]">
              <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[11px] bg-[linear-gradient(135deg,#6d72ff,#9b4dff)] text-white shadow-[0_8px_18px_rgba(99,102,241,0.18)] dark:shadow-[0_12px_24px_rgba(2,6,23,0.45)]">
                {item.icon}
              </div>
              <div className="min-w-0">
                <h2 className="text-[15px] font-extrabold leading-5 text-[#202230] dark:text-[#f4f7ff]">
                  {item.title}
                </h2>
                <p className="mt-1.5 text-[13px] font-semibold leading-5 text-[#667089] dark:text-[#aebbd6]">
                  {item.text}
                </p>
              </div>
              <div className="sm:justify-self-end">
                <FooterCtaButton label={item.buttonLabel} href={item.href} />
              </div>
            </div>
          </section>
        ))}
      </div>
    </div>

    <div className="relative z-10 border-t border-[#dfe3fb] px-4 py-4 text-center text-[14px] font-semibold leading-6 text-[#7b82c7] dark:border-[#2f3b58] dark:text-[#9fb0d4]">
      © 2026 CooKink <span className="px-4 text-[#9ca3d8] dark:text-[#53628c]">|</span> Designed with ❤️ by CooKink's
    </div>
  </footer>
);

export default AppFooter;
