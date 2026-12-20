import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getStats } from '../api/applications.js';
import StatsCards from '../components/StatsCards.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import DateText from '../components/DateText.jsx';
import DeadlineBadge from '../components/DeadlineBadge.jsx';
import Loading from '../components/Loading.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError('');
    getStats()
      .then((data) => {
        if (!ignore) setStats(data);
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  return (
    <section>
      <div className="page-header">
        <h1>Dashboard</h1>
        <Link to="/applications" className="button">View all applications</Link>
      </div>

      {loading && <Loading label="Loading your stats…" />}

      {!loading && error && (
        <ErrorMessage
          title="Could not load the dashboard"
          message={error}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      )}

      {!loading && !error && stats && stats.total === 0 && (
        <EmptyState title="Nothing tracked yet" message="Add an application to see your stats and deadlines here.">
          <Link to="/applications/new" className="button button-primary">Add application</Link>
        </EmptyState>
      )}

      {!loading && !error && stats && stats.total > 0 && (
        <>
          <h2 className="visually-hidden">Applications by status</h2>
          <StatsCards stats={stats} />

          <h2>Deadlines in the next 7 days</h2>
          {stats.upcomingDeadlines.count === 0 ? (
            <p className="muted">Nothing due in the next 7 days.</p>
          ) : (
            <ul className="deadline-list">
              {stats.upcomingDeadlines.items.map((a) => (
                <li key={a._id} className="deadline-item">
                  <div>
                    <Link to={`/applications/${a._id}/edit`} className="deadline-company">{a.company}</Link>
                    <span className="muted"> · {a.role}</span>
                  </div>
                  <div className="deadline-meta">
                    <StatusBadge status={a.status} />
                    <DateText value={a.deadline} />
                    <DeadlineBadge deadline={a.deadline} status={a.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
