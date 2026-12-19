// Simple inline SVG icons (CLAUDE.md §7): 24px grid, round 2px strokes.
const base = {
  viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2,
  strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false,
}
const I = (paths) =>
  function Icon({ size = 24, className = '' }) {
    return (
      <svg {...base} width={size} height={size} className={className}>
        {paths}
      </svg>
    )
  }

// Fabrics
export const ShirtIcon = I(<><path d="M8 3h8l4.5 4-2.6 3-1.9-1.6V21H8V8.4L6.1 10 3.5 7z" /><path d="M10 3l2 3 2-3" /></>)
export const KameezIcon = I(<><rect x="4" y="5" width="16" height="14" rx="2.5" /><path d="M4 9.5h16M4 13h16" /><path d="M8 19v2M12 19v2M16 19v2" /></>) // folded towel / thick kameez
export const JeansIcon = I(<><path d="M6.5 3h11l1 18h-4.6L12 10.5 10.1 21H5.5z" /><path d="M6.6 6.5h10.8M12 6.5v4" /></>)
export const BlanketIcon = I(<><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M3 15h18M7 5v14M3 10l4-5M7 19l-4-4" /></>)

// Weather
export const SunIcon = I(<><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4" /></>)
export const CloudIcon = I(<path d="M7 18h10a4 4 0 0 0 .4-8A5.5 5.5 0 0 0 7 9.5 4.3 4.3 0 0 0 7 18z" />)
export const FogIcon = I(<><path d="M7 12h10a3.5 3.5 0 0 0 .3-7A5 5 0 0 0 7.4 6.5 3 3 0 0 0 7 12z" /><path d="M4 16h16M6 20h12" /></>)
export const RainIcon = I(<><path d="M7 14h10a3.8 3.8 0 0 0 .4-7.6A5.3 5.3 0 0 0 7.3 7.4 3.4 3.4 0 0 0 7 14z" /><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3" /></>)
export const MoonIcon = I(<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" />)
export const WindIcon = I(<path d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3M3 12h7" />)
export const DropIcon = I(<path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11z" />)
export const ClockIcon = I(<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>)
export const WindowIcon = I(<><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M12 3v18M4 12h16" /></>)
export const CrownIcon = I(<path d="M4 18h16M5 15l-1.5-8 5 4L12 5l3.5 6 5-4L19 15z" />)
export const ShareIcon = I(<><path d="M12 15V3.5M7.5 8 12 3.5 16.5 8" /><path d="M5 12v6.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12" /></>)
export const RefreshIcon = I(<><path d="M20 11a8 8 0 0 0-14.3-4.5L4 8.5" /><path d="M4 4v4.5h4.5M4 13a8 8 0 0 0 14.3 4.5l1.7-2" /><path d="M20 20v-4.5h-4.5" /></>)

export const FABRIC_ICONS = { halke: ShirtIcon, mota: KameezIcon, jeans: JeansIcon, kambal: BlanketIcon }
export const WEATHER_ICONS = { sun: SunIcon, cloud: CloudIcon, fog: FogIcon, rain: RainIcon, night: MoonIcon }
export const REASON_ICONS = { dhoop: SunIcon, hawa: WindIcon, nami: DropIcon, dhund: FogIcon, baarish: RainIcon, raat: MoonIcon }
