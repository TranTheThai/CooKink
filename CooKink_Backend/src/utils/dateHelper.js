/**
 * Parses YYYY-MM-DD date key strictly to a UTC start of day Date object.
 * YYYY-MM-DD -> YYYY-MM-DDT00:00:00.000Z
 * @param {string} dateKey - YYYY-MM-DD
 * @returns {Date|null}
 */
const parseDateKeyToUtcStart = (dateKey) => {
  if (!dateKey || typeof dateKey !== 'string') return null;
  const regex = /^\d{4}-\d{2}-\d{2}$/;
  if (!regex.test(dateKey)) return null;
  return new Date(`${dateKey}T00:00:00.000Z`);
};

/**
 * Formats a Date object to YYYY-MM-DD key in UTC.
 * @param {Date} date
 * @returns {string|null}
 */
const formatUtcDateToDateKey = (date) => {
  if (!date) return null;
  const d = new Date(date);
  if (isNaN(d.getTime())) return null;
  return d.toISOString().split('T')[0];
};

/**
 * Gets the week range (Monday to Sunday) containing dateKey.
 * @param {string} dateKey - YYYY-MM-DD
 * @returns {{ startDate: string, endDate: string }|null}
 */
const getWeekRange = (dateKey) => {
  const d = parseDateKeyToUtcStart(dateKey);
  if (!d) return null;
  const day = d.getUTCDay(); // 0 is Sunday, 1 is Monday, ..., 6 is Saturday
  const diffToMonday = day === 0 ? -6 : 1 - day;
  
  const monday = new Date(d);
  monday.setUTCDate(d.getUTCDate() + diffToMonday);
  
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  
  return {
    startDate: formatUtcDateToDateKey(monday),
    endDate: formatUtcDateToDateKey(sunday)
  };
};

/**
 * Gets the month range (1st to last day of month) containing dateKey.
 * @param {string} dateKey - YYYY-MM-DD
 * @returns {{ startDate: string, endDate: string }|null}
 */
const getMonthRange = (dateKey) => {
  const d = parseDateKeyToUtcStart(dateKey);
  if (!d) return null;
  const year = d.getUTCFullYear();
  const month = d.getUTCMonth();
  
  const firstDay = new Date(Date.UTC(year, month, 1));
  const lastDay = new Date(Date.UTC(year, month + 1, 0));
  
  return {
    startDate: formatUtcDateToDateKey(firstDay),
    endDate: formatUtcDateToDateKey(lastDay)
  };
};

/**
 * Gets today's date key formatted as YYYY-MM-DD in the Asia/Ho_Chi_Minh timezone.
 * @returns {string} YYYY-MM-DD
 */
const getTodayDateKeyInHoChiMinh = () => {
  const d = new Date();
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  
  const parts = formatter.formatToParts(d);
  const year = parts.find(p => p.type === 'year').value;
  const month = parts.find(p => p.type === 'month').value;
  const day = parts.find(p => p.type === 'day').value;
  
  return `${year}-${month}-${day}`;
};

module.exports = {
  parseDateKeyToUtcStart,
  formatUtcDateToDateKey,
  getWeekRange,
  getMonthRange,
  getTodayDateKeyInHoChiMinh
};
