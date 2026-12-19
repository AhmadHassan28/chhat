import { useCallback, useEffect, useRef, useState } from 'react'
import { useI18n } from '../lib/i18n.js'
import { APP_URL, canShareFile, shareFileName } from '../lib/share.js'
import Clothesline from './Clothesline.jsx'
import SunMeter from './SunMeter.jsx'
import Sheet from './Sheet.jsx'

// WhatsApp Status card (CLAUDE.md §3 P0-4).
// The card is laid out at 360×640 CSS px and exported at pixelRatio 3, so the
// PNG is exactly 1080×1920 (9:16). The PNG is made as soon as the sheet opens:
// iPhone Safari only opens the share sheet if navigator.share() runs straight
// from the tap, with no slow work in between.

export const W = 360
export const H = 640
const PREVIEW = 0.6

const BAND_FILL = { high: 'bg-sabz', mid: 'bg-narangi', low: 'bg-mirch', none: 'bg-dhund' }

// Works on its own (button + sheet), or controlled from outside via
// open/setOpen (the hero's share button opens the same sheet).
export default function ShareCard({ summary, onToast, open: openProp, setOpen: setOpenProp }) {
  const { t } = useI18n()
  const [openOwn, setOpenOwn] = useState(false)
  const open = openProp ?? openOwn
  const setOpen = setOpenProp ?? setOpenOwn
  return (
    <>
      <button type="button" className="btn btn-primary w-full" onClick={() => setOpen(true)}>
        <span aria-hidden="true">🖼️</span>
        {t('share.card')}
      </button>
      {open && <ShareSheet summary={summary} onClose={() => setOpen(false)} onToast={onToast} />}
    </>
  )
}

function ShareSheet({ summary, onClose, onToast }) {
  const { t } = useI18n()
  return (
    <ShareImageSheet
      fileName={shareFileName(summary.city, summary.date)}
      shareText={`${summary.city} · ${summary.dateLabel}`}
      onClose={onClose}
      onToast={onToast}
      renderArt={(ref) => <ShareArt ref={ref} s={summary} t={t} />}
    />
  )
}

/**
 * Generic 9:16 image sheet: renders `renderArt(ref)` at 360×640, makes the
 * PNG on open, then shares it (or downloads with a hint). Used by the daily
 * card and the Pakistan ranking card.
 */
export function ShareImageSheet({ fileName, shareText, onClose, onToast, renderArt }) {
  const { t } = useI18n()
  const artRef = useRef(null)
  const [file, setFile] = useState(null)
  const [state, setState] = useState('making') // making | ready | failed

  useEffect(() => {
    let alive = true
    makePng(artRef.current, fileName)
      .then((f) => {
        if (!alive) return
        setFile(f)
        setState('ready')
      })
      .catch(() => alive && setState('failed'))
    return () => {
      alive = false
    }
  }, [fileName])

  const send = useCallback(async () => {
    if (!file) return
    if (canShareFile(navigator, file)) {
      try {
        await navigator.share({ files: [file], title: 'Chhat', text: shareText })
        return
      } catch (e) {
        if (e?.name === 'AbortError') return // user closed the share sheet
      }
    }
    download(file)
    onToast(t('share.downloaded'))
  }, [file, shareText, onToast, t])

  return (
    <Sheet
      title={t('share.sheet')}
      titleId="share-sheet-title"
      onClose={onClose}
      closeLabel={t('city.close')}
      footer={
        <button type="button" className="btn btn-primary w-full" onClick={send} disabled={state !== 'ready'}>
          {state === 'making' ? t('share.making') : t('share.send')}
        </button>
      }
    >
      <div
        className="mx-auto overflow-hidden rounded-[18px] shadow-[var(--shadow-card)]"
        style={{ width: W * PREVIEW, height: H * PREVIEW }}
      >
        <div style={{ transform: `scale(${PREVIEW})`, transformOrigin: '0 0', width: W, height: H }}>
          {renderArt(artRef)}
        </div>
      </div>
      <p className="mt-3 text-center text-sm text-ink-soft" aria-live="polite">
        {state === 'failed' ? t('share.failed') : t('share.hint')}
      </p>
    </Sheet>
  )
}

// html-to-image is loaded only when someone shares (keeps first load light).
async function makePng(node, name) {
  const { toBlob, getFontEmbedCSS } = await import('html-to-image')
  await document.fonts?.ready
  const fontEmbedCSS = await getFontEmbedCSS(node)
  const opts = { width: W, height: H, pixelRatio: 3, fontEmbedCSS, style: { transform: 'none', margin: '0' } }
  // First pass warms Safari's image decode; without it fonts/SVG can be missing.
  await toBlob(node, opts)
  const blob = await toBlob(node, opts)
  if (!blob) throw new Error('empty image')
  return new File([blob], name, { type: 'image/png' })
}

