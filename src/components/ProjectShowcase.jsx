import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { useWorldRenderer } from './World'
import { getLenis } from '../hooks/useLenis'
import { projects } from '../data/portfolioData'
import { visualFor, themeColors } from '../lib/projectVisuals'

/*
 * Project showcase. Every project has its own live animated sketch of what it
 * does. Scrolling moves to the next project: the sketch dissolves through an
 * ordered-dither pixel wipe, the title decodes, and the details rise in.
 */
const pad = (n) => String(n).padStart(2, '0')
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const DISSOLVE_MS = 750
const GLYPHS = '!<>-_/[]{}=+*^?#ABCDEFXYZ01'

function DecodeText({ text }) {
  const [out, setOut] = useState(text)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setOut(text); return }
    let raf, start = performance.now()
    const tick = (now) => {
      const p = (now - start) / 650
      let s = ''
      for (let i = 0; i < text.length; i++) {
        const done = p * (text.length + 6) - i > 6
        s += done || text[i] === ' ' ? text[i] : GLYPHS[(Math.random() * GLYPHS.length) | 0]
      }
      setOut(s)
      if (p < 1) raf = requestAnimationFrame(tick)
      else setOut(text)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [text])
  return <>{out}</>
}

export default function ProjectShowcase({ getFront, uFor, flat }) {
  const world = useWorldRenderer()
  const [active, setActive] = useState(0)
  const activeRef = useRef(0)
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const cardRef = useRef(null)
  const thumbs = useRef([])
  const trans = useRef({ from: 0, to: 0, start: -1e9 })

  // scroll drives which project is shown
  useEffect(() => {
    if (flat) return
    return world.addRenderer((view) => {
      const idx = Math.round(getFront(view.u))
      if (idx !== activeRef.current) select(idx)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world, flat, getFront])

  function select(idx) {
    trans.current = { from: activeRef.current, to: idx, start: performance.now() }
    activeRef.current = idx
    setActive(idx)
  }

  // the live sketch + dither dissolve
  useEffect(() => {
    const canvas = canvasRef.current, wrap = wrapRef.current
    const ctx = canvas.getContext('2d')
    const plane = canvas.closest('.obj')
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const A = document.createElement('canvas'), B = document.createElement('canvas')
    let W = 0, H = 0, colors = themeColors(), raf = 0
    const mo = new MutationObserver(() => { colors = themeColors(); drawThumbs() })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches

    function size() {
      W = wrap.clientWidth; H = wrap.clientHeight
      for (const c of [canvas, A, B]) { c.width = W * dpr; c.height = H * dpr }
    }
    function paint(target, idx, t) {
      const x = target.getContext('2d')
      x.setTransform(dpr, 0, 0, dpr, 0, 0)
      x.clearRect(0, 0, W, H)
      visualFor(projects[idx].title)(x, W, H, t, colors)
    }
    function drawThumbs() {
      thumbs.current.forEach((c, i) => {
        if (!c) return
        const w = c.clientWidth, h = c.clientHeight
        c.width = w * dpr; c.height = h * dpr
        const x = c.getContext('2d')
        // draw at twice the size and scale down, so the sketch reads as a miniature
        x.setTransform(dpr / 2, 0, 0, dpr / 2, 0, 0)
        visualFor(projects[i].title)(x, w * 2, h * 2, 3.3, colors)
      })
    }

    function frame(now) {
      raf = requestAnimationFrame(frame)
      if (plane && plane.style.visibility === 'hidden') return
      if (wrap.clientWidth !== W || wrap.clientHeight !== H) size()
      const t = reduce ? 3 : now / 1000
      const { from, to, start } = trans.current
      const p = Math.min(1, (now - start) / DISSOLVE_MS)
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      if (p >= 1 || reduce) {
        paint(A, to, t)
        ctx.drawImage(A, 0, 0)
        return
      }
      paint(A, from, t)
      paint(B, to, t)
      ctx.drawImage(A, 0, 0)
      // ordered dither, biased left to right so it reads as a wipe
      const cell = 8 * dpr
      const cols = Math.ceil(canvas.width / cell), rows = Math.ceil(canvas.height / cell)
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2
      const show = new Path2D(), edge = new Path2D()
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const thr = 0.55 * ((BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16) + 0.45 * (x / cols)
          const k = e * 1.12 - thr
          if (k > 0.06) show.rect(x * cell, y * cell, cell, cell)
          else if (k > 0) edge.rect(x * cell, y * cell, cell, cell)
        }
      }
      ctx.save()
      ctx.clip(show)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(B, 0, 0)
      ctx.restore()
      ctx.fillStyle = colors.accent
      ctx.fill(edge)
    }
    size()
    drawThumbs()
    document.fonts?.ready.then(drawThumbs)
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); mo.disconnect() }
  }, [])

  // tilt the sketch toward the cursor
  function onMove(e) {
    const r = cardRef.current.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5
    cardRef.current.style.setProperty('--ry', `${px * 7}deg`)
    cardRef.current.style.setProperty('--rx', `${-py * 6}deg`)
  }
  function onLeave() {
    cardRef.current.style.setProperty('--ry', '0deg')
    cardRef.current.style.setProperty('--rx', '0deg')
  }

  function go(i) {
    if (flat) { select(i); return }
    const y = (uFor(i) + 0.02) * innerHeight
    const lenis = getLenis()
    if (lenis) lenis.scrollTo(y, { duration: 1.2 })
    else window.scrollTo({ top: y, behavior: 'smooth' })
  }

  const p = projects[active]

  return (
    <div ref={cardRef} className="showcase panel fx" style={{ width: 'min(1240px, 94vw)' }} onPointerMove={onMove} onPointerLeave={onLeave}>
      <div className="grid md:grid-cols-[1.08fr_1fr]">
        <div className="sc-stage">
          <div ref={wrapRef} className="sc-visual">
            <canvas ref={canvasRef} role="img" aria-label={`Animated sketch of what ${p.title} does`} />
          </div>
          <span className="sc-corner mono" aria-hidden="true">● How it works</span>
          <span className="sc-corner right mono" aria-hidden="true">{pad(active + 1)} / {pad(projects.length)}</span>
        </div>

        <div key={p.id} className="sc-info" aria-live="polite">
          <span className="pi-in mono text-[11px] uppercase tracking-[0.14em]" style={{ '--d': 0, color: 'var(--accent)' }}>
            {p.tags.join(' · ')}
          </span>
          <h3 className="pi-panel-title" aria-label={p.title}><span aria-hidden="true"><DecodeText text={p.title} /></span></h3>
          <p className="pi-in serif text-[20px]" style={{ '--d': 2, color: 'var(--fg-2)' }}>{p.subtitle}</p>
          <p className="pi-in text-[15px] leading-relaxed" style={{ '--d': 3, color: 'var(--fg-2)' }}>{p.description}</p>
          {p.achievement && (
            <p className="pi-in self-start text-[13px] font-semibold px-3 py-1.5 rounded-full" style={{ '--d': 4, color: 'var(--accent)', background: 'color-mix(in srgb, var(--accent) 12%, transparent)' }}>
              {p.achievement}
            </p>
          )}
          <div className="pi-in mt-auto flex flex-wrap items-end justify-between gap-4" style={{ '--d': 5 }}>
            <ul className="flex flex-wrap gap-2" aria-label="Tech stack">
              {p.tech.map((t) => <li key={t} className="chip">{t}</li>)}
            </ul>
            <a className="btn" href={p.github} target="_blank" rel="noopener noreferrer">
              View code <ArrowUpRight size={16} strokeWidth={1.75} aria-hidden="true" />
              <span className="sr-only">for {p.title} on GitHub</span>
            </a>
          </div>
        </div>
      </div>

      <ol className="sc-rail" aria-label="All projects">
        {projects.map((proj, i) => (
          <li key={proj.id}>
            <button type="button" onClick={() => go(i)} aria-current={i === active ? 'true' : undefined} aria-label={`${pad(i + 1)}: ${proj.title}`}>
              <canvas ref={(el) => (thumbs.current[i] = el)} aria-hidden="true" />
              <span className="mono">{pad(i + 1)}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}
