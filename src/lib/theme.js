import { flushSync } from 'react-dom'
import { fbm, mulberry } from './noise'

const KEY = 'ak-theme'

export function initialTheme() {
  const saved = localStorage.getItem(KEY)
  if (saved === 'light' || saved === 'dark') return saved
  return 'dark'
}

export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme
  localStorage.setItem(KEY, theme)
}

/*
 * Ink-splash theme switch (night reel).
 * The new theme is revealed through an ink front that bursts out of the
 * toggle and floods the page diagonally, with marbled tendrils, droplets
 * that run ahead of the front, and pockets of the old theme that get
 * swallowed as it passes.
 */
function inkPath(t, ox, oy, W, H, seed, drops) {
  const corners = [[0, 0], [W, 0], [0, H], [W, H]]
  const maxR = Math.max(...corners.map(([x, y]) => Math.hypot(x - ox, y - oy))) * 1.35
  const dir = Math.atan2(H / 2 - oy, W / 2 - ox) // flow toward the page centre
  const R = maxR * t
  const time = t * 2.4
  const N = 360
  let d = ''
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2
    const cx = Math.cos(a), cy = Math.sin(a)
    // big lobes + mid tendrils + fine fringe
    const lobes = fbm(cx * 1.3 + seed, cy * 1.3, time * 0.6, 3)
    const tendrils = Math.abs(fbm(cx * 5 + seed * 2, cy * 5, time, 4))
    const fringe = fbm(cx * 18, cy * 18 + seed, time * 2, 2)
    const flow = 0.75 + 0.45 * Math.cos(a - dir)
    const r = R * flow * (1 + 0.42 * lobes + 0.55 * tendrils * tendrils + 0.06 * fringe)
    d += (i ? 'L' : 'M') + (ox + cx * r).toFixed(1) + ' ' + (oy + cy * r).toFixed(1)
  }
  d += 'Z'
  // droplets and marbled pockets
  for (const p of drops) {
    const dist = p.dist * maxR
    // appear just before the front reaches them, dissolve once well inside
    const ahead = (dist - R * 0.9) / (maxR * 0.12)
    const life = Math.max(0, 1 - Math.abs(ahead - 0.2) * 0.9)
    const rr = p.size * life * Math.min(1, t * 6)
    if (rr < 1.5) continue
    const px = ox + Math.cos(p.a) * dist
    const py = oy + Math.sin(p.a) * dist
    const M = 18
    // a wobbly blob, smeared along the flow direction for some droplets
    const ca = Math.cos(p.a), sa = Math.sin(p.a)
    const sx = p.stretch ? 2.4 : 1
    for (let j = 0; j <= M; j++) {
      const b = (j / M) * Math.PI * 2
      const k = rr * (1 + 0.3 * fbm(Math.cos(b) * 2 + p.s, Math.sin(b) * 2, time, 2))
      const lx = Math.cos(b) * k * sx, ly = Math.sin(b) * k
      d += (j ? 'L' : 'M') + (px + lx * ca - ly * sa).toFixed(1) + ' ' + (py + lx * sa + ly * ca).toFixed(1)
    }
    d += 'Z'
  }
  return d
}

let busy = false
const DUR = 1500

export async function switchTheme(next, originEl) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!document.startViewTransition || reduce || busy) {
    applyTheme(next)
    return
  }
  busy = true
  const r = originEl?.getBoundingClientRect()
  const ox = r ? r.left + r.width / 2 : innerWidth - 40
  const oy = r ? r.top + r.height / 2 : 40
  const W = innerWidth, H = innerHeight
  const seed = Math.random() * 100
  const rnd = mulberry((seed * 1000) | 0)
  const dir = Math.atan2(H / 2 - oy, W / 2 - ox)
  const drops = Array.from({ length: 70 }, () => ({
    a: dir + (rnd() - 0.5) * Math.PI * 1.4,
    dist: 0.08 + rnd() * 0.95,
    size: 6 + rnd() * rnd() * 70,
    s: rnd() * 50,
    stretch: rnd() > 0.6,
  }))

  const style = document.createElement('style')
  // a transition lasts as long as its animations: a no-op "hold" keeps it alive while the ink runs
  const base = `@keyframes ink-hold{from{opacity:1}to{opacity:1}}::view-transition-old(root),::view-transition-new(root){animation:ink-hold ${DUR + 150}ms linear both;mix-blend-mode:normal}::view-transition-old(root){z-index:1}::view-transition-new(root){z-index:2;`
  style.textContent = base + `clip-path:path('M0 0Z')}`
  document.head.appendChild(style)

  try {
    const vt = document.startViewTransition(() => {
      flushSync(() => applyTheme(next))
    })
    await vt.ready
    const start = performance.now()
    await new Promise((resolve) => {
      const tick = (now) => {
        const p = Math.min(1, (now - start) / DUR)
        // slow ink bloom, then a rush across the page
        const e = p < 0.5 ? 2.2 * p * p : 1 - Math.pow(-2 * p + 2, 2.4) / 2
        style.textContent = base + `clip-path:path(evenodd,'${inkPath(e, ox, oy, W, H, seed, drops)}')}`
        if (p < 1) requestAnimationFrame(tick)
        else resolve()
      }
      requestAnimationFrame(tick)
    })
    style.textContent = base + `clip-path:none}`
    await vt.finished
  } catch {
    applyTheme(next)
  } finally {
    style.remove()
    busy = false
  }
}
