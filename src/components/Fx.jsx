import { useEffect, useRef, useState } from 'react'

/*
 * Small pieces that bring the cards to life: a cursor spotlight on every card
 * border, count-ups, gauges, a podium, an orbit badge, a certificate seal and
 * a live local clock. Each one starts when its card first comes into view.
 */

/** cursor spotlight for every `.fx` card: sets --mx / --my relative to the card */
export function useSpotlight() {
  useEffect(() => {
    let raf = 0, ev = null
    const apply = () => {
      raf = 0
      document.querySelectorAll('.fx').forEach((el) => {
        const r = el.getBoundingClientRect()
        const x = ev.clientX - r.left, y = ev.clientY - r.top
        const near = x > -160 && y > -160 && x < r.width + 160 && y < r.height + 160
        el.style.setProperty('--mx', near ? `${(x / r.width) * 100}%` : '-999px')
        el.style.setProperty('--my', near ? `${(y / r.height) * 100}%` : '-999px')
      })
    }
    const onMove = (e) => { ev = e; if (!raf) raf = requestAnimationFrame(apply) }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => { window.removeEventListener('pointermove', onMove); cancelAnimationFrame(raf) }
  }, [])
}

/** true once the card's world object has been reached (or straight away on the flat page) */
export function useLive(ref) {
  const [live, setLive] = useState(false)
  useEffect(() => {
    const el = ref.current
    const plane = el?.closest('.obj')
    if (!plane || el.closest('.world-flat') || matchMedia('(prefers-reduced-motion: reduce)').matches) { setLive(true); return }
    if (plane.classList.contains('is-live')) { setLive(true); return }
    const mo = new MutationObserver(() => { if (plane.classList.contains('is-live')) { setLive(true); mo.disconnect() } })
    mo.observe(plane, { attributes: true, attributeFilter: ['class'] })
    return () => mo.disconnect()
  }, [ref])
  return live
}

/** "13+" counts up from 0 to 13 and keeps its suffix; text without a number is shown as is */
export function CountUp({ value, ms = 1400, delay = 0 }) {
  const ref = useRef(null)
  const live = useLive(ref)
  const m = String(value).match(/^(\D*)(\d+)(.*)$/)
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!live || !m) return
    const target = +m[2]
    let raf, start
    const tick = (now) => {
      start ??= now + delay
      const p = Math.max(0, Math.min(1, (now - start) / ms))
      setN(Math.round(target * (1 - Math.pow(1 - p, 4))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live])
  if (!m) return <span ref={ref}>{value}</span>
  return <span ref={ref} aria-label={value}><span aria-hidden="true">{m[1]}{n}{m[3]}</span></span>
}

/** ring gauge that fills to a percentage */
export function Gauge({ pct, size = 78 }) {
  const ref = useRef(null)
  const live = useLive(ref)
  const r = 32, C = 2 * Math.PI * r
  return (
    <svg ref={ref} className="fx-gauge" width={size} height={size} viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="40" r={r} className="track" />
      <circle cx="40" cy="40" r={r} className="fill" style={{ strokeDasharray: C, strokeDashoffset: live ? C * (1 - pct / 100) : C }} />
      {Array.from({ length: 24 }, (_, i) => (
        <line key={i} x1="40" y1="2" x2="40" y2={i % 6 ? 5 : 8} transform={`rotate(${i * 15} 40 40)`} className="tick" />
      ))}
    </svg>
  )
}

/** three podium blocks rising, the middle one carrying a star */
export function Podium() {
  const ref = useRef(null)
  const live = useLive(ref)
  return (
    <div ref={ref} className={`fx-podium ${live ? 'on' : ''}`} aria-hidden="true">
      <i style={{ '--h': '46%', '--d': '0.25s' }} />
      <i className="win" style={{ '--h': '86%', '--d': '0s' }}><b>★</b></i>
      <i style={{ '--h': '32%', '--d': '0.4s' }} />
    </div>
  )
}

/** a core with dots orbiting it, like a community meetup badge */
export function OrbitBadge() {
  return (
    <div className="fx-orbit" aria-hidden="true">
      <span className="core" />
      <span className="ring r1"><i /></span>
      <span className="ring r2"><i /><i /></span>
      <span className="ring r3"><i /></span>
    </div>
  )
}

/** a rotating certificate seal with the issuer's initials in the middle */
export function Seal({ initials, text }) {
  const id = useRef(`seal-${Math.random().toString(36).slice(2, 8)}`).current
  return (
    <div className="fx-seal" aria-hidden="true">
      <svg viewBox="0 0 100 100">
        <defs><path id={id} d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" /></defs>
        <text><textPath href={`#${id}`}>{text}</textPath></text>
      </svg>
      <span>{initials}</span>
    </div>
  )
}

/** live local time in India */
export function LocalClock() {
  const fmt = () => new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date())
  const [now, setNow] = useState(fmt)
  useEffect(() => {
    const id = setInterval(() => setNow(fmt()), 1000)
    return () => clearInterval(id)
  }, [])
  return (
    <span className="fx-clock mono" aria-label="Local time in Bhopal">
      <span className="pulse" aria-hidden="true" /> Bhopal · {now} IST
    </span>
  )
}
