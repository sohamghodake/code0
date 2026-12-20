import { useNavigate } from 'react-router-dom';
import { createApplication } from '../api/applications.js';
import ApplicationForm from '../components/ApplicationForm.jsx';

export default function NewApplicationPage() {
  const navigate = useNavigate();

  async function handleSubmit(data) {
    await createApplication(data); // throws on error; the form shows it
    navigate('/applications');
  }

  return (
    <section>
      <div className="page-header">
        <h1>Add application</h1>
      </div>
      <ApplicationForm mode="create" onSubmit={handleSubmit} submitLabel="Add application" />
    </section>
  );
}
