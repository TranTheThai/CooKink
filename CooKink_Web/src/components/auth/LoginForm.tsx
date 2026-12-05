import React from 'react';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../ui/Button';

type LoginValues = {
  email: string;
  password: string;
  remember: boolean;
};

type LoginErrors = {
  email?: string;
  password?: string;
};

type LoginFormProps = {
  values: LoginValues;
  errors: LoginErrors;
  showPassword: boolean;
  isSubmitting: boolean;
  onChange: (field: keyof LoginValues, value: string | boolean) => void;
  onTogglePassword: () => void;
  onForgotPassword: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onSwitchRegister: () => void;
};

const fieldBaseClass =
  'flex h-[56px] items-center gap-3 rounded-xl border bg-white px-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all focus-within:bg-white focus-within:shadow-sm dark:border-slate-600 dark:bg-[#1f2435] dark:focus-within:bg-[#242a3d]';

const LoginForm: React.FC<LoginFormProps> = ({
  values,
  errors,
  showPassword,
  isSubmitting,
  onChange,
  onTogglePassword,
  onForgotPassword,
  onSubmit,
  onSwitchRegister,
}) => {
  const { t } = useTranslation();
  return (
    <form className="mt-8 grid gap-4" onSubmit={onSubmit} noValidate>
      <div className="grid gap-2">
        <label
          htmlFor="auth-login-email"
          className="text-[15px] font-bold text-[#111827] dark:text-slate-200"
        >
          {t('auth.panel.fields.loginIdentifier')}
        </label>
        <div
          className={`${fieldBaseClass} ${
            errors.email
              ? 'border-red-400 ring-2 ring-red-400/20 focus-within:ring-red-400/25'
              : 'border-[#E5E7EB] ring-2 ring-transparent focus-within:border-[#8B5CF6] focus-within:ring-[#8B5CF6]/15 dark:border-slate-600'
          }`}
        >
          <Mail size={18} className="text-[#6B7280] dark:text-slate-400" />
          <input
            id="auth-login-email"
            type="text"
            autoComplete="username"
            placeholder={t('auth.panel.placeholders.loginIdentifier')}
            value={values.email}
            onChange={(event) => onChange('email', event.target.value)}
            className="w-full bg-transparent text-[15px] text-[#111827] outline-none placeholder:text-[#9CA3AF] dark:text-white dark:placeholder:text-slate-500"
          />
        </div>
        {errors.email ? <p className="text-[13px] text-red-500">{errors.email}</p> : null}
      </div>

      <div className="grid gap-2">
        <label
          htmlFor="auth-login-password"
          className="text-[15px] font-bold text-[#111827] dark:text-slate-200"
        >
          {t('auth.panel.fields.password')}
        </label>
        <div
          className={`${fieldBaseClass} ${
            errors.password
              ? 'border-red-400 ring-2 ring-red-400/20 focus-within:ring-red-400/25'
              : 'border-[#E5E7EB] ring-2 ring-transparent focus-within:border-[#8B5CF6] focus-within:ring-[#8B5CF6]/15 dark:border-slate-600'
          }`}
        >
          <Lock size={18} className="text-[#6B7280] dark:text-slate-400" />
          <input
            id="auth-login-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder={t('auth.panel.placeholders.password')}
            value={values.password}
            onChange={(event) => onChange('password', event.target.value)}
            className="w-full bg-transparent text-[15px] text-[#111827] outline-none placeholder:text-[#9CA3AF] dark:text-white dark:placeholder:text-slate-500"
          />
          <button
            type="button"
            onClick={onTogglePassword}
            className="text-[#6B7280] transition hover:text-[#7C4DFF] dark:text-slate-400 dark:hover:text-[#A78BFA]"
            aria-label={showPassword ? t('auth.panel.hidePassword') : t('auth.panel.showPassword')}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {errors.password ? <p className="text-[13px] text-red-500">{errors.password}</p> : null}
      </div>

      <div className="mt-1 flex items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2 text-[14px] text-[#4B5563] dark:text-slate-400">
          <input
            type="checkbox"
            checked={values.remember}
            onChange={(event) => onChange('remember', event.target.checked)}
            className="h-4 w-4 rounded border-[#D1D5DB] accent-[#7C4DFF]"
          />
          {t('auth.panel.rememberMe')}
        </label>
        <button
          type="button"
          onClick={onForgotPassword}
          className="text-[14px] font-semibold text-[#4F46E5] transition hover:text-[#3730A3] dark:text-[#A78BFA] dark:hover:text-[#C4B5FD]"
        >
          {t('auth.panel.forgotPassword')}
        </button>
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        disabled={isSubmitting}
        className="mt-4 !h-[56px] w-full !text-[18px] !font-bold"
      >
        {isSubmitting ? t('auth.panel.submittingSignIn') : t('auth.panel.submitSignIn')}
      </Button>

      <p className="mt-2 text-center text-[14px] text-[#6B7280] dark:text-slate-400">
        {t('auth.panel.switchToSignUpPrefix')}{' '}
        <button
          type="button"
          className="font-semibold text-[#4F46E5] transition hover:text-[#3730A3] dark:text-[#A78BFA] dark:hover:text-[#C4B5FD]"
          onClick={onSwitchRegister}
        >
          {t('auth.panel.switchToSignUpAction')}
        </button>
      </p>
    </form>
  );
};

export default LoginForm;
