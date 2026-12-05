import React, { useMemo, useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { NavLink, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Button from '../../components/ui/Button';
import { resetPassword } from '../../services/auth';

type ResetPasswordErrors = {
  password?: string;
  confirmPassword?: string;
  form?: string;
};

const fieldBaseClass =
  'flex h-[56px] items-center gap-3 rounded-xl border bg-white px-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all focus-within:bg-white focus-within:shadow-sm dark:border-slate-600 dark:bg-[#1f2435] dark:focus-within:bg-[#242a3d]';

const isValidPassword = (value: string) =>
  value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value);

const getErrorMessage = (error: unknown, fallback: string) => {
  if (error && typeof error === 'object' && 'response' in error) {
    const response = (error as { response?: { data?: { message?: unknown } } }).response;
    if (typeof response?.data?.message === 'string') return response.data.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
};

const ResetPasswordPage: React.FC = () => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const token = useMemo(() => searchParams.get('token')?.trim() || '', [searchParams]);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<ResetPasswordErrors>({});
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = () => {
    const nextErrors: ResetPasswordErrors = {};
    if (!token) nextErrors.form = t('auth.recovery.invalidResetLink');
    if (!password) nextErrors.password = t('auth.recovery.passwordRequired');
    else if (!isValidPassword(password)) nextErrors.password = t('auth.recovery.passwordRule');

    if (!confirmPassword) {
      nextErrors.confirmPassword = t('auth.recovery.confirmPasswordRequired');
    } else if (password !== confirmPassword) {
      nextErrors.confirmPassword = t('auth.recovery.passwordMismatch');
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    if (!validate()) {
      setSuccessMessage('');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrors({});
      setSuccessMessage('');
      const response = await resetPassword(token, password, confirmPassword);
      setSuccessMessage(response.message || t('auth.recovery.resetSuccess'));
      setPassword('');
      setConfirmPassword('');
    } catch (submitError) {
      setErrors({ form: getErrorMessage(submitError, t('auth.recovery.resetFailed')) });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderPasswordField = ({
    id,
    label,
    value,
    error,
    autoComplete,
    showValue,
    onToggle,
    onChange,
  }: {
    id: string;
    label: string;
    value: string;
    error?: string;
    autoComplete: string;
    showValue: boolean;
    onToggle: () => void;
    onChange: (value: string) => void;
  }) => (
    <div className="grid gap-2">
      <label htmlFor={id} className="text-[15px] font-bold text-[#111827] dark:text-slate-200">
        {label}
      </label>
      <div
        className={`${fieldBaseClass} ${
          error
            ? 'border-red-400 ring-2 ring-red-400/20 focus-within:ring-red-400/25'
            : 'border-[#E5E7EB] ring-2 ring-transparent focus-within:border-[#8B5CF6] focus-within:ring-[#8B5CF6]/15 dark:border-slate-600'
        }`}
      >
        <Lock size={18} className="text-[#6B7280] dark:text-slate-400" />
        <input
          id={id}
          type={showValue ? 'text' : 'password'}
          autoComplete={autoComplete}
          value={value}
          onChange={(event) => {
            onChange(event.target.value);
            setErrors((prev) => ({ ...prev, [id.includes('confirm') ? 'confirmPassword' : 'password']: undefined, form: undefined }));
            setSuccessMessage('');
          }}
          className="w-full bg-transparent text-[15px] text-[#111827] outline-none placeholder:text-[#9CA3AF] dark:text-white dark:placeholder:text-slate-500"
        />
        <button
          type="button"
          onClick={onToggle}
          className="text-[#6B7280] transition hover:text-[#7C4DFF] dark:text-slate-400 dark:hover:text-[#A78BFA]"
          aria-label={showValue ? t('auth.panel.hidePassword') : t('auth.panel.showPassword')}
        >
          {showValue ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {error ? <p className="text-[13px] font-medium text-red-500">{error}</p> : null}
    </div>
  );

  return (
    <section className="mx-auto flex min-h-[calc(100dvh-var(--ck-header-h)-180px)] w-full max-w-[540px] items-center py-10">
      <article className="w-full rounded-[22px] border border-[#E5E7EB] bg-white p-6 shadow-[0_24px_70px_rgba(17,24,39,0.12)] sm:p-8 dark:border-slate-700 dark:bg-[#282740] dark:shadow-[0_28px_80px_rgba(0,0,0,0.38)]">
        <div>
          <h1 className="text-[34px] font-bold leading-tight text-[#111827] dark:text-white">
            {t('auth.recovery.resetTitle')}
          </h1>
          <p className="mt-3 text-[16px] leading-[1.7] text-[#6B7280] dark:text-slate-400">
            {t('auth.recovery.resetDescription')}
          </p>
        </div>

        <form className="mt-8 grid gap-5" onSubmit={handleSubmit} noValidate>
          {errors.form || !token ? (
            <div className="rounded-[14px] border border-red-200 bg-red-50 px-4 py-3 text-[14px] font-medium leading-[1.6] text-red-700 dark:border-red-500/40 dark:bg-red-950/50 dark:text-red-100">
              {errors.form || t('auth.recovery.invalidResetLink')}
            </div>
          ) : null}

          {renderPasswordField({
            id: 'reset-password-new',
            label: t('auth.recovery.newPasswordLabel'),
            value: password,
            error: errors.password,
            autoComplete: 'new-password',
            showValue: showPassword,
            onToggle: () => setShowPassword((prev) => !prev),
            onChange: setPassword,
          })}

          {renderPasswordField({
            id: 'reset-password-confirm',
            label: t('auth.recovery.confirmNewPasswordLabel'),
            value: confirmPassword,
            error: errors.confirmPassword,
            autoComplete: 'new-password',
            showValue: showConfirmPassword,
            onToggle: () => setShowConfirmPassword((prev) => !prev),
            onChange: setConfirmPassword,
          })}

          {successMessage ? (
            <div className="rounded-[14px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-[14px] font-medium leading-[1.6] text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-100">
              {successMessage}
            </div>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={isSubmitting || !token}
            className="!h-[56px] w-full !text-[17px] !font-bold"
          >
            {isSubmitting ? t('auth.recovery.resetting') : t('auth.recovery.resetSubmit')}
          </Button>
        </form>

        <p className="mt-6 text-center text-[14px] text-[#6B7280] dark:text-slate-400">
          <NavLink
            to="/auth"
            className="font-semibold text-[#4F46E5] transition hover:text-[#3730A3] dark:text-[#A78BFA] dark:hover:text-[#C4B5FD]"
          >
            {successMessage ? t('auth.recovery.loginAction') : t('auth.recovery.backToLogin')}
          </NavLink>
        </p>
      </article>
    </section>
  );
};

export default ResetPasswordPage;
