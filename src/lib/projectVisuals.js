import { mulberry } from './noise'

/*
 * One small live "demo" per project, drawn on a 2D canvas in theme colours.
 * draw(ctx, w, h, t, c) — t in seconds, c = { fg, fg3, line, accent, bg2 }.
 * They are illustrations of what each project does, not real data.
 */

const TAU = Math.PI * 2
const mono = (px) => `500 ${px}px "IBM Plex Mono", monospace`

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.roundRect(x, y, Math.max(0, w), h, r)
}

/* SherySense AI: an editor typing code, with an AI suggestion ghosting in */
function code(ctx, w, h, t, c) {
  const rnd = mulberry(11)
  const lines = Array.from({ length: 11 }, (_, i) => {
    const indent = [0, 1, 1, 2, 2, 1, 0, 0, 1, 2, 1][i]
    const toks = Array.from({ length: 2 + Math.floor(rnd() * 4) }, () => ({ w: (18 + rnd() * 60) * Math.max(1, w / 380), k: rnd() }))
    return { indent, toks }
  })
  const lh = Math.min(30, h / 13), x0 = w * 0.1, y0 = h * 0.16
  const cycle = 9, p = (t % cycle) / cycle
  const typed = p * 14 // lines typed so far, including suggestion pause
  ctx.font = mono(Math.max(9, lh * 0.42))
  ctx.textBaseline = 'middle'
  let cursor = null
  lines.forEach((ln, i) => {
    const y = y0 + i * lh
    ctx.fillStyle = c.fg3
    ctx.globalAlpha = 0.6
    ctx.fillText(String(i + 1).padStart(2, '0'), w * 0.03, y)
    ctx.globalAlpha = 1
    const ghost = i >= 6 && i <= 8
    const frac = ghost ? (typed > 6.3 ? 1 : 0) : Math.max(0, Math.min(1, typed - (i < 6 ? i : i + 3)))
    if (frac <= 0) return
    let x = x0 + ln.indent * lh * 0.9
    const total = ln.toks.reduce((s, k) => s + k.w + 8, 0)
    let budget = total * frac
    for (const tk of ln.toks) {
      const tw = Math.min(tk.w, budget)
      if (tw <= 0) break
      ctx.fillStyle = ghost ? c.accent : tk.k > 0.72 ? c.accent : tk.k > 0.4 ? c.fg : c.fg3
      ctx.globalAlpha = ghost ? 0.35 + 0.15 * Math.sin(t * 4) : tk.k > 0.4 ? 0.9 : 0.55
      rr(ctx, x, y - lh * 0.18, tw, lh * 0.36, lh * 0.18)
      ctx.fill()
      x += tk.w + 8
      budget -= tk.w + 8
    }
    ctx.globalAlpha = 1
    if (!ghost && frac < 1) cursor = [x0 + ln.indent * lh * 0.9 + total * frac, y]
  })
  // suggestion chip
  if (typed > 6.3 && typed < 9.3) {
    const y = y0 + 9 * lh + 4
    ctx.fillStyle = c.accent
    rr(ctx, x0, y - lh * 0.4, 112, lh * 0.8, 6); ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.fillText('Tab  accept AI', x0 + 10, y)
  }
  if (cursor && Math.sin(t * 8) > 0) {
    ctx.fillStyle = c.accent
    ctx.fillRect(cursor[0] + 2, cursor[1] - lh * 0.32, 2, lh * 0.64)
  }
}

