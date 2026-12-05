import { AuthUser } from '../../context/AuthContext';

export const formatLocalDateKey = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const isPremiumUser = (user: AuthUser | null): boolean => {
  return user?.premium?.isActive === true;
};

export const getWeekRange = (date: Date): { start: Date; end: Date } => {
  const d = new Date(date);
  const day = d.getDay();
  // Week starts on Monday (1) and ends on Sunday (0)
  const diffToMonday = d.getDate() - day + (day === 0 ? -6 : 1);
  const start = new Date(d.setDate(diffToMonday));
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  end.setHours(23, 59, 59, 999);

  return { start, end };
};

export const isDateInCurrentWeek = (date: Date): boolean => {
  const { start, end } = getWeekRange(new Date());
  return date >= start && date <= end;
};

export const isSameWeekAsCurrentWeek = isDateInCurrentWeek;

export const clampDateToCurrentWeek = (date: Date): Date => {
  const { start, end } = getWeekRange(new Date());
  if (date < start) return new Date(start);
  if (date > end) return new Date(end);
  return date;
};
