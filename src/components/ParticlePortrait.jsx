import { useEffect, useRef } from 'react'

/*
 * Particle portrait (intro reel + "150,000 particles" idea).
 * Phase 1: particles drift as a starfield.
 * Phase 2 (assemble=true): they fly in, top first, and settle into Adit's photo.
 * Afterwards the cursor pushes particles away and they spring back.
 */
const BUCKETS = 7

export default function ParticlePortrait({ assemble, instant = false }) {
  const canvasRef = useRef(null)
  const stateRef = useRef({ assembleAt: null })

  useEffect(() => {
    if (assemble && stateRef.current.assembleAt == null) stateRef.current.assembleAt = performance.now()
  }, [assemble])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const plane = canvas.closest('.obj')
    let W = 0, H = 0, dpr = 1
    let parts = [] // flat arrays for speed
    let raf = 0
    let alive = true
    const mouse = { x: -9999, y: -9999, active: false }

    const img = new Image()
    img.src = '/adit-particles.png'

    function build() {
      W = canvas.clientWidth; H = canvas.clientHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (!img.complete || !img.naturalWidth) return

      const portraitH = Math.min(H * 0.84, W * 1.15)
      const scale = portraitH / img.naturalHeight
      const portraitW = img.naturalWidth * scale
      const left = (W - portraitW) / 2
      const top = H - portraitH
      const step = Math.max(3, Math.round(portraitH / 200))
      const sample = Math.max(1, step / scale)

      const off = document.createElement('canvas')
      off.width = img.naturalWidth; off.height = img.naturalHeight
      const octx = off.getContext('2d', { willReadFrequently: true })
      octx.drawImage(img, 0, 0)
      const data = octx.getImageData(0, 0, off.width, off.height).data

      const list = []
      for (let sy = 0; sy < off.height; sy += sample) {
        for (let sx = 0; sx < off.width; sx += sample) {
          const i = ((sy | 0) * off.width + (sx | 0)) * 4
          const a = data[i + 3]
          if (a < 90) continue
          const lum = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255
          list.push({
            tx: left + sx * scale, ty: top + sy * scale, lum,
            x: Math.random() * W, y: Math.random() * H,
            vx: 0, vy: 0,
            delay: (sy / off.height) * 0.9 + Math.random() * 0.6,
            tw: Math.random() * Math.PI * 2,
          })
        }
      }
      parts = list
      stateRef.current.step = step
      if (instant) for (const p of parts) { p.x = p.tx; p.y = p.ty }
    }

    function frame(now) {
      if (!alive) return
      raf = requestAnimationFrame(frame)
      if (plane && plane.style.visibility === 'hidden') return
      if (!parts.length) return

      const dark = document.documentElement.dataset.theme !== 'light'
      const st = stateRef.current
      const tAs = st.assembleAt == null ? -1 : (now - st.assembleAt) / 1000
      const size = st.step * 0.62

      ctx.clearRect(0, 0, W, H)
      const paths = Array.from({ length: BUCKETS }, () => new Path2D())
      const starPath = new Path2D()

      for (let k = 0; k < parts.length; k++) {
        const p = parts[k]
        let settled = false
        if (instant || (tAs >= 0 && tAs > p.delay)) {
          // spring toward target
          const local = instant ? 10 : tAs - p.delay
          const stiffness = local < 1.2 ? 0.035 + local * 0.05 : 0.09
          p.vx += (p.tx - p.x) * stiffness
          p.vy += (p.ty - p.y) * stiffness
          if (mouse.active) {
            const dx = p.x - mouse.x, dy = p.y - mouse.y
            const d2 = dx * dx + dy * dy
            const R = 110
            if (d2 < R * R) {
              const d = Math.sqrt(d2) || 1
              const f = (1 - d / R) * 9
              p.vx += (dx / d) * f
              p.vy += (dy / d) * f
            }
          }
          p.vx *= 0.78; p.vy *= 0.78
          p.x += p.vx; p.y += p.vy
          settled = true
        } else {
          // starfield drift
          p.x += Math.sin(now * 0.0003 + p.tw) * 0.15
          p.y += Math.cos(now * 0.00025 + p.tw) * 0.15
        }

        if (settled) {
          const v = dark ? p.lum : 1 - p.lum
          const b = Math.min(BUCKETS - 1, Math.floor(Math.pow(v, 0.85) * BUCKETS))
          paths[b].rect(p.x, p.y, size, size)
        } else if (k % 3 === 0) {
          starPath.rect(p.x, p.y, 1.4, 1.4)
        }
      }

      const rgb = dark ? '214,226,255' : '20,20,24'
      for (let b = 0; b < BUCKETS; b++) {
        ctx.fillStyle = `rgba(${rgb},${(0.12 + (b / (BUCKETS - 1)) * 0.88).toFixed(3)})`
        ctx.fill(paths[b])
      }
      const tw = 0.35 + 0.25 * Math.sin(now * 0.002)
      ctx.fillStyle = `rgba(${rgb},${tw.toFixed(3)})`
      ctx.fill(starPath)
    }

    function onMove(e) {
      const r = canvas.getBoundingClientRect()
      // only interact while the hero faces the camera (not mid-flight)
      if (Math.abs(r.width - W) > 4) { mouse.active = false; return }
      mouse.x = e.clientX - r.left
      mouse.y = e.clientY - r.top
      mouse.active = true
    }
    function onLeave() { mouse.active = false }

    img.onload = build
    if (img.complete) build()
    const ro = new ResizeObserver(() => build())
    ro.observe(canvas)
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    raf = requestAnimationFrame(frame)
    return () => {
      alive = false
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
    }
  }, [instant])

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" role="img" aria-label="Portrait of Adit Kolhe drawn in particles" />
}
