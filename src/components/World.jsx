import { createContext, useContext, useEffect, useLayoutEffect, useRef } from 'react'

/*
 * 3D travel engine (3d travel reel).
 * Every section is an object in one CSS 3D space. Scrolling moves a camera
 * through that space between "look" keyframes (auto-fit to each object's
 * size) and free "fly" keyframes, with eased acceleration so it travels
 * rather than slides. Objects fade in from the distance and fade out as the
 * camera flies through them.
 */

const WorldCtx = createContext(null)
const GroupCtx = createContext(null)

export function Obj({ id, pos = [0, 0, 0], ry = 0, rx = 0, orbit, kind = 'content', group = false, fit, spin, motion, far, fadeLen, noScale, className = '', innerClassName = '', innerStyle, label, children }) {
  const reg = useContext(WorldCtx)
  const parent = useContext(GroupCtx)
  const ref = useRef(null)
  useLayoutEffect(() => {
    const entry = { el: ref.current, id, pos, ry, rx, orbit, kind, group, fit, spin, motion, far, fadeLen, noScale, parent, live: false }
    reg.add(entry)
    return () => reg.remove(entry)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div ref={ref} id={id} className={`obj ${group ? 'group' : ''} ${kind} ${className}`} aria-label={label} role={label ? 'region' : undefined}>
      {group ? (
        <GroupCtx.Provider value={{ pos, id }}>{children}</GroupCtx.Provider>
      ) : (
        <div className={`obj-inner ${innerClassName}`} style={innerStyle}>{children}</div>
      )}
    </div>
  )
}

const D2R = Math.PI / 180
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

export function useWorldRenderer() {
  return useContext(WorldCtx)
}

export default function World({ keyframes, flat, onFrame, backdrop, children }) {
  const trackRef = useRef(null)
  const camRef = useRef(null)
  const viewRef = useRef(null)
  const regRef = useRef(null)
  if (!regRef.current) {
    const entries = new Set()
    const renderers = new Set()
    regRef.current = {
      entries, add: (e) => entries.add(e), remove: (e) => entries.delete(e),
      // WebGL layers render inside the same frame, with the same camera as the CSS world
      renderers, addRenderer: (fn) => { renderers.add(fn); return () => renderers.delete(fn) },
    }
  }

  useEffect(() => {
    if (flat) return
    const reg = regRef.current
    let S = 1, P = 1000, VW = innerWidth, VH = innerHeight
    let resolved = [] // keyframes with concrete camera values
    let raf = 0
    const mouse = { x: 0, y: 0, sx: 0, sy: 0 }

    const byId = () => {
      const m = {}
      reg.entries.forEach((e) => { if (e.id) m[e.id] = e })
      return m
    }

    function worldPos(e) {
      if (!e.parent) return [e.pos[0] * S, e.pos[1] * (e.noScale ? 1 : S), e.pos[2]]
      // group children use fixed pixel offsets so walls and posters stay aligned
      const p = e.parent.pos
      if (e.orbit) return [p[0] * S, p[1] * S, p[2]]
      return [p[0] * S + e.pos[0], p[1] * S + e.pos[1], p[2] + e.pos[2]]
    }

    function baseTransform(e, extraSpin = 0) {
      if (e.orbit) {
        const r = Math.max(e.orbit.r * S, e.orbit.min || 0)
        return `rotateY(${e.orbit.angle + extraSpin}deg) translate3d(0px, ${e.pos[1] || 0}px, ${r}px)`
      }
      const k = e.parent ? 1 : S
      const x = e.pos[0] * k, y = e.pos[1] * (e.noScale ? 1 : k), z = e.pos[2]
      return `translate3d(${x}px, ${y}px, ${z}px) rotateY(${e.ry + extraSpin}deg) rotateX(${e.rx}deg)`
    }

    function layout() {
      VW = innerWidth; VH = innerHeight
      S = Math.max(0.34, Math.min(1, VW / 1440))
      P = VW < 700 ? 800 : 1000
      viewRef.current.style.setProperty('--persp', P + 'px')
      reg.entries.forEach((e) => { e.el.style.transform = baseTransform(e) })

      const ids = byId()
      resolved = keyframes.map((k) => {
        if (k.look) {
          const e = ids[k.look]
          if (!e) return { u: k.u, x: 0, y: 0, z: 0, yaw: 0, roll: k.roll || 0 }
          const [ox, oy, oz] = worldPos(e)
          let w, h
          if (k.fitFrom) {
            // size of another object (e.g. the front card of a deck) plus padding
            const inner = ids[k.fitFrom]?.el.firstElementChild
            w = (inner?.offsetWidth || 640) + (k.pad?.[0] || 0); h = (inner?.offsetHeight || 500) + (k.pad?.[1] || 0)
          } else if (k.fit) [w, h] = [k.fit[0] * (k.fitScale === false ? 1 : S), k.fit[1] * (k.fitScale === false ? 1 : S)]
          else {
            const inner = e.el.firstElementChild
            w = inner?.offsetWidth || 800; h = inner?.offsetHeight || 600
          }
          const scale = k.d === 0 ? 1 : Math.min(1, (VW * 0.92) / w, (VH * 0.8) / h)
          const d = k.d === 0 ? 0 : P / scale - P + (k.extraD || 0)
          const yaw = -(e.ry || 0) * D2R
          const tz = oz + (k.dz || 0)
          const off = k.offset || [0, 0]
          return { u: k.u, x: ox + off[0] - d * Math.sin(yaw), y: oy + off[1] + (k.dy || 0) * S, z: tz + d * Math.cos(yaw), yaw, roll: k.roll || 0 }
        }
        return { u: k.u, x: (k.x || 0) * S, y: (k.y || 0) * S, z: k.z, yaw: (k.yaw || 0) * D2R, roll: k.roll || 0 }
      })
      trackRef.current.style.height = (resolved[resolved.length - 1].u + 1) * VH + 'px'
    }

    function sample(u) {
      const r = resolved
      if (u <= r[0].u) return r[0]
      for (let i = 0; i < r.length - 1; i++) {
        const a = r[i], b = r[i + 1]
        if (u <= b.u) {
          const t = b.u === a.u ? 1 : easeInOut((u - a.u) / (b.u - a.u))
          return {
            x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t,
            yaw: a.yaw + (b.yaw - a.yaw) * t, roll: a.roll + (b.roll - a.roll) * t,
          }
        }
      }
      return r[r.length - 1]
    }

    function frame() {
      raf = requestAnimationFrame(frame)
      const u = window.scrollY / VH
      const c = sample(u)
      mouse.sx += (mouse.x - mouse.sx) * 0.05
      mouse.sy += (mouse.y - mouse.sy) * 0.05
      const yaw = c.yaw + mouse.sx * 0.02
      const cx = c.x + mouse.sx * 24 * S, cy = c.y + mouse.sy * 16 * S
      const rx = -mouse.sy * 0.8
      camRef.current.style.transform =
        `rotateZ(${c.roll}deg) rotateY(${yaw / D2R}deg) rotateX(${rx}deg) translate3d(${-cx}px, ${-cy}px, ${-c.z}px)`
      if (reg.renderers.size) {
        const view = { u, x: cx, y: cy, z: c.z, yaw, roll: c.roll, rx, P, S, VW, VH }
        reg.renderers.forEach((fn) => fn(view))
      }

      const sin = Math.sin(yaw), cos = Math.cos(yaw)
      const nearStart = P * 0.12, nearLen = P * 0.5
      reg.entries.forEach((e) => {
        if (e.group) {
          if (e.spin) e.el.style.transform = baseTransform(e, e.spin(u))
          return
        }
        let m = null
        if (e.motion) {
          m = e.motion(u)
          e.el.style.transform = baseTransform(e) + ` translate3d(${m.x}px, ${m.y}px, ${m.z}px) rotateY(${m.ry || 0}deg) rotateX(${m.rx || 0}deg) rotateZ(${m.rz || 0}deg)`
        }
        const [wx, , wz] = worldPos(e)
        const dx = wx - cx, dz = wz - c.z
        const zv = -dx * sin + dz * cos
        let o = 1
        if (zv > nearStart) o = 1 - (zv - nearStart) / nearLen
        // how far ahead an object starts to appear, and over what distance it fades in
        const far = e.far ?? (e.kind === 'deco' ? 2600 : 2200)
        const len = e.fadeLen ?? (e.kind === 'deco' ? 1800 : 1400)
        if (zv < -far) o = Math.min(o, 1 - (-zv - far) / len)
        if (m) o *= m.o
        o = Math.max(0, Math.min(1, o))
        const q = Math.round(o * 50) / 50
        const active = m ? m.active : q >= 0.6
        if (q !== e.o || active !== e.active || (m && m.live && !e.live)) {
          e.o = q
          e.active = active
          e.el.style.opacity = q
          e.el.style.visibility = q <= 0 ? 'hidden' : 'visible'
          e.el.style.pointerEvents = active ? '' : 'none'
          if (!e.live && q > 0.55 && (!m || m.live)) { e.live = true; e.el.classList.add('is-live') }
        }
      })
      onFrame?.(u, c)
    }

    function onMove(e) {
      mouse.x = (e.clientX / innerWidth) * 2 - 1
      mouse.y = (e.clientY / innerHeight) * 2 - 1
    }

    layout()
    // fonts change sizes: re-fit once they are ready
    document.fonts?.ready.then(layout)
    const onResize = () => layout()
    window.addEventListener('resize', onResize)
    window.addEventListener('pointermove', onMove, { passive: true })
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointermove', onMove)
    }
  }, [flat, keyframes, onFrame])

  return (
    <WorldCtx.Provider value={regRef.current}>
      <div ref={trackRef} className={`world-track ${flat ? 'world-flat' : ''}`}>
        <div ref={viewRef} className="world-viewport">
          {!flat && backdrop}
          <div ref={camRef} className="world-camera">{children}</div>
        </div>
      </div>
    </WorldCtx.Provider>
  )
}
