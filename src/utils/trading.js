export const TRADING_BALANCES_KEY = 'trading_daily_balances_v1';

const ACCOUNT_FIELDS = ['usd', 'usc1', 'usc2'];

export function isDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function getPreviousDateKey(dateKey) {
  if (!isDateKey(dateKey)) return null;
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day - 1));
  return date.toISOString().slice(0, 10);
}

export function isTradingBalanceRecord(record) {
  return Boolean(record && typeof record === 'object' && !Array.isArray(record) && isDateKey(record.date) &&
    ACCOUNT_FIELDS.every(field => Number.isFinite(record[field]) && record[field] >= 0));
}

export function normalizeTradingRecords(value) {
  if (!Array.isArray(value)) return [];
  const byDate = new Map();
  value.forEach(record => {
    if (isTradingBalanceRecord(record)) byDate.set(record.date, {
      date: record.date,
      usd: record.usd,
      usc1: record.usc1,
      usc2: record.usc2,
    });
  });
  return [...byDate.values()].sort((a, b) => b.date.localeCompare(a.date));
}

export function toUsdTotal({ usd, usc1, usc2 }) {
  return usd + (usc1 + usc2) / 100;
}
