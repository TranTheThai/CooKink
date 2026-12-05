/**
 * Parses natural language cooking time to minutes
 * Supports formats like:
 * - "45" => 45
 * - "45 phút" => 45
 * - "1 tiếng" => 60
 * - "1.5 giờ" => 90
 * - "1h30" => 90
 * - "1 h 30 phút" => 90
 * - "1 tiếng rưỡi" => 90
 */
const parseCookTimeToMinutes = (input) => {
  if (input === undefined || input === null || input === '') {
    return undefined;
  }

  if (typeof input === 'number') {
    return Number.isFinite(input) && input >= 0 ? input : undefined;
  }

  if (typeof input !== 'string') {
    return undefined;
  }

  const str = input.trim().toLowerCase();
  
  if (str === '') return undefined;

  // If it's purely a number
  const num = Number(str);
  if (!Number.isNaN(num) && num >= 0) {
    return num;
  }

  let totalMinutes = 0;
  let matched = false;

  // Regex for hour parts (e.g. "1.5 giờ", "1 tiếng rưỡi", "2h", "1 h")
  const hourPattern = /([0-9]*\.?[0-9]+)\s*(tiếng|tieng|giờ|gio|h)\s*(rưỡi|ruoi)?/g;
  let hourMatch;
  while ((hourMatch = hourPattern.exec(str)) !== null) {
    matched = true;
    const value = parseFloat(hourMatch[1]);
    const hasHalf = hourMatch[3] !== undefined; 
    totalMinutes += value * 60 + (hasHalf ? 30 : 0);
  }

  // Regex for minute parts
  const minutePattern = /([0-9]*\.?[0-9]+)\s*(phút|phut|m(?!i)|min)/g;
  let minuteMatch;
  while ((minuteMatch = minutePattern.exec(str)) !== null) {
    matched = true;
    const value = parseFloat(minuteMatch[1]);
    totalMinutes += value;
  }

  // Handle standalone minutes like "30" in "1h 30" or "1h30"
  let remaining = str.replace(hourPattern, '').replace(minutePattern, '').trim();
  
  if (matched && remaining.match(/^[0-9]+$/)) {
    totalMinutes += parseFloat(remaining);
    remaining = '';
  }

  // If there are unrecognized leftover parts, fail the parsing
  if (matched && remaining.length === 0) {
    return Math.round(totalMinutes);
  }

  return undefined; 
};

module.exports = {
  parseCookTimeToMinutes
};
