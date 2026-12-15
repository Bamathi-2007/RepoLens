import { Link, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import RepositoryPage from './pages/RepositoryPage.jsx'
import './App.css'

function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<DashboardPage />} />
        <Route path="repos/:id" element={<RepositoryPage />} />
        <Route
          path="*"
          element={
            <section className="not-found-panel">
              <span className="hero-eyebrow">404 / Not Found</span>
              <h1>This page is not on file.</h1>
              <p>The requested workspace route does not exist or has moved.</p>
              <Link className="btn btn--primary" to="/">
                Return to Workspace
              </Link>
            </section>
          }
        />
      </Route>
    </Routes>
  )
}

export default App
