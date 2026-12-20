const DAY_MS = 24 * 60 * 60 * 1000;

// Whole days from today to the deadline, counted in UTC days to match how
// deadlines are stored (UTC midnight) and how the server's stats count them.
// 0 = due today, 1 = tomorrow, -1 = yesterday.
export function daysUntil(deadline, now = new Date()) {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const due = new Date(deadline);
  const dueDay = Date.UTC(due.getUTCFullYear(), due.getUTCMonth(), due.getUTCDate());
  return Math.round((dueDay - today) / DAY_MS);
}

// A small label next to the deadline: "Overdue", "Due today", "Due in 3 days".
// Shown only when the deadline still matters (not for Offer or Rejected)
// and only for overdue deadlines or ones in the next 7 days.
export default function DeadlineBadge({ deadline, status }) {
  if (!deadline || status === 'Offer' || status === 'Rejected') return null;

  const days = daysUntil(deadline);
  if (days > 7) return null;

  let text;
  let kind;
  if (days < 0) {
    text = 'Overdue';
    kind = 'overdue';
  } else if (days === 0) {
    text = 'Due today';
    kind = 'soon';
  } else if (days === 1) {
    text = 'Due tomorrow';
    kind = 'soon';
  } else {
    text = `Due in ${days} days`;
    kind = 'soon';
  }

  return <span className={`deadline-badge deadline-${kind}`}>{text}</span>;
}
