import { useEffect } from 'react'
import Lenis from 'lenis'

let instance = null
export const getLenis = () => instance

export function useLenis(enabled = true) {
  useEffect(() => {
    if (!enabled) return
    const lenis = new Lenis({ lerp: 0.075, smoothWheel: true, wheelMultiplier: 0.9 })
    instance = lenis
    let raf = 0
    const loop = (t) => { lenis.raf(t); raf = requestAnimationFrame(loop) }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); lenis.destroy(); instance = null }
  }, [enabled])
}
