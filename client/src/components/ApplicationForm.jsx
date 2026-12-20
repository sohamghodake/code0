import { useState } from 'react';
import { Link } from 'react-router-dom';
import { STARTING_STATUSES } from '../api/statuses.js';
import StatusBadge from './StatusBadge.jsx';

const NOTES_MAX = 2000;

// "2026-12-24T00:00:00.000Z" -> "2026-12-24", which is what <input type="date"> expects.
function toInputDate(value) {
  return value ? String(value).slice(0, 10) : '';
}

// Turn an application from the API into form values (all strings).
function toFormValues(application) {
  return {
    company: application?.company || '',
    role: application?.role || '',
    status: application?.status || 'Saved',
    deadline: toInputDate(application?.deadline),
    appliedDate: toInputDate(application?.appliedDate),
    jobUrl: application?.jobUrl || '',
    notes: application?.notes || '',
  };
}

// The same checks as the server, so most mistakes show up before sending.
// The server still checks everything.
function validate(values) {
  const errors = {};
  if (!values.company.trim()) errors.company = 'Company is required';
  else if (values.company.trim().length > 100) errors.company = 'Company must be at most 100 characters';
  if (!values.role.trim()) errors.role = 'Role is required';
  else if (values.role.trim().length > 100) errors.role = 'Role must be at most 100 characters';
  if (values.jobUrl.trim() && !/^https?:\/\/\S+$/i.test(values.jobUrl.trim())) {
    errors.jobUrl = 'Job URL must start with http:// or https://';
  }
  if (values.notes.length > NOTES_MAX) errors.notes = `Notes must be at most ${NOTES_MAX} characters`;
  return errors;
}

// Fields in the order they appear, so we can focus the first one with an error.
const FIELD_ORDER = ['company', 'role', 'status', 'deadline', 'appliedDate', 'jobUrl', 'notes'];

function focusFirstError(errors) {
  const first = FIELD_ORDER.find((name) => errors[name]);
  if (first) document.getElementById(first)?.focus();
}

// The error message under a field. Its id links it to the input (aria-describedby).
function FieldError({ errors, name }) {
  if (!errors[name]) return null;
  return <p id={`${name}-error`} className="field-error">{errors[name]}</p>;
}

// Used by both the "Add" and "Edit" pages.
//  - mode "create": the student picks a starting status (Saved or Applied).
//  - mode "edit": the status is shown but not editable here; it changes from the list.
// onSubmit receives the data to send and should throw the ApiError on failure.
export default function ApplicationForm({ mode, application, onSubmit, submitLabel }) {
  const [values, setValues] = useState(() => toFormValues(application));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((v) => ({ ...v, [name]: value }));
    // Clear a field's error as soon as the student edits it.
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setFormError('Please fix the highlighted fields.');
      focusFirstError(found);
      return;
    }

    const data = {
      company: values.company.trim(),
      role: values.role.trim(),
      deadline: values.deadline || null, // empty clears the date
      appliedDate: values.appliedDate || null,
      jobUrl: values.jobUrl.trim(),
      notes: values.notes,
    };
    if (mode === 'create') data.status = values.status;

    setSaving(true);
    try {
      await onSubmit(data);
    } catch (err) {
      // Show the server's per-field messages under each field.
      setErrors(err.details || {});
      setFormError(err.message);
      setSaving(false);
      focusFirstError(err.details || {});
    }
  }

  // Props shared by every input: value, change handler, and error wiring for screen readers.
  function fieldProps(name) {
    return {
      id: name,
      name,
      value: values[name],
      onChange: handleChange,
      'aria-invalid': errors[name] ? 'true' : undefined,
      'aria-describedby': errors[name] ? `${name}-error` : undefined,
    };
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {formError && <p className="form-error" role="alert">{formError}</p>}

      <div className="form-grid">
        <div className="field">
          <label htmlFor="company">Company <span aria-hidden="true">*</span></label>
          <input type="text" maxLength={100} required autoComplete="organization" {...fieldProps('company')} />
          <FieldError errors={errors} name="company" />
        </div>

        <div className="field">
          <label htmlFor="role">Role <span aria-hidden="true">*</span></label>
          <input type="text" maxLength={100} required {...fieldProps('role')} />
          <FieldError errors={errors} name="role" />
        </div>

        {mode === 'create' ? (
          <div className="field">
            <label htmlFor="status">Starting status</label>
            <select {...fieldProps('status')}>
              {STARTING_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <FieldError errors={errors} name="status" />
          </div>
        ) : (
          <div className="field">
            <span className="field-label">Status</span>
            <div>
              <StatusBadge status={values.status} />{' '}
              <span className="muted small">Change it from the applications list.</span>
            </div>
            <FieldError errors={errors} name="status" />
          </div>
        )}

        <div className="field">
          <label htmlFor="deadline">Deadline</label>
          <input type="date" {...fieldProps('deadline')} />
          <FieldError errors={errors} name="deadline" />
        </div>

        <div className="field">
          <label htmlFor="appliedDate">Applied on</label>
          <input type="date" {...fieldProps('appliedDate')} />
          <FieldError errors={errors} name="appliedDate" />
        </div>

        <div className="field">
          <label htmlFor="jobUrl">Job posting URL</label>
          <input type="url" inputMode="url" placeholder="https://…" {...fieldProps('jobUrl')} />
          <FieldError errors={errors} name="jobUrl" />
        </div>

        <div className="field field-wide">
          <label htmlFor="notes">Notes</label>
          <textarea maxLength={NOTES_MAX} {...fieldProps('notes')} />
          <p className="muted small field-hint">{values.notes.length} / {NOTES_MAX}</p>
          <FieldError errors={errors} name="notes" />
        </div>
      </div>

      <div className="form-actions">
        <Link to="/applications" className="button">Cancel</Link>
        <button type="submit" className="button button-primary" disabled={saving}>
          {saving ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
