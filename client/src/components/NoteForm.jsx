import { useState } from 'react'
import { Bug, Compass, Lightbulb, LoaderCircle, Plus } from 'lucide-react'

const NOTE_TYPES = [
  { value: 'Finding', icon: Compass },
  { value: 'Decision', icon: Lightbulb },
  { value: 'Bug', icon: Bug },
]

function NoteForm({ isSubmitting, onSubmit }) {
  const [type, setType] = useState('Finding')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [validationError, setValidationError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    const cleanTitle = title.trim()
    const cleanContent = content.trim()

    if (!NOTE_TYPES.some((item) => item.value === type)) {
      setValidationError('Choose Finding, Decision, or Bug.')
      return
    }
    if (!cleanTitle || cleanTitle.length > 160) {
      setValidationError('A title between 1 and 160 characters is required.')
      return
    }
    if (!cleanContent || cleanContent.length > 10000) {
      setValidationError('Note content must be between 1 and 10,000 characters.')
      return
    }

    setValidationError('')
    const created = await onSubmit({ type, title: cleanTitle, content: cleanContent })
    if (created) {
      setTitle('')
      setContent('')
      setType('Finding')
    }
  }

  return (
    <form className="note-form" onSubmit={handleSubmit} noValidate>
      <div className="note-field">
        <span className="field-label">Category</span>
        <div className="note-type-selector" role="radiogroup" aria-label="Note type">
          {NOTE_TYPES.map(({ value, icon: Icon }) => {
            const active = type === value
            return (
              <button
                aria-checked={active}
                className={`note-type-pill note-type-pill--${value.toLowerCase()}${active ? ' is-selected' : ''}`}
                disabled={isSubmitting}
                key={value}
                onClick={() => setType(value)}
                role="radio"
                type="button"
              >
                <Icon size={14} aria-hidden="true" />
                <span>{value}</span>
              </button>
            )
          })}
        </div>
      </div>

      <label className="note-field">
        <span className="field-label-row">
          <span className="field-label">Title</span>
          <small className="char-counter">{title.trim().length}/160</small>
        </span>
        <input
          className="glass-input"
          disabled={isSubmitting}
          maxLength={160}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Summarize the finding, decision, or bug"
          value={title}
        />
      </label>

      <label className="note-field">
        <span className="field-label-row">
          <span className="field-label">Details</span>
          <small className="char-counter">{content.length}/10000</small>
        </span>
        <textarea
          className="glass-input glass-textarea"
          disabled={isSubmitting}
          maxLength={10000}
          onChange={(event) => setContent(event.target.value)}
          placeholder="Record evidence, architectural reasoning, or investigation context..."
          rows={4}
          value={content}
        />
      </label>

      {validationError && (
        <p className="field-error" role="alert">
          {validationError}
        </p>
      )}

      <button className="btn btn--primary note-submit-btn" disabled={isSubmitting} type="submit">
        {isSubmitting ? (
          <>
            <LoaderCircle className="spin" size={15} aria-hidden="true" />
            <span>Saving note…</span>
          </>
        ) : (
          <>
            <Plus size={15} aria-hidden="true" />
            <span>Save to Knowledge Log</span>
          </>
        )}
      </button>
    </form>
  )
}

export default NoteForm
