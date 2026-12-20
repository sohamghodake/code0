// Shown when there is nothing to list. "children" holds an optional action, e.g. a link.
export default function EmptyState({ title, message, children }) {
  return (
    <div className="state state-empty">
      <h2>{title}</h2>
      {message && <p className="muted">{message}</p>}
      {children}
    </div>
  );
}