/* CyberSentinel: a radar sweep; events light up, flagged ones group into an incident */
function radar(ctx, w, h, t, c) {
  const cx = w * 0.5, cy = h * 0.52, R = Math.min(w, h) * 0.42
  ctx.strokeStyle = c.line; ctx.lineWidth = 1
  for (let i = 1; i <= 4; i++) { ctx.beginPath(); ctx.arc(cx, cy, (R * i) / 4, 0, TAU); ctx.stroke() }
  ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.stroke()
  const sweep = (t * 1.3) % TAU
  const g = ctx.createConicGradient(sweep - 1.1, cx, cy)
  g.addColorStop(0, 'transparent'); g.addColorStop(0.175, c.accent + '55'); g.addColorStop(0.176, 'transparent')
  ctx.fillStyle = g
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, sweep - 1.1, sweep); ctx.closePath(); ctx.fill()
  ctx.strokeStyle = c.accent; ctx.lineWidth = 1.5
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(sweep) * R, cy + Math.sin(sweep) * R); ctx.stroke()
  const rnd = mulberry(5)
  const pts = Array.from({ length: 30 }, (_, i) => {
    const flagged = i < 5
    const a = flagged ? 0.9 + rnd() * 0.9 : rnd() * TAU
    const r = flagged ? R * (0.45 + rnd() * 0.3) : R * (0.15 + rnd() * 0.8)
    return { a, r, flagged }
  })
  const pos = pts.map((p) => [cx + Math.cos(p.a) * p.r, cy + Math.sin(p.a) * p.r])
  // incident links
  ctx.strokeStyle = c.accent; ctx.globalAlpha = 0.5; ctx.setLineDash([4, 4])
  ctx.beginPath()
  for (let i = 1; i < 5; i++) { ctx.moveTo(...pos[0]); ctx.lineTo(...pos[i]) }
  ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1
  pts.forEach((p, i) => {
    const age = (((sweep - p.a) % TAU) + TAU) % TAU
    const lit = Math.max(0.18, 1 - age / 3)
    ctx.globalAlpha = lit
    ctx.fillStyle = p.flagged ? c.accent : c.fg
    ctx.beginPath(); ctx.arc(...pos[i], p.flagged ? 4 : 2.4, 0, TAU); ctx.fill()
    if (p.flagged) {
      ctx.strokeStyle = c.accent
      const k = (t * 0.8 + i * 0.2) % 1
      ctx.globalAlpha = (1 - k) * 0.8
      ctx.beginPath(); ctx.arc(...pos[i], 4 + k * 16, 0, TAU); ctx.stroke()
    }
  })
  ctx.globalAlpha = 1
  ctx.font = mono(11); ctx.fillStyle = c.accent; ctx.textBaseline = 'middle'
  ctx.fillText('INCIDENT · 5 events', pos[0][0] + 12, pos[0][1] - 14)
}

/* Metrops: a metro map with trains running along three lines */
function metro(ctx, w, h, t, c) {
  const L = [
    { col: c.accent, pts: [[0.06, 0.3], [0.3, 0.3], [0.45, 0.5], [0.7, 0.5], [0.94, 0.26]] },
    { col: c.fg, pts: [[0.18, 0.9], [0.18, 0.62], [0.45, 0.5], [0.6, 0.22], [0.82, 0.12]] },
    { col: c.fg3, pts: [[0.06, 0.72], [0.4, 0.78], [0.7, 0.5], [0.86, 0.86]] },
  ]
  for (const ln of L) {
    const P = ln.pts.map(([x, y]) => [x * w, y * h])
    ctx.strokeStyle = ln.col; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.lineCap = 'round'
    ctx.beginPath(); P.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke()
    const seg = P.slice(1).map((p, i) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1]))
    const total = seg.reduce((a, b) => a + b, 0)
    const at = (f) => {
      let d = f * total
      for (let i = 0; i < seg.length; i++) {
        if (d <= seg[i]) { const k = d / seg[i]; return [P[i][0] + (P[i + 1][0] - P[i][0]) * k, P[i][1] + (P[i + 1][1] - P[i][1]) * k, Math.atan2(P[i + 1][1] - P[i][1], P[i + 1][0] - P[i][0])] }
        d -= seg[i]
      }
      return [...P[P.length - 1], 0]
    }
    P.forEach((p) => {
      ctx.fillStyle = c.bg2; ctx.strokeStyle = ln.col; ctx.lineWidth = 3
      ctx.beginPath(); ctx.arc(...p, 7, 0, TAU); ctx.fill(); ctx.stroke()
    })
    for (let k = 0; k < 2; k++) {
      const raw = (t * 0.07 + k * 0.5 + L.indexOf(ln) * 0.21) % 2
      const f = raw > 1 ? 2 - raw : raw
      const [x, y, a] = at(f)
      ctx.save(); ctx.translate(x, y); ctx.rotate(a)
      ctx.fillStyle = ln.col === c.fg3 ? c.fg : ln.col
      rr(ctx, -13, -6, 26, 12, 5); ctx.fill()
      ctx.fillStyle = c.bg2; ctx.fillRect(4, -3, 5, 6)
      ctx.restore()
    }
  }
}

