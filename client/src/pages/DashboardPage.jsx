import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  GitFork,
  Link2,
  LoaderCircle,
  Sparkles,
} from 'lucide-react'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import FeedbackMessage from '../components/FeedbackMessage.jsx'
import RepoCard from '../components/RepoCard.jsx'
import { deleteRepo, getApiErrorMessage, importRepo, listRepos } from '../services/api.js'

function validateGithubUrl(value) {
  let url
  try {
    url = new URL(value)
  } catch {
    return 'Enter a valid GitHub repository URL.'
  }

  if (
    url.protocol !== 'https:' ||
    url.hostname.toLowerCase() !== 'github.com' ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    return 'Use a public https://github.com/owner/repository URL.'
  }

  const parts = url.pathname.split('/').filter(Boolean)
  if (parts.length !== 2) {
    return 'The URL must contain one owner and one repository.'
  }

  const [owner, rawRepository] = parts
  const repository = rawRepository.endsWith('.git')
    ? rawRepository.slice(0, -4)
    : rawRepository

  if (
    !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(owner) ||
    !/^[A-Za-z0-9_.-]{1,100}$/.test(repository) ||
    repository === '.' ||
    repository === '..' ||
    repository.includes('..')
  ) {
    return 'The owner or repository name is not valid.'
  }

  return ''
}

function HeroArchitectureVisual() {
  return (
    <div className="hero-architecture-visual" aria-hidden="true">
      <div className="arch-node">
        <span className="arch-dot arch-dot--violet" />
        <span className="arch-label">Structure</span>
      </div>
      <span className="arch-connector" />
      <div className="arch-node">
        <span className="arch-dot arch-dot--cyan" />
        <span className="arch-label">Languages</span>
      </div>
      <span className="arch-connector" />
      <div className="arch-node">
        <span className="arch-dot arch-dot--violet" />
        <span className="arch-label">Dependencies</span>
      </div>
      <span className="arch-connector" />
      <div className="arch-node">
        <span className="arch-dot arch-dot--cyan" />
        <span className="arch-label">Knowledge Log</span>
      </div>
    </div>
  )
}

