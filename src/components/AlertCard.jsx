// A short, friendly alert in persona voice (rain, wind, …).
const TONES = {
  alert: 'bg-blush text-ink ring-mirch/30',
  info: 'bg-neel-soft text-ink ring-neel/20',
}

export default function AlertCard({ icon: Icon, title, children, tone = 'alert' }) {
  return (
    <div role="note" className={`flex gap-3 rounded-[20px] px-4 py-3 ring-1 ${TONES[tone]}`}>
      {Icon && (
        <span className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl ${tone === 'alert' ? 'bg-mirch text-paper' : 'bg-neel text-paper'}`}>
          <Icon size={20} />
        </span>
      )}
      <div className="min-w-0">
        {title && <p className="text-xs font-extrabold tracking-wide uppercase opacity-80">{title}</p>}
        <p className="leading-snug font-semibold">{children}</p>
      </div>
    </div>
  )
}
