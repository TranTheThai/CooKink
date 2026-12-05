import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, UserRound } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../../../api/client';
import logoCooKink from '../../../assets/logoCooKink.png';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import {
  clearAdminGateSession,
  hasAdminAuthSession,
  hasAdminGateSession,
  setAdminAuthSession,
} from '../../../utils/adminSession';

const AdminLoginPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isAuthenticated, user, login } = useAuth();
  const { success } = useToast();
  const [canRender, setCanRender] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated && user?.role === 'admin' && hasAdminAuthSession()) {
      navigate('/admin', { replace: true });
      return;
    }

    if (!hasAdminGateSession()) {
      navigate('/404', { replace: true });
      return;
    }

    setCanRender(true);
  }, [isAuthenticated, navigate, user?.role]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const normalizedIdentifier = identifier.trim();
    if (!normalizedIdentifier || !password.trim()) {
      setErrorMessage(t('admin.login.missingFields'));
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage('');
      const response = await api.post('/auth/login', {
        email: normalizedIdentifier,
        password,
      });

      const responseUser = response.data?.user ?? null;
      if (!response.data?.token || responseUser?.role !== 'admin') {
        setErrorMessage(t('admin.login.notAdmin'));
        return;
      }

      login(response.data.token, responseUser);
      clearAdminGateSession();
      setAdminAuthSession();
      success({
        title: t('admin.login.successTitle'),
        message: t('admin.login.successMessage'),
      });
      navigate('/admin', { replace: true });
    } catch (error: any) {
      setErrorMessage(error?.response?.data?.message || error?.message || t('admin.login.failed'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!canRender) return null;

  return (
    <div className="admin-shell flex min-h-[100dvh] flex-col bg-[#f7f8fc] text-slate-900 dark:bg-[#08111f] dark:text-slate-100">
      <header className="flex h-[84px] items-center px-6 sm:px-9">
        <Link to="/" className="inline-flex items-center gap-2">
          <img src={logoCooKink} alt="CooKink" className="h-11 w-auto object-contain sm:h-12" />
          <span className="select-none text-[28px] font-['Dancing_Script'] font-bold leading-none sm:text-[32px]">
            <span className="text-[#3b3146]">CooK</span>
            <span className="ml-1 bg-gradient-to-r from-[#6d59e8] via-[#cd8cff] to-[#9fd4ff] bg-clip-text text-transparent">
              ink
            </span>
          </span>
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-10 pt-4">
        <section className="w-full max-w-[420px] rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_22px_70px_rgba(15,23,42,0.10)] sm:p-7">
          <div className="flex items-center gap-3">
            <img src={logoCooKink} alt="CooKink" className="h-12 w-auto object-contain" />
            <div>
              <p className="m-0 text-[24px] font-['Dancing_Script'] font-bold leading-none">
                <span className="text-[#3b3146]">CooK</span>
                <span className="ml-1 bg-gradient-to-r from-[#6d59e8] via-[#cd8cff] to-[#9fd4ff] bg-clip-text text-transparent">
                  ink
                </span>
              </p>
              <p className="m-0 mt-1 text-xs font-bold uppercase tracking-[0.18em] text-slate-400">
                {t('admin.login.eyebrow')}
              </p>
            </div>
          </div>

          <div className="mt-8">
            <h1 className="mt-4 text-[26px] font-black leading-tight text-slate-950">
              {t('admin.login.title')}
            </h1>
            <p className="mt-2 text-sm font-semibold leading-6 text-slate-500">
              {t('admin.login.description')}
            </p>
          </div>

          <form className="mt-7 space-y-4" onSubmit={handleSubmit} noValidate>
            <label className="block">
              <span className="text-sm font-bold text-slate-700">
                {t('admin.login.identifierLabel')}
              </span>
              <span className="mt-2 flex h-12 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 transition focus-within:border-violet-300 focus-within:bg-white focus-within:ring-4 focus-within:ring-violet-100">
                <UserRound size={18} className="text-slate-400" />
                <input
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(event) => {
                    setIdentifier(event.target.value);
                    setErrorMessage('');
                  }}
                  placeholder={t('admin.login.identifierPlaceholder')}
                  className="w-full bg-transparent text-sm font-semibold text-slate-900 outline-none placeholder:text-slate-400"
                />
              </span>
            </label>

            <label className="block">
              <span className="text-sm font-bold text-slate-700">
                {t('admin.login.passwordLabel')}
              </span>
              <span className="mt-2 flex h-12 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 transition focus-within:border-violet-300 focus-within:bg-white focus-within:ring-4 focus-within:ring-violet-100">
                <Lock size={18} className="text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setErrorMessage('');
                  }}
                  placeholder={t('admin.login.passwordPlaceholder')}
                  className="w-full bg-transparent text-sm font-semibold text-slate-900 outline-none placeholder:text-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="text-slate-400 transition hover:text-violet-600"
                  aria-label={
                    showPassword ? t('auth.panel.hidePassword') : t('auth.panel.showPassword')
                  }
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>

            {errorMessage ? (
              <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-600">
                {errorMessage}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex h-12 w-full items-center justify-center rounded-xl bg-slate-950 px-5 text-sm font-black text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? t('admin.login.submitting') : t('admin.login.submit')}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
};

export default AdminLoginPage;
