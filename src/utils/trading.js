export const TRADING_BALANCES_KEY = 'trading_daily_balances_v1';

const ACCOUNT_FIELDS = ['usc1', 'usc2', 'usc3'];
const LEGACY_ACCOUNT_FIELDS = ['usd', 'usc1', 'usc2'];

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
  if (!record || typeof record !== 'object' || Array.isArray(record) || !isDateKey(record.date)) return false;
  const hasValidAccounts = fields => fields.every(field => Number.isFinite(record[field]) && record[field] >= 0);
  return hasValidAccounts(ACCOUNT_FIELDS) || hasValidAccounts(LEGACY_ACCOUNT_FIELDS);
}

export function normalizeTradingRecords(value) {
  if (!Array.isArray(value)) return [];
  const byDate = new Map();
  value.forEach(record => {
    if (!isTradingBalanceRecord(record)) return;
    const normalized = Number.isFinite(record.usc3)
      ? { usc1: record.usc1, usc2: record.usc2, usc3: record.usc3 }
      : { usc1: record.usd * 100, usc2: record.usc1, usc3: record.usc2 };
    byDate.set(record.date, { date: record.date, ...normalized });
  });
  return [...byDate.values()].sort((a, b) => b.date.localeCompare(a.date));
}

export function toUsdTotal({ usc1, usc2, usc3 }) {
  return (usc1 + usc2 + usc3) / 100;
}
