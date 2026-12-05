import React from 'react';
import { ArrowLeft, Crown, Headphones, ShieldCheck, Tags, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import BackButton from '../../components/navigation/BackButton';

type CancelInfoItem = {
  title: string;
  description: string;
  icon: React.ElementType;
};

const CancelResultCard: React.FC = () => {
  const { t } = useTranslation();
  const cancelInfoItems: CancelInfoItem[] = [
    {
      title: t('payment.cancel.info.secureTitle'),
      description: t('payment.cancel.info.secureDescription'),
      icon: ShieldCheck,
    },
    {
      title: t('payment.cancel.info.choosePlanTitle'),
      description: t('payment.cancel.info.choosePlanDescription'),
      icon: Tags,
    },
    {
      title: t('payment.cancel.info.supportTitle'),
      description: t('payment.cancel.info.supportDescription'),
      icon: Headphones,
    },
  ];
  return (
    <section className="mx-auto w-full max-w-[980px] rounded-[32px] border border-slate-200/80 bg-white/95 px-5 py-8 shadow-[0_24px_80px_rgba(15,23,42,0.08)] sm:px-8 lg:px-10 lg:py-10">
      <div className="text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-red-100 bg-red-50 shadow-sm">
          <XCircle className="h-9 w-9 text-red-500" strokeWidth={2.2} />
        </div>

        <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-600">
          <XCircle className="h-4 w-4" />
          {t('payment.cancel.badge')}
        </div>

        <h1 className="mt-6 text-3xl font-extrabold text-slate-900 sm:text-4xl">
          {t('payment.cancel.title')}
        </h1>

        <p className="mx-auto mt-3 max-w-xl text-base leading-7 text-slate-500">
          {t('payment.cancel.description')}
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Link
            to="/premium"
            className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-blue-600 px-6 font-bold text-white shadow-lg shadow-blue-500/20 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:ring-offset-2 sm:w-auto sm:min-w-[260px]"
          >
            <Crown className="h-5 w-5" />
            {t('payment.cancel.retry')}
          </Link>

          <Link
            to="/premium"
            className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl border border-blue-300 bg-white px-6 font-bold text-blue-600 transition hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:ring-offset-2 sm:w-auto sm:min-w-[260px]"
          >
            <ArrowLeft className="h-5 w-5" />
            {t('payment.cancel.back')}
          </Link>
        </div>
      </div>

      <div className="py-8">
        <div className="h-px w-full bg-slate-200" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {cancelInfoItems.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="flex min-h-[120px] items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <Icon className="h-6 w-6" />
              </div>

              <div>
                <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                <p className="mt-1 text-sm leading-6 text-slate-500">{item.description}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex items-center justify-center gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/60 px-5 py-4 text-center text-sm font-medium text-slate-600">
        <ShieldCheck className="h-5 w-5 shrink-0 text-indigo-600" />
        <span>{t('payment.cancel.footer')}</span>
      </div>
    </section>
  );
};

const PaymentCancelPage: React.FC = () => {
  return (
    <main className="mx-auto w-full max-w-[1100px] px-4 py-7 sm:px-6 sm:py-10">
      <div className="mb-4">
        <BackButton fallbackTo="/premium" />
      </div>
      <CancelResultCard />
    </main>
  );
};

export default PaymentCancelPage;
