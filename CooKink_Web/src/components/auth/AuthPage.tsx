import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type Location as RouterLocation, useLocation, useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { setAdminGateSession } from '../../utils/adminSession';
import AuthInfoPanel from './AuthInfoPanel';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';

type AuthMode = 'signin' | 'signup';

type AuthPageProps = {
  initialMode?: AuthMode;
};

type AuthRouteState = {
  from?: RouterLocation;
  backgroundLocation?: RouterLocation;
};

type LoginValues = {
  email: string;
  password: string;
  remember: boolean;
};

type RegisterValues = {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
};

type LoginErrors = {
  email?: string;
  password?: string;
};

type RegisterErrors = {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  acceptTerms?: string;
};

const toPath = (location: RouterLocation) =>
  `${location.pathname}${location.search}${location.hash}`;

const AuthPage: React.FC<AuthPageProps> = ({ initialMode = 'signin' }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const { success } = useToast();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [authErrorMessage, setAuthErrorMessage] = useState('');

  const [loginValues, setLoginValues] = useState<LoginValues>({
    email: '',
    password: '',
    remember: true,
  });
  const [registerValues, setRegisterValues] = useState<RegisterValues>({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  });

  const [loginErrors, setLoginErrors] = useState<LoginErrors>({});
  const [registerErrors, setRegisterErrors] = useState<RegisterErrors>({});

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const routeState = (location.state as AuthRouteState | null) ?? null;
  const redirectFrom = routeState?.from ?? routeState?.backgroundLocation ?? null;
  const redirectTo =
    redirectFrom && redirectFrom.pathname !== '/auth' && redirectFrom.pathname !== '/register'
      ? toPath(redirectFrom)
      : '/';

  const switchMode = (nextMode: AuthMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setAuthErrorMessage('');
    setLoginErrors({});
    setRegisterErrors({});

    const nextPath = nextMode === 'signin' ? '/auth' : '/register';
    if (location.pathname !== nextPath) {
      navigate(nextPath, {
        replace: true,
        state: routeState ?? undefined,
      });
    }
  };

  const updateLoginValue = (field: keyof LoginValues, value: string | boolean) => {
    setLoginValues((prev) => ({ ...prev, [field]: value }));
    setLoginErrors((prev) => ({ ...prev, [field]: undefined }));
    setAuthErrorMessage('');
  };

  const updateRegisterValue = (field: keyof RegisterValues, value: string | boolean) => {
    setRegisterValues((prev) => ({ ...prev, [field]: value }));
    setRegisterErrors((prev) => ({ ...prev, [field]: undefined }));
    setAuthErrorMessage('');
  };

  const validateLogin = () => {
    const errors: LoginErrors = {};
    const identifier = loginValues.email.trim();
    if (!identifier) errors.email = t('auth.page.errors.loginIdentifierRequired');

    if (!loginValues.password.trim()) errors.password = t('auth.page.errors.passwordRequired');

    setLoginErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateRegister = () => {
    const errors: RegisterErrors = {};
    const fullName = registerValues.fullName.trim();
    const email = registerValues.email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!fullName) errors.fullName = t('auth.page.errors.fullNameRequired');

    if (!email) errors.email = t('auth.page.errors.emailRequired');
    else if (!emailRegex.test(email)) errors.email = t('auth.page.errors.emailInvalid');

    if (!registerValues.password.trim()) {
      errors.password = t('auth.page.errors.passwordRequired');
    } else if (registerValues.password.length < 8) {
      errors.password = t('auth.panel.errors.passwordLength');
    }

    if (!registerValues.confirmPassword.trim()) {
      errors.confirmPassword = t('auth.page.errors.confirmPasswordRequired');
    } else if (registerValues.password !== registerValues.confirmPassword) {
      errors.confirmPassword = t('auth.panel.errors.passwordMismatch');
    }

    if (!registerValues.acceptTerms) {
      errors.acceptTerms = t('auth.page.errors.acceptTermsRequired');
    }

    setRegisterErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleLoginSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    if (!validateLogin()) return;

    try {
      setIsSubmitting(true);
      setAuthErrorMessage('');

      try {
        const gateResponse = await api.post('/auth/admin-gate', {
          username: loginValues.email.trim(),
          password: loginValues.password,
        });

        if (gateResponse.data?.ok) {
          setAdminGateSession();
          navigate('/admin/login', { replace: true });
          return;
        }
      } catch {
        // Continue with the normal user login flow below.
      }

      const response = await api.post('/auth/login', {
        email: loginValues.email.trim().toLowerCase(),
        password: loginValues.password,
      });

      if (!response.data?.token) {
        setAuthErrorMessage(t('auth.panel.errors.invalidToken'));
        return;
      }

      const responseUser = response.data?.user ?? null;
      login(response.data.token, responseUser);
      success({
        title: t('auth.panel.successTitle'),
        message: t('auth.panel.successSignIn'),
      });
      navigate(redirectTo, { replace: true });
    } catch (err: any) {
      const message =
        err?.response?.data?.message || err?.message || t('auth.panel.errors.signInFailed');
      setAuthErrorMessage(message);
      setLoginErrors((prev) => ({ ...prev, password: message }));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    if (!validateRegister()) return;

    try {
      setIsSubmitting(true);
      setAuthErrorMessage('');
      const response = await api.post('/auth/register', {
        name: registerValues.fullName.trim(),
        email: registerValues.email.trim().toLowerCase(),
        password: registerValues.password,
      });

      if (!response.data?.token) {
        setAuthErrorMessage(t('auth.panel.errors.invalidToken'));
        return;
      }

      login(response.data.token, response.data?.user ?? null);
      success({
        title: t('auth.panel.successTitle'),
        message: t('auth.panel.successSignUp'),
      });
      navigate(redirectTo, { replace: true });
    } catch (err: any) {
      const message =
        err?.response?.data?.message || err?.message || t('auth.panel.errors.signUpFailed');
      setAuthErrorMessage(message);
      setRegisterErrors((prev) => ({ ...prev, email: prev.email || message }));
    } finally {
      setIsSubmitting(false);
    }
  };

  const mobileSummary = useMemo(
    () => (
      <div className="rounded-[18px] border border-[#E5E7EB] bg-[linear-gradient(140deg,#F7F4FF_0%,#F2EDFF_100%)] p-4 md:hidden dark:border-slate-700 dark:bg-[linear-gradient(140deg,#2D2B42_0%,#24223A_100%)]">
        <p className="text-[18px] font-bold text-[#7C4DFF] dark:text-[#A78BFA]">CooKink</p>
        <p className="mt-1 text-[15px] font-semibold text-[#1F2A44] dark:text-white">
          {t('auth.info.headline')}
        </p>
        <p className="mt-2 text-[14px] leading-[1.6] text-[#4B5563] dark:text-slate-300">
          {t('auth.info.mobileDescription')}
        </p>
      </div>
    ),
    [],
  );

  return (
    <section className="mx-auto w-full max-w-[1180px] rounded-2xl bg-white shadow-[0_32px_80px_-16px_rgba(17,24,39,0.2)] dark:bg-[#282740] dark:shadow-[0_32px_80px_-16px_rgba(0,0,0,0.5)]">
      <div className="grid min-h-[680px] grid-cols-1 overflow-hidden rounded-xl md:grid-cols-[1fr_0.95fr]">
        <div className="flex flex-col justify-center bg-white px-6 py-8 sm:px-10 md:px-12 md:py-12 dark:bg-[#282740]">
          <div>
            <h1 className="text-[42px] font-bold leading-[1.15] text-[#111827] dark:text-white">
              {mode === 'signin' ? t('auth.page.signInTitle') : t('auth.page.signUpTitle')}
            </h1>
            <p className="mt-3 text-[17px] leading-[1.7] text-[#6B7280] dark:text-slate-400">
              {mode === 'signin' ? t('auth.page.signInSubtitle') : t('auth.page.signUpSubtitle')}
            </p>
          </div>

          {mode === 'signin' ? (
            <LoginForm
              values={loginValues}
              errors={loginErrors}
              showPassword={showLoginPassword}
              isSubmitting={isSubmitting}
              onChange={updateLoginValue}
              onTogglePassword={() => setShowLoginPassword((prev) => !prev)}
              onForgotPassword={() => navigate('/forgot-password')}
              onSubmit={handleLoginSubmit}
              onSwitchRegister={() => switchMode('signup')}
            />
          ) : (
            <RegisterForm
              values={registerValues}
              errors={registerErrors}
              showPassword={showRegisterPassword}
              showConfirmPassword={showConfirmPassword}
              isSubmitting={isSubmitting}
              onChange={updateRegisterValue}
              onTogglePassword={() => setShowRegisterPassword((prev) => !prev)}
              onToggleConfirmPassword={() => setShowConfirmPassword((prev) => !prev)}
              onSubmit={handleRegisterSubmit}
              onSwitchLogin={() => switchMode('signin')}
            />
          )}

          {authErrorMessage ? (
            <p className="mt-3 text-[13px] font-medium text-red-500">{authErrorMessage}</p>
          ) : null}

          <div className="mt-6">{mobileSummary}</div>
        </div>

        <AuthInfoPanel />
      </div>
    </section>
  );
};

export default AuthPage;