/* AI Cricket Coach: deliveries bouncing on the pitch, building a pitch map */
function cricket(ctx, w, h, t, c) {
  const top = h * 0.12, bot = h * 0.92, cx = w * 0.5
  const half = (y) => (w * 0.09) + ((y - top) / (bot - top)) * w * 0.14
  ctx.fillStyle = c.line
  ctx.beginPath(); ctx.moveTo(cx - half(top), top); ctx.lineTo(cx + half(top), top); ctx.lineTo(cx + half(bot), bot); ctx.lineTo(cx - half(bot), bot); ctx.closePath(); ctx.fill()
  ctx.strokeStyle = c.fg3; ctx.lineWidth = 1.5
  for (const y of [top + 18, bot - 26]) { ctx.beginPath(); ctx.moveTo(cx - half(y), y); ctx.lineTo(cx + half(y), y); ctx.stroke() }
  ctx.fillStyle = c.fg
  for (const [y, s] of [[top + 4, 0.6], [bot - 40, 1]]) for (let k = -1; k <= 1; k++) ctx.fillRect(cx + k * 7 * s - 1.5, y - 22 * s, 3 * s, 22 * s)
  // pitch map of earlier deliveries
  const rnd = mulberry(3)
  const n = Math.floor(t / 1.6)
  for (let i = Math.max(0, n - 14); i < n; i++) {
    const r2 = mulberry(i + 1)
    const by = top + (0.45 + r2() * 0.3) * (bot - top), bx = cx + (r2() - 0.5) * half(by) * 1.2
    ctx.globalAlpha = 0.25 + 0.6 * ((i - n + 14) / 14)
    ctx.fillStyle = r2() > 0.6 ? c.accent : c.fg3
    ctx.beginPath(); ctx.arc(bx, by, 4, 0, TAU); ctx.fill()
  }
  ctx.globalAlpha = 1
  void rnd
  // current delivery
  const r2 = mulberry(n + 1)
  const by = top + (0.45 + r2() * 0.3) * (bot - top), bx = cx + (r2() - 0.5) * half(by) * 1.2
  const p = (t % 1.6) / 1.6
  const pos = (q) => {
    const sy = top + 10, ey = bot - 30
    if (q < 0.6) { const k = q / 0.6; return [cx + (bx - cx) * k, sy + (by - sy) * k - Math.sin(k * Math.PI) * h * 0.18] }
    const k = (q - 0.6) / 0.4
    return [bx + (cx - bx) * k * 0.6, by + (ey - by) * k - Math.sin(k * Math.PI) * h * 0.08]
  }
  for (let i = 10; i >= 0; i--) {
    const q = p - i * 0.018
    if (q < 0) continue
    const [x, y] = pos(q)
    ctx.globalAlpha = 1 - i / 11
    ctx.fillStyle = c.accent
    ctx.beginPath(); ctx.arc(x, y, 6 - i * 0.35, 0, TAU); ctx.fill()
  }
  ctx.globalAlpha = 1
  ctx.font = mono(11); ctx.fillStyle = c.fg3; ctx.textBaseline = 'bottom'
  ctx.fillText('PITCH MAP', w * 0.05, h * 0.95)
}

