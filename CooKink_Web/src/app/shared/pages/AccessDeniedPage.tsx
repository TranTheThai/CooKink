import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ShieldX } from 'lucide-react';

const AccessDeniedPage: React.FC = () => {
  const { t } = useTranslation();

  return (
    <section className="mx-auto flex min-h-[60vh] w-full max-w-[720px] items-center justify-center px-4 py-10">
      <div className="w-full rounded-[20px] border border-line bg-[var(--surface)] p-8 text-center shadow-app">
        <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#fef0f0] text-[#c62828]">
          <ShieldX size={26} />
        </span>
        <h1 className="mt-4 text-[28px] font-bold text-ink">{t('accessDenied.title')}</h1>
        <p className="mt-2 text-[15px] text-muted">
          {t('accessDenied.description')}
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex rounded-full border border-line bg-glass px-5 py-2.5 text-[14px] font-semibold text-ink transition hover:shadow-app"
        >
          {t('accessDenied.backToUserPage')}
        </Link>
      </div>
    </section>
  );
};

export default AccessDeniedPage;
