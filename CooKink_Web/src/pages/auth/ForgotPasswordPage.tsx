import React, { useState } from 'react';
import { Mail } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Button from '../../components/ui/Button';
import { forgotPassword } from '../../services/auth';

const fieldBaseClass =
  'flex h-[56px] items-center gap-3 rounded-xl border bg-white px-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all focus-within:bg-white focus-within:shadow-sm dark:border-slate-600 dark:bg-[#1f2435] dark:focus-within:bg-[#242a3d]';

const getErrorMessage = (error: unknown, fallback: string) => {
  if (error && typeof error === 'object' && 'response' in error) {
    const response = (error as { response?: { data?: { message?: unknown } } }).response;
    if (typeof response?.data?.message === 'string') return response.data.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
};

const ForgotPasswordPage: React.FC = () => {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setError(t('auth.recovery.emailRequired'));
      setSuccessMessage('');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');
      setSuccessMessage('');
      const response = await forgotPassword(normalizedEmail);
      setSuccessMessage(response.message || t('auth.recovery.genericSuccess'));
    } catch (submitError) {
      setError(getErrorMessage(submitError, t('auth.recovery.forgotFailed')));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="mx-auto flex min-h-[calc(100dvh-var(--ck-header-h)-180px)] w-full max-w-[540px] items-center py-10">
      <article className="w-full rounded-[22px] border border-[#E5E7EB] bg-white p-6 shadow-[0_24px_70px_rgba(17,24,39,0.12)] sm:p-8 dark:border-slate-700 dark:bg-[#282740] dark:shadow-[0_28px_80px_rgba(0,0,0,0.38)]">
        <div>
          <h1 className="text-[34px] font-bold leading-tight text-[#111827] dark:text-white">
            {t('auth.recovery.forgotTitle')}
          </h1>
          <p className="mt-3 text-[16px] leading-[1.7] text-[#6B7280] dark:text-slate-400">
            {t('auth.recovery.forgotDescription')}
          </p>
        </div>

        <form className="mt-8 grid gap-5" onSubmit={handleSubmit} noValidate>
          <div className="grid gap-2">
            <label
              htmlFor="forgot-password-email"
              className="text-[15px] font-bold text-[#111827] dark:text-slate-200"
            >
              {t('auth.panel.fields.email')}
            </label>
            <div
              className={`${fieldBaseClass} ${
                error
                  ? 'border-red-400 ring-2 ring-red-400/20 focus-within:ring-red-400/25'
                  : 'border-[#E5E7EB] ring-2 ring-transparent focus-within:border-[#8B5CF6] focus-within:ring-[#8B5CF6]/15 dark:border-slate-600'
              }`}
            >
              <Mail size={18} className="text-[#6B7280] dark:text-slate-400" />
              <input
                id="forgot-password-email"
                type="email"
                autoComplete="email"
                placeholder={t('auth.panel.placeholders.email')}
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError('');
                  setSuccessMessage('');
                }}
                className="w-full bg-transparent text-[15px] text-[#111827] outline-none placeholder:text-[#9CA3AF] dark:text-white dark:placeholder:text-slate-500"
              />
            </div>
            {error ? <p className="text-[13px] font-medium text-red-500">{error}</p> : null}
          </div>

          {successMessage ? (
            <div className="rounded-[14px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-[14px] font-medium leading-[1.6] text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-100">
              {successMessage}
            </div>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={isSubmitting}
            className="!h-[56px] w-full !text-[17px] !font-bold"
          >
            {isSubmitting ? t('auth.recovery.sendingInstructions') : t('auth.recovery.sendInstructions')}
          </Button>
        </form>

        <p className="mt-6 text-center text-[14px] text-[#6B7280] dark:text-slate-400">
          <NavLink
            to="/auth"
            className="font-semibold text-[#4F46E5] transition hover:text-[#3730A3] dark:text-[#A78BFA] dark:hover:text-[#C4B5FD]"
          >
            {t('auth.recovery.backToLogin')}
          </NavLink>
        </p>
      </article>
    </section>
  );
};

export default ForgotPasswordPage;