/* Stock Price Analyzer: scrolling candles and a forecast band ahead */
function stock(ctx, w, h, t, c) {
  const rnd = mulberry(21)
  const N = 200
  const series = []
  let v = 0.5
  for (let i = 0; i < N; i++) { v += (rnd() - 0.48) * 0.06; v = Math.max(0.15, Math.min(0.85, v)); series.push(v) }
  ctx.strokeStyle = c.line; ctx.lineWidth = 1
  for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(0, (h * i) / 5); ctx.lineTo(w, (h * i) / 5); ctx.stroke() }
  const cw = 14, vis = Math.floor((w * 0.68) / cw)
  const shift = t * 2.2
  const start = Math.floor(shift) % (N - vis - 2)
  const off = (shift % 1) * cw
  const Y = (x) => h * 0.08 + (1 - x) * h * 0.84
  let last = 0
  for (let i = 0; i < vis; i++) {
    const a = series[start + i], b = series[start + i + 1]
    const x = i * cw - off + 6
    const up = b >= a
    ctx.strokeStyle = ctx.fillStyle = up ? c.fg : c.accent
    ctx.globalAlpha = 0.85
    ctx.beginPath(); ctx.moveTo(x + 4, Y(Math.max(a, b) + 0.03)); ctx.lineTo(x + 4, Y(Math.min(a, b) - 0.03)); ctx.stroke()
    ctx.fillRect(x, Y(Math.max(a, b)), 8, Math.max(2, Math.abs(Y(a) - Y(b))))
    last = b
  }
  ctx.globalAlpha = 1
  const x0 = vis * cw - off + 6
  const rnd2 = mulberry(start)
  const fc = [[x0, Y(last)]]
  let fv = last
  for (let i = 1; i <= 8; i++) { fv += (rnd2() - 0.45) * 0.05; fc.push([x0 + (i * (w - x0)) / 8, Y(fv)]) }
  ctx.fillStyle = c.accent + '22'
  ctx.beginPath()
  fc.forEach(([x, y], i) => (i ? ctx.lineTo(x, y - i * 6) : ctx.moveTo(x, y)))
  for (let i = fc.length - 1; i >= 0; i--) ctx.lineTo(fc[i][0], fc[i][1] + i * 6)
  ctx.closePath(); ctx.fill()
  ctx.strokeStyle = c.accent; ctx.lineWidth = 2; ctx.setLineDash([6, 5])
  ctx.beginPath(); fc.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.setLineDash([])
  ctx.strokeStyle = c.fg3; ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0, h); ctx.stroke()
  ctx.font = mono(11); ctx.fillStyle = c.accent; ctx.textBaseline = 'top'
  ctx.fillText('FORECAST', x0 + 8, 10)
}

/* Email Spam Detector: messages drop in and get sorted into inbox or spam */
function spam(ctx, w, h, t, c) {
  const bins = [[w * 0.25, 'INBOX', c.fg], [w * 0.75, 'SPAM', c.accent]]
  ctx.font = mono(11); ctx.textBaseline = 'top'; ctx.textAlign = 'center'
  for (const [x, label, col] of bins) {
    ctx.strokeStyle = col; ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(x - 60, h * 0.74); ctx.lineTo(x - 50, h * 0.92); ctx.lineTo(x + 50, h * 0.92); ctx.lineTo(x + 60, h * 0.74); ctx.stroke()
    ctx.fillStyle = col; ctx.fillText(label, x, h * 0.94 - 2)
  }
  ctx.textAlign = 'left'
  ctx.strokeStyle = c.line; ctx.setLineDash([3, 5])
  ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.06); ctx.lineTo(w * 0.5, h * 0.36); ctx.stroke(); ctx.setLineDash([])
  ctx.fillStyle = c.fg3; ctx.fillText('CLASSIFIER', w * 0.5 + 8, h * 0.38)
  const n = Math.floor(t / 0.55)
  for (let i = n - 5; i <= n; i++) {
    if (i < 0) continue
    const age = t - i * 0.55
    if (age > 2.6) continue
    const r = mulberry(i + 7)
    const isSpam = r() > 0.55
    const tx = isSpam ? w * 0.75 : w * 0.25
    let x, y
    if (age < 1) { x = w * 0.5; y = h * 0.04 + age * h * 0.34 }
    else { const k = Math.min(1, (age - 1) / 1.1); const e = 1 - (1 - k) * (1 - k); x = w * 0.5 + (tx - w * 0.5) * e; y = h * 0.38 + e * h * 0.42 - Math.sin(k * Math.PI) * 30 }
    const col = age > 1 && isSpam ? c.accent : c.fg
    ctx.globalAlpha = age > 2.2 ? 1 - (age - 2.2) / 0.4 : 1
    ctx.strokeStyle = col; ctx.fillStyle = c.bg2; ctx.lineWidth = 1.6
    rr(ctx, x - 20, y - 13, 40, 26, 4); ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(x - 20, y - 12); ctx.lineTo(x, y + 2); ctx.lineTo(x + 20, y - 12); ctx.stroke()
  }
  ctx.globalAlpha = 1
}

