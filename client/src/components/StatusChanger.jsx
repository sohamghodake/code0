import { useState } from 'react';
import { changeStatus } from '../api/applications.js';
import { NEXT_STATUSES } from '../api/statuses.js';

// A dropdown that offers only the statuses this application may move to next.
// The server still checks the rule; if it refuses (409), its message is shown.
export default function StatusChanger({ application, onChanged }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const options = NEXT_STATUSES[application.status] || [];
  const selectId = `status-${application._id}`;

  if (options.length === 0) {
    return <span className="muted small">Final status</span>;
  }

  async function handleChange(event) {
    const next = event.target.value;
    if (!next) return;
    setSaving(true);
    setError('');
    try {
      const updated = await changeStatus(application._id, next);
      // The page announces the change to screen readers; its live region stays
      // on screen even when this card changes or leaves a filtered list.
      onChanged(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="status-changer">
      <label htmlFor={selectId} className="visually-hidden">
        Move {application.company} to
      </label>
      <select id={selectId} value="" onChange={handleChange} disabled={saving}>
        <option value="">{saving ? 'Saving…' : 'Move to…'}</option>
        {options.map((status) => (
          <option key={status} value={status}>{status}</option>
        ))}
      </select>
      {error && <p className="field-error" role="alert">{error}</p>}
    </div>
  );
}
