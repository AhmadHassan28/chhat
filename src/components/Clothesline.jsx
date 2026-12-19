// Header motif: a rooftop clothesline under a winter sun.
// Pure inline SVG + CSS animations (see index.css: .cloth, .sun-rays, .cloud),
// so it costs no network and freezes for prefers-reduced-motion.
// Each cloth is <g class="cloth"><g>…</g></g>: the outer group swings like a
// pendulum from its pegs, the inner one catches an occasional gust.

const PEG = '#D98E00'

function Peg({ x, y }) {
  return <rect x={x} y={y} width="4" height="9" rx="1.5" fill={PEG} />
}

function Cloud({ className, y, scale = 1 }) {
  return (
    <g className={className}>
      <g transform={`translate(0 ${y}) scale(${scale})`} fill="#FFFFFF" opacity="0.9">
        <ellipse cx="22" cy="10" rx="22" ry="8" />
        <ellipse cx="14" cy="6" rx="10" ry="7" />
        <ellipse cx="30" cy="4" rx="12" ry="8" />
      </g>
    </g>
  )
}

export default function Clothesline({ className = '' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 360 96"
      preserveAspectRatio="xMidYMin slice"
      aria-hidden="true"
      focusable="false"
    >
      <Cloud className="cloud" y={10} scale={0.8} />
      <Cloud className="cloud cloud-2" y={40} scale={0.6} />

      {/* winter sun with slowly turning rays */}
      <g transform="translate(312 34)">
        <g className="sun-rays" stroke="#FFB81C" strokeWidth="3" strokeLinecap="round" opacity="0.7">
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1="0" y1="-21" x2="0" y2="-26" transform={`rotate(${i * 30})`} />
          ))}
        </g>
        <circle r="15" fill="#FFB81C" />
        <circle r="15" fill="url(#sunShine)" />
      </g>
      <defs>
        <radialGradient id="sunShine" cx="35%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#FFE7A8" />
          <stop offset="100%" stopColor="#FFB81C" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* poles + sagging line */}
      <line x1="8" y1="4" x2="8" y2="96" stroke="#141938" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="352" y1="4" x2="352" y2="96" stroke="#141938" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M8 9 Q180 36 352 9" stroke="#141938" strokeWidth="1.8" fill="none" />

      {/* kurta (lawn, green) */}
      <g className="cloth">
        <g>
          <path
            d="M76 22 L108 22 L120 34 L113 40 L106 34 L106 76 L78 76 L78 34 L71 40 L64 34 Z"
            fill="#12A05E"
          />
          <path d="M87 22 L92 31 L97 22" stroke="#FFFBF3" strokeWidth="1.8" fill="none" strokeLinejoin="round" />
          <path d="M80 68 L104 68" stroke="#0A6E40" strokeWidth="1.5" strokeDasharray="2 3" />
          <Peg x={80} y={16} />
          <Peg x={100} y={17} />
        </g>
      </g>

      {/* jeans */}
      <g className="cloth cloth-2">
        <g>
          <path d="M165 28 L199 28 L202 82 L188 82 L182 47 L176 82 L162 82 Z" fill="#1D2FD0" />
          <line x1="165" y1="34" x2="199" y2="34" stroke="#0E1A6B" strokeWidth="1.6" />
          <path d="M182 34 L182 46" stroke="#0E1A6B" strokeWidth="1.2" />
          <Peg x={167} y={23} />
          <Peg x={193} y={23} />
        </g>
      </g>

      {/* dupatta / towel with fringe */}
      <g transform="translate(-30 0)">
      <g className="cloth cloth-3">
        <g>
          <path d="M246 22 L282 19 L285 64 L249 67 Z" fill="#FF8A6B" />
          <path d="M248 56 L284 53" stroke="#FFFBF3" strokeWidth="2.4" />
          <path d="M248 60 L284 57" stroke="#FFB81C" strokeWidth="1.4" />
          <path
            d="M251 67 l0 5 M256 66.6 l0 5 M261 66.2 l0 5 M266 65.8 l0 5 M271 65.4 l0 5 M276 65 l0 5 M281 64.6 l0 5"
            stroke="#FF8A6B"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <Peg x={252} y={16} />
          <Peg x={274} y={14} />
        </g>
      </g>
      </g>
    </svg>
  )
}
