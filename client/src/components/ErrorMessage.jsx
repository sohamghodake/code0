// Shown when loading failed. Offers a "Try again" button when onRetry is given,
// and any extra actions passed as children (e.g. a link back).
export default function ErrorMessage({ title = 'Something went wrong', message, onRetry, children }) {
  return (
    <div className="state state-error" role="alert">
      <h2>{title}</h2>
      {message && <p>{message}</p>}
      <div className="state-actions">
        {onRetry && (
          <button type="button" className="button" onClick={onRetry}>
            Try again
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
