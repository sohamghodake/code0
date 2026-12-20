import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { deleteApplication, listApplications } from '../api/applications.js';
import { STATUSES } from '../api/statuses.js';
import ApplicationCard from '../components/ApplicationCard.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Loading from '../components/Loading.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

export default function ApplicationsPage() {
  // Search, filter and sort live in the URL (?search=&status=&sort=),
  // so a filtered view can be bookmarked or linked from the dashboard.
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') || '';
  const status = searchParams.get('status') || '';
  const sort = searchParams.get('sort') || '';

  const [searchInput, setSearchInput] = useState(search);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // One live region for the whole page, so screen readers hear about status
  // changes and deletes even when the card itself changes or disappears.
  const [announcement, setAnnouncement] = useState('');
  const headingRef = useRef(null);

  // Keep the search box in step with the URL, e.g. after clicking
  // "Applications" in the menu or using the browser's back button.
  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  function updateParam(key, value) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true }
    );
  }

  // Wait until the student stops typing for 300 ms before searching.
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput.trim() !== search) updateParam('search', searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  // Load the list whenever the search, filter or sort changes.
  useEffect(() => {
    let ignore = false; // drop answers to requests that are no longer current
    setLoading(true);
    setError('');
    listApplications({ search, status, sort })
      .then((data) => {
        if (!ignore) setApplications(data);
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
  }, [search, status, sort, reloadKey]);

  function handleChanged(updated) {
    setApplications((list) =>
      list
        .map((a) => (a._id === updated._id ? updated : a))
        // With a status filter on, a card that moved to another status no longer belongs here.
        .filter((a) => !status || a.status === status)
    );
    const leftView = status && updated.status !== status;
    setAnnouncement(
      `${updated.company} moved to ${updated.status}` +
        (leftView ? `. It is no longer shown under ${status}.` : '.')
    );
  }

  function openDelete(application) {
    setDeleteError('');
    setToDelete(application);
  }

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteApplication(toDelete._id);
      setApplications((list) => list.filter((a) => a._id !== toDelete._id));
      setAnnouncement(`${toDelete.company} deleted.`);
      setToDelete(null);
      // The Delete button that opened the dialog is gone, so move focus
      // somewhere sensible instead of letting it fall to the page body.
      headingRef.current?.focus();
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setDeleting(false);
    }
  }

  const filtersActive = Boolean(search || status);

  return (
    <section>
      <div className="page-header">
        <h1 ref={headingRef} tabIndex={-1}>Applications</h1>
      </div>

      <p className="visually-hidden" role="status">{announcement}</p>

      <form className="filters" role="search" onSubmit={(e) => e.preventDefault()}>
        <div className="field">
          <label htmlFor="search">Search</label>
          <input
            id="search"
            type="search"
            placeholder="Company or role"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="status-filter">Status</label>
          <select id="status-filter" value={status} onChange={(e) => updateParam('status', e.target.value)}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="sort">Sort</label>
          <select id="sort" value={sort} onChange={(e) => updateParam('sort', e.target.value)}>
            <option value="">Newest first</option>
            <option value="deadline">Deadline: soonest first</option>
            <option value="-deadline">Deadline: latest first</option>
          </select>
        </div>
      </form>

      {loading && <Loading label="Loading applications…" />}

      {!loading && error && (
        <ErrorMessage
          title="Could not load applications"
          message={error}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      )}

      {!loading && !error && applications.length === 0 && (
        filtersActive ? (
          <EmptyState title="No matches" message="No applications match your search or filter.">
            <button
              type="button"
              className="button"
              onClick={() => {
                setSearchInput('');
                setSearchParams({}, { replace: true });
              }}
            >
              Clear search and filter
            </button>
          </EmptyState>
        ) : (
          <EmptyState title="No applications yet" message="Add the first internship you are interested in.">
            <Link to="/applications/new" className="button button-primary">Add application</Link>
          </EmptyState>
        )
      )}

      {!loading && !error && applications.length > 0 && (
        <div className="card-list">
          {applications.map((application) => (
            <ApplicationCard
              key={application._id}
              application={application}
              onChanged={handleChanged}
              onDeleteRequest={openDelete}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete application?"
        message={toDelete ? `This permanently deletes ${toDelete.company} – ${toDelete.role}.` : ''}
        confirmLabel="Delete"
        busy={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}
