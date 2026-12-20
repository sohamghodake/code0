// Shows a date like "24 Dec 2026".
// Dates are stored as UTC midnight, so we format in UTC to avoid showing
// the previous day for students west of UTC.
const formatter = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export default function DateText({ value, fallback = '—' }) {
  if (!value) return <span className="muted">{fallback}</span>;
  const date = new Date(value);
  return <time dateTime={date.toISOString().slice(0, 10)}>{formatter.format(date)}</time>;
}
