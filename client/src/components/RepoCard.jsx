import { ArrowUpRight, Calendar, FolderTree, GitBranch, LoaderCircle, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'

const LANGUAGE_DOT_COLORS = {
  JavaScript: '#f7df1e',
  TypeScript: '#3178c6',
  Python: '#3572a5',
  CSS: '#a78bfa',
  HTML: '#e34c26',
  Go: '#00add8',
  Rust: '#dea584',
  Java: '#b07219',
  Shell: '#34d399',
}

function formatDate(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(date)
}

function RepoCard({ repo, onRequestDelete, deletePending = false, isDeleting = false }) {
  const languages = Object.entries(repo.languages || {})
    .filter(([, bytes]) => Number(bytes) > 0)
    .sort(([, first], [, second]) => second - first)
    .slice(0, 3)
    .map(([language]) => language)

  const entryCount = Array.isArray(repo.fileTree) ? repo.fileTree.length : 0
  const displayName = repo.name || repo.fullName || 'Repository'
  const ownerName = repo.owner || 'GitHub'

  return (
    <article className="repo-card">
      <div className="repo-card-header">
        <div className="repo-card-identity">
          <span className="repo-owner-badge">{ownerName}</span>
          <h3 className="repo-card-title" title={repo.fullName || displayName}>
            {displayName}
          </h3>
        </div>
        <span className="repo-branch-pill" title={`Default branch: ${repo.defaultBranch || 'unknown'}`}>
          <GitBranch size={12} aria-hidden="true" />
          <span>{repo.defaultBranch || 'unknown'}</span>
        </span>
      </div>

      <p className="repo-card-description">
        {repo.description || 'No repository description was provided.'}
      </p>

      <div className="repo-card-languages" aria-label="Primary languages">
        {languages.length > 0 ? (
          languages.map((language) => (
            <span className="lang-pill" key={language}>
              <span
                className="lang-dot"
                style={{ backgroundColor: LANGUAGE_DOT_COLORS[language] || '#a78bfa' }}
                aria-hidden="true"
              />
              <span>{language}</span>
            </span>
          ))
        ) : (
          <span className="lang-pill lang-pill--muted">Language data unavailable</span>
        )}
      </div>

      <div className="repo-card-stats">
        <span className="repo-stat">
          <FolderTree size={13} aria-hidden="true" />
          <span>{entryCount.toLocaleString()} {entryCount === 1 ? 'entry' : 'entries'}</span>
        </span>
        <span className="repo-stat">
          <Calendar size={13} aria-hidden="true" />
          <span>{formatDate(repo.createdAt)}</span>
        </span>
      </div>

      <div className="repo-card-actions">
        <Link
          className="btn btn--primary btn--sm repo-open-btn"
          to={`/repos/${encodeURIComponent(repo._id)}`}
        >
          <span>Open Report</span>
          <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
        <button
          aria-label={`Delete ${repo.fullName || displayName} from RepoLens`}
          className="btn btn--ghost-danger btn--sm"
          disabled={deletePending}
          onClick={() => onRequestDelete(repo)}
          type="button"
        >
          {isDeleting ? (
            <LoaderCircle className="spin" size={14} aria-hidden="true" />
          ) : (
            <Trash2 size={14} aria-hidden="true" />
          )}
          <span>Delete</span>
        </button>
      </div>
    </article>
  )
}

export default RepoCard
