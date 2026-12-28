import { useId } from 'react';

function toLocalInputValue(value) {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 16);
}

function formatPreview(value) {
  if (!value) return 'Chưa chọn ngày giờ';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'Chưa chọn ngày giờ';
  return new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function DatePicker({ value, onChange }) {
  const inputId = useId();

  const handleChange = event => {
    const nextValue = event.target.value;
    if (!nextValue) {
      onChange('');
      return;
    }
    const selectedDate = new Date(nextValue);
    onChange(Number.isFinite(selectedDate.getTime()) ? selectedDate.toISOString() : '');
  };

  return (
    <div className="date-picker">
      <div className="date-picker-field">
        <label htmlFor={inputId}>Ngày và giờ</label>
        <input
          id={inputId}
          type="datetime-local"
          className="date-select"
          value={toLocalInputValue(value)}
          onChange={handleChange}
          aria-label="Ngày và giờ thi"
          step="60"
        />
      </div>
      <div className="date-preview" aria-live="polite">{formatPreview(value)}</div>
    </div>
  );
}

export default DatePicker;
