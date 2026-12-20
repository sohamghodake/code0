import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getApplication, updateApplication } from '../api/applications.js';
import ApplicationForm from '../components/ApplicationForm.jsx';

export default function EditApplicationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError('');
    getApplication(id)
      .then((data) => {
        if (!ignore) setApplication(data);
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

      {loading && <p>Loading application…</p>}

      {!loading && error && <p role="alert" className="field-error">{error}</p>}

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
