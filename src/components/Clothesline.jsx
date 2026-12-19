// Header motif: a rooftop clothesline with three clothes swaying from pegs.
// Pure inline SVG + CSS (.cloth in index.css), so it costs no network
// and respects prefers-reduced-motion.
export default function Clothesline({ className = '' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 360 86"
      preserveAspectRatio="xMidYMin meet"
      aria-hidden="true"
      focusable="false"
    >
      {/* sun peeking over the roof */}
      <circle cx="300" cy="30" r="15" fill="#F5B82E" />
      <circle cx="300" cy="30" r="22" fill="#F5B82E" opacity="0.18" />
      {/* poles + sagging line */}
      <line x1="6" y1="6" x2="6" y2="86" stroke="#1E2A44" strokeWidth="3" strokeLinecap="round" />
      <line x1="354" y1="6" x2="354" y2="86" stroke="#1E2A44" strokeWidth="3" strokeLinecap="round" />
      <path d="M6 10 Q180 34 354 10" stroke="#1E2A44" strokeWidth="1.6" fill="none" />

      {/* kurta (lawn, green) */}
      <g className="cloth">
        <rect x="83" y="17" width="4" height="7" rx="1" fill="#E59A2C" />
        <rect x="97" y="18" width="4" height="7" rx="1" fill="#E59A2C" />
        <path
          d="M78 22 L106 22 L116 32 L110 37 L104 32 L104 70 L80 70 L80 32 L74 37 L68 32 Z"
          fill="#2E9E6B"
        />
        <path d="M88 22 L92 30 L96 22" stroke="#FFF7E8" strokeWidth="1.5" fill="none" />
      </g>

      {/* jeans */}
      <g className="cloth">
        <rect x="170" y="23" width="4" height="7" rx="1" fill="#E59A2C" />
        <rect x="190" y="23" width="4" height="7" rx="1" fill="#E59A2C" />
        <path d="M166 27 L198 27 L200 76 L187 76 L182 44 L177 76 L164 76 Z" fill="#3D5A8C" />
        <line x1="166" y1="32" x2="198" y2="32" stroke="#2B4370" strokeWidth="1.5" />
      </g>

      {/* towel / dupatta */}
      <g className="cloth">
        <rect x="255" y="18" width="4" height="7" rx="1" fill="#E59A2C" />
        <rect x="273" y="17" width="4" height="7" rx="1" fill="#E59A2C" />
        <path d="M250 22 L282 20 L284 62 L252 64 Z" fill="#F08A8A" />
        <path d="M252 56 L284 54" stroke="#FFF7E8" strokeWidth="2" />
        <path d="M252 59 L284 57" stroke="#FFF7E8" strokeWidth="1" />
      </g>
    </svg>
  )
}
