import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Area } from 'react-easy-crop';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  AtSign,
  Check,
  CheckCircle2,
  FileText,
  Link2,
  Loader2,
  Mail,
  Phone,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api from '../../api/client';
import CropImageModal from '../../components/create-recipe/CropImageModal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import UserAvatar from '../../components/ui/UserAvatar';
import { useBlocker } from '../../hooks/useBlocker';
import i18n from '../../i18n';
import { normalizeUsername, toUserProfile } from '../../services/userService';
import { sendEmailVerification, verifyEmail } from '../../services/auth';
import type { BlockerTx } from '../../types/createRecipe';
import { uploadToCloudinary } from '../../services/uploads';
import { getCroppedBlob } from '../../utils/imageCrop';
import { getProfilePath } from '../../utils/profilePath';
import BackButton from '../../components/navigation/BackButton';

const MAX_BIO_LENGTH = 160;
const USERNAME_CHECK_DEBOUNCE_MS = 350;
const USERNAME_MIN_LENGTH = 3;
const USERNAME_MAX_LENGTH = 24;
const USERNAME_ALLOWED_PATTERN = /^[a-z0-9_.]+$/;

type UsernameCheckStatus = 'idle' | 'checking' | 'valid' | 'taken' | 'invalid' | 'error';
type UsernameErrorCode = 'required' | 'minlength' | 'maxlength' | 'pattern' | 'duplicate' | null;

const getUsernameErrorLabel = (code: Exclude<UsernameErrorCode, null>) =>
  i18n.t(`profile.personal.usernameErrors.${code}`);

const getUsernameValidationCode = (
  value: string,
): Exclude<UsernameErrorCode, 'duplicate' | null> | null => {
  if (!value) return 'required';
  if (value.length < USERNAME_MIN_LENGTH) return 'minlength';
  if (value.length > USERNAME_MAX_LENGTH) return 'maxlength';
  if (!USERNAME_ALLOWED_PATTERN.test(value)) return 'pattern';
  return null;
};

const inputClass =
  'h-14 w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-4 text-base font-semibold text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-100 dark:border-[#33415f] dark:bg-[#172237] dark:text-[#eef4ff] dark:placeholder:text-[#7f8faa] dark:focus:border-[#8aa0d8] dark:focus:ring-[#1b2a46]';

const labelClass = 'mb-2 block text-[15px] font-extrabold text-slate-900 dark:text-[#f4f7ff]';

