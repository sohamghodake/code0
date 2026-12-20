import { Link } from 'react-router-dom';
import { STATUSES } from '../api/statuses.js';

// One card for the total, then one per status. Each status card links to the
// list filtered by that status.
export default function StatsCards({ stats }) {
  return (
    <ul className="stats-grid">
      <li className="stat-card stat-total">
        <Link to="/applications">
          <span className="stat-number">{stats.total}</span>
          <span className="stat-label">Total</span>
        </Link>
      </li>
      {STATUSES.map((status) => (
        <li key={status} className={`stat-card stat-${status.toLowerCase()}`}>
          <Link to={`/applications?status=${status}`}>
            <span className="stat-number">{stats.byStatus[status] ?? 0}</span>
            <span className="stat-label">{status}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
