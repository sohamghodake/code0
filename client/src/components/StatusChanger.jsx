import { useState } from 'react';
import { changeStatus } from '../api/applications.js';
import { NEXT_STATUSES } from '../api/statuses.js';

// A dropdown that offers only the statuses this application may move to next.
// The server still checks the rule; if it refuses (409), its message is shown.
export default function StatusChanger({ application, onChanged }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [announcement, setAnnouncement] = useState(''); // read out by screen readers
  const options = NEXT_STATUSES[application.status] || [];
  const selectId = `status-${application._id}`;

  // Kept in both branches below so the announcement survives when the
  // dropdown disappears (e.g. after moving to Offer).
  const liveRegion = (
    <span className="visually-hidden" role="status">{announcement}</span>
  );

  if (options.length === 0) {
    return (
      <div className="status-changer">
        <span className="muted small">Final status</span>
        {liveRegion}
      </div>
    );
  }

  async function handleChange(event) {
    const next = event.target.value;
    if (!next) return;
    setSaving(true);
    setError('');
    setAnnouncement('');
    try {
      const updated = await changeStatus(application._id, next);
      setAnnouncement(`${application.company} moved to ${updated.status}`);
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
      {liveRegion}
    </div>
  );
}
