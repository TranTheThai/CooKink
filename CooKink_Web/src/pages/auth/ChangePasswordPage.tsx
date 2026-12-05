import React, { useRef, useState } from 'react';
import { Eye, EyeOff, Loader2, Lock, Mail, ShieldAlert, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';
import { changePassword, sendEmailVerification, verifyEmail } from '../../services/auth';
import { toUserProfile } from '../../services/userService';

type ChangePasswordErrors = {
  currentPassword?: string;
  newPassword?: string;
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

const ChangePasswordPage: React.FC = () => {
  const { t } = useTranslation();
  const { token, user, updateUser } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [visibleFields, setVisibleFields] = useState({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  });
  const [errors, setErrors] = useState<ChangePasswordErrors>({});
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEmailVerificationModalOpen, setIsEmailVerificationModalOpen] = useState(false);
  const [emailVerificationOtp, setEmailVerificationOtp] = useState('');
  const [isSendingEmailVerification, setIsSendingEmailVerification] = useState(false);
  const [isVerifyingEmail, setIsVerifyingEmail] = useState(false);
  const emailOtpInputRef = useRef<HTMLInputElement | null>(null);
  const emailVerified = user?.emailVerified === true;

  const validate = () => {
    const nextErrors: ChangePasswordErrors = {};
    if (!emailVerified) nextErrors.form = t('auth.recovery.emailVerificationRequired');
    if (!currentPassword) nextErrors.currentPassword = t('auth.recovery.currentPasswordRequired');
    if (!newPassword) nextErrors.newPassword = t('auth.recovery.passwordRequired');
    else if (!isValidPassword(newPassword)) nextErrors.newPassword = t('auth.recovery.passwordRule');
    else if (currentPassword && currentPassword === newPassword) {
      nextErrors.newPassword = t('auth.recovery.passwordSame');
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = t('auth.recovery.confirmPasswordRequired');
    } else if (newPassword !== confirmPassword) {
      nextErrors.confirmPassword = t('auth.recovery.passwordMismatch');
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const clearFieldError = (field: keyof ChangePasswordErrors) => {
    setErrors((prev) => ({ ...prev, [field]: undefined, form: undefined }));
    setSuccessMessage('');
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
      const response = await changePassword(currentPassword, newPassword, confirmPassword, token);
      setSuccessMessage(response.message || t('auth.recovery.changeSuccess'));
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (submitError) {
      setErrors({ form: getErrorMessage(submitError, t('auth.recovery.changeFailed')) });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenEmailVerificationModal = () => {
    setEmailVerificationOtp('');
    setIsEmailVerificationModalOpen(true);
  };

  const handleCloseEmailVerificationModal = () => {
    if (isSendingEmailVerification || isVerifyingEmail) return;
    setIsEmailVerificationModalOpen(false);
    setEmailVerificationOtp('');
  };

  const handleSendEmailVerification = async () => {
    if (!token) return;

    try {
      setIsSendingEmailVerification(true);
      setErrors((prev) => ({ ...prev, form: undefined }));
      await sendEmailVerification(token);
      window.setTimeout(() => {
        emailOtpInputRef.current?.focus();
        emailOtpInputRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }, 80);
    } catch (error) {
      setErrors({
        form: getErrorMessage(error, t('profile.personal.emailVerificationSendFailed')),
      });
    } finally {
      setIsSendingEmailVerification(false);
    }
  };

  const handleVerifyEmail = async () => {
    if (!token) return;
    const otp = emailVerificationOtp.trim();
    if (!/^\d{6}$/.test(otp)) {
      setErrors({ form: t('profile.personal.emailVerificationOtpSixDigits') });
      return;
    }

    try {
      setIsVerifyingEmail(true);
      setErrors((prev) => ({ ...prev, form: undefined }));
      const response = await verifyEmail(otp, token);
      const verifiedUser = toUserProfile(response.user);
      if (verifiedUser) updateUser(verifiedUser);
      setEmailVerificationOtp('');
      setIsEmailVerificationModalOpen(false);
    } catch (error) {
      setErrors({
        form: getErrorMessage(error, t('profile.personal.emailVerificationFailed')),
      });
    } finally {
      setIsVerifyingEmail(false);
    }
  };

  const renderPasswordField = ({
    id,
    label,
    value,
    error,
    autoComplete,
    visibleKey,
    onChange,
  }: {
    id: string;
    label: string;
    value: string;
    error?: string;
    autoComplete: string;
    visibleKey: keyof typeof visibleFields;
    onChange: (value: string) => void;
  }) => {
    const isVisible = visibleFields[visibleKey];
    return (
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
            type={isVisible ? 'text' : 'password'}
            autoComplete={autoComplete}
            value={value}
            onChange={(event) => {
              onChange(event.target.value);
              clearFieldError(visibleKey);
            }}
            className="w-full bg-transparent text-[15px] text-[#111827] outline-none placeholder:text-[#9CA3AF] dark:text-white dark:placeholder:text-slate-500"
          />
          <button
            type="button"
            onClick={() =>
              setVisibleFields((prev) => ({ ...prev, [visibleKey]: !prev[visibleKey] }))
            }
            className="text-[#6B7280] transition hover:text-[#7C4DFF] dark:text-slate-400 dark:hover:text-[#A78BFA]"
            aria-label={isVisible ? t('auth.panel.hidePassword') : t('auth.panel.showPassword')}
          >
            {isVisible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {error ? <p className="text-[13px] font-medium text-red-500">{error}</p> : null}
      </div>
    );
  };

  return (
    <section className="mx-auto flex min-h-[calc(100dvh-var(--ck-header-h)-180px)] w-full max-w-[560px] items-center py-10">
      <article className="w-full rounded-[22px] border border-[#E5E7EB] bg-white p-6 shadow-[0_24px_70px_rgba(17,24,39,0.12)] sm:p-8 dark:border-slate-700 dark:bg-[#282740] dark:shadow-[0_28px_80px_rgba(0,0,0,0.38)]">
        <div>
          <h1 className="text-[34px] font-bold leading-tight text-[#111827] dark:text-white">
            {t('auth.recovery.changeTitle')}
          </h1>
          <p className="mt-3 text-[16px] leading-[1.7] text-[#6B7280] dark:text-slate-400">
            {t('auth.recovery.changeDescription')}
          </p>
        </div>

        <form className="mt-8 grid gap-5" onSubmit={handleSubmit} noValidate>
          {!emailVerified ? (
            <div className="flex items-center gap-3 rounded-[14px] border border-amber-200 bg-amber-50 px-4 py-3 text-[14px] font-medium leading-[1.6] text-amber-800 dark:border-amber-500/40 dark:bg-amber-950/50 dark:text-amber-100">
              <ShieldAlert size={19} className="shrink-0" />
              <span className="min-w-0 flex-1">{t('auth.recovery.emailVerificationRequired')}</span>
              <button
                type="button"
                onClick={handleOpenEmailVerificationModal}
                className="shrink-0 font-extrabold text-indigo-600 underline-offset-4 transition hover:underline dark:text-[#c4b5fd]"
              >
                {t('profile.personal.verifyNow')}
              </button>
            </div>
          ) : null}

          {renderPasswordField({
            id: 'change-password-current',
            label: t('auth.recovery.currentPasswordLabel'),
            value: currentPassword,
            error: errors.currentPassword,
            autoComplete: 'current-password',
            visibleKey: 'currentPassword',
            onChange: setCurrentPassword,
          })}

          {renderPasswordField({
            id: 'change-password-new',
            label: t('auth.recovery.newPasswordLabel'),
            value: newPassword,
            error: errors.newPassword,
            autoComplete: 'new-password',
            visibleKey: 'newPassword',
            onChange: setNewPassword,
          })}

          {renderPasswordField({
            id: 'change-password-confirm',
            label: t('auth.recovery.confirmNewPasswordLabel'),
            value: confirmPassword,
            error: errors.confirmPassword,
            autoComplete: 'new-password',
            visibleKey: 'confirmPassword',
            onChange: setConfirmPassword,
          })}

          {errors.form ? (
            <div className="rounded-[14px] border border-red-200 bg-red-50 px-4 py-3 text-[14px] font-medium leading-[1.6] text-red-700 dark:border-red-500/40 dark:bg-red-950/50 dark:text-red-100">
              {errors.form}
            </div>
          ) : null}

          {successMessage ? (
            <div className="rounded-[14px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-[14px] font-medium leading-[1.6] text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-100">
              {successMessage}
            </div>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={isSubmitting || !emailVerified}
            className="!h-[56px] w-full !text-[17px] !font-bold"
          >
            {isSubmitting ? t('auth.recovery.changing') : t('auth.recovery.changeSubmit')}
          </Button>
        </form>
      </article>
      {isEmailVerificationModalOpen ? (
        <div
          className="fixed inset-0 z-[160] flex items-center justify-center bg-slate-950/55 px-4 py-6 backdrop-blur-sm"
          role="presentation"
          onMouseDown={handleCloseEmailVerificationModal}
        >
          <div
            className="w-full max-w-[520px] rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_30px_90px_rgba(15,23,42,0.28)] dark:border-[#33415f] dark:bg-[#101827] dark:text-[#eef4ff]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="change-password-email-verification-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3
                  id="change-password-email-verification-title"
                  className="text-[22px] font-black text-slate-900 dark:text-[#f4f7ff]"
                >
                  {t('profile.personal.emailVerificationModalTitle')}
                </h3>
                <p className="mt-1 text-sm font-semibold leading-relaxed text-slate-500 dark:text-[#aebbd6]">
                  {t('profile.personal.emailVerificationModalDescription')}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseEmailVerificationModal}
                disabled={isSendingEmailVerification || isVerifyingEmail}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60 dark:text-[#aebbd6] dark:hover:bg-[#172237] dark:hover:text-white"
                aria-label={t('common.close')}
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 grid gap-4">
              <div>
                <label
                  htmlFor="change-password-email-verification-address"
                  className="mb-2 block text-[13px] font-extrabold text-slate-700 dark:text-[#dce6ff]"
                >
                  {t('profile.personal.emailVerificationEmailLabel')}
                </label>
                <div className="flex gap-2">
                  <div className="relative min-w-0 flex-1">
                    <Mail
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#7f8faa]"
                      size={18}
                    />
                    <input
                      id="change-password-email-verification-address"
                      type="email"
                      value={user?.email || ''}
                      readOnly
                      aria-readonly="true"
                      className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm font-bold text-slate-800 outline-none dark:border-[#33415f] dark:bg-[#172237] dark:text-[#eef4ff]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSendEmailVerification}
                    disabled={isSendingEmailVerification}
                    className={`inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition ${
                      isSendingEmailVerification
                        ? 'cursor-not-allowed bg-slate-200 text-slate-400 dark:bg-[#33415f] dark:text-[#7f8faa]'
                        : 'bg-[#5146E8] text-white hover:bg-indigo-700'
                    }`}
                  >
                    {isSendingEmailVerification ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : null}
                    {t('profile.personal.sendEmailOtp')}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="change-password-email-verification-otp"
                  className="mb-2 block text-[13px] font-extrabold text-slate-700 dark:text-[#dce6ff]"
                >
                  {t('profile.personal.emailVerificationOtpLabel')}
                </label>
                <input
                  ref={emailOtpInputRef}
                  id="change-password-email-verification-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={emailVerificationOtp}
                  onChange={(event) =>
                    setEmailVerificationOtp(event.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  className="h-14 w-full rounded-2xl border border-slate-200 bg-white px-4 text-center text-[24px] font-black tracking-[0.45em] text-slate-900 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-[#33415f] dark:bg-[#172237] dark:text-[#eef4ff] dark:focus:border-[#8aa0d8] dark:focus:ring-[#1b2a46]"
                  placeholder={t('profile.personal.emailVerificationOtpPlaceholder')}
                />
              </div>

              <button
                type="button"
                onClick={handleVerifyEmail}
                disabled={isVerifyingEmail || emailVerificationOtp.length !== 6}
                className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl text-base font-bold transition ${
                  isVerifyingEmail || emailVerificationOtp.length !== 6
                    ? 'cursor-not-allowed bg-slate-200 text-slate-400 dark:bg-[#33415f] dark:text-[#7f8faa]'
                    : 'bg-[#5146E8] text-white hover:bg-indigo-700'
                }`}
              >
                {isVerifyingEmail ? <Loader2 size={17} className="animate-spin" /> : null}
                {t('profile.personal.verifyEmail')}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
};

export default ChangePasswordPage;
