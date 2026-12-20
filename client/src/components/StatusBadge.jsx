// The status as a coloured label. The text is always shown, so colour is never
// the only way to tell statuses apart.
export default function StatusBadge({ status }) {
  return <span className={`badge badge-${status.toLowerCase()}`}>{status}</span>;
}
