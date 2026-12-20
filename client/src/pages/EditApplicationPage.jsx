import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getApplication, updateApplication } from '../api/applications.js';
import ApplicationForm from '../components/ApplicationForm.jsx';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

export default function EditApplicationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null); // the ApiError, so we can check its status
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError(null);
    getApplication(id)
      .then((data) => {
        if (!ignore) setApplication(data);
      })
      .catch((err) => {
        if (!ignore) setError(err);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [id, reloadKey]);

  async function handleSubmit(data) {
    await updateApplication(id, data); // throws on error; the form shows it
    navigate('/applications');
  }

  return (
    <section>
      <div className="page-header">
        <h1>Edit application</h1>
      </div>

      {loading && <Loading label="Loading application…" />}

      {!loading && error && (
        // 400 (bad id) and 404 (deleted) won't fix themselves, so no retry for those.
        <ErrorMessage
          title={error.status === 404 ? 'Application not found' : 'Could not load the application'}
          message={error.message}
          onRetry={error.status === 404 || error.status === 400 ? undefined : () => setReloadKey((k) => k + 1)}
        >
          <Link to="/applications" className="button">Back to applications</Link>
        </ErrorMessage>
      )}

      {!loading && !error && application && (
        // key makes the form start fresh if a different application loads
        <ApplicationForm
          key={application._id}
          mode="edit"
          application={application}
          onSubmit={handleSubmit}
          submitLabel="Save changes"
        />
      )}
    </section>
  );
}