/* Frontend Battle: a layout assembling against a countdown */
function battle(ctx, w, h, t, c) {
  const cycle = 7, p = (t % cycle) / cycle
  const fx = w * 0.06, fy = h * 0.1, fw = w * 0.58, fh = h * 0.8
  ctx.strokeStyle = c.line; ctx.lineWidth = 1.5
  rr(ctx, fx, fy, fw, fh, 10); ctx.stroke()
  const blocks = [
    [0.05, 0.05, 0.9, 0.1], [0.05, 0.2, 0.55, 0.32], [0.65, 0.2, 0.3, 0.32],
    [0.05, 0.57, 0.28, 0.24], [0.36, 0.57, 0.28, 0.24], [0.67, 0.57, 0.28, 0.24], [0.05, 0.86, 0.9, 0.08],
  ]
  blocks.forEach(([x, y, bw, bh], i) => {
    const k = Math.max(0, Math.min(1, (p * 1.4 - i * 0.12) / 0.14))
    if (k <= 0) return
    const e = 1 - Math.pow(1 - k, 3)
    ctx.globalAlpha = e
    ctx.fillStyle = i === 1 ? c.accent : c.fg3
    rr(ctx, fx + x * fw, fy + y * fh + (1 - e) * 24, bw * fw, bh * fh, 6); ctx.fill()
  })
  ctx.globalAlpha = 1
  const cx = w * 0.82, cy = h * 0.42, R = Math.min(w * 0.13, h * 0.24)
  ctx.lineWidth = 6; ctx.strokeStyle = c.line
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke()
  ctx.strokeStyle = c.accent; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - p)); ctx.stroke(); ctx.lineCap = 'butt'
  const secs = Math.ceil((1 - p) * 90)
  ctx.fillStyle = c.fg; ctx.font = `800 italic ${Math.round(R * 0.5)}px Kanit, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText(`${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, cx, cy + 2)
  ctx.font = mono(11); ctx.fillStyle = c.fg3; ctx.fillText('ROUND 1', cx, cy + R + 22)
  ctx.textAlign = 'left'
}

/* Quiz App: options get picked, the answer checks in, progress fills */
function quiz(ctx, w, h, t, c) {
  const cycle = 2.4, q = Math.floor(t / cycle), p = (t % cycle) / cycle
  const r = mulberry(q + 3)
  const correct = Math.floor(r() * 4), pick = r() > 0.3 ? correct : (correct + 1) % 4
  const x = w * 0.12, cw = w * 0.76
  ctx.fillStyle = c.fg
  rr(ctx, x, h * 0.1, cw * 0.85, 12, 6); ctx.fill()
  ctx.fillStyle = c.fg3
  rr(ctx, x, h * 0.1 + 20, cw * 0.55, 10, 5); ctx.fill()
  for (let i = 0; i < 4; i++) {
    const y = h * 0.3 + i * h * 0.13
    const chosen = p > 0.35 && i === pick
    const reveal = p > 0.6
    const col = reveal && i === correct ? c.accent : chosen ? c.fg : c.line
    ctx.lineWidth = 2; ctx.strokeStyle = col
    ctx.fillStyle = reveal && i === correct ? c.accent + '22' : 'transparent'
    rr(ctx, x, y, cw, h * 0.1, 10); ctx.fill(); ctx.stroke()
    ctx.fillStyle = c.fg3
    rr(ctx, x + 44, y + h * 0.05 - 4, cw * (0.3 + ((i * 37) % 30) / 100), 8, 4); ctx.fill()
    ctx.strokeStyle = col
    ctx.beginPath(); ctx.arc(x + 22, y + h * 0.05, 7, 0, TAU); ctx.stroke()
    if (reveal && i === correct) {
      ctx.strokeStyle = c.accent; ctx.lineWidth = 2.5
      ctx.beginPath(); ctx.moveTo(x + 18, y + h * 0.05); ctx.lineTo(x + 21, y + h * 0.05 + 4); ctx.lineTo(x + 27, y + h * 0.05 - 4); ctx.stroke()
    }
  }
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i < (q % 10) + (p > 0.6 ? 1 : 0) ? c.accent : c.line
    rr(ctx, x + i * (cw / 10), h * 0.86, cw / 10 - 4, 6, 3); ctx.fill()
  }
}

