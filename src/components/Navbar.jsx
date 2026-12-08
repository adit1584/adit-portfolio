import { useRef, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { STATIONS } from './Scene'

export default function Navbar({ theme, onToggleTheme, active, revealed, scrollTo }) {
  const orbRef = useRef(null)
  const [open, setOpen] = useState(false)

  const go = (id) => { setOpen(false); scrollTo(id) }

  return (
    <>
      <nav className="nav transition-opacity duration-700" style={{ opacity: revealed ? 1 : 0 }} aria-label="Primary">
        <button className="nav-name py-3" onClick={() => go('home')}>Adit Kolhe</button>
        <div className="nav-links">
          {STATIONS.map((s) => (
            <button key={s.id} className="nav-link" aria-current={active === s.id ? 'true' : undefined} onClick={() => go(s.id)}>
              {s.label}
            </button>
          ))}
          <button className="menu-btn" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen((v) => !v)}>
            {open ? 'Close' : 'Menu'}
          </button>
          <button
            ref={orbRef}
            className="orb"
            onClick={() => onToggleTheme(orbRef.current)}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun strokeWidth={2} aria-hidden="true" /> : <Moon strokeWidth={2} aria-hidden="true" />}
          </button>
        </div>
      </nav>
      {open && (
        <div id="mobile-menu" className="mobile-menu">
          {STATIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} onClick={(e) => { e.preventDefault(); go(s.id) }}>{s.label}</a>
          ))}
        </div>
      )}
    </>
  )
}