const EditProfilePage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, updateUser, token } = useAuth();
  const { success, error: toastError } = useToast();

  const baseUsername = (user?.username || '').trim().replace(/^@+/, '');
  const myProfilePath = getProfilePath(user, '/404');

  const initialFormState = useMemo(
    () => ({
      displayName: user?.displayName || '',
      username: baseUsername,
      email: user?.email || '',
      phone: '',
      bio: user?.bio || '',
      socialLink: '',
      avatarUrl: user?.avatarUrl || user?.avatar || '',
    }),
    [baseUsername, user?.avatar, user?.avatarUrl, user?.bio, user?.displayName, user?.email],
  );

  const [displayName, setDisplayName] = useState(initialFormState.displayName);
  const [username, setUsername] = useState(initialFormState.username);
  const [email, setEmail] = useState(initialFormState.email);
  const [phone, setPhone] = useState(initialFormState.phone);
  const [bio, setBio] = useState(initialFormState.bio);
  const [socialLink, setSocialLink] = useState(initialFormState.socialLink);
  const [avatarPreview, setAvatarPreview] = useState(initialFormState.avatarUrl);
  const [avatarFileName, setAvatarFileName] = useState('');
  const [isAvatarCropOpen, setIsAvatarCropOpen] = useState(false);
  const [isApplyingAvatarCrop, setIsApplyingAvatarCrop] = useState(false);
  const [avatarCropSource, setAvatarCropSource] = useState<string | null>(null);
  const [pendingAvatarFileName, setPendingAvatarFileName] = useState('');
  const [avatarCrop, setAvatarCrop] = useState({ x: 0, y: 0 });
  const [avatarZoom, setAvatarZoom] = useState(1);
  const [avatarCroppedAreaPixels, setAvatarCroppedAreaPixels] = useState<Area | null>(null);
  const [isRemovingAvatar, setIsRemovingAvatar] = useState(false);
  const [isRemoveAvatarConfirmOpen, setIsRemoveAvatarConfirmOpen] = useState(false);
  const [isLeaveConfirmOpen, setIsLeaveConfirmOpen] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<BlockerTx | null>(null);
  const [usernameCheckStatus, setUsernameCheckStatus] = useState<UsernameCheckStatus>('idle');
  const [usernameErrorCode, setUsernameErrorCode] = useState<UsernameErrorCode>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [emailVerificationOtp, setEmailVerificationOtp] = useState('');
  const [isSendingEmailVerification, setIsSendingEmailVerification] = useState(false);
  const [isVerifyingEmail, setIsVerifyingEmail] = useState(false);
  const [isEmailVerificationModalOpen, setIsEmailVerificationModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const emailOtpInputRef = useRef<HTMLInputElement | null>(null);
  const avatarCropObjectUrlRef = useRef<string | null>(null);
  const usernameCheckRequestRef = useRef(0);
  const allowNextNavigationRef = useRef(false);

  useEffect(() => {
    setDisplayName(initialFormState.displayName);
    setUsername(initialFormState.username);
    setEmail(initialFormState.email);
    setPhone(initialFormState.phone);
    setBio(initialFormState.bio);
    setSocialLink(initialFormState.socialLink);
    setAvatarPreview(initialFormState.avatarUrl);
    setAvatarFileName('');
    setUsernameCheckStatus('idle');
    setUsernameErrorCode(null);
    setEmailVerificationOtp('');
    setIsEmailVerificationModalOpen(false);
  }, [initialFormState]);

  useEffect(() => {
    const normalizedUsername = normalizeUsername(username);
    const initialNormalizedUsername = normalizeUsername(initialFormState.username);
    const validationCode = getUsernameValidationCode(normalizedUsername);

    if (validationCode) {
      setUsernameCheckStatus('invalid');
      setUsernameErrorCode(validationCode);
      return;
    }

    if (normalizedUsername === initialNormalizedUsername) {
      setUsernameCheckStatus('valid');
      setUsernameErrorCode(null);
      return;
    }

    const requestId = usernameCheckRequestRef.current + 1;
    usernameCheckRequestRef.current = requestId;
    setUsernameCheckStatus('checking');
    setUsernameErrorCode(null);

    const timeoutId = window.setTimeout(async () => {
      try {
        const response = await api.get('/auth/username-availability', {
          params: { username: normalizedUsername },
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });

        if (requestId !== usernameCheckRequestRef.current) {
          return;
        }

        const isAvailable = Boolean(response.data?.available);
        if (isAvailable) {
          setUsernameCheckStatus('valid');
          setUsernameErrorCode(null);
          return;
        }

        setUsernameCheckStatus('taken');
        setUsernameErrorCode('duplicate');
      } catch (_error) {
        if (requestId !== usernameCheckRequestRef.current) {
          return;
        }
        setUsernameCheckStatus('error');
        setUsernameErrorCode(null);
      }
    }, USERNAME_CHECK_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [initialFormState.username, token, username]);

  useEffect(() => {
    return () => {
      if (avatarCropObjectUrlRef.current) {
        URL.revokeObjectURL(avatarCropObjectUrlRef.current);
        avatarCropObjectUrlRef.current = null;
      }
    };
  }, []);

  const closeAvatarCropper = useCallback(() => {
    setIsAvatarCropOpen(false);
    setIsApplyingAvatarCrop(false);
    setAvatarCropSource(null);
    setPendingAvatarFileName('');
    setAvatarCrop({ x: 0, y: 0 });
    setAvatarZoom(1);
    setAvatarCroppedAreaPixels(null);
    if (avatarCropObjectUrlRef.current) {
      URL.revokeObjectURL(avatarCropObjectUrlRef.current);
      avatarCropObjectUrlRef.current = null;
    }
  }, []);

  const handleAvatarPick = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (avatarCropObjectUrlRef.current) {
      URL.revokeObjectURL(avatarCropObjectUrlRef.current);
      avatarCropObjectUrlRef.current = null;
    }
    const nextSource = URL.createObjectURL(file);
    avatarCropObjectUrlRef.current = nextSource;
    setAvatarCropSource(nextSource);
    setPendingAvatarFileName(file.name);
    setAvatarCrop({ x: 0, y: 0 });
    setAvatarZoom(1);
    setAvatarCroppedAreaPixels(null);
    setIsAvatarCropOpen(true);
    event.target.value = '';
  };

  const handleAvatarCropComplete = useCallback((_area: Area, areaPixels: Area) => {
    setAvatarCroppedAreaPixels(areaPixels);
  }, []);

  const handleConfirmAvatarCrop = async () => {
    if (!avatarCropSource || !avatarCroppedAreaPixels) return;
    if (!token) {
      toastError({
        title: t('common.error'),
        message: t('profile.edit.error'),
        duration: 3500,
      });
      return;
    }

    try {
      setIsApplyingAvatarCrop(true);
      const blob = await getCroppedBlob(avatarCropSource, avatarCroppedAreaPixels);
      const avatarFile = new File([blob], `avatar-${Date.now()}.jpg`, {
        type: blob.type || 'image/jpeg',
      });
      const avatarUrl = await uploadToCloudinary(avatarFile, token, 'cookink/users/avatars');
      const response = await api.patch(
        '/auth/me',
        { avatarUrl },
        { headers: { Authorization: `Bearer ${token}` } },
      );

      updateUser(response.data);
      setAvatarPreview(avatarUrl);
      setAvatarFileName(pendingAvatarFileName || avatarFile.name);
      setIsSuccess(false);
      success({
        title: t('profile.edit.success'),
        message: t('profile.personal.avatarUpdated'),
        duration: 3000,
      });
      closeAvatarCropper();
    } catch (error: any) {
      toastError({
        title: t('common.error'),
        message: error?.response?.data?.message || error?.message || t('imageCrop.cannotCropImage'),
        duration: 3500,
      });
      setIsApplyingAvatarCrop(false);
    }
  };

  const hasUnsavedChanges = useMemo(() => {
    const currentDisplayName = displayName.trim();
    const currentUsername = normalizeUsername(username);
    const currentEmail = email.trim().toLowerCase();
    const currentBio = bio.trim();
    const currentPhone = phone.trim();
    const currentSocialLink = socialLink.trim();
    const currentAvatarUrl = avatarPreview.trim();

    const initialDisplayName = initialFormState.displayName.trim();
    const initialUsername = normalizeUsername(initialFormState.username);
    const initialEmail = initialFormState.email.trim().toLowerCase();
    const initialBio = initialFormState.bio.trim();
    const initialPhone = initialFormState.phone.trim();
    const initialSocialLink = initialFormState.socialLink.trim();
    const initialAvatarUrl = initialFormState.avatarUrl.trim();

    return (
      currentDisplayName !== initialDisplayName ||
      currentUsername !== initialUsername ||
      currentEmail !== initialEmail ||
      currentBio !== initialBio ||
      currentPhone !== initialPhone ||
      currentSocialLink !== initialSocialLink ||
      currentAvatarUrl !== initialAvatarUrl
    );
  }, [
    avatarPreview,
    bio,
    displayName,
    email,
    initialFormState.avatarUrl,
    initialFormState.bio,
    initialFormState.displayName,
    initialFormState.email,
    initialFormState.phone,
    initialFormState.socialLink,
    initialFormState.username,
    phone,
    socialLink,
    username,
  ]);

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const canBlock = useBlocker(
    useCallback(
      (tx: BlockerTx) => {
        if (allowNextNavigationRef.current) {
          allowNextNavigationRef.current = false;
          tx.retry();
          return;
        }
        if (!hasUnsavedChanges) {
          tx.retry();
          return;
        }
        setPendingNavigation(tx);
        setIsLeaveConfirmOpen(true);
      },
      [hasUnsavedChanges],
    ),
    hasUnsavedChanges,
  );

  useEffect(() => {
    if (!hasUnsavedChanges || canBlock) return;

    const handleClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      if (event.button !== 0) return;
      if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a');
      if (!anchor) return;
      if (anchor.hasAttribute('download')) return;

      const targetAttr = anchor.getAttribute('target');
      if (targetAttr && targetAttr !== '_self') return;

      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#')) return;

      const url = new URL(href, window.location.origin);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) {
        return;
      }

      event.preventDefault();
      if (isLeaveConfirmOpen) return;

      setPendingNavigation({
        retry: () => {
          allowNextNavigationRef.current = true;
          navigate(`${url.pathname}${url.search}`);
        },
      });
      setIsLeaveConfirmOpen(true);
    };

    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, [canBlock, hasUnsavedChanges, isLeaveConfirmOpen, navigate]);

  const handleCancel = () => {
    if (hasUnsavedChanges) {
      setPendingNavigation({
        retry: () => {
          allowNextNavigationRef.current = true;
          navigate(myProfilePath);
        },
      });
      setIsLeaveConfirmOpen(true);
      return;
    }
    navigate(myProfilePath);
  };

  const handleConfirmLeave = () => {
    const retry = pendingNavigation?.retry;
    setIsLeaveConfirmOpen(false);
    setPendingNavigation(null);
    allowNextNavigationRef.current = true;
    if (retry) {
      retry();
      return;
    }
    navigate(myProfilePath);
  };

  const handleCancelLeave = () => {
    setIsLeaveConfirmOpen(false);
    setPendingNavigation(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;

    const normalizedUsername = normalizeUsername(username);
    const initialNormalizedUsername = normalizeUsername(initialFormState.username);
    const isUsernameChanged = normalizedUsername !== initialNormalizedUsername;
    const validationCode = getUsernameValidationCode(normalizedUsername);

    if (validationCode) {
      setUsernameCheckStatus('invalid');
      setUsernameErrorCode(validationCode);
      toastError({
        title: t('common.error'),
        message: getUsernameErrorLabel(validationCode),
        duration: 3500,
      });
      return;
    }

    if (isUsernameChanged && usernameCheckStatus === 'checking') {
      toastError({
        title: t('common.error'),
        message: t('profile.personal.usernameCheckingMessage'),
        duration: 3000,
      });
      return;
    }

    if (isUsernameChanged && usernameCheckStatus === 'error') {
      toastError({
        title: t('common.error'),
        message: t('profile.personal.usernameCheckErrorMessage'),
        duration: 3500,
      });
      return;
    }

    if (isUsernameChanged && usernameCheckStatus === 'taken') {
      setUsernameErrorCode('duplicate');
      toastError({
        title: t('common.error'),
        message: getUsernameErrorLabel('duplicate'),
        duration: 3500,
      });
      return;
    }

    if (isUsernameChanged && usernameCheckStatus !== 'valid') {
      toastError({
        title: t('common.error'),
        message: getUsernameErrorLabel('pattern'),
        duration: 3500,
      });
      return;
    }

    setIsSubmitting(true);
    setIsSuccess(false);

    try {
      const response = await api.patch(
        '/auth/me',
        {
          displayName: displayName.trim(),
          username: normalizedUsername,
          email: email.trim().toLowerCase(),
          bio: bio.trim(),
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );

      updateUser(response.data);
      setIsSuccess(true);
      setUsernameErrorCode(null);
      success({
        title: t('profile.edit.success'),
        message: t('profile.edit.success'),
        duration: 3000,
      });
    } catch (error: any) {
      const status = error?.response?.status;
      let message = t('profile.edit.error');

      if (status === 409) {
        const backendMessage = String(error?.response?.data?.message || '');
        if (backendMessage.toLowerCase().includes('email')) {
          message = t('profile.personal.emailAlreadyUsed');
        } else {
          message = t('profile.edit.errorUsernameTaken');
          setUsernameCheckStatus('taken');
          setUsernameErrorCode('duplicate');
        }
      }

      toastError({
        title: t('common.error'),
        message,
        duration: 4000,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenEmailVerificationModal = () => {
    const normalizedEmail = email.trim().toLowerCase();
    const savedEmail = initialFormState.email.trim().toLowerCase();

    if (!normalizedEmail) {
      toastError({
        title: t('common.error'),
        message: t('profile.personal.emailRequired'),
        duration: 3500,
      });
      return;
    }

    if (normalizedEmail !== savedEmail) {
      toastError({
        title: t('common.error'),
        message: t('profile.personal.saveEmailBeforeVerify'),
        duration: 3500,
      });
      return;
    }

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
    const normalizedEmail = email.trim().toLowerCase();
    const savedEmail = initialFormState.email.trim().toLowerCase();

    if (!normalizedEmail) {
      toastError({
        title: t('common.error'),
        message: t('profile.personal.emailRequired'),
        duration: 3500,
      });
      return;
    }

    if (normalizedEmail !== savedEmail) {
      toastError({
        title: t('common.error'),
        message: t('profile.personal.saveEmailBeforeVerify'),
        duration: 3500,
      });
      return;
    }

    try {
      setIsSendingEmailVerification(true);
      const response = await sendEmailVerification(token);
      success({
        title: t('profile.personal.emailVerificationSentTitle'),
        message: response.message || t('profile.personal.emailVerificationSent'),
        duration: 3500,
      });
      window.setTimeout(() => {
        emailOtpInputRef.current?.focus();
        emailOtpInputRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }, 80);
    } catch (error: any) {
      toastError({
        title: t('common.error'),
        message:
          error?.response?.data?.message ||
          error?.message ||
          t('profile.personal.emailVerificationSendFailed'),
        duration: 4000,
      });
    } finally {
      setIsSendingEmailVerification(false);
    }
  };

  const handleVerifyEmail = async () => {
    if (!token) return;
    const otp = emailVerificationOtp.trim();
    if (!/^\d{6}$/.test(otp)) {
      toastError({
        title: t('common.error'),
        message: t('profile.personal.emailVerificationOtpSixDigits'),
        duration: 3500,
      });
      return;
    }

    try {
      setIsVerifyingEmail(true);
      const response = await verifyEmail(otp, token);
      const verifiedUser = toUserProfile(response.user);
      if (verifiedUser) updateUser(verifiedUser);
      setEmailVerificationOtp('');
      setIsEmailVerificationModalOpen(false);
      success({
        title: t('profile.personal.emailVerifiedTitle'),
        message: response.message || t('profile.personal.emailVerifiedMessage'),
        duration: 3500,
      });
    } catch (error: any) {
      toastError({
        title: t('common.error'),
        message:
          error?.response?.data?.message ||
          error?.message ||
          t('profile.personal.emailVerificationFailed'),
        duration: 4000,
      });
    } finally {
      setIsVerifyingEmail(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (!token || !avatarPreview) return;

    try {
      setIsRemovingAvatar(true);
      const response = await api.patch(
        '/auth/me',
        { avatarUrl: '' },
        { headers: { Authorization: `Bearer ${token}` } },
      );

      updateUser(response.data);
      setAvatarPreview('');
      setAvatarFileName('');
      setIsSuccess(false);
      setIsRemoveAvatarConfirmOpen(false);
      success({
        title: t('profile.edit.success'),
        message: t('profile.personal.avatarRemoved'),
        duration: 3000,
      });
    } catch (error: any) {
      toastError({
        title: t('common.error'),
        message: error?.response?.data?.message || error?.message || t('profile.edit.error'),
        duration: 3500,
      });
    } finally {
      setIsRemovingAvatar(false);
    }
  };

  const avatarNameSeed = useMemo(() => {
    const normalizedDisplayName = displayName.trim();
    const normalizedUsername = username.trim().replace(/^@+/, '');
    const normalizedUserId = (user?.id || user?.uid || user?._id || '').trim();

    const primaryName =
      normalizedDisplayName ||
      normalizedUsername ||
      (user?.displayName || user?.name || '').trim() ||
      t('feed.userFallbackName');

    return normalizedUserId ? `${primaryName}|${normalizedUserId}` : primaryName;
  }, [displayName, user?._id, user?.displayName, user?.id, user?.name, user?.uid, username]);

  const hasUsernameInputError =
    usernameCheckStatus === 'invalid' ||
    usernameCheckStatus === 'taken' ||
    usernameCheckStatus === 'error';
  const savedEmail = initialFormState.email.trim().toLowerCase();
  const currentEmail = email.trim().toLowerCase();
  const isEmailChanged = currentEmail !== savedEmail;
  const isEmailVerified = user?.emailVerified === true && !isEmailChanged;
  const canRequestEmailVerification =
    Boolean(token && currentEmail) && !isEmailVerified && !isEmailChanged;

  return (
    <div className="mx-auto min-h-[calc(100dvh-180px)] w-full max-w-[1280px] px-2 pt-2 dark:text-[#eef4ff] sm:px-4">
      <div className="mb-4">
        <BackButton fallbackTo="/profile/settings" />
      </div>
      <form
        onSubmit={handleSubmit}
        className="flex h-full min-h-[300px] flex-col overflow-hidden rounded-[30px] border border-slate-200/80 bg-white shadow-[0_18px_46px_rgba(15,23,42,0.06)] dark:border-[#2f3b58] dark:bg-[#101827] dark:shadow-[0_18px_42px_rgba(2,8,23,0.36)]"
      >
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="grid gap-5 p-4 sm:p-5 lg:p-6 xl:grid-cols-[300px_minmax(0,1fr)] xl:gap-8">
            <aside className="rounded-2xl bg-slate-50/70 p-4 dark:bg-[#172237] xl:border-r xl:border-slate-200/80 xl:bg-transparent xl:p-0 xl:pr-8 xl:dark:border-[#2f3b58] xl:dark:bg-transparent">
              <h3 className="text-center text-[28px] font-black tracking-tight text-slate-900 dark:text-[#f4f7ff]">
                {t('profile.personal.avatarSectionTitle')}
              </h3>

              <div className="mx-auto mt-5 w-full max-w-[250px]">
                <div className="grid place-items-center">
                  <div className="grid h-52 w-52 place-items-center rounded-full border-[3px] border-white ring-1 ring-slate-200 dark:border-[#172237] dark:ring-[#52628a]">
                    <UserAvatar src={avatarPreview} name={avatarNameSeed} size="xl" isPremium={user?.premium?.isActive} />
                  </div>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleAvatarChange}
                />

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleAvatarPick}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#5146E8] px-3 text-[13px] font-bold text-white transition hover:bg-indigo-700"
                  >
                    <Upload size={15} />
                    {t('profile.personal.uploadAvatar')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsRemoveAvatarConfirmOpen(true)}
                    disabled={!avatarPreview || isRemovingAvatar}
                    className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border px-3 text-[13px] font-bold transition ${!avatarPreview || isRemovingAvatar
                        ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-[#33415f] dark:bg-[#172237] dark:text-[#7f8faa]'
                        : 'border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-500/45 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/18'
                      }`}
                  >
                    {isRemovingAvatar ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Trash2 size={15} />
                    )}
                    {t('profile.personal.removeAvatar')}
                  </button>
                </div>
              </div>

              <p className="mt-3 text-center text-[11px] font-semibold text-slate-400 dark:text-[#7f8faa]">
                {avatarFileName
                  ? t('profile.personal.selectedFile', { name: avatarFileName })
                  : t('profile.personal.avatarHint')}
              </p>
            </aside>

            <section className="space-y-4 pb-1">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="displayName" className={labelClass}>
                    {t('profile.edit.displayName')}
                  </label>
                  <div className="relative">
                    <User
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#7f8faa]"
                      size={19}
                    />
                    <input
                      id="displayName"
                      type="text"
                      value={displayName}
                      onChange={(event) => {
                        setDisplayName(event.target.value);
                        setIsSuccess(false);
                      }}
                      className={`${inputClass} font-bold`}
                      placeholder={t('profile.edit.displayNamePlaceholder')}
                      required
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <label
                      htmlFor="username"
                      className="block text-[15px] font-extrabold text-slate-900 dark:text-[#f4f7ff]"
                    >
                      {t('profile.edit.username')}
                    </label>
                    {usernameCheckStatus !== 'idle' ? (
                      <div
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold ${usernameCheckStatus === 'valid'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/14 dark:text-emerald-300'
                            : usernameCheckStatus === 'checking'
                              ? 'bg-slate-100 text-slate-600 dark:bg-[#172237] dark:text-[#aebbd6]'
                              : 'bg-rose-50 text-rose-700 dark:bg-rose-500/14 dark:text-rose-300'
                          }`}
                      >
                        <span
                          className={`inline-flex h-4 w-4 items-center justify-center rounded-full ${usernameCheckStatus === 'valid'
                              ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300'
                              : usernameCheckStatus === 'checking'
                                ? 'bg-slate-200 text-slate-600 dark:bg-[#33415f] dark:text-[#aebbd6]'
                                : 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300'
                            }`}
                        >
                          {usernameCheckStatus === 'checking' ? (
                            <Loader2 size={10} className="animate-spin" />
                          ) : usernameCheckStatus === 'valid' ? (
                            <Check size={10} />
                          ) : (
                            <X size={10} />
                          )}
                        </span>
                        <span className="hidden sm:inline">
                          {usernameCheckStatus === 'checking'
                            ? t('profile.personal.usernameStatus.checking')
                            : usernameCheckStatus === 'valid'
                              ? t('profile.personal.usernameStatus.valid')
                              : usernameCheckStatus === 'taken'
                                ? getUsernameErrorLabel('duplicate')
                                : usernameCheckStatus === 'invalid'
                                  ? getUsernameErrorLabel(usernameErrorCode || 'pattern')
                                  : t('profile.personal.usernameStatus.error')}
                        </span>
                      </div>
                    ) : null}
                  </div>
                  <div className="relative">
                    <AtSign
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#7f8faa]"
                      size={19}
                    />
                    <input
                      id="username"
                      type="text"
                      value={username}
                      onChange={(event) => {
                        setUsername(normalizeUsername(event.target.value));
                        setIsSuccess(false);
                      }}
                      className={`${inputClass} font-bold ${hasUsernameInputError
                          ? 'border-rose-300 bg-rose-50/20 focus:border-rose-500 focus:ring-rose-100 dark:border-rose-500/55 dark:bg-rose-500/10 dark:focus:border-rose-400 dark:focus:ring-rose-500/20'
                          : ''
                        }`}
                      placeholder={t('profile.edit.usernamePlaceholder')}
                      required
                    />
                  </div>
                  <div className="mt-2 space-y-1 text-xs font-semibold text-slate-400 dark:text-[#7f8faa]">
                    <p>
                      {t('profile.personal.usernameHelp')}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="bio" className={labelClass}>
                  {t('profile.edit.bio')}
                </label>
                <div className="relative">
                  <FileText
                    className="pointer-events-none absolute left-3.5 top-4 text-slate-400 dark:text-[#7f8faa]"
                    size={19}
                  />
                  <textarea
                    id="bio"
                    value={bio}
                    onChange={(event) => {
                      setBio(event.target.value);
                      setIsSuccess(false);
                    }}
                    maxLength={MAX_BIO_LENGTH}
                    className="min-h-[130px] w-full resize-none rounded-2xl border border-slate-200 bg-white pb-9 pl-11 pr-3 pt-3 text-base font-semibold text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-100 dark:border-[#33415f] dark:bg-[#172237] dark:text-[#eef4ff] dark:placeholder:text-[#7f8faa] dark:focus:border-[#8aa0d8] dark:focus:ring-[#1b2a46]"
                    placeholder={t('profile.edit.bioPlaceholder')}
                  />
                  <span className="pointer-events-none absolute bottom-3 right-4 text-xs font-bold text-slate-400 dark:text-[#7f8faa]">
                    {bio.length}/{MAX_BIO_LENGTH}
                  </span>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <label
                      htmlFor="email"
                      className="block text-[15px] font-extrabold text-slate-900 dark:text-[#f4f7ff]"
                    >
                      {t('auth.panel.fields.email')}
                    </label>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold ${
                        isEmailVerified
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/14 dark:text-emerald-300'
                          : 'bg-amber-50 text-amber-700 dark:bg-amber-500/14 dark:text-amber-300'
                      }`}
                    >
                      {isEmailVerified ? <CheckCircle2 size={13} /> : <ShieldAlert size={13} />}
                      {isEmailVerified
                        ? t('profile.personal.emailVerified')
                        : t('profile.personal.emailUnverified')}
                    </span>
                  </div>
                  <div className="relative">
                    <Mail
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#7f8faa]"
                      size={19}
                    />
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        setEmailVerificationOtp('');
                        setIsSuccess(false);
                      }}
                      className={`${inputClass} pr-28 text-slate-700 dark:text-[#eef4ff]`}
                      placeholder="you@gmail.com"
                    />
                    <button
                      type="button"
                      onClick={handleOpenEmailVerificationModal}
                      disabled={isEmailVerified}
                      className={`absolute right-2 top-1/2 inline-flex -translate-y-1/2 items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold transition ${
                        isEmailVerified
                          ? 'cursor-not-allowed text-slate-400 dark:text-[#7f8faa]'
                          : 'text-indigo-600 hover:bg-indigo-50 dark:text-[#b8c9ff] dark:hover:bg-[#1b2a46]'
                      }`}
                    >
                      {t('profile.personal.verifyNow')}
                    </button>
                  </div>
                  {!isEmailVerified ? (
                    <p className="mt-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
                      {isEmailChanged
                        ? t('profile.personal.saveEmailBeforeVerify')
                        : t('profile.personal.emailVerificationHint')}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="phone" className={labelClass}>
                    {t('profile.personal.phone')}
                  </label>
                  <div className="relative">
                    <Phone
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#7f8faa]"
                      size={19}
                    />
                    <input
                      id="phone"
                      type="tel"
                      value={phone}
                      onChange={(event) => {
                        setPhone(event.target.value);
                        setIsSuccess(false);
                      }}
                      className={`${inputClass} text-slate-700 dark:text-[#eef4ff]`}
                      placeholder="09xxxxxxxx"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="socialLink" className={labelClass}>
                  {t('profile.personal.socialLink')}
                </label>
                <div className="relative">
                  <Link2
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#7f8faa]"
                    size={19}
                  />
                  <input
                    id="socialLink"
                    type="text"
                    value={socialLink}
                    onChange={(event) => setSocialLink(event.target.value)}
                    className={`${inputClass} text-slate-700 dark:text-[#eef4ff]`}
                    placeholder="instagram.com/username"
                  />
                </div>
                <p className="mt-2 text-xs font-semibold text-slate-400 dark:text-[#7f8faa]">
                  {t('profile.personal.socialHint')}
                </p>
              </div>
            </section>
          </div>
        </div>

        <div className="shrink-0 border-t border-slate-200/80 bg-slate-50/70 px-4 py-4 dark:border-[#2f3b58] dark:bg-[#0f1728] sm:px-5 lg:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-[#1b2a46] dark:text-[#b8c9ff]">
                <ShieldCheck size={20} />
              </span>
              <p className="max-w-[520px] text-xs font-semibold leading-relaxed text-slate-500 dark:text-[#aebbd6] sm:text-sm">
                {t('profile.personal.publicInfoNote')}
              </p>
            </div>

            <div className="grid w-full gap-3 sm:w-auto sm:grid-cols-2">
              <button
                type="button"
                onClick={handleCancel}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 text-base font-bold text-slate-700 transition hover:bg-slate-50 dark:border-[#33415f] dark:bg-[#172237] dark:text-[#dce6ff] dark:hover:bg-[#1d2b45]"
              >
                <X size={18} />
                {t('profile.personal.cancelChanges')}
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className={`inline-flex h-12 items-center justify-center gap-2 rounded-xl px-6 text-base font-bold text-white transition ${isSubmitting
                    ? 'cursor-not-allowed bg-slate-400 dark:bg-[#33415f] dark:text-[#7f8faa]'
                    : isSuccess
                      ? 'bg-emerald-500 shadow-[0_12px_24px_rgba(16,185,129,0.28)]'
                      : 'bg-[#5146E8] shadow-[0_14px_30px_rgba(81,70,232,0.3)] hover:bg-indigo-700 dark:shadow-[0_14px_30px_rgba(79,70,229,0.38)]'
                  }`}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    {t('profile.edit.saving')}
                  </>
                ) : isSuccess ? (
                  <>
                    <CheckCircle2 size={18} />
                    {t('profile.edit.save')}
                  </>
                ) : (
                  <>
                    <Save size={18} />
                    {t('profile.edit.save')}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>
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
            aria-labelledby="email-verification-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3
                  id="email-verification-title"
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
                  htmlFor="email-verification-address"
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
                      id="email-verification-address"
                      type="email"
                      value={savedEmail || currentEmail}
                      readOnly
                      aria-readonly="true"
                      className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm font-bold text-slate-800 outline-none dark:border-[#33415f] dark:bg-[#172237] dark:text-[#eef4ff]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSendEmailVerification}
                    disabled={!canRequestEmailVerification || isSendingEmailVerification}
                    className={`inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition ${
                      !canRequestEmailVerification || isSendingEmailVerification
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
                  htmlFor="email-verification-otp"
                  className="mb-2 block text-[13px] font-extrabold text-slate-700 dark:text-[#dce6ff]"
                >
                  {t('profile.personal.emailVerificationOtpLabel')}
                </label>
                <input
                  ref={emailOtpInputRef}
                  id="email-verification-otp"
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
      <CropImageModal
        isOpen={isAvatarCropOpen}
        image={avatarCropSource}
        crop={avatarCrop}
        zoom={avatarZoom}
        aspect={1}
        cropShape="rect"
        showGrid
        showCircularGuide
        isCropping={isApplyingAvatarCrop}
        onCropChange={setAvatarCrop}
        onZoomChange={setAvatarZoom}
        onCropComplete={handleAvatarCropComplete}
        onClose={closeAvatarCropper}
        onConfirm={handleConfirmAvatarCrop}
        confirmLabel={t('profile.personal.updateAction')}
      />
      <ConfirmDialog
        open={isRemoveAvatarConfirmOpen}
        title={t('profile.personal.removeAvatarDialog.title')}
        description={t('profile.personal.removeAvatarDialog.description')}
        confirmLabel={t('profile.personal.removeAvatarDialog.confirm')}
        cancelLabel={t('profile.personal.removeAvatarDialog.cancel')}
        variant="danger"
        isLoading={isRemovingAvatar}
        onCancel={() => {
          if (!isRemovingAvatar) setIsRemoveAvatarConfirmOpen(false);
        }}
        onConfirm={() => {
          void handleRemoveAvatar();
        }}
      />
      <ConfirmDialog
        open={isLeaveConfirmOpen}
        title={t('profile.personal.leaveDialog.title')}
        description={t('profile.personal.leaveDialog.description')}
        confirmLabel={t('profile.personal.leaveDialog.confirm')}
        cancelLabel={t('profile.personal.leaveDialog.cancel')}
        variant="primary"
        onCancel={handleCancelLeave}
        onConfirm={handleConfirmLeave}
      />
    </div>
  );
};

export default EditProfilePage;
