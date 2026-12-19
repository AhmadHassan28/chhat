import { useMemo } from 'react'
import { makeProjection } from '../lib/national.js'

// Inline SVG map of Pakistan with one dot per city, coloured by today's
// dhulai score. The outline is hand-simplified from lon/lat points (about
// 60 vertices) — good for "where is it sunny", not an authoritative border.

// [lon, lat], clockwise from the Iran border on the Makran coast.
export const OUTLINE = [
  [61.6, 25.2], [61.8, 25.7], [62.4, 26.4], [63.3, 27.0], [62.8, 27.2], [62.8, 28.2], [61.6, 28.6], [61.4, 29.3],
  [60.9, 29.85], [62.5, 29.4], [64.0, 29.5], [66.3, 29.9], [66.4, 30.9], [67.0, 31.2], [67.7, 31.5], [68.1, 31.8],
  [68.8, 31.6], [69.3, 31.9], [69.5, 33.0], [70.0, 33.3], [69.9, 33.6], [70.3, 33.9], [71.1, 34.05], [71.1, 34.4],
  [71.5, 34.9], [71.6, 35.5], [71.2, 36.0], [71.6, 36.4], [72.5, 36.75], [73.7, 36.9], [74.4, 37.0], [74.9, 37.1],
  [75.4, 36.9], [75.9, 36.6], [76.2, 36.0], [77.0, 35.9], [77.8, 35.5], [77.0, 35.6], [76.8, 35.1], [76.3, 34.7],
  [75.6, 34.5], [74.9, 34.7], [74.4, 34.6], [73.95, 34.35], [74.1, 34.0], [73.95, 33.7], [74.0, 33.25], [74.3, 32.95],
  [74.75, 32.5], [74.55, 31.9], [74.6, 31.1], [74.0, 30.9], [73.95, 30.2], [73.4, 29.9], [72.95, 29.0], [72.4, 28.8],
  [71.9, 27.95], [70.8, 27.9], [70.4, 27.8], [69.5, 27.1], [70.1, 26.5], [70.2, 25.9], [70.6, 25.4], [71.0, 24.7],
  [71.1, 24.4], [70.6, 24.4], [69.6, 24.2], [68.8, 24.3], [68.2, 23.7], [67.5, 24.0], [66.98, 24.8], [66.6, 25.42],
  [65.5, 25.4], [64.64, 25.21], [63.47, 25.26], [62.33, 25.12], [61.75, 25.05],
]

const BAND_HEX = { high: '#12A05E', mid: '#F07D1A', low: '#E2412B', none: '#A3AAC0' }
// Cities whose names are always written on the map, with label placement.
const LABELS = {
  Karachi: [8, 4, 'start'],
  Lahore: [8, 4, 'start'],
  Islamabad: [9, 12, 'start'],
  Quetta: [-8, 4, 'end'],
  Peshawar: [-8, 6, 'end'],
  Multan: [-8, 4, 'end'],
  Sukkur: [8, 4, 'start'],
  Hyderabad: [8, 4, 'start'],
  Muzaffarabad: [6, -8, 'start'],
}
// Islamabad and Rawalpindi sit 8 km apart: nudge them so both dots show.
const NUDGE = { Islamabad: [-3, -3], Rawalpindi: [3, 4] }

const W = 340

export default function PakistanMap({ scores, selected, onSelect, label, compact = false }) {
  const { project, height } = useMemo(() => makeProjection(OUTLINE, W), [])
  const path = useMemo(() => 'M' + OUTLINE.map((p) => project(p).join(' ')).join('L') + 'Z', [project])

  return (
    <svg viewBox={`0 0 ${W} ${height}`} className="block h-auto w-full" role="img" aria-label={label}>
      <defs>
        <linearGradient id="pkLand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E4E8FF" />
          <stop offset="100%" stopColor="#FFF4E2" />
        </linearGradient>
      </defs>
      <path d={path} fill="url(#pkLand)" stroke="#1D2FD0" strokeOpacity="0.35" strokeWidth="1.5" strokeLinejoin="round" />
      {scores.map((c, i) => {
        const [x0, y0] = project([c.city.lon, c.city.lat])
        const [nx, ny] = NUDGE[c.city.name] ?? [0, 0]
        const x = x0 + nx
        const y = y0 + ny
        const isSel = selected === c.city.name
        const lab = compact ? null : (LABELS[c.city.name] ?? (isSel ? [8, 4, 'start'] : null))
        return (
          <g
            key={c.city.name}
            role={onSelect ? 'button' : undefined}
            tabIndex={onSelect ? 0 : undefined}
            aria-label={onSelect ? `${c.city.name} ${c.score}/10` : undefined}
            onClick={onSelect ? () => onSelect(c.city.name) : undefined}
            onKeyDown={onSelect ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect(c.city.name)) : undefined}
            className={onSelect ? 'cursor-pointer outline-none' : undefined}
          >
            {onSelect && <circle cx={x} cy={y} r="14" fill="transparent" />}
            {isSel && <circle cx={x} cy={y} r="11" fill="none" stroke="#141938" strokeWidth="2" />}
            <circle
              className={compact ? undefined : 'dot-pop'}
              style={compact ? undefined : { animationDelay: `${120 + i * 35}ms` }}
              cx={x}
              cy={y}
              r={isSel ? 7.5 : 6}
              fill={BAND_HEX[c.band]}
              stroke="#FFFBF3"
              strokeWidth="2"
            />
            {lab && (
              <text
                x={x + lab[0]}
                y={y + lab[1]}
                textAnchor={lab[2]}
                fontSize={compact ? 10 : 11}
                fontWeight="800"
                fill="#141938"
                paintOrder="stroke"
                stroke="#FFFBF3"
                strokeWidth="3"
                strokeLinejoin="round"
              >
                {c.city.name}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
