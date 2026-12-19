// "Dhoop-meter": the score as a sun with 10 rays; one ray lights up per
// point. On load the lit rays switch on one after another (the page's one
// orchestrated moment). `still` renders it without motion (share images).
const RAYS = 10
const C = 80
const R_IN = 55
const R_OUT = 73

const DISC = { high: '#FFB81C', mid: '#FFB81C', low: '#FFE7A8', none: '#A3AAC0' }

function rayLine(i) {
  const a = ((-90 + (360 / RAYS) * i) * Math.PI) / 180
  const r = (v) => Math.round(v * 10) / 10
  return {
    x1: r(C + R_IN * Math.cos(a)),
    y1: r(C + R_IN * Math.sin(a)),
    x2: r(C + R_OUT * Math.cos(a)),
    y2: r(C + R_OUT * Math.sin(a)),
  }
}

export default function SunMeter({ score, band, label, onNeel = true, still = false, size = 168, className = '' }) {
  const off = onNeel ? 'rgb(255 251 243 / 0.2)' : 'rgb(20 25 56 / 0.1)'
  return (
    <svg
      viewBox="0 0 160 160"
      width={size}
      height={size}
      role="img"
      aria-label={label}
      className={`shrink-0 overflow-visible ${className}`}
    >
      {Array.from({ length: RAYS }, (_, i) => {
        const lit = i < score
        return (
          <line
            key={i}
            {...rayLine(i)}
            stroke={lit ? '#FFB81C' : off}
            strokeWidth="9"
            strokeLinecap="round"
            className={lit && !still ? 'ray-on' : undefined}
            style={lit && !still ? { animationDelay: `${260 + i * 75}ms`, '--ray-off': off } : undefined}
          />
        )
      })}
      <g className={still ? undefined : 'disc-pop'}>
        <circle cx={C} cy={C} r="45" fill={DISC[band] ?? DISC.none} />
        <text
          x={C}
          y={C + 15}
          textAnchor="middle"
          fontFamily="Shrikhand, 'Bricolage Grotesque Variable', cursive"
          fontSize={score === 10 ? 46 : 56}
          fill="#141938"
        >
          {score}
        </text>
        <text x={C} y={C + 32} textAnchor="middle" fontSize="11" fontWeight="800" fill="#141938" opacity="0.7">
          /10
        </text>
      </g>
    </svg>
  )
}
