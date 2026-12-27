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

function shiftDateKey(dateKey, days) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

function formatChartValue(value) {
  const maximumFractionDigits = value < 10 ? 2 : value < 100 ? 1 : 0;
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits }).format(value);
}

function TradingBalanceChart({ records }) {
  const [range, setRange] = useState('30');
  const today = getLocalDateKey();
  const chartRecords = useMemo(() => {
    const saved = records.filter(record => record.date <= today).sort((a, b) => a.date.localeCompare(b.date));
    if (range === 'all') return saved;
    const firstDate = shiftDateKey(today, 1 - Number(range));
    return saved.filter(record => record.date >= firstDate);
  }, [records, range, today]);

  const width = 720;
  const height = 280;
  const padding = { top: 18, right: 20, bottom: 40, left: 68 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const plotBottom = padding.top + plotHeight;
  const points = chartRecords.map(record => ({
    ...record,
    time: Date.parse(`${record.date}T00:00:00Z`),
    total: toUsdTotal(record),
  }));
  const firstTime = points[0]?.time ?? 0;
  const lastTime = points.at(-1)?.time ?? 0;
  const maxTotal = Math.max(1, ...points.map(point => point.total)) * 1.1;
  const coordinates = points.map(point => ({
    ...point,
    x: firstTime === lastTime
      ? padding.left + plotWidth / 2
      : padding.left + ((point.time - firstTime) / (lastTime - firstTime)) * plotWidth,
    y: plotBottom - (point.total / maxTotal) * plotHeight,
  }));
  const line = coordinates.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
  const labelIndexes = [...new Set([0, Math.floor((coordinates.length - 1) / 2), coordinates.length - 1])];
  const highlightCount = Math.min(24, coordinates.length);
  const highlightIndexes = new Set(Array.from({ length: highlightCount }, (_, index) => (
    highlightCount === 1 ? 0 : Math.round(index * (coordinates.length - 1) / (highlightCount - 1))
  )));
  const latest = points.at(-1);

  return <section className="trading-chart" aria-labelledby="trading-chart-title">
    <div className="trading-chart-header">
      <div>
        <h3 id="trading-chart-title">Biểu đồ tổng vốn</h3>
        <p className="trading-chart-caption">Tổng quy đổi sang USD theo số dư đã lưu từng ngày.</p>
      </div>
      <div className="trading-chart-controls" role="group" aria-label="Khoảng thời gian biểu đồ">
        {[['7', '7 ngày'], ['30', '30 ngày'], ['all', 'Tất cả']].map(([value, label]) => (
          <button
            className={`btn ${range === value ? 'btn-primary' : 'btn-secondary'}`}
            type="button"
            key={value}
            aria-pressed={range === value}
            onClick={() => setRange(value)}
          >{label}</button>
        ))}
      </div>
    </div>

    {coordinates.length ? <>
      <svg
        className="trading-chart-svg"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Biểu đồ tổng vốn, ${coordinates.length} ngày đã lưu, từ ${formatDate(points[0].date)} đến ${formatDate(latest.date)}.`}
      >
        <title>Biểu đồ tổng vốn quy đổi sang USD</title>
        {[0, 0.25, 0.5, 0.75, 1].map(step => {
          const y = plotBottom - step * plotHeight;
          return <g key={step}>
            <line className="trading-chart-grid" x1={padding.left} x2={width - padding.right} y1={y} y2={y} />
            <text className="trading-chart-axis-label" x={padding.left - 9} y={y + 4} textAnchor="end">
              {formatChartValue(maxTotal * step)}
            </text>
          </g>;
        })}
        {line && <path className="trading-chart-line" d={line} />}
        {coordinates.filter((_, index) => highlightIndexes.has(index)).map(point => (
          <circle className="trading-chart-point" key={point.date} cx={point.x} cy={point.y} r="4">
            <title>{formatDate(point.date)}: {formatUsd(point.total)}</title>
          </circle>
        ))}
        {labelIndexes.map(index => {
          const point = coordinates[index];
          return <text className="trading-chart-axis-label" key={point.date} x={point.x} y={height - 12} textAnchor="middle">
            {point.date.slice(8, 10)}/{point.date.slice(5, 7)}
          </text>;
        })}
      </svg>
      <p className="trading-chart-latest">Số liệu gần nhất: <strong>{formatDate(latest.date)} · {formatUsd(latest.total)}</strong></p>
    </> : <p className="simple-empty">Lưu số dư theo ngày để biểu đồ hiện xu hướng tổng vốn.</p>}
  </section>;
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

    <TradingBalanceChart records={records} />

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
