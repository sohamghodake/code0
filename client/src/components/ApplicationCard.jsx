import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge.jsx';
import StatusChanger from './StatusChanger.jsx';
import DateText from './DateText.jsx';
import DeadlineBadge from './DeadlineBadge.jsx';

// One application in the list.
export default function ApplicationCard({ application, onChanged, onDeleteRequest }) {
  const { _id, company, role, status, deadline, appliedDate, jobUrl, notes } = application;

  return (
    <article className="card">
      <div className="card-top">
        <div>
          <h2 className="card-title">{company}</h2>
          <p className="card-role">{role}</p>
        </div>
        <StatusBadge status={status} />
      </div>

      <dl className="card-dates">
        <div>
          <dt>Deadline</dt>
          <dd className="deadline-cell">
            <DateText value={deadline} />
            <DeadlineBadge deadline={deadline} status={status} />
          </dd>
        </div>
        <div>
          <dt>Applied</dt>
          <dd><DateText value={appliedDate} /></dd>
        </div>
      </dl>

      {notes && <p className="card-notes">{notes}</p>}

      {jobUrl && (
        <p className="small">
          <a href={jobUrl} target="_blank" rel="noopener noreferrer">
            Job posting<span className="visually-hidden"> for {company} (opens in a new tab)</span>
          </a>
        </p>
      )}

      <div className="card-actions">
        <StatusChanger application={application} onChanged={onChanged} />
        <div className="card-buttons">
          <Link to={`/applications/${_id}/edit`} className="button">
            Edit<span className="visually-hidden"> {company}</span>
          </Link>
          <button type="button" className="button" onClick={() => onDeleteRequest(application)}>
            Delete<span className="visually-hidden"> {company}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
