import React from 'react';
import { Eye, EyeOff, Lock, Mail, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../ui/Button';

type RegisterValues = {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
};

type RegisterErrors = {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  acceptTerms?: string;
};

type RegisterFormProps = {
  values: RegisterValues;
  errors: RegisterErrors;
  showPassword: boolean;
  showConfirmPassword: boolean;
  isSubmitting: boolean;
  onChange: (field: keyof RegisterValues, value: string | boolean) => void;
  onTogglePassword: () => void;
  onToggleConfirmPassword: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onSwitchLogin: () => void;
};

const fieldBaseClass =
  'flex h-[56px] items-center gap-3 rounded-xl border bg-white px-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all focus-within:bg-white focus-within:shadow-sm dark:border-slate-600 dark:bg-[#1f2435] dark:focus-within:bg-[#242a3d]';

const getFieldClass = (hasError: boolean) =>
  `${fieldBaseClass} ${
    hasError
      ? 'border-red-400 ring-2 ring-red-400/20 focus-within:ring-red-400/25'
      : 'border-[#E5E7EB] ring-2 ring-transparent focus-within:border-[#8B5CF6] focus-within:ring-[#8B5CF6]/15 dark:border-slate-600'
  }`;

const RegisterForm: React.FC<RegisterFormProps> = ({
  values,
  errors,
  showPassword,
  showConfirmPassword,
  isSubmitting,
  onChange,
  onTogglePassword,
  onToggleConfirmPassword,
  onSubmit,
  onSwitchLogin,
}) => {
  const { t } = useTranslation();
  return (
    <form className="mt-8 grid gap-4" onSubmit={onSubmit} noValidate>
      <div className="grid gap-2">
        <label
          htmlFor="auth-register-name"
          className="text-[15px] font-bold text-[#111827] dark:text-slate-200"
        >
          {t('auth.panel.fields.fullName')}
        </label>
        <div className={getFieldClass(Boolean(errors.fullName))}>
          <UserRound size={18} className="text-[#6B7280] dark:text-slate-400" />
          <input
            id="auth-register-name"
            type="text"
            autoComplete="name"
            placeholder={t('auth.panel.placeholders.fullName')}
            value={values.fullName}
            onChange={(event) => onChange('fullName', event.target.value)}
            className="w-full bg-transparent text-[15px] text-[#111827] outline-none placeholder:text-[#9CA3AF] dark:text-white dark:placeholder:text-slate-500"
          />
        </div>
        {errors.fullName ? <p className="text-[13px] text-red-500">{errors.fullName}</p> : null}
      </div>

      <div className="grid gap-2">
        <label
          htmlFor="auth-register-email"
          className="text-[15px] font-bold text-[#111827] dark:text-slate-200"
        >
          {t('auth.panel.fields.email')}
        </label>
        <div className={getFieldClass(Boolean(errors.email))}>
          <Mail size={18} className="text-[#6B7280] dark:text-slate-400" />
          <input
            id="auth-register-email"
            type="email"
            autoComplete="email"
            placeholder={t('auth.panel.placeholders.email')}
            value={values.email}
            onChange={(event) => onChange('email', event.target.value)}
            className="w-full bg-transparent text-[15px] text-[#111827] outline-none placeholder:text-[#9CA3AF] dark:text-white dark:placeholder:text-slate-500"
          />
        </div>
        {errors.email ? <p className="text-[13px] text-red-500">{errors.email}</p> : null}
      </div>

      <div className="grid gap-2 md:grid-cols-2 md:gap-3">
        <div className="grid gap-2">
          <label
            htmlFor="auth-register-password"
            className="text-[15px] font-bold text-[#111827] dark:text-slate-200"
          >
            {t('auth.panel.fields.password')}
          </label>
          <div className={getFieldClass(Boolean(errors.password))}>
            <Lock size={18} className="text-[#6B7280] dark:text-slate-400" />
            <input
              id="auth-register-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder={t('auth.panel.placeholders.password')}
              value={values.password}
              onChange={(event) => onChange('password', event.target.value)}
              className="w-full bg-transparent text-[15px] text-[#111827] outline-none placeholder:text-[#9CA3AF] dark:text-white dark:placeholder:text-slate-500"
            />
            <button
              type="button"
              onClick={onTogglePassword}
              className="text-[#6B7280] transition hover:text-[#7C4DFF] dark:text-slate-400 dark:hover:text-[#A78BFA]"
              aria-label={
                showPassword ? t('auth.panel.hidePassword') : t('auth.panel.showPassword')
              }
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {errors.password ? <p className="text-[13px] text-red-500">{errors.password}</p> : null}
        </div>

        <div className="grid gap-2">
          <label
            htmlFor="auth-register-confirm-password"
            className="text-[15px] font-bold text-[#111827] dark:text-slate-200"
          >
            {t('auth.panel.fields.confirmPassword')}
          </label>
          <div className={getFieldClass(Boolean(errors.confirmPassword))}>
            <Lock size={18} className="text-[#6B7280] dark:text-slate-400" />
            <input
              id="auth-register-confirm-password"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder={t('auth.panel.placeholders.confirmPassword')}
              value={values.confirmPassword}
              onChange={(event) => onChange('confirmPassword', event.target.value)}
              className="w-full bg-transparent text-[15px] text-[#111827] outline-none placeholder:text-[#9CA3AF] dark:text-white dark:placeholder:text-slate-500"
            />
            <button
              type="button"
              onClick={onToggleConfirmPassword}
              className="text-[#6B7280] transition hover:text-[#7C4DFF] dark:text-slate-400 dark:hover:text-[#A78BFA]"
              aria-label={
                showConfirmPassword ? t('auth.panel.hidePassword') : t('auth.panel.showPassword')
              }
            >
              {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {errors.confirmPassword ? (
            <p className="text-[13px] text-red-500">{errors.confirmPassword}</p>
          ) : null}
        </div>
      </div>

      <div className="mt-1 grid gap-1">
        <label className="inline-flex items-start gap-2 text-[14px] text-[#4B5563] dark:text-slate-400">
          <input
            type="checkbox"
            checked={values.acceptTerms}
            onChange={(event) => onChange('acceptTerms', event.target.checked)}
            className="mt-1 h-4 w-4 rounded border-[#D1D5DB] accent-[#7C4DFF]"
          />
          {t('auth.info.acceptTerms')}
        </label>
        {errors.acceptTerms ? (
          <p className="text-[13px] text-red-500">{errors.acceptTerms}</p>
        ) : null}
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        disabled={isSubmitting}
        className="mt-3 !h-[56px] w-full !text-[18px] !font-bold"
      >
        {isSubmitting ? t('auth.panel.submittingSignUp') : t('auth.panel.submitSignUp')}
      </Button>

      <p className="mt-1 text-center text-[14px] text-[#6B7280] dark:text-slate-400">
        {t('auth.panel.switchToSignInPrefix')}{' '}
        <button
          type="button"
          className="font-semibold text-[#4F46E5] transition hover:text-[#3730A3] dark:text-[#A78BFA] dark:hover:text-[#C4B5FD]"
          onClick={onSwitchLogin}
        >
          {t('auth.panel.switchToSignInAction')}
        </button>
      </p>
    </form>
  );
};

export default RegisterForm;
