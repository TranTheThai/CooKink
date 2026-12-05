import i18n from '../i18n';

export function formatTimeAgo(dateInput: string | Date) {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const diffSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  const safeDiffSeconds = Math.max(diffSeconds, 0);
  const diffMinutes = Math.floor(safeDiffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (safeDiffSeconds < 60) return i18n.t('feed.time.justNow');
  if (diffMinutes < 60) return i18n.t('feed.time.minutesAgo', { count: diffMinutes });
  if (diffHours < 24) return i18n.t('feed.time.hoursAgo', { count: diffHours });
  if (diffDays < 7) return i18n.t('feed.time.daysAgo', { count: diffDays });

  return date.toLocaleDateString('vi-VN');
}
