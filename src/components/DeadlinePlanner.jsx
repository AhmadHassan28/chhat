import { useMemo, useState } from 'react'
import { useI18n } from '../lib/i18n.js'
import { usePersona } from '../state/PersonaContext.jsx'
import { DEADLINE_PRESETS, ITEMS, ITEM_ORDER, planForDeadline, presetDeadline } from '../lib/deadline.js'
import { relativeLabel } from '../lib/time.js'
import { readPref, writePref } from '../lib/prefs.js'
import { ClockIcon, FABRIC_ICONS } from './Icons.jsx'
import Sheet from './Sheet.jsx'

const ITEM_ICON = (id) => FABRIC_ICONS[ITEMS[id].fabric]

// "Kab tak chahiye?" card: pick an item + deadline, get a persona-voiced
// answer with the latest safe start and the earliest good start.
export default function DeadlinePlanner({ hours, nowStamp, multipliers = {} }) {
  const { t, lang } = useI18n()
  const { say, persona } = usePersona()
  const saved = readPref('planner') ?? {}
  const [item, setItem] = useState(ITEMS[saved.item] ? saved.item : 'uniform')
  const [dlId, setDlId] = useState(DEADLINE_PRESETS.includes(saved.dlId) ? saved.dlId : 'kalSubah')
  const [custom, setCustom] = useState(null)
  const [open, setOpen] = useState(false)

  const deadline = dlId === 'custom' ? custom : presetDeadline(dlId, nowStamp)
  const plan = useMemo(
    () => (deadline ? planForDeadline(hours, ITEMS[item].fabric, deadline, nowStamp, multipliers) : null),
    [hours, item, deadline, nowStamp, multipliers],
  )
  const remember = (next) => writePref('planner', { item, dlId, ...next })
  const pickItem = (i) => { setItem(i); remember({ item: i }) }
  const pickDl = (d) => { setDlId(d); if (d !== 'custom') remember({ dlId: d }) }

  const label = (s) => relativeLabel(s, nowStamp, lang, t('when.kal'))
  const dlLabel = dlId === 'custom' ? (custom ? label(custom) : t('dl.custom')) : t(`dl.${dlId}`)
  const ItemIcon = ITEM_ICON(item)
  const date = nowStamp.slice(0, 10)

  const result = <PlanResult plan={plan} item={item} label={label} say={say} t={t} date={date} persona={persona} />

  return (
    <section className="card space-y-4" aria-labelledby="planner-head">
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-dhoop text-ink" aria-hidden="true">
          <ClockIcon />
        </span>
        <div>
          <h2 id="planner-head" className="text-lg leading-tight font-extrabold">{t('planner.title')}</h2>
          <p className="text-sm text-ink-soft">{t('planner.sub')}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="flex w-full items-center gap-3 rounded-2xl bg-neel-soft px-3 py-2.5 text-left transition-transform active:scale-[0.99]"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-neel text-paper"><ItemIcon size={20} /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-extrabold">{t(`item.${item}`)}</span>
          <span className="block truncate text-sm font-semibold text-ink-soft">{dlLabel}</span>
        </span>
        <span className="shrink-0 rounded-full bg-paper px-3 py-1.5 text-sm font-extrabold text-neel">{t('planner.change')}</span>
      </button>

      {result}

      {open && (
        <Sheet
          title={t('planner.title')}
          titleId="planner-sheet-title"
          onClose={() => setOpen(false)}
          closeLabel={t('city.close')}
          footer={
            <button type="button" onClick={() => setOpen(false)} className="btn btn-primary w-full">
              {t('planner.done')}
            </button>
          }
        >
          <fieldset>
            <legend className="text-sm font-bold">{t('planner.item')}</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {ITEM_ORDER.map((i) => {
                const Icon = ITEM_ICON(i)
                const on = i === item
                return (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={on}
                    onClick={() => pickItem(i)}
                    className={`tap flex items-center gap-2 rounded-2xl px-3 py-2 text-left text-sm font-bold transition-colors duration-[var(--dur-ui)] ${
                      on ? 'bg-ink text-paper' : 'bg-neel-soft text-ink'
                    }`}
                  >
                    <Icon size={18} />
                    {t(`item.${i}`)}
                  </button>
                )
              })}
            </div>
          </fieldset>

          <fieldset className="mt-5">
            <legend className="text-sm font-bold">{t('planner.deadline')}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {[...DEADLINE_PRESETS, 'custom'].map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={d === dlId}
                  onClick={() => pickDl(d)}
                  className={`tap rounded-full px-4 text-sm font-bold transition-colors duration-[var(--dur-ui)] ${
                    d === dlId ? 'bg-ink text-paper' : 'bg-neel-soft text-ink'
                  }`}
                >
                  {t(`dl.${d}`)}
                </button>
              ))}
            </div>
            {dlId === 'custom' && (
              <label className="mt-3 block">
                <span className="text-sm font-bold">{t('planner.customLabel')}</span>
                <input
                  type="datetime-local"
                  value={custom ?? ''}
                  min={nowStamp}
                  max={hours[hours.length - 1]?.time}
                  step={1800}
                  onChange={(e) => setCustom(e.target.value || null)}
                  className="mt-1.5 h-12 w-full rounded-2xl bg-cream px-4 text-base font-semibold ring-1 ring-ink/15 outline-none focus:ring-2 focus:ring-neel"
                />
              </label>
            )}
          </fieldset>

          <div className="mt-5" aria-live="polite">{result}</div>
        </Sheet>
      )}
    </section>
  )
}

function PlanResult({ plan, item, label, say, t, date, persona }) {
  if (!plan) return null
  if (plan.reason === 'past') {
    return <p className="rounded-2xl bg-blush px-4 py-3 text-sm font-bold text-mirch-ink">{t('deadline.past')}</p>
  }
  if (!plan.possible) {
    return (
      <div key={persona} className="persona-swap rounded-2xl bg-blush px-4 py-3">
        <p className="leading-snug font-extrabold">{say('deadline.impossible', { date })}</p>
        <p className="mt-1 text-sm font-semibold text-mirch-ink">{t(`why.${plan.reason}`)}</p>
      </div>
    )
  }
  return (
    <div className="space-y-3">
      <p key={persona} className="persona-swap text-[1.15rem] leading-snug font-extrabold">
        {say('deadline.ok', { date, vars: { start: label(plan.latestStart), finish: label(plan.finishAt) } })}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Slot tone="ink" lineKey="planner.latestLine" title={t('planner.latest')} start={label(plan.latestStart)} finish={label(plan.finishAt)} t={t} />
        <Slot tone="neel" lineKey="planner.earliestLine" title={t('planner.earliest')} start={label(plan.earliestStart)} finish={label(plan.earliestFinish)} t={t} />
      </div>
      {ITEMS[item].shade && <p className="rounded-2xl bg-dhoop-soft px-4 py-2.5 text-sm font-semibold">{t('item.jora.note')}</p>}
    </div>
  )
}

function Slot({ tone, lineKey, title, start, finish, t }) {
  return (
    <div className={`rounded-2xl px-3 py-2.5 ${tone === 'neel' ? 'bg-neel-soft' : 'bg-ink/[0.05]'}`}>
      <p className="text-[0.8rem] font-extrabold text-ink-soft">{title}</p>
      <p className="font-extrabold">{t(lineKey, { start })}</p>
      <p className="text-sm font-semibold text-ink-soft">{t('planner.finishLine', { finish })}</p>
    </div>
  )
}
