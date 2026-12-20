import { useEffect, useRef } from 'react';

// A yes/no dialog built on the browser's <dialog> element.
// showModal() keeps keyboard focus inside the dialog and closes on Escape.
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  busy = false,
  error = '',
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Escape key: the browser fires "cancel"; we let the parent decide.
  function handleCancel(event) {
    event.preventDefault();
    if (!busy) onCancel();
  }

  // Some browsers still close the dialog on a second Escape, even after
  // preventDefault. If it closed while the parent thinks it is open, tell the
  // parent, so the next "open" really opens it again.
  function handleClose() {
    if (open) onCancel();
  }

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-message"
      onCancel={handleCancel}
      onClose={handleClose}
    >
      <h2 id="confirm-title">{title}</h2>
      <p id="confirm-message">{message}</p>
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="dialog-actions">
        <button type="button" className="button" onClick={onCancel} disabled={busy} autoFocus>
          Cancel
        </button>
        <button type="button" className="button button-danger" onClick={onConfirm} disabled={busy}>
          {busy ? 'Deleting…' : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
