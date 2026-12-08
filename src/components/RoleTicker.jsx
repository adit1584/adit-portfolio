import { useEffect, useState } from 'react'

/*
 * Rotating role line on the landing page. Each role rolls out letter by
 * letter (upward) while the next one rolls in from below, then waits.
 */
const HOLD = 2600

function Word({ text, className }) {
  return (
    <span className={`rt-word ${className || ''}`}>
      {[...text].map((ch, i) => (
        <span key={i} className="rt-c" style={{ '--i': i }}>{ch === ' ' ? ' ' : ch}</span>
      ))}
    </span>
  )
}

export default function RoleTicker({ roles, running }) {
  const [cur, setCur] = useState(0)
  const [prev, setPrev] = useState(null)

  useEffect(() => {
    if (!running) return
    let out
    const id = setInterval(() => {
      setCur((c) => {
        setPrev(c)
        return (c + 1) % roles.length
      })
      clearTimeout(out)
      // once the old role has rolled out, park it below, ready to roll in again
      out = setTimeout(() => setPrev(null), 900)
    }, HOLD)
    return () => { clearInterval(id); clearTimeout(out) }
  }, [running, roles.length])

  return (
    <p className="role-ticker" aria-hidden="true">
      {roles.map(([a, b], k) => (
        <span key={k} className={`rt-line ${k === cur ? 'in' : k === prev ? 'out' : 'wait'}`}>
          <Word text={a} className="rt-a" />
          <Word text={b} className="rt-b serif" />
        </span>
      ))}
    </p>
  )
}
