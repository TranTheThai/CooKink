import React from 'react';
import { useTranslation } from 'react-i18next';

const AdminSettingsPage: React.FC = () => {
  const { t } = useTranslation();
  return (
    <section className="space-y-3">
      <h2 className="text-[18px] font-bold text-ink">{t('admin.settings.title')}</h2>
      <div className="rounded-[12px] border border-line bg-[var(--surface)] p-4 shadow-[0_10px_22px_rgba(28,40,70,0.08)]">
        <div className="flex items-center justify-between gap-4 border-b border-line py-3">
          <div>
            <p className="font-semibold text-ink">{t('admin.settings.autoHideTitle')}</p>
            <p className="text-[13px] text-muted">{t('admin.settings.autoHideDescription')}</p>
          </div>
          <input type="checkbox" className="h-4 w-4 accent-[#2d63e1]" defaultChecked />
        </div>
        <div className="flex items-center justify-between gap-4 border-b border-line py-3">
          <div>
            <p className="font-semibold text-ink">{t('admin.settings.requireReviewTitle')}</p>
            <p className="text-[13px] text-muted">
              {t('admin.settings.requireReviewDescription')}
            </p>
          </div>
          <input type="checkbox" className="h-4 w-4 accent-[#2d63e1]" defaultChecked />
        </div>
        <div className="flex items-center justify-between gap-4 py-3">
          <div>
            <p className="font-semibold text-ink">{t('admin.settings.dailyDigestTitle')}</p>
            <p className="text-[13px] text-muted">{t('admin.settings.dailyDigestDescription')}</p>
          </div>
          <input type="checkbox" className="h-4 w-4 accent-[#2d63e1]" />
        </div>
      </div>
    </section>
  );
};

export default AdminSettingsPage;
