import { useMemo, useState } from 'react';
import { persistentStorage } from '../utils/persistence';
import { safeJsonParse } from '../utils/storage';
import { getLocalDateKey } from '../utils/date';
import {
  getPreviousDateKey,
  normalizeTradingRecords,
  toUsdTotal,
  TRADING_BALANCES_KEY,
} from '../utils/trading';
import './TradingBalanceTracker.css';

const emptyBalances = { usd: '', usc1: '', usc2: '' };
const accountFields = [
  { key: 'usd', label: 'Tài khoản USD', unit: 'USD', hint: 'Nhập số dư hiển thị trong tài khoản USD.' },
  { key: 'usc1', label: 'Tài khoản USC 1', unit: 'USC', hint: '100 USC = 1 USD.' },
  { key: 'usc2', label: 'Tài khoản USC 2', unit: 'USC', hint: '100 USC = 1 USD.' },
];

const numberFormat = new Intl.NumberFormat('vi-VN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const percentFormat = new Intl.NumberFormat('vi-VN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: 'exceptZero',
});

function formatUsd(value) {
  return `${numberFormat.format(value)} USD`;
}

function formatAmount(value) {
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(value);
}

function formatDate(dateKey) {
  const date = new Date(`${dateKey}T00:00:00Z`);
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function getBalancesForDate(records, date) {
  const record = records.find(item => item.date === date);
  return record ? { usd: String(record.usd), usc1: String(record.usc1), usc2: String(record.usc2) } : emptyBalances;
}

export default function TradingBalanceTracker() {
  const [records, setRecords] = useState(() => normalizeTradingRecords(safeJsonParse(TRADING_BALANCES_KEY, [])));
  const [date, setDate] = useState(getLocalDateKey);
  const [balances, setBalances] = useState(() => getBalancesForDate(records, getLocalDateKey()));
  const [savedMessage, setSavedMessage] = useState('');

  const previousDate = getPreviousDateKey(date);
  const previousRecord = records.find(record => record.date === previousDate);
  const previousTotal = previousRecord ? toUsdTotal(previousRecord) : null;
  const currentTotal = useMemo(() => {
    const values = Object.values(balances);
    if (values.some(value => value === '')) return null;
    const parsed = values.map(Number);
    if (parsed.some(value => !Number.isFinite(value) || value < 0)) return null;
    return toUsdTotal({ usd: parsed[0], usc1: parsed[1], usc2: parsed[2] });
  }, [balances]);
  const difference = currentTotal !== null && previousTotal !== null ? currentTotal - previousTotal : null;
  const percentDifference = difference === null || previousTotal === null
    ? null
    : previousTotal === 0
      ? (currentTotal === 0 ? 0 : null)
      : (difference / previousTotal) * 100;
  const comparisonClass = difference > 0 ? 'is-positive' : difference < 0 ? 'is-negative' : 'is-neutral';

  const handleDateChange = event => {
    const nextDate = event.target.value;
    if (!nextDate) return;
    setDate(nextDate);
    setBalances(getBalancesForDate(records, nextDate));
    setSavedMessage('');
  };

  const handleSubmit = event => {
    event.preventDefault();
    const record = {
      date,
      usd: Number(balances.usd),
      usc1: Number(balances.usc1),
      usc2: Number(balances.usc2),
    };
    const nextRecords = normalizeTradingRecords([...records.filter(item => item.date !== date), record]);
    setRecords(nextRecords);
    persistentStorage.setItem(TRADING_BALANCES_KEY, JSON.stringify(nextRecords));
    setSavedMessage(`Đã lưu số dư ngày ${formatDate(date)}.`);
  };

  return <section className="simple-panel trading-panel" aria-labelledby="trading-title">
    <div className="trading-heading">
      <div>
        <h2 id="trading-title">Tổng tiền trading</h2>
        <p className="simple-description">Nhập số dư của 1 tài khoản USD và 2 tài khoản USC. Mỗi 100 USC được quy đổi thành 1 USD.</p>
      </div>
      <label className="trading-date-field">
        Ngày ghi nhận
        <input type="date" value={date} onChange={handleDateChange} aria-label="Ngày ghi nhận số dư" />
      </label>
    </div>

    <form className="trading-form" onSubmit={handleSubmit}>
      <div className="trading-account-grid">
        {accountFields.map(field => (
          <label className="trading-account-field" key={field.key}>
            <span>{field.label}</span>
            <div className="trading-input-wrap">
              <input
                type="number"
                min="0"
                step="0.01"
                required
                inputMode="decimal"
                value={balances[field.key]}
                onChange={event => {
                  setBalances(current => ({ ...current, [field.key]: event.target.value }));
                  setSavedMessage('');
                }}
                aria-describedby={`${field.key}-hint`}
              />
              <span aria-hidden="true">{field.unit}</span>
            </div>
            <small id={`${field.key}-hint`}>{field.hint}</small>
          </label>
        ))}
      </div>

      <div className="trading-results" aria-live="polite">
        <div className="trading-total-card">
          <span>Tổng quy đổi ngày {formatDate(date)}</span>
          <strong>{currentTotal === null ? 'Nhập đủ 3 số dư' : formatUsd(currentTotal)}</strong>
        </div>
        <div className={`trading-difference-card ${difference === null ? '' : comparisonClass}`}>
          <span>Chênh lệch so với hôm qua</span>
          {difference === null ? (
            <strong>{previousTotal === null ? 'Chưa có số liệu hôm qua' : 'Nhập đủ 3 số dư để tính'}</strong>
          ) : (
            <strong>{difference > 0 ? '+' : ''}{formatUsd(difference)}</strong>
          )}
          {difference !== null && <small className="trading-percent-difference">
            {percentDifference === null
              ? 'Không tính được % vì tổng hôm qua bằng 0.'
              : `${percentFormat.format(percentDifference)}% so với hôm qua`}
          </small>}
          {previousTotal !== null && <small>Tổng hôm qua ({formatDate(previousDate)}): {formatUsd(previousTotal)}</small>}
        </div>
      </div>

      {previousTotal === null && <p className="trading-note">Lưu số dư hôm qua để app tính được mức tăng hoặc giảm khi nhập hôm nay.</p>}
      <div className="trading-form-footer">
        <button className="btn btn-primary" type="submit">{records.some(record => record.date === date) ? 'Cập nhật ngày này' : 'Lưu số dư ngày này'}</button>
        {savedMessage && <span className="trading-saved" role="status">{savedMessage}</span>}
      </div>
    </form>

    <div className="trading-history">
      <h3>Lịch sử đã lưu</h3>
      {records.length ? (
        <ul>
          {records.slice(0, 10).map(record => (
            <li key={record.date}>
              <span>{formatDate(record.date)}</span>
              <span>USD: {formatAmount(record.usd)} · USC: {formatAmount(record.usc1)} + {formatAmount(record.usc2)}</span>
              <strong>{formatUsd(toUsdTotal(record))}</strong>
            </li>
          ))}
        </ul>
      ) : <p className="simple-empty">Chưa có số dư nào được lưu. Nhập đủ 3 tài khoản rồi lưu ngày đầu tiên.</p>}
    </div>
  </section>;
}