function download(file) {
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

// The card itself. Fixed pixel sizes on purpose: it must look identical on
// every phone, whatever the screen width.
function ShareArt({ ref, s, t }) {
  return (
    <div
      ref={ref}
      className="relative flex flex-col overflow-hidden bg-cream font-sans text-ink"
      style={{
        width: W,
        height: H,
        background: 'linear-gradient(180deg, #CFE2FF 0%, #FFF4E2 34%, #FFF4E2 100%)',
      }}
    >
      <Clothesline className="still block h-[72px] w-full shrink-0" />

      <div className="min-h-0 flex-1 overflow-hidden">
      <div className="flex items-end justify-between px-6 pt-1">
        <div>
          <p className="font-script text-[33px] leading-none text-neel">{t('app.name')}</p>
          <p className="mt-0.5 text-[12px] font-bold text-ink-soft">{t('app.tagline')}</p>
        </div>
        <div className="text-right">
          <p className="text-[18px] leading-tight font-extrabold">{s.city}</p>
          <p className="text-[14px] font-bold text-ink-soft">{s.dateLabel}</p>
        </div>
      </div>

      <div className="mx-5 mt-2.5 rounded-[24px] bg-paper px-5 py-3.5 shadow-[0_8px_24px_rgb(20_25_56/0.10)]">
        <div className="flex items-center gap-4">
          <SunMeter score={s.score} band={s.band} label={`${s.score}/10`} onNeel={false} still size={92} />
          <div className="min-w-0">
            <p className="text-[12px] font-bold text-ink-soft">{t('score.label')} {s.score}/10</p>
            <p className="mt-1 flex items-center gap-2 text-[19px] leading-tight font-extrabold">
              <span className={`inline-block size-3 shrink-0 rounded-full ${BAND_FILL[s.band]}`} />
              {t(`band.${s.band}`)}
            </p>
          </div>
        </div>

        <p className="mt-2.5 text-[13px] font-bold text-ink-soft">{s.personaLabel}</p>
        <p className="mt-0.5 text-[17px] leading-snug font-extrabold tracking-tight" style={{ textWrap: 'balance' }}>
          {s.headline}
        </p>

        {s.daalo ? (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Tile label={t('share.daalo')} value={s.daalo} sub={t('share.daaloSub')} cls="bg-neel" />
            <Tile label={t('share.utaaro')} value={s.utaaro} sub={t('share.utaaroSub')} cls="bg-ink" />
          </div>
        ) : (
          <p className="mt-4 rounded-2xl bg-blush px-4 py-3 text-[15px] font-bold text-mirch-ink">{t('share.noPlan')}</p>
        )}
      </div>

      <ul className="mx-5 mt-2.5 space-y-1.5">
        <Row icon="🛏️" label={t('share.razai')} value={s.razaiDay ?? t('share.razaiNone')} />
        {s.khidki && <Row icon="🌫️" label={t('share.khidki')} value={s.khidki} />}
        {s.fun && <Row icon={s.funIcon} value={s.fun} />}
      </ul>
      </div>

      <div className="flex shrink-0 items-end justify-between gap-3 bg-ink px-5 py-3.5 text-paper">
        <div className="min-w-0">
          <p className="text-[12px] font-extrabold text-dhoop">{t('share.footer')}</p>
          <p className="text-[16px] leading-tight font-extrabold whitespace-nowrap">{APP_URL}</p>
        </div>
        <p className="shrink-0 text-right text-[10px] leading-snug opacity-70">{t('share.data')}</p>
      </div>
    </div>
  )
}

function Tile({ label, value, sub, cls }) {
  return (
    <div className={`rounded-2xl px-4 py-2 text-paper ${cls}`}>
      <p className="text-[12px] font-bold opacity-75">{label}</p>
      <p className="mt-0.5 flex items-baseline gap-1.5">
        <span className="text-[24px] leading-none font-extrabold tracking-tight tabular-nums">{value}</span>
        {sub && <span className="text-[12px] font-bold whitespace-nowrap opacity-80">{sub}</span>}
      </p>
    </div>
  )
}

function Row({ icon, label, value }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl bg-paper/80 px-4 py-1.5 text-[14px] leading-snug">
      <span aria-hidden="true" className="text-[18px]">{icon}</span>
      <span>
        {label && <span className="font-bold text-ink-soft">{label}: </span>}
        <span className="font-extrabold">{value}</span>
      </span>
    </li>
  )
}
