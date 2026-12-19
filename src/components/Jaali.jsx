// A rooftop parapet with a jaali (lattice) of diamonds, the way Pakistani
// chhats are walled. Pure SVG pattern, no image.
export default function Jaali() {
  return (
    <svg className="block h-[26px] w-full" aria-hidden="true" preserveAspectRatio="none">
      <defs>
        <pattern id="jaali" width="22" height="26" patternUnits="userSpaceOnUse">
          <rect width="22" height="26" fill="#0E1A6B" />
          <path d="M11 6 L17 13 L11 20 L5 13 Z" fill="none" stroke="#FFB81C" strokeOpacity="0.55" strokeWidth="1.6" />
          <circle cx="0" cy="13" r="1.6" fill="#FFB81C" fillOpacity="0.55" />
        </pattern>
      </defs>
      <rect width="100%" height="26" fill="url(#jaali)" />
      <rect width="100%" height="3" fill="#FFB81C" fillOpacity="0.85" />
    </svg>
  )
}
