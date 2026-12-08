import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Toaster } from 'react-hot-toast'
import { useLenis, getLenis } from './hooks/useLenis'
import { initialTheme, applyTheme, switchTheme } from './lib/theme'
import World from './components/World'
import Scene, { STATIONS, KEYFRAMES } from './components/Scene'
import Intro from './components/Intro'
import Navbar from './components/Navbar'

// three.js is loaded separately so the intro can start before it arrives
const Stage3D = lazy(() => import('./components/Stage3D'))

const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function App() {
  const [theme, setTheme] = useState(initialTheme)
  const [introDone, setIntroDone] = useState(reduced)
  const [revealed, setRevealed] = useState(reduced)
  const [assemble, setAssemble] = useState(reduced)
  const [active, setActive] = useState('home')
  const heroTitleRef = useRef(null)
  const hudLabel = useRef(null)
  const hudBar = useRef(null)
  const hudZ = useRef(null)
  const flat = reduced

  useLenis(!flat)

  useEffect(() => { applyTheme(theme) }, [theme])

  // lock scrolling while the intro plays
  useEffect(() => {
    if (introDone) { getLenis()?.start(); document.documentElement.style.overflow = ''; return }
    window.scrollTo(0, 0)
    document.documentElement.style.overflow = 'hidden'
    getLenis()?.stop()
  }, [introDone])

  const onReveal = useCallback(() => {
    setRevealed(true)
    setTimeout(() => setAssemble(true), 350)
  }, [])

  const toggleTheme = (el) => {
    const next = theme === 'dark' ? 'light' : 'dark'
    switchTheme(next, el).then(() => setTheme(next))
  }

  const scrollTo = useCallback((id) => {
    if (flat) { document.getElementById(id)?.scrollIntoView({ behavior: 'auto' }); return }
    const s = STATIONS.find((x) => x.id === id)
    if (!s) return
    const y = (s.u + (id === 'home' ? 0 : 0.15)) * innerHeight
    const lenis = getLenis()
    if (lenis) lenis.scrollTo(y, { duration: Math.min(4, 1.2 + Math.abs(y - scrollY) / innerHeight * 0.25) })
    else window.scrollTo(0, y)
  }, [flat])

  const lastActive = useRef('home')
  const onFrame = useCallback((u, cam) => {
    let cur = STATIONS[0]
    for (const s of STATIONS) if (u >= s.u - 0.5) cur = s
    if (cur.id !== lastActive.current) { lastActive.current = cur.id; setActive(cur.id) }
    const total = KEYFRAMES[KEYFRAMES.length - 1].u
    if (hudBar.current) hudBar.current.style.transform = `scaleX(${Math.min(1, u / total)})`
    if (hudLabel.current) hudLabel.current.textContent = cur.label
    if (hudZ.current) hudZ.current.textContent = `z ${Math.round(cam.z)}`
  }, [])

  return (
    <>
      <a href="#contact" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[90] btn" onClick={(e) => { e.preventDefault(); scrollTo('contact') }}>
        Skip to contact
      </a>

      {!introDone && (
        <Intro heroTitleRef={heroTitleRef} onReveal={onReveal} onDone={() => setIntroDone(true)} />
      )}

      <Navbar theme={theme} onToggleTheme={toggleTheme} active={active} revealed={revealed} scrollTo={scrollTo} />

      <main>
        <World keyframes={KEYFRAMES} flat={flat} onFrame={onFrame} backdrop={<Suspense fallback={null}><Stage3D /></Suspense>}>
          <Scene heroTitleRef={heroTitleRef} revealed={revealed} titleShown={introDone} assemble={assemble} flat={flat} scrollTo={scrollTo} />
        </World>
      </main>

      {!flat && (
        <div className="hud transition-opacity duration-700" style={{ opacity: introDone ? 1 : 0 }} aria-hidden="true">
          <span ref={hudLabel}>Home</span>
          <span className="hud-bar"><i ref={hudBar} style={{ transform: 'scaleX(0)' }} /></span>
          <span ref={hudZ}>z 0</span>
        </div>
      )}

      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: 'var(--panel-solid)',
            color: 'var(--fg)',
            border: '1px solid var(--line-2)',
            fontFamily: 'var(--font-body)',
            fontSize: '14px',
            borderRadius: '999px',
          },
        }}
      />
    </>
  )
}
