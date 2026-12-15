import { Link, Outlet, useLocation } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

function LogoBrand() {
  return (
    <span className="brand-lockup">
      <img alt="" className="brand-logo" height="36" src="/repolens-logo.svg" width="36" />
      <span className="brand-text">
        <span className="brand-name">RepoLens</span>
        <span className="brand-subtitle">Understand any codebase. Keep every discovery.</span>
      </span>
    </span>
  )
}

function AppShell() {
  const location = useLocation()
  const isReportPage = location.pathname.startsWith('/repos/')

  return (
    <div className="app-shell">
      <div className="ambient-backdrop" aria-hidden="true" />

      <header className="site-header">
        <div className="site-header-inner">
          <Link aria-label="RepoLens home" className="header-brand-link" to="/">
            <LogoBrand />
          </Link>

          <div className="header-actions">
            {isReportPage && (
              <Link className="header-back-pill" to="/">
                <ArrowLeft size={14} aria-hidden="true" />
                <span>Workspace</span>
              </Link>
            )}
            <span className="header-status-pill">
              <span className="status-dot" aria-hidden="true" />
              <span>Workspace Active</span>
            </span>
          </div>
        </div>
      </header>

      <main className="main-content">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <span className="footer-brand">RepoLens</span>
          <span className="footer-note">Understand any codebase. Keep every discovery.</span>
        </div>
      </footer>
    </div>
  )
}

export default AppShell