/* Login / Register: credentials typed in, the lock opens */
function login(ctx, w, h, t, c) {
  const cycle = 4.2, p = (t % cycle) / cycle
  const fw = Math.min(w * 0.6, 300), x = (w - fw) / 2
  const lx = w / 2, ly = h * 0.2
  const open = p > 0.72
  ctx.strokeStyle = open ? c.accent : c.fg; ctx.lineWidth = 4
  ctx.beginPath(); ctx.arc(lx, ly - 4 - (open ? 8 : 0), 14, Math.PI, 0); ctx.lineTo(lx + 14, ly + 4 - (open ? 8 : 0)); ctx.stroke()
  ctx.fillStyle = open ? c.accent : c.fg
  rr(ctx, lx - 20, ly, 40, 30, 6); ctx.fill()
  ctx.fillStyle = c.bg2; ctx.beginPath(); ctx.arc(lx, ly + 14, 4, 0, TAU); ctx.fill()
  const field = (y, active) => { ctx.strokeStyle = active ? c.accent : c.line; ctx.lineWidth = 2; rr(ctx, x, y, fw, h * 0.12, 10); ctx.stroke() }
  const y1 = h * 0.38, y2 = h * 0.56
  field(y1, p < 0.3); field(y2, p >= 0.3 && p < 0.62)
  const u = Math.min(1, p / 0.28)
  ctx.fillStyle = c.fg; rr(ctx, x + 16, y1 + h * 0.06 - 4, (fw * 0.55) * u, 8, 4); ctx.fill()
  const dots = Math.floor(Math.max(0, Math.min(1, (p - 0.3) / 0.3)) * 8)
  for (let i = 0; i < dots; i++) { ctx.beginPath(); ctx.arc(x + 22 + i * 16, y2 + h * 0.06, 4.5, 0, TAU); ctx.fill() }
  const press = p > 0.64 && p < 0.7
  ctx.fillStyle = open ? c.accent : c.fg
  rr(ctx, x + (press ? 3 : 0), h * 0.75 + (press ? 2 : 0), fw - (press ? 6 : 0), h * 0.12, 10); ctx.fill()
  ctx.fillStyle = c.bg2; ctx.font = mono(12); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText(open ? 'WELCOME BACK' : 'SIGN IN', w / 2, h * 0.81)
  ctx.textAlign = 'left'
}

function fallback(ctx, w, h, t, c) {
  for (let i = 0; i < 40; i++) {
    const r = mulberry(i + 1)
    ctx.fillStyle = i % 5 ? c.fg3 : c.accent
    ctx.beginPath(); ctx.arc(r() * w + Math.sin(t + i) * 10, r() * h + Math.cos(t + i) * 10, 3, 0, TAU); ctx.fill()
  }
}

const BY_TITLE = {
  'SherySense AI': code, CyberSentinel: radar, Metrops: metro, 'AI Cricket Coach': cricket,
  'Stock Price Analyzer': stock, 'Email Spam Detector': spam, 'Frontend Battle R1': battle,
  'Quiz App': quiz, 'Login / Register': login,
}
export const visualFor = (title) => BY_TITLE[title] || fallback

export function themeColors() {
  const s = getComputedStyle(document.documentElement)
  const v = (n) => s.getPropertyValue(n).trim()
  return { fg: v('--fg'), fg3: v('--fg-3'), line: v('--line-2'), accent: v('--accent'), bg2: v('--panel-solid') }
}
