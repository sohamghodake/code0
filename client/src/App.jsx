import { NavLink, Route, Routes, Link } from 'react-router-dom';
import DashboardPage from './pages/DashboardPage.jsx';
import ApplicationsPage from './pages/ApplicationsPage.jsx';
import NewApplicationPage from './pages/NewApplicationPage.jsx';
import EditApplicationPage from './pages/EditApplicationPage.jsx';
import ThemeToggle from './components/ThemeToggle.jsx';

export default function App() {
  return (
    <>
      {/* Lets keyboard users jump past the navigation. Visible only when focused. */}
      <a href="#main" className="skip-link">Skip to main content</a>

      <header className="site-header">
        <Link to="/" className="brand">Internship Tracker</Link>
        <nav className="site-nav" aria-label="Main">
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/applications" end>Applications</NavLink>
          <NavLink to="/applications/new" className="button button-primary" aria-label="Add application">
            + Add
          </NavLink>
          <ThemeToggle />
        </nav>
      </header>

      <main id="main" className="container" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/applications" element={<ApplicationsPage />} />
          <Route path="/applications/new" element={<NewApplicationPage />} />
          <Route path="/applications/:id/edit" element={<EditApplicationPage />} />
          <Route
            path="*"
            element={
              <section>
                <h1>Page not found</h1>
                <p><Link to="/">Back to the dashboard</Link></p>
              </section>
            }
          />
        </Routes>
      </main>
    </>
  );
}
