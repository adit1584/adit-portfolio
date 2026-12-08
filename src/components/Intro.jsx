import { useEffect, useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'

/*
 * Intro (intro reel):
 * a lone dot glows in the dark, a short bar swings off it like a pen and
 * writes ADIT KOLHE; the letters flip one by one into PORTFOLIO, and the
 * word glides down into the hero headline while the page fades in behind.
 */
const NAME = 'ADIT KOLHE'
const TARGET = 'PORTFOLIO'

export default function Intro({ heroTitleRef, onReveal, onDone }) {
  const rootRef = useRef(null)
  const wordRef = useRef(null)
  const dotRef = useRef(null)
  const barRef = useRef(null)
  const glowRef = useRef(null)
  const tlRef = useRef(null)
  const doneRef = useRef(false)

  useLayoutEffect(() => {
    const chars = [...wordRef.current.querySelectorAll('.intro-char')]
    const dot = dotRef.current, bar = barRef.current
    const wordBox = wordRef.current.getBoundingClientRect()
    // measure before any transforms are applied
    const spots = chars.map((c) => {
      const r = c.getBoundingClientRect()
      return { x: r.right - wordBox.left + 14, y: r.top + r.height * 0.72 - wordBox.top }
    })
    const rightOf = (i) => spots[i]

    gsap.set(chars, { opacity: 0, y: 18, scale: 0.7, filter: 'blur(8px)' })
    gsap.set(dot, { left: wordBox.width / 2 - 6, top: wordBox.height / 2 - 6, scale: 0 })
    gsap.set(bar, { opacity: 0, rotate: -35 })
    gsap.set(glowRef.current, { opacity: 0, scale: 0.6 })

    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
    tlRef.current = tl

    tl.to(glowRef.current, { opacity: 1, scale: 1, duration: 1.2 }, 0)
      .to(dot, { scale: 1, duration: 0.5, ease: 'back.out(3)' }, 0.15)
      .to(dot, { scale: 0.75, duration: 0.25, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 0.7)

    // the pen: bar swings while the dot writes each letter
    let t = 1.25
    chars.forEach((c, i) => {
      const p = rightOf(i)
      tl.to(dot, { left: p.x - 6, top: p.y - 6, duration: 0.14, ease: 'power2.inOut' }, t)
        .set(bar, { left: p.x + 4, top: p.y - 3 }, t)
        .to(bar, { opacity: 1, rotate: i % 2 ? 22 : -28, duration: 0.14, ease: 'power2.inOut' }, t)
        .to(c, { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: 0.38 }, t + 0.04)
      t += c.textContent.trim() ? 0.12 : 0.06
    })
    tl.to([dot, bar], { opacity: 0, scale: 0.4, duration: 0.3, ease: 'power2.in' }, t + 0.25)

    // letter flip: ADIT KOLHE -> PORTFOLIO
    t += 0.5
    chars.forEach((c, i) => {
      const next = TARGET[i] ?? ''
      tl.to(c, { rotateX: 90, duration: 0.12, ease: 'power2.in' }, t + i * 0.07)
        .call(() => { c.textContent = next; if (!next) c.style.display = 'none' }, null, t + i * 0.07 + 0.12)
        .to(c, { rotateX: 0, duration: 0.22, ease: 'back.out(2)' }, t + i * 0.07 + 0.12)
    })
    t += chars.length * 0.07 + 0.55

    // glide into the hero headline (FLIP)
    tl.call(() => {
      onReveal?.()
      const from = wordRef.current.getBoundingClientRect()
      const to = heroTitleRef.current.getBoundingClientRect()
      const s = to.height / from.height
      gsap.to(wordRef.current, {
        x: to.left + to.width / 2 - (from.left + from.width / 2),
        y: to.top + to.height / 2 - (from.top + from.height / 2),
        scale: s,
        duration: 1.1,
        ease: 'expo.inOut',
      })
      gsap.to([rootRef.current], { backgroundColor: 'rgba(0,0,0,0)', duration: 0.9, delay: 0.25, ease: 'power2.inOut' })
      gsap.to(glowRef.current, { opacity: 0, duration: 0.6 })
    }, null, t)
    tl.call(() => finish(), null, t + 1.15)

    return () => tl.kill()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function finish() {
    if (doneRef.current) return
    doneRef.current = true
    onDone?.()
  }

  function skip() {
    tlRef.current?.kill()
    onReveal?.()
    finish()
  }

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') skip() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div ref={rootRef} className="intro" aria-hidden="true">
      <div ref={glowRef} className="intro-glow" />
      <div ref={wordRef} className="intro-word chrome-type" style={{ fontSize: 'clamp(52px, 12vw, 190px)', perspective: 600 }}>
        {[...NAME].map((ch, i) => (
          <span key={i} className="intro-char chrome-text">{ch === ' ' ? ' ' : ch}</span>
        ))}
        <span ref={dotRef} className="intro-dot" />
        <span ref={barRef} className="intro-bar" />
      </div>
      <button className="intro-skip" onClick={skip} aria-hidden="false">Skip intro</button>
    </div>
  )
}
