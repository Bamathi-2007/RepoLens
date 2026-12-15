import { useMemo, useState } from 'react'

const CHART_PALETTE = [
  '#8b5cf6',
  '#22d3ee',
  '#34d399',
  '#fbbf24',
  '#60a5fa',
  '#f472b6',
  '#a78bfa',
  '#2dd4bf',
]

const DONUT_RADIUS = 56
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function LanguageChart({ languages }) {
  const [hoveredLanguage, setHoveredLanguage] = useState('')

  const items = useMemo(() => {
    const entries = Object.entries(languages || {})
      .filter(([, bytes]) => Number(bytes) > 0)
      .sort(([, first], [, second]) => Number(second) - Number(first))

    const totalBytes = entries.reduce((sum, [, bytes]) => sum + Number(bytes), 0)
    if (totalBytes === 0) return []

    return entries.reduce(
      (acc, [name, bytes], index) => {
        const numericBytes = Number(bytes)
        const percentage = (numericBytes / totalBytes) * 100
        const segmentLength = (percentage / 100) * DONUT_CIRCUMFERENCE
        const dashArray = `${Math.max(segmentLength - 2, 1)} ${DONUT_CIRCUMFERENCE}`
        const dashOffset = -acc.offset

        acc.list.push({
          name,
          bytes: numericBytes,
          percentage,
          color: CHART_PALETTE[index % CHART_PALETTE.length],
          dashArray,
          dashOffset,
        })
        acc.offset += segmentLength
        return acc
      },
      { list: [], offset: 0 },
    ).list
  }, [languages])

  if (items.length === 0) {
    return (
      <p className="muted-copy">
        No language statistics were returned for this repository.
      </p>
    )
  }

  const activeItem =
    items.find((item) => item.name === hoveredLanguage) || items[0]

  return (
    <div className="language-visualizer">
      <div className="language-donut-wrap">
        <svg
          aria-label="Language distribution donut chart"
          className="language-donut"
          role="img"
          viewBox="0 0 148 148"
        >
          <circle
            cx="74"
            cy="74"
            fill="none"
            r={DONUT_RADIUS}
            stroke="rgba(148, 163, 184, 0.1)"
            strokeWidth="16"
          />
          {items.map((item) => {
            const isActive = activeItem?.name === item.name

            return (
              <circle
                cx="74"
                cy="74"
                fill="none"
                key={item.name}
                onMouseEnter={() => setHoveredLanguage(item.name)}
                onMouseLeave={() => setHoveredLanguage('')}
                r={DONUT_RADIUS}
                stroke={item.color}
                strokeDasharray={item.dashArray}
                strokeDashoffset={item.dashOffset}
                strokeLinecap="butt"
                strokeWidth={isActive ? 19 : 16}
                style={{
                  transition: 'stroke-width 180ms ease, opacity 180ms ease',
                  opacity: hoveredLanguage && !isActive ? 0.5 : 1,
                  transform: 'rotate(-90deg)',
                  transformOrigin: '74px 74px',
                  cursor: 'pointer',
                }}
              />
            )
          })}
        </svg>

        <div className="donut-center-readout">
          <span className="donut-center-value">
            {activeItem ? `${activeItem.percentage.toFixed(1)}%` : '0%'}
          </span>
          <span className="donut-center-label" title={activeItem?.name}>
            {activeItem?.name}
          </span>
        </div>
      </div>

      <div className="language-bars">
        {items.map((item) => {
          const isActive = hoveredLanguage === item.name
          return (
            <div
              className={`language-bar-row${isActive ? ' is-active' : ''}`}
              key={item.name}
              onMouseEnter={() => setHoveredLanguage(item.name)}
              onMouseLeave={() => setHoveredLanguage('')}
            >
              <div className="language-bar-meta">
                <span className="language-bar-name">
                  <span
                    className="lang-dot"
                    style={{ backgroundColor: item.color }}
                    aria-hidden="true"
                  />
                  <span>{item.name}</span>
                </span>
                <span className="language-bar-numbers">
                  <span className="language-bytes-text">{formatBytes(item.bytes)}</span>
                  <span className="language-pct-text">{item.percentage.toFixed(1)}%</span>
                </span>
              </div>
              <div className="language-track" aria-hidden="true">
                <div
                  className="language-track-fill"
                  style={{
                    width: `${Math.max(item.percentage, 1.5)}%`,
                    backgroundColor: item.color,
                  }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default LanguageChart
