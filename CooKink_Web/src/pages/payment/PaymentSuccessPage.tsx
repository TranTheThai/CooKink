import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Crown,
  Headphones,
  Loader2,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
  XCircle,
  Zap,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { premiumApi, type PremiumPaymentStatusData } from '../../services/premium';
import BackButton from '../../components/navigation/BackButton';

type SuccessInfoItem = {
  title: string;
  description: string;
  icon: React.ElementType;
  accentClass: string;
};

const PaymentSuccessPage: React.FC = () => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const { refreshUser, token } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusData, setStatusData] = useState<PremiumPaymentStatusData | null>(null);

  const orderCode = useMemo(() => searchParams.get('orderCode') || '', [searchParams]);
  const hasOrderCode = /^\d+$/.test(orderCode);
  const successInfoItems = useMemo<SuccessInfoItem[]>(
    () => [
      {
        title: t('payment.success.info.instantTitle'),
        description: t('payment.success.info.instantDescription'),
        icon: Zap,
        accentClass: 'bg-emerald-50 text-emerald-600',
      },
      {
        title: t('payment.success.info.aiTitle'),
        description: t('payment.success.info.aiDescription'),
        icon: Sparkles,
        accentClass: 'bg-violet-50 text-violet-600',
      },
      {
        title: t('payment.success.info.supportTitle'),
        description: t('payment.success.info.supportDescription'),
        icon: Headphones,
        accentClass: 'bg-blue-50 text-blue-600',
      },
    ],
    [t],
  );

  const checkStatus = useCallback(async () => {
    if (!hasOrderCode || !token) return;

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const data = await premiumApi.getPaymentStatus(orderCode, token);
      setStatusData(data);

      if (data.subscriptionStatus === 'active' || data.premium.isActive) {
        await refreshUser().catch(() => null);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : t('payment.success.errorCheckStatus'),
      );
    } finally {
      setIsLoading(false);
    }
  }, [hasOrderCode, orderCode, refreshUser, token]);

  useEffect(() => {
    if (!hasOrderCode) {
      setIsLoading(false);
      setErrorMessage(t('payment.success.missingOrderCode'));
      return;
    }

    if (!token) {
      setIsLoading(false);
      setErrorMessage(t('payment.success.needLogin'));
      return;
    }

    void checkStatus();
  }, [checkStatus, hasOrderCode, token]);

  const isSuccess =
    !isLoading &&
    !errorMessage &&
    statusData?.paymentStatus === 'paid' &&
    statusData.subscriptionStatus === 'active';

  const isFailed =
    !isLoading &&
    !errorMessage &&
    statusData &&
    (statusData.paymentStatus === 'failed' || statusData.paymentStatus === 'cancelled');

  const isPending = !isLoading && !errorMessage && statusData?.paymentStatus === 'pending';

  return (
    <main className="mx-auto w-full max-w-[1100px] px-4 py-7 sm:px-6 sm:py-10">
      <div className="mb-4">
        <BackButton fallbackTo="/premium" />
      </div>
      <section className="mx-auto w-full max-w-[980px] rounded-[32px] border border-slate-200/80 bg-white/95 px-5 py-8 shadow-[0_24px_80px_rgba(15,23,42,0.08)] sm:px-8 lg:px-10 lg:py-10">
        <div className="text-center">
          {isLoading ? (
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-blue-100 bg-blue-50 shadow-sm">
              <Loader2 className="h-9 w-9 animate-spin text-blue-600" strokeWidth={2.2} />
            </div>
          ) : null}

          {isSuccess ? (
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-emerald-100 bg-emerald-50 shadow-sm">
              <CheckCircle2 className="h-10 w-10 text-emerald-600" strokeWidth={2.2} />
            </div>
          ) : null}

          {(isFailed || errorMessage) && !isLoading ? (
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-red-100 bg-red-50 shadow-sm">
              <XCircle className="h-10 w-10 text-red-500" strokeWidth={2.2} />
            </div>
          ) : null}

          {isPending ? (
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-amber-100 bg-amber-50 shadow-sm">
              <RefreshCcw className="h-9 w-9 text-amber-600" strokeWidth={2.2} />
            </div>
          ) : null}

          <div
            className={`mt-5 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold ${
              isSuccess
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : isPending
                  ? 'border-amber-200 bg-amber-50 text-amber-700'
                  : isLoading
                    ? 'border-blue-200 bg-blue-50 text-blue-700'
                    : 'border-red-200 bg-red-50 text-red-600'
            }`}
          >
            {isSuccess ? <CheckCircle2 className="h-4 w-4" /> : null}
            {isPending || isLoading ? <RefreshCcw className="h-4 w-4" /> : null}
            {(isFailed || errorMessage) && !isLoading ? <XCircle className="h-4 w-4" /> : null}

            {isSuccess
              ? t('payment.success.badgePaid')
              : isPending
                ? t('payment.success.badgePending')
                : isLoading
                  ? t('payment.success.badgeChecking')
                  : t('payment.success.badgeFailed')}
          </div>

          <h1 className="mt-6 text-3xl font-extrabold text-slate-900 sm:text-4xl">
            {isSuccess
              ? t('payment.success.titlePaid')
              : isPending
                ? t('payment.success.titlePending')
                : isLoading
                  ? t('payment.success.titleChecking')
                  : t('payment.success.titleFailed')}
          </h1>

          <p className="mx-auto mt-3 max-w-xl text-base leading-7 text-slate-500">
            {isSuccess
              ? t('payment.success.descriptionPaid')
              : isPending
                ? t('payment.success.descriptionPending')
                : errorMessage
                  ? errorMessage
                  : isLoading
                    ? t('payment.success.descriptionChecking')
                    : t('payment.success.descriptionFailed')}
          </p>

          <p className="mt-3 text-sm text-slate-400">{t('payment.success.orderCode', { code: orderCode || '---' })}</p>

          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <button
              type="button"
              onClick={() => void checkStatus()}
              disabled={!hasOrderCode || !token || isLoading}
              className={`inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl px-6 font-bold text-white shadow-lg transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:ring-offset-2 sm:w-auto sm:min-w-[250px] ${
                !hasOrderCode || !token || isLoading
                  ? 'cursor-not-allowed bg-slate-400 shadow-none'
                  : 'bg-gradient-to-r from-violet-600 to-blue-600 shadow-blue-500/20 hover:brightness-110'
              }`}
            >
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : isSuccess ? (
                <Sparkles className="h-5 w-5" />
              ) : (
                <RefreshCcw className="h-5 w-5" />
              )}
              {isSuccess ? t('payment.success.primaryPaid') : t('payment.success.primaryRetry')}
            </button>

            <Link
              to="/premium"
              className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl border border-blue-300 bg-white px-6 font-bold text-blue-600 transition hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:ring-offset-2 sm:w-auto sm:min-w-[250px]"
            >
              <ArrowLeft className="h-5 w-5" />
              {t('payment.success.back')}
            </Link>
          </div>
        </div>

        <div className="py-8">
          <div className="h-px w-full bg-slate-200" />
        </div>

        {isSuccess ? (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {successInfoItems.map((item) => {
                const Icon = item.icon;

                return (
                  <article
                    key={item.title}
                    className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-200/40"
                  >
                    <div className="flex flex-col items-center text-center">
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${item.accentClass}`}
                      >
                        <Icon className="h-6 w-6" />
                      </div>

                      <h3 className="mt-4 text-base font-bold text-slate-900">{item.title}</h3>

                      <p className="mt-2 text-sm leading-6 text-slate-500">{item.description}</p>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="mt-5 flex items-center justify-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/70 px-5 py-4 text-center text-sm font-medium text-slate-600">
              <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" />
              <span>
                {t('payment.success.footerPaid')}
              </span>
            </div>
          </>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 px-5 py-5 text-center">
            <p className="font-semibold text-slate-900">
              {isPending
                ? t('payment.success.secondaryPendingTitle')
                : isLoading
                  ? t('payment.success.secondaryCheckingTitle')
                  : t('payment.success.secondaryFailedTitle')}
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              {isPending
                ? t('payment.success.secondaryPendingDescription')
                : isLoading
                  ? t('payment.success.secondaryCheckingDescription')
                  : t('payment.success.secondaryFailedDescription')}
            </p>
          </div>
        )}
      </section>
    </main>
  );
};

export default PaymentSuccessPage;
