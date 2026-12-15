import { AlertCircle, CheckCircle2, FolderOpen, LoaderCircle } from 'lucide-react'

const VARIANT_ICONS = {
  loading: LoaderCircle,
  error: AlertCircle,
  success: CheckCircle2,
  empty: FolderOpen,
}

function FeedbackMessage({ children, variant = 'empty', title }) {
  const Icon = VARIANT_ICONS[variant] || FolderOpen

  return (
    <div
      className={`feedback-banner feedback-banner--${variant}`}
      role={variant === 'error' ? 'alert' : 'status'}
    >
      <span className="feedback-icon" aria-hidden="true">
        <Icon className={variant === 'loading' ? 'spin' : undefined} size={17} />
      </span>
      <div className="feedback-content">
        {title && <strong className="feedback-title">{title}</strong>}
        <p className="feedback-copy">{children}</p>
      </div>
    </div>
  )
}

export default FeedbackMessage
