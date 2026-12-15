import { useEffect, useRef } from 'react'
import { AlertTriangle, LoaderCircle, X } from 'lucide-react'

function ConfirmDialog({
  open,
  title,
  subject,
  description,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  isPending = false,
  errorMessage = '',
  onConfirm,
  onCancel,
}) {
  const cancelRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const previousFocus = document.activeElement
    cancelRef.current?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !isPending) {
        onCancel()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      if (previousFocus && typeof previousFocus.focus === 'function') {
        previousFocus.focus()
      }
    }
  }, [open, isPending, onCancel])

  if (!open) return null

  return (
    <div
      className="dialog-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isPending) {
          onCancel()
        }
      }}
    >
      <div
        aria-describedby="confirm-dialog-description"
        aria-labelledby="confirm-dialog-title"
        aria-modal="true"
        className="dialog-panel"
        role="dialog"
      >
        <div className="dialog-header">
          <div className="dialog-icon-wrap" aria-hidden="true">
            <AlertTriangle size={18} />
          </div>
          <button
            aria-label="Close dialog"
            className="dialog-close-btn"
            disabled={isPending}
            onClick={onCancel}
            type="button"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <h3 className="dialog-title" id="confirm-dialog-title">{title}</h3>
        {subject && (
          <div className="dialog-subject">
            <code>{subject}</code>
          </div>
        )}
        <p className="dialog-description" id="confirm-dialog-description">{description}</p>

        {errorMessage && (
          <div className="dialog-error" role="alert">
            {errorMessage}
          </div>
        )}

        <div className="dialog-actions">
          <button
            className="btn btn--ghost"
            disabled={isPending}
            onClick={onCancel}
            ref={cancelRef}
            type="button"
          >
            {cancelLabel}
          </button>
          <button
            className="btn btn--danger"
            disabled={isPending}
            onClick={onConfirm}
            type="button"
          >
            {isPending ? (
              <>
                <LoaderCircle className="spin" size={15} aria-hidden="true" />
                <span>Deleting…</span>
              </>
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ConfirmDialog
