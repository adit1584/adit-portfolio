import { useEffect, useRef } from 'react'

/*
 * Liquid cursor reveal ("all idea" reel, idea 1).
 * The base layer is Adit drawn in ASCII; moving the cursor leaves a liquid
 * trail that reveals the real photo underneath. When idle, a small blob
 * wanders on its own so the effect is discoverable.
 */
const CHARS = ' .:-=+*#%@'

export default function LiquidReveal({ width = 340, height = 414 }) {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    const plane = canvas.closest('.obj')
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = width * dpr; canvas.height = height * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const photo = new Image(); photo.src = '/adit-cutout.png'
    const small = new Image(); small.src = '/adit-particles.png'
    const mask = document.createElement('canvas'); mask.width = width; mask.height = height
    const mctx = mask.getContext('2d')
    const layer = document.createElement('canvas'); layer.width = width * dpr; layer.height = height * dpr
    const lctx = layer.getContext('2d'); lctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    let ascii = null, asciiTheme = null
    const trail = []
    let lastMove = 0
    let raf = 0, alive = true

    function fit(img) {
      const s = Math.min(width / img.naturalWidth, height / img.naturalHeight)
      const w = img.naturalWidth * s, h = img.naturalHeight * s
      return [(width - w) / 2, height - h, w, h]
    }

    function buildAscii(theme) {
      if (!small.complete || !small.naturalWidth) return null
      const c = document.createElement('canvas'); c.width = width * dpr; c.height = height * dpr
      const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0)
      const cell = 7
      const cols = Math.floor(width / cell), rows = Math.floor(height / (cell * 1.25))
      const s = document.createElement('canvas'); s.width = cols; s.height = rows
      const sx = s.getContext('2d', { willReadFrequently: true })
      const [fx, fy, fw, fh] = fit(small)
      sx.drawImage(small, (fx / width) * cols, (fy / height) * rows, (fw / width) * cols, (fh / height) * rows)
      const d = sx.getImageData(0, 0, cols, rows).data
      const dark = theme !== 'light'
      x.font = `500 ${cell * 1.3}px "IBM Plex Mono", monospace`
      x.textBaseline = 'top'
      for (let r = 0; r < rows; r++) {
        for (let q = 0; q < cols; q++) {
          const i = (r * cols + q) * 4
          if (d[i + 3] < 100) continue
          const lum = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255
          const l = dark ? lum : 1 - lum
          const ch = CHARS[Math.min(CHARS.length - 1, Math.floor(l * CHARS.length))]
          // accent only on the brightest parts of the photo (shirt, highlights)
          x.fillStyle = lum > 0.78 ? (dark ? '#ff6a3d' : '#d23a12') : dark ? `rgba(230,232,240,${0.35 + l * 0.65})` : `rgba(20,20,24,${0.35 + l * 0.65})`
          x.fillText(ch === ' ' ? '.' : ch, q * cell, r * cell * 1.25)
        }
      }
      return c
    }

    function onMove(e) {
      if ((plane && plane.style.visibility === 'hidden') || trail.length > 200) return
      const r = canvas.getBoundingClientRect()
      const x = ((e.clientX - r.left) / r.width) * width
      const y = ((e.clientY - r.top) / r.height) * height
      if (x < -40 || y < -40 || x > width + 40 || y > height + 40) return
      trail.push({ x, y, life: 1 })
      lastMove = performance.now()
    }

    function frame(now) {
      if (!alive) return
      raf = requestAnimationFrame(frame)
      if (plane && plane.style.visibility === 'hidden') return
      const theme = document.documentElement.dataset.theme
      if (!ascii || asciiTheme !== theme) { ascii = buildAscii(theme); asciiTheme = theme }

      // idle wanderer
      if (now - lastMove > 2200) {
        const t = now * 0.0006
        trail.push({ x: width * (0.5 + 0.28 * Math.sin(t * 1.3)), y: height * (0.38 + 0.18 * Math.sin(t * 2.1 + 1)), life: 0.55 })
      }

      ctx.clearRect(0, 0, width, height)
      if (ascii) ctx.drawImage(ascii, 0, 0, width, height)

      mctx.clearRect(0, 0, width, height)
      mctx.filter = 'blur(10px)'
      mctx.fillStyle = '#000'
      for (let i = trail.length - 1; i >= 0; i--) {
        const p = trail[i]
        p.life -= 0.012
        if (p.life <= 0) { trail.splice(i, 1); continue }
        mctx.beginPath()
        mctx.arc(p.x, p.y, 16 + 46 * p.life, 0, Math.PI * 2)
        mctx.fill()
      }
      mctx.filter = 'none'

      if (photo.complete && photo.naturalWidth && trail.length) {
        lctx.globalCompositeOperation = 'source-over'
        lctx.clearRect(0, 0, width, height)
        const [fx, fy, fw, fh] = fit(photo)
        lctx.drawImage(photo, fx, fy, fw, fh)
        lctx.globalCompositeOperation = 'destination-in'
        lctx.drawImage(mask, 0, 0)
        ctx.drawImage(layer, 0, 0, width, height)
      }
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    raf = requestAnimationFrame(frame)
    return () => { alive = false; cancelAnimationFrame(raf); window.removeEventListener('pointermove', onMove) }
  }, [width, height])

  return (
    <canvas
      ref={ref}
      style={{ width, height }}
      role="img"
      aria-label="Adit Kolhe rendered in ASCII characters; move the cursor to reveal the photo"
    />
  )
}