function DashboardPage() {
  const [githubUrl, setGithubUrl] = useState('')
  const [urlError, setUrlError] = useState('')
  const [isImporting, setIsImporting] = useState(false)
  const [importFeedback, setImportFeedback] = useState(null)

  const [repositories, setRepositories] = useState([])
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 })
  const [page, setPage] = useState(1)
  const [refreshKey, setRefreshKey] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [listError, setListError] = useState('')

  const [repoToDelete, setRepoToDelete] = useState(null)
  const [deletingRepoId, setDeletingRepoId] = useState('')
  const [deleteDialogError, setDeleteDialogError] = useState('')
  const [deleteFeedback, setDeleteFeedback] = useState(null)

  const urlInputRef = useRef(null)

  useEffect(() => {
    let active = true
    setIsLoading(true)
    setListError('')

    listRepos({ page, limit: 20 })
      .then((response) => {
        if (!active) return
        setRepositories(response.data)
        setPagination(response.pagination)
      })
      .catch((error) => {
        if (active) setListError(getApiErrorMessage(error))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [page, refreshKey])

  async function handleImport(event) {
    event.preventDefault()
    const trimmedUrl = githubUrl.trim()
    const validationMessage = validateGithubUrl(trimmedUrl)
    setUrlError(validationMessage)
    setImportFeedback(null)
    if (validationMessage || isImporting) return

    setIsImporting(true)
    try {
      const response = await importRepo(trimmedUrl)
      setGithubUrl('')
      setUrlError('')
      setImportFeedback({
        variant: 'success',
        message: response.message || 'Repository imported and analyzed.',
      })
      if (page === 1) setRefreshKey((current) => current + 1)
      else setPage(1)
    } catch (error) {
      setImportFeedback({ variant: 'error', message: getApiErrorMessage(error) })
    } finally {
      setIsImporting(false)
    }
  }

  function openDeleteDialog(repo) {
    if (deletingRepoId) return
    setDeleteDialogError('')
    setRepoToDelete(repo)
  }

  function closeDeleteDialog() {
    if (deletingRepoId) return
    setRepoToDelete(null)
    setDeleteDialogError('')
  }

  async function handleConfirmDeleteRepo() {
    if (!repoToDelete || deletingRepoId) return
    const targetRepo = repoToDelete
    const repoName = targetRepo.fullName || targetRepo.name

    setDeletingRepoId(targetRepo._id)
    setDeleteDialogError('')
    setDeleteFeedback(null)

    try {
      const response = await deleteRepo(targetRepo._id)
      setRepoToDelete(null)
      setDeleteFeedback({
        variant: 'success',
        message: response.message || `${repoName} and its RepoLens notes were deleted.`,
      })
      if (page > 1 && repositories.length === 1) {
        setPage((current) => Math.max(1, current - 1))
      } else {
        setRefreshKey((current) => current + 1)
      }
    } catch (error) {
      setDeleteDialogError(getApiErrorMessage(error))
    } finally {
      setDeletingRepoId('')
    }
  }

  function focusAnalyzerInput() {
    urlInputRef.current?.focus()
    urlInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  const pageCount = Math.max(1, pagination.pages || 0)

  return (
    <div className="dashboard-page">
      <section className="dashboard-hero" aria-label="Introduction and Repository Analyzer">
        <div className="hero-content">
          <span className="hero-eyebrow">
            <Sparkles size={13} aria-hidden="true" />
            <span>Developer Codebase Intelligence</span>
          </span>
          <h1 className="hero-headline">Understand every layer of your codebase.</h1>
          <p className="hero-description">
            Explore repository structures, uncover dependencies, inspect code patterns,
            and preserve important engineering discoveries in one organized workspace.
          </p>
          <HeroArchitectureVisual />
        </div>

        <form className="analyzer-panel" onSubmit={handleImport} noValidate>
          <div className="analyzer-panel-header">
            <span className="analyzer-icon-badge" aria-hidden="true">
              <GitFork size={18} />
            </span>
            <div>
              <h2 className="analyzer-title">Repository Analyzer</h2>
              <p className="analyzer-subtitle">
                Import a public GitHub repository to explore its structure and analysis.
              </p>
            </div>
          </div>

          <div className="analyzer-field-group">
            <label className="field-label" htmlFor="github-url">
              Public GitHub URL
            </label>
            <div className="analyzer-input-wrap">
              <Link2 className="input-prefix-icon" size={16} aria-hidden="true" />
              <input
                aria-describedby={urlError ? 'github-url-error' : 'github-url-hint'}
                aria-invalid={Boolean(urlError)}
                autoComplete="url"
                className="glass-input glass-input--with-icon"
                id="github-url"
                name="githubUrl"
                onChange={(event) => {
                  setGithubUrl(event.target.value)
                  if (urlError) setUrlError('')
                }}
                placeholder="https://github.com/owner/repository"
                ref={urlInputRef}
                type="url"
                value={githubUrl}
              />
            </div>

            {urlError ? (
              <p className="field-error" id="github-url-error" role="alert">
                {urlError}
              </p>
            ) : (
              <p className="field-hint" id="github-url-hint">
                Supports public GitHub repositories. Analysis runs a bounded static inspection.
              </p>
            )}
          </div>

          <button
            className="btn btn--primary analyzer-submit-btn"
            disabled={isImporting || !githubUrl.trim()}
            type="submit"
          >
            {isImporting ? (
              <>
                <LoaderCircle className="spin" size={16} aria-hidden="true" />
                <span>Analyzing Repository…</span>
              </>
            ) : (
              <span>Analyze Repository</span>
            )}
          </button>

          {isImporting && (
            <div className="analyzer-feedback">
              <FeedbackMessage variant="loading">
                Fetching repository metadata, file tree, and dependency manifests.
              </FeedbackMessage>
            </div>
          )}

          {importFeedback && (
            <div className="analyzer-feedback">
              <FeedbackMessage variant={importFeedback.variant}>
                {importFeedback.message}
              </FeedbackMessage>
            </div>
          )}
        </form>
      </section>

      <div className="section-divider" aria-hidden="true" />

      <section className="workspace-section" aria-labelledby="repository-list-heading">
        <div className="workspace-section-header">
          <div>
            <h2 className="section-title" id="repository-list-heading">
              Your Repository Workspace
            </h2>
            <p className="section-subtitle">
              All your analyzed repositories, organized in one place.
            </p>
          </div>
          {!isLoading && !listError && (
            <span className="count-pill">
              {pagination.total} {pagination.total === 1 ? 'repository' : 'repositories'}
            </span>
          )}
        </div>

        {deleteFeedback && (
          <div className="workspace-feedback">
            <FeedbackMessage variant={deleteFeedback.variant}>
              {deleteFeedback.message}
            </FeedbackMessage>
          </div>
        )}

        {isLoading && (
          <FeedbackMessage variant="loading">
            Loading your repository workspace…
          </FeedbackMessage>
        )}

        {!isLoading && listError && (
          <div className="workspace-error-state">
            <FeedbackMessage variant="error">{listError}</FeedbackMessage>
            <button
              className="btn btn--ghost"
              onClick={() => setRefreshKey((current) => current + 1)}
              type="button"
            >
              Try again
            </button>
          </div>
        )}

        {!isLoading && !listError && repositories.length === 0 && (
          <div className="workspace-empty-state">
            <div className="empty-state-icon" aria-hidden="true">
              <GitFork size={24} />
            </div>
            <h3>Your workspace is waiting.</h3>
            <p>
              Import your first GitHub repository to begin exploring its structure and
              preserving your discoveries.
            </p>
            <button
              className="btn btn--primary"
              onClick={focusAnalyzerInput}
              type="button"
            >
              Analyze a Repository
            </button>
          </div>
        )}

        {!isLoading && !listError && repositories.length > 0 && (
          <>
            <div className="repo-grid">
              {repositories.map((repo) => (
                <RepoCard
                  deletePending={Boolean(deletingRepoId)}
                  isDeleting={deletingRepoId === repo._id}
                  key={repo._id}
                  onRequestDelete={openDeleteDialog}
                  repo={repo}
                />
              ))}
            </div>

            {pagination.pages > 1 && (
              <div className="pagination-bar">
                <span className="pagination-meta">
                  Page {pagination.page} of {pageCount}
                </span>
                <div className="pagination-controls">
                  <button
                    aria-label="Previous page"
                    className="btn btn--ghost btn--sm"
                    disabled={pagination.page <= 1}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                    type="button"
                  >
                    <ArrowLeft size={14} aria-hidden="true" />
                    <span>Previous</span>
                  </button>
                  <button
                    aria-label="Next page"
                    className="btn btn--ghost btn--sm"
                    disabled={pagination.page >= pagination.pages}
                    onClick={() => setPage((current) => Math.min(pagination.pages, current + 1))}
                    type="button"
                  >
                    <span>Next</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      <ConfirmDialog
        confirmLabel="Delete Repository"
        description="This permanently removes the repository analysis and all associated Knowledge Log notes from RepoLens. The public GitHub repository itself is not modified."
        errorMessage={deleteDialogError}
        isPending={Boolean(deletingRepoId)}
        onCancel={closeDeleteDialog}
        onConfirm={handleConfirmDeleteRepo}
        open={Boolean(repoToDelete)}
        subject={repoToDelete ? repoToDelete.fullName || repoToDelete.name : ''}
        title="Delete repository from workspace?"
      />
    </div>
  )
}

export default DashboardPage
