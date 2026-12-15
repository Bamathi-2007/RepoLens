import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowLeft,
  BookOpen,
  Calendar,
  Code2,
  ExternalLink,
  Flag,
  FolderTree,
  GitBranch,
  Layers,
  MessageSquareWarning,
  Package,
  Trash2,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import FeedbackMessage from '../components/FeedbackMessage.jsx'
import FileTree from '../components/FileTree.jsx'
import LanguageChart from '../components/LanguageChart.jsx'
import NoteForm from '../components/NoteForm.jsx'
import {
  createNote,
  deleteNote,
  deleteRepo,
  getApiErrorMessage,
  getRepo,
  listNotes,
} from '../services/api.js'
import { downloadMarkdownReport } from '../utils/markdownExport.js'

function formatDate(value) {
  if (!value) return 'Not recorded'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Not recorded'
    : new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function formatDependencyGroupLabel(type) {
  switch (type) {
    case 'dependency':
      return 'Dependencies'
    case 'devDependency':
      return 'Dev Dependencies'
    case 'peerDependency':
      return 'Peer Dependencies'
    case 'optionalDependency':
      return 'Optional Dependencies'
    default:
      return type.replace(/([A-Z])/g, ' $1')
  }
}

function RepositoryPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [repo, setRepo] = useState(null)
  const [isRepoLoading, setIsRepoLoading] = useState(true)
  const [repoError, setRepoError] = useState('')

  const [notes, setNotes] = useState([])
  const [areNotesLoading, setAreNotesLoading] = useState(true)
  const [notesError, setNotesError] = useState('')
  const [notesRefreshKey, setNotesRefreshKey] = useState(0)

  const [isSavingNote, setIsSavingNote] = useState(false)
  const [noteFeedback, setNoteFeedback] = useState(null)

  const [noteToDelete, setNoteToDelete] = useState(null)
  const [deletingNoteId, setDeletingNoteId] = useState('')
  const [noteDeleteError, setNoteDeleteError] = useState('')

  const [showDeleteRepoDialog, setShowDeleteRepoDialog] = useState(false)
  const [isDeletingRepo, setIsDeletingRepo] = useState(false)
  const [repoDeleteError, setRepoDeleteError] = useState('')

  useEffect(() => {
    let active = true
    setRepo(null)
    setIsRepoLoading(true)
    setRepoError('')

    getRepo(id)
      .then((response) => {
        if (active) setRepo(response.data)
      })
      .catch((error) => {
        if (active) setRepoError(getApiErrorMessage(error))
      })
      .finally(() => {
        if (active) setIsRepoLoading(false)
      })

    return () => {
      active = false
    }
  }, [id])

  useEffect(() => {
    let active = true
    setAreNotesLoading(true)
    setNotesError('')

    listNotes(id)
      .then((response) => {
        if (active) setNotes(response.data)
      })
      .catch((error) => {
        if (active) setNotesError(getApiErrorMessage(error))
      })
      .finally(() => {
        if (active) setAreNotesLoading(false)
      })

    return () => {
      active = false
    }
  }, [id, notesRefreshKey])

  const dependencyTypes = useMemo(() => {
    const types = new Set((repo?.dependencies || []).map((dependency) => dependency.type))
    return [...types]
  }, [repo])

  const groupedImports = useMemo(() => {
    const unique = [...new Set(repo?.imports || [])].sort()
    const relative = unique.filter((specifier) => specifier.startsWith('.'))
    const external = unique.filter((specifier) => !specifier.startsWith('.'))
    return { unique, external, relative }
  }, [repo])

  async function handleCreateNote(note) {
    setIsSavingNote(true)
    setNoteFeedback(null)
    try {
      const response = await createNote(id, note)
      setNotes((current) => [response.data, ...current])
      setNoteFeedback({
        variant: 'success',
        message: response.message || 'Note added to the Knowledge Log.',
      })
      return true
    } catch (error) {
      setNoteFeedback({ variant: 'error', message: getApiErrorMessage(error) })
      return false
    } finally {
      setIsSavingNote(false)
    }
  }

  async function handleConfirmDeleteNote() {
    if (!noteToDelete || deletingNoteId) return
    const target = noteToDelete
    setDeletingNoteId(target._id)
    setNoteDeleteError('')
    setNoteFeedback(null)

    try {
      await deleteNote(target._id)
      setNotes((current) => current.filter((entry) => entry._id !== target._id))
      setNoteToDelete(null)
      setNoteFeedback({ variant: 'success', message: 'Note removed from Knowledge Log.' })
    } catch (error) {
      setNoteDeleteError(getApiErrorMessage(error))
    } finally {
      setDeletingNoteId('')
    }
  }

  async function handleConfirmDeleteRepo() {
    if (!repo || isDeletingRepo) return
    setIsDeletingRepo(true)
    setRepoDeleteError('')
    try {
      await deleteRepo(repo._id)
      navigate('/', { replace: true })
    } catch (error) {
      setRepoDeleteError(getApiErrorMessage(error))
      setIsDeletingRepo(false)
    }
  }

  if (isRepoLoading) {
    return (
      <FeedbackMessage variant="loading">
        Loading repository analysis and workspace intelligence…
      </FeedbackMessage>
    )
  }

  if (repoError || !repo) {
    return (
      <section className="report-error-shell">
        <Link className="btn btn--ghost btn--sm" to="/">
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Back to Workspace</span>
        </Link>
        <FeedbackMessage variant="error">
          {repoError || 'Repository not found.'}
        </FeedbackMessage>
      </section>
    )
  }

  const languagesCount = Object.entries(repo.languages || {}).filter(([, b]) => Number(b) > 0).length
  const fileTreeCount = repo.fileTree?.length || 0
  const dependencyCount = repo.dependencies?.length || 0
  const todoCount = repo.todoCount ?? 0
  const fixmeCount = repo.fixmeCount ?? 0
  const totalMarkers = todoCount + fixmeCount
  const limitations = repo.analysisLimits?.limitations || []

  return (
    <div className="report-page">
      {/* A. Report Header */}
      <header className="report-header">
        <div className="report-header-top">
          <div className="report-identity">
            <span className="report-owner-tag">
              {repo.owner} / {repo.name}
            </span>
            <div className="report-title-row">
              <h1 className="report-title">{repo.name || repo.fullName}</h1>
              <a
                className="report-github-link"
                href={repo.githubUrl}
                rel="noreferrer"
                target="_blank"
              >
                <span>View on GitHub</span>
                <ExternalLink size={13} aria-hidden="true" />
              </a>
            </div>
            <p className="report-description">
              {repo.description || 'No repository description was provided.'}
            </p>
          </div>

          <div className="report-header-actions">
            <Link className="btn btn--ghost btn--sm" to="/">
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Back to Workspace</span>
            </Link>
            <button
              className="btn btn--primary btn--sm"
              disabled={areNotesLoading || Boolean(notesError)}
              onClick={() => downloadMarkdownReport(repo, notes)}
              type="button"
            >
              <ArrowDownToLine size={14} aria-hidden="true" />
              <span>Export Markdown</span>
            </button>
            <button
              aria-label={`Delete ${repo.fullName || repo.name}`}
              className="btn btn--ghost-danger btn--sm"
              disabled={isDeletingRepo}
              onClick={() => {
                setRepoDeleteError('')
                setShowDeleteRepoDialog(true)
              }}
              type="button"
            >
              <Trash2 size={14} aria-hidden="true" />
              <span>Delete</span>
            </button>
          </div>
        </div>

        <div className="report-meta-strip">
          <span className="report-meta-item">
            <GitBranch size={14} aria-hidden="true" />
            <span>Branch:</span>
            <strong>{repo.defaultBranch || 'Unknown'}</strong>
          </span>
          <span className="report-meta-item">
            <Calendar size={14} aria-hidden="true" />
            <span>Analyzed:</span>
            <strong>{formatDate(repo.analyzedAt || repo.createdAt)}</strong>
          </span>
          <span className="report-meta-item">
            <Code2 size={14} aria-hidden="true" />
            <span>Source files inspected:</span>
            <strong>{repo.analysisLimits?.sourceFilesInspected ?? 0}</strong>
          </span>
        </div>
      </header>

      {/* B. Analytics Overview — Metric Cards */}
      <section className="metric-grid" aria-label="Repository analytics overview">
        <article className="metric-card">
          <div className="metric-card-top">
            <span className="metric-label">File &amp; Tree Entries</span>
            <span className="metric-icon metric-icon--violet" aria-hidden="true">
              <FolderTree size={17} />
            </span>
          </div>
          <strong className="metric-value">{fileTreeCount.toLocaleString()}</strong>
          <span className="metric-caption">Files and folders indexed</span>
        </article>

        <article className="metric-card">
          <div className="metric-card-top">
            <span className="metric-label">Programming Languages</span>
            <span className="metric-icon metric-icon--cyan" aria-hidden="true">
              <Code2 size={17} />
            </span>
          </div>
          <strong className="metric-value">{languagesCount.toLocaleString()}</strong>
          <span className="metric-caption">Detected via GitHub byte stats</span>
        </article>

        <article className="metric-card">
          <div className="metric-card-top">
            <span className="metric-label">Dependencies</span>
            <span className="metric-icon metric-icon--emerald" aria-hidden="true">
              <Package size={17} />
            </span>
          </div>
          <strong className="metric-value">{dependencyCount.toLocaleString()}</strong>
          <span className="metric-caption">Declared manifest packages</span>
        </article>

        <article className="metric-card">
          <div className="metric-card-top">
            <span className="metric-label">TODO / FIXME Markers</span>
            <span className="metric-icon metric-icon--amber" aria-hidden="true">
              <MessageSquareWarning size={17} />
            </span>
          </div>
          <strong className="metric-value">{totalMarkers.toLocaleString()}</strong>
          <span className="metric-caption">
            {todoCount} TODO · {fixmeCount} FIXME detected
          </span>
        </article>
      </section>

      {/* C–G. Primary Analytics Panels */}
      <div className="report-panels-grid">
        {/* C. Language Distribution Visualizer */}
        <section className="glass-panel panel-span-6" aria-labelledby="languages-heading">
          <div className="panel-header">
            <div className="panel-title-group">
              <span className="panel-icon" aria-hidden="true">
                <Code2 size={16} />
              </span>
              <div>
                <h2 className="panel-title" id="languages-heading">Language Distribution</h2>
                <p className="panel-subtitle">Codebase composition by byte volume</p>
              </div>
            </div>
            <span className="count-pill">{languagesCount}</span>
          </div>
          <LanguageChart languages={repo.languages} />
        </section>

        {/* D. Repository Structure Explorer */}
        <section className="glass-panel panel-span-6" aria-labelledby="tree-heading">
          <div className="panel-header">
            <div className="panel-title-group">
              <span className="panel-icon" aria-hidden="true">
                <FolderTree size={16} />
              </span>
              <div>
                <h2 className="panel-title" id="tree-heading">Repository Structure</h2>
                <p className="panel-subtitle">Interactive file and folder hierarchy</p>
              </div>
            </div>
            <span className="count-pill">{fileTreeCount.toLocaleString()}</span>
          </div>
          {repo.analysisLimits?.treeWasTruncated && (
            <p className="tree-warning">
              The repository tree was truncated at the analyzer&apos;s entry limit.
            </p>
          )}
          <FileTree entries={repo.fileTree || []} />
        </section>

        {/* E. Dependency Analysis */}
        <section className="glass-panel panel-span-6" aria-labelledby="dependencies-heading">
          <div className="panel-header">
            <div className="panel-title-group">
              <span className="panel-icon" aria-hidden="true">
                <Package size={16} />
              </span>
              <div>
                <h2 className="panel-title" id="dependencies-heading">Dependency Analysis</h2>
                <p className="panel-subtitle">Packages declared in repository manifests</p>
              </div>
            </div>
            <span className="count-pill">{dependencyCount}</span>
          </div>

          {dependencyCount === 0 ? (
            <p className="muted-copy">
              No package dependencies were found in the analyzed manifests.
            </p>
          ) : (
            <div className="dependency-groups">
              {dependencyTypes.map((type) => {
                const items = repo.dependencies.filter((d) => d.type === type)
                return (
                  <div className="dependency-group" key={type}>
                    <h3 className="dependency-group-title">
                      {formatDependencyGroupLabel(type)} ({items.length})
                    </h3>
                    <ul className="dependency-rows">
                      {items.map((dependency) => (
                        <li className="dependency-row" key={`${type}:${dependency.name}`}>
                          <code className="dependency-name" title={dependency.name}>
                            {dependency.name}
                          </code>
                          {dependency.version && (
                            <span className="dependency-version">{dependency.version}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        {/* F. Import Analysis */}
        <section className="glass-panel panel-span-6" aria-labelledby="imports-heading">
          <div className="panel-header">
            <div className="panel-title-group">
              <span className="panel-icon" aria-hidden="true">
                <Layers size={16} />
              </span>
              <div>
                <h2 className="panel-title" id="imports-heading">Import Analysis</h2>
                <p className="panel-subtitle">Static module references extracted from source files</p>
              </div>
            </div>
            <span className="count-pill">{groupedImports.unique.length}</span>
          </div>

          {groupedImports.unique.length === 0 ? (
            <p className="muted-copy">
              No static imports were extracted from the inspected source files.
            </p>
          ) : (
            <div className="import-groups">
              {groupedImports.external.length > 0 && (
                <div>
                  <h3 className="import-group-title">
                    Package &amp; Built-in Imports ({groupedImports.external.length})
                  </h3>
                  <ul className="import-chip-list">
                    {groupedImports.external.map((specifier) => (
                      <li className="import-chip" key={specifier} title={specifier}>
                        {specifier}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {groupedImports.relative.length > 0 && (
                <div>
                  <h3 className="import-group-title">
                    Relative Module Imports ({groupedImports.relative.length})
                  </h3>
                  <ul className="import-chip-list">
                    {groupedImports.relative.map((specifier) => (
                      <li className="import-chip" key={specifier} title={specifier}>
                        {specifier}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>

        {/* G. TODO / FIXME Analysis */}
        <section className="glass-panel panel-span-12" aria-labelledby="markers-heading">
          <div className="panel-header">
            <div className="panel-title-group">
              <span className="panel-icon" aria-hidden="true">
                <Flag size={16} />
              </span>
              <div>
                <h2 className="panel-title" id="markers-heading">TODO &amp; FIXME Findings</h2>
                <p className="panel-subtitle">
                  Pattern-detected comment markers across inspected source files
                </p>
              </div>
            </div>
            <span className="count-pill">{totalMarkers}</span>
          </div>

          <div className="markers-grid">
            <div className="marker-card marker-card--todo">
              <div className="marker-info">
                <span className="marker-badge marker-badge--todo">
                  <Flag size={12} aria-hidden="true" />
                  <span>TODO</span>
                </span>
                <span className="marker-desc">
                  Planned improvements or deferred implementation notes
                </span>
              </div>
              <strong className="marker-count">{todoCount}</strong>
            </div>

            <div className="marker-card marker-card--fixme">
              <div className="marker-info">
                <span className="marker-badge marker-badge--fixme">
                  <AlertTriangle size={12} aria-hidden="true" />
                  <span>FIXME</span>
                </span>
                <span className="marker-desc">
                  Flagged areas marked for review or follow-up (not confirmed bugs)
                </span>
              </div>
              <strong className="marker-count">{fixmeCount}</strong>
            </div>
          </div>

          <div className="inspection-note">
            <strong>Bounded static inspection:</strong>{' '}
            {repo.analysisLimits?.sourceFilesInspected ?? 0} JavaScript/TypeScript source files
            were scanned for comment markers and static import specifiers.
            {limitations.length > 0 && (
              <ul className="inspection-limits-list">
                {limitations.map((limitation) => (
                  <li key={limitation}>{limitation}</li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* H. Knowledge Log */}
      <section className="knowledge-section" aria-labelledby="knowledge-heading">
        <div className="knowledge-header">
          <div>
            <div className="panel-title-group">
              <span className="panel-icon" aria-hidden="true">
                <BookOpen size={16} />
              </span>
              <div>
                <h2 className="panel-title" id="knowledge-heading">Knowledge Log</h2>
                <p className="panel-subtitle">
                  Preserve findings, engineering decisions, and bug investigations for this repository
                </p>
              </div>
            </div>
          </div>
          <span className="count-pill">
            {notes.length} {notes.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        <div className="knowledge-layout">
          <div className="note-entry-panel">
            <h3>Add a note</h3>
            {noteFeedback && (
              <FeedbackMessage variant={noteFeedback.variant}>
                {noteFeedback.message}
              </FeedbackMessage>
            )}
            <NoteForm isSubmitting={isSavingNote} onSubmit={handleCreateNote} />
          </div>

          <div className="note-list-panel">
            <div className="note-list-heading">
              <h3>Recorded entries</h3>
              {notesError && (
                <button
                  className="btn btn--ghost btn--sm"
                  onClick={() => setNotesRefreshKey((current) => current + 1)}
                  type="button"
                >
                  Retry loading
                </button>
              )}
            </div>

            {areNotesLoading && (
              <FeedbackMessage variant="loading">Loading the Knowledge Log…</FeedbackMessage>
            )}
            {!areNotesLoading && notesError && (
              <FeedbackMessage variant="error">{notesError}</FeedbackMessage>
            )}
            {!areNotesLoading && !notesError && notes.length === 0 && (
              <FeedbackMessage variant="empty">
                No notes recorded yet. Add your first finding, decision, or bug investigation.
              </FeedbackMessage>
            )}

            {!areNotesLoading && !notesError && notes.length > 0 && (
              <div className="note-list">
                {notes.map((note) => (
                  <article className="note-card" key={note._id}>
                    <div className="note-card-topline">
                      <span className={`note-type-badge note-type-badge--${note.type.toLowerCase()}`}>
                        {note.type}
                      </span>
                      <time dateTime={note.createdAt}>{formatDate(note.createdAt)}</time>
                    </div>
                    <div className="note-card-title-row">
                      <h4>{note.title}</h4>
                      <button
                        aria-label={`Delete note: ${note.title}`}
                        className="delete-note-button"
                        disabled={Boolean(deletingNoteId)}
                        onClick={() => {
                          setNoteDeleteError('')
                          setNoteToDelete(note)
                        }}
                        type="button"
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                    <p>{note.content}</p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Confirm Dialog for Note Deletion */}
      <ConfirmDialog
        confirmLabel="Delete Note"
        description="This permanently removes the selected entry from this repository's Knowledge Log."
        errorMessage={noteDeleteError}
        isPending={Boolean(deletingNoteId)}
        onCancel={() => {
          if (!deletingNoteId) {
            setNoteToDelete(null)
            setNoteDeleteError('')
          }
        }}
        onConfirm={handleConfirmDeleteNote}
        open={Boolean(noteToDelete)}
        subject={noteToDelete ? `${noteToDelete.type}: ${noteToDelete.title}` : ''}
        title="Delete Knowledge Log entry?"
      />

      {/* Confirm Dialog for Repository Deletion */}
      <ConfirmDialog
        confirmLabel="Delete Repository"
        description="This permanently removes the repository analysis and all associated Knowledge Log notes from RepoLens. The public GitHub repository itself is not modified."
        errorMessage={repoDeleteError}
        isPending={isDeletingRepo}
        onCancel={() => {
          if (!isDeletingRepo) {
            setShowDeleteRepoDialog(false)
            setRepoDeleteError('')
          }
        }}
        onConfirm={handleConfirmDeleteRepo}
        open={showDeleteRepoDialog}
        subject={repo.fullName || repo.name}
        title="Delete repository from workspace?"
      />
    </div>
  )
}

export default RepositoryPage
