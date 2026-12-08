import { useMemo } from 'react'
import toast from 'react-hot-toast'
import { ArrowUpRight, Copy } from 'lucide-react'
import { Obj } from './World'
import ParticlePortrait from './ParticlePortrait'
import LiquidReveal from './LiquidReveal'
import ProjectShowcase from './ProjectShowcase'
import { useSpotlight, CountUp, Gauge, Podium, OrbitBadge, Seal, LocalClock } from './Fx'
import RoleTicker from './RoleTicker'
import { profile, projects, skills, achievements, certifications, socials } from '../data/portfolioData'

/* ------------------------------------------------------------------ */
/* Camera route                                                        */
/* ------------------------------------------------------------------ */
const PX = 900 // x of the second half of the route, after the turn out of the tunnel

/* World layout in CSS px (y points down). The WebGL stage reads the same numbers. */
const N = projects.length
const DECK_Z = -10600
const ROOM_Z = DECK_Z - 2600

export const LAYOUT = {
  PX,
  FLOOR_Y: 620,
  about: [0, 0, -2600],
  skills: [0, 0, -4400],
  tunnel: { from: -5200, to: -7900 },
  projectsHead: [PX, 0, -9000],
  deck: [PX, 0, DECK_Z],
  room: [PX, 0, ROOM_Z],
  certs: [PX, 0, ROOM_Z - 3400],
  contact: [PX, 0, ROOM_Z - 6200],
}

/* ---- the project showcase ----
   The camera parks in front of the showcase; each scroll step moves to the
   next project, with a short hold so every project can be read. */
export const DECK = { u: 7.2, step: 0.85, n: N, hold: 0.55 }
const clamp01 = (t) => Math.max(0, Math.min(1, t))
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
export const deckF = (u) => Math.max(0, Math.min(N - 1 + DECK.hold - 0.05, (u - DECK.u) / DECK.step))
/** index of the card currently in front, as a smooth number (for the 3D counter) */
export const deckFront = (u) => {
  const f = deckF(u), b = Math.floor(f)
  return b + easeIO(clamp01((f - b - DECK.hold) / (1 - DECK.hold)))
}
export const deckU = (i) => DECK.u + i * DECK.step
const DECK_END = DECK.u + (N - 1 + DECK.hold - 0.05) * DECK.step

const ROOM_U = DECK_END + 1.2
const CERT_U = ROOM_U + 1.7
const CERT_HOLD = 1.4
const CONTACT_U = ROOM_U + 4.2

export const STATIONS = [
  { id: 'home', label: 'Home', u: 0 },
  { id: 'about', label: 'About', u: 1.3 },
  { id: 'skills', label: 'Skills', u: 2.9 },
  { id: 'projects', label: 'Projects', u: 6.2 },
  { id: 'achievements', label: 'Achievements', u: ROOM_U },
  { id: 'certs', label: 'Certs', u: CERT_U },
  { id: 'contact', label: 'Contact', u: CONTACT_U },
]

const DECK_VIEW = { look: 'project-index' }
export const KEYFRAMES = [
  { u: 0, look: 'home', d: 0 },
  { u: 0.3, look: 'home', d: 0 },
  { u: 1.3, look: 'about' },
  { u: 1.9, look: 'about' },
  { u: 2.9, look: 'skills' },
  { u: 3.2, look: 'skills' },
  { u: 4.2, x: 0, y: 0, z: -6100, roll: 12 },
  { u: 5.2, x: 380, y: 0, z: -8000, yaw: -6, roll: 0 },
  { u: 6.2, look: 'projects' },
  { u: 6.5, look: 'projects' },
  // park in front of the showcase and drift slowly while the projects change
  { u: DECK.u, ...DECK_VIEW, offset: [-50, 0] },
  { u: DECK_END, ...DECK_VIEW, offset: [50, 0] },
  { u: ROOM_U, look: 'ach-posters' },
  { u: ROOM_U + 0.6, look: 'ach-posters' },
  { u: CERT_U, look: 'certs', fit: [700, 860], fitScale: false, dy: -70 },
  { u: CERT_U + CERT_HOLD, look: 'certs', fit: [700, 860], fitScale: false, dy: -70 },
  { u: CONTACT_U, look: 'contact' },
]

const CERT_N = certifications.length + 1
export const certSpin = (u) => -Math.max(0, Math.min(1, (u - CERT_U) / CERT_HOLD)) * (360 / CERT_N) * (CERT_N - 1)

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */
function Extruded({ children, size, accent, className = '' }) {
  return <div className={`extrude ${accent ? 'accent' : ''} ${className}`} style={{ fontSize: size, whiteSpace: 'nowrap' }}>{children}</div>
}

function Hero({ heroTitleRef, revealed, titleShown, assemble, flat, scrollTo }) {
  return (
    <Obj id="home" pos={[0, 0, 0]} innerClassName="hero-plane" innerStyle={{ width: '100vw', height: '100vh', background: 'var(--bg)' }} label="Introduction">
      <ParticlePortrait assemble={assemble} instant={flat} />
      <div className="absolute inset-x-0 bottom-0 px-[var(--edge)] pb-[clamp(96px,14vh,150px)] flex items-end justify-between gap-8">
        <div>
          <h1 ref={heroTitleRef} className="chrome-type beam-text" style={{ fontSize: 'clamp(54px, 13.2vw, 250px)', opacity: titleShown ? 1 : 0 }}>
            PORTFOLIO
            <span className="sr-only">: {profile.name}, {profile.role} {profile.roleAccent} and {profile.role2} {profile.role2Accent}</span>
          </h1>
          <div
            className="mt-4 transition-all duration-700"
            style={{ opacity: revealed ? 1 : 0, transform: revealed ? 'none' : 'translateY(12px)' }}
          >
            <RoleTicker
              running={revealed && !flat}
              roles={[[profile.role, profile.roleAccent], [profile.role2, profile.role2Accent]]}
            />
          </div>
        </div>
        <div
          className="hidden md:flex flex-col items-end gap-4 pb-2 transition-opacity duration-700 delay-300"
          style={{ opacity: revealed ? 1 : 0 }}
        >
          <span className="mono text-[11px] uppercase tracking-[0.12em] flex items-center gap-2" style={{ color: 'var(--fg-2)' }}>
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: '#3ddc84' }} aria-hidden="true" />
            {profile.status}
          </span>
          <button className="btn ghost" onClick={() => scrollTo('contact')}>
            <ArrowUpRight size={16} strokeWidth={1.75} style={{ transform: 'rotate(90deg)' }} aria-hidden="true" /> Contact
          </button>
        </div>
      </div>
    </Obj>
  )
}

function About() {
  const small = typeof window !== 'undefined' && innerWidth < 640
  return (
    <Obj id="about" pos={LAYOUT.about} far={1400} fadeLen={900} label="About">
      <div className="panel fx p-6 md:p-12 grid md:grid-cols-[auto_1fr] gap-8 md:gap-12 items-center" style={{ width: 'min(1120px, 92vw)' }}>
        <div className="justify-self-center">
          <LiquidReveal width={small ? 200 : 340} height={small ? 244 : 414} />
          <p className="mono text-[11px] mt-3 text-center" style={{ color: 'var(--fg-3)' }}>Move your cursor over the portrait</p>
        </div>
        <div className="flex flex-col gap-6">
          <span className="station-label">01 / About</span>
          <h2 className="extrude" style={{ fontSize: 'clamp(40px, 6vw, 82px)' }}>
            Hello, I'm <span style={{ color: 'var(--accent)' }}>Adit.</span>
          </h2>
          {profile.bio.map((b) => (
            <p key={b} className="text-[16px] md:text-[18px] leading-relaxed max-w-[56ch]" style={{ color: 'var(--fg-2)' }}>{b}</p>
          ))}
          <dl className="grid grid-cols-3 gap-4 max-w-[480px]">
            {profile.stats.map((s) => (
              <div key={s.label} className="border-t pt-3" style={{ borderColor: 'var(--line-2)' }}>
                <dt className="sr-only">{s.label}</dt>
                <dd className="m-0">
                  <span className="block font-black text-[clamp(28px,3vw,40px)] leading-none" style={{ fontFamily: 'var(--font-display)' }}><CountUp value={s.value} /></span>
                  <span className="block mono text-[11px] mt-2 uppercase tracking-[0.08em]" style={{ color: 'var(--fg-3)' }}>{s.label}</span>
                </dd>
              </div>
            ))}
          </dl>
          <ul className="flex flex-col gap-3">
            {profile.education.map((e) => (
              <li key={e.title}>
                <p className="font-medium text-[15px]">{e.title}</p>
                <p className="mono text-[12px] mt-1" style={{ color: 'var(--fg-3)' }}>{e.sub}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Obj>
  )
}

function SkillsTunnel() {
  const list = useMemo(
    () => Object.entries(skills).flatMap(([cat, items]) => items.map((name) => ({ cat, name }))),
    []
  )
  const n = list.length
  const golden = 137.508 * (Math.PI / 180)
  return (
    <>
      <Obj id="skills" pos={LAYOUT.skills} label="Skills">
        <div className="text-center flex flex-col items-center gap-5" style={{ width: 'min(1000px, 92vw)' }}>
          <span className="station-label">02 / Skills</span>
          <Extruded size="clamp(56px, 11vw, 170px)">The <span style={{ color: 'var(--accent)' }}>stack</span></Extruded>
          <p className="serif italic text-[clamp(20px,2.4vw,30px)]" style={{ color: 'var(--fg-2)' }}>
            {n} languages, frameworks and tools. Keep scrolling to fly through them.
          </p>
          <ul className="skills-list">
            {list.map((s) => <li key={s.name} className="chip">{s.name}</li>)}
          </ul>
        </div>
      </Obj>
      {list.map((s, i) => {
        const a = i * golden
        const r = 540 + (i % 3) * 130
        const z = -5300 - (i / n) * 2500
        const size = s.cat === 'Languages' ? 40 : s.cat === 'Frameworks' ? 30 : 24
        return (
          <Obj key={s.name} kind="deco" far={250} fadeLen={700} pos={[Math.cos(a) * r, Math.sin(a) * r * 0.62, z]}>
            <span className="tag" data-cat={s.cat} style={{ fontSize: size }} aria-hidden="true">{s.name}</span>
          </Obj>
        )
      })}
    </>
  )
}

function Projects({ flat }) {
  return (
    <>
      <Obj id="projects" pos={LAYOUT.projectsHead} ry={10} far={1500} fadeLen={900} label="Projects">
        <div className="flex flex-col items-start gap-4" style={{ width: 'min(1000px, 92vw)' }}>
          <span className="station-label">03 / Projects</span>
          <Extruded size="clamp(56px, 11vw, 170px)">Projects<span style={{ color: 'var(--accent)' }}>.</span></Extruded>
          <p className="serif italic text-[clamp(20px,2.4vw,30px)]" style={{ color: 'var(--fg-2)' }}>
            {String(projects.length).padStart(2, '0')} builds across web, AI and data. Scroll to step through them.
          </p>
        </div>
      </Obj>
      <Obj id="project-index" pos={LAYOUT.deck} far={2600} fadeLen={1200}>
        <ProjectShowcase getFront={deckFront} uFor={deckU} flat={flat} />
      </Obj>
    </>
  )
}

function AchVisual({ big }) {
  const pct = String(big).match(/^(\d+)%$/)
  if (pct) return <Gauge pct={+pct[1]} />
  if (/finalist/i.test(big)) return <Podium />
  return <OrbitBadge />
}

function Room() {
  return (
    <Obj id="achievements" group pos={LAYOUT.room} label="Achievements">
      <Obj id="ach-posters" pos={[0, 0, -560]} far={1500} fadeLen={800}>
        <div className="flex flex-col gap-6" style={{ width: 'min(1420px, 92vw)' }}>
          <div className="flex items-end justify-between flex-wrap gap-4">
            <div className="flex flex-col gap-3">
              <span className="station-label">04 / Achievements</span>
              <Extruded size="clamp(44px, 7vw, 110px)">Wins<span style={{ color: 'var(--accent)' }}>.</span></Extruded>
            </div>
            <p className="serif italic text-[clamp(18px,2vw,26px)] max-w-[30ch]" style={{ color: 'var(--fg-2)' }}>
              Hackathons, results and numbers from the projects.
            </p>
          </div>
          <ul className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5">
            {achievements.map((a) => (
              <li key={a.title} className="poster fx p-5 md:p-7 flex flex-col gap-3 md:gap-4" style={{ minHeight: 'clamp(220px, 27vw, 340px)' }}>
                <div className="flex items-start justify-between gap-3">
                  <span className="font-black leading-none" style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(30px, 4vw, 60px)', color: 'var(--accent)', letterSpacing: '-0.04em' }}>
                    <CountUp value={a.big} />
                  </span>
                  <AchVisual big={a.big} />
                </div>
                <span className="font-semibold text-[15px] md:text-[18px] leading-snug">{a.title}</span>
                <span className="text-[13px] md:text-[14px] leading-relaxed mt-auto" style={{ color: 'var(--fg-2)' }}>{a.detail}</span>
              </li>
            ))}
          </ul>
        </div>
      </Obj>
    </Obj>
  )
}

function initials(s) {
  return s.split(/\s+/).filter((w) => /^[A-Z]/.test(w)).slice(0, 2).map((w) => w[0]).join('')
}

function Certs() {
  const step = 360 / CERT_N
  return (
    <>
    <Obj pos={[LAYOUT.certs[0], -330, LAYOUT.certs[2]]} noScale far={1800}>
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="station-label">05 / Certifications</span>
        <Extruded size="clamp(40px, 6vw, 92px)">Certified<span style={{ color: 'var(--accent)' }}>.</span></Extruded>
              </div>
    </Obj>
    <Obj id="certs" group pos={LAYOUT.certs} spin={certSpin} label="Certifications">
      {certifications.map((c, i) => (
        <Obj key={c.name} orbit={{ angle: i * step, r: 560, min: 330 }} className="bf-hide">
          <div className="poster fx cert-card p-6 flex flex-col gap-4" style={{ width: 290, height: 360 }}>
            <span className="holo" aria-hidden="true" />
            <Seal initials={initials(c.issuer)} text={`CERTIFICATE · ${c.issuer.toUpperCase()} · ${c.year} · `} />
            <span className="mono text-[11px] uppercase tracking-[0.12em]" style={{ color: 'var(--accent)' }}>{c.issuer}</span>
            <h3 className="font-black text-[26px] leading-[1.02]" style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.02em' }}>{c.name}</h3>
            <span className="mono text-[12px] mt-auto" style={{ color: 'var(--fg-3)' }}>Issued {c.year}</span>
          </div>
        </Obj>
      ))}
      <Obj orbit={{ angle: certifications.length * step, r: 560, min: 330 }} className="bf-hide">
        <a href={socials.credly} target="_blank" rel="noopener noreferrer" className="poster fx credly-card p-6 flex flex-col justify-between" style={{ width: 290, height: 360, background: 'var(--accent)', color: '#fff', borderColor: 'transparent' }}>
          <span className="mono text-[11px] uppercase tracking-[0.12em]">Credly</span>
          <span className="font-black text-[34px] leading-[0.98]" style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.03em' }}>See every badge</span>
          <span className="credly-arrows" aria-hidden="true">
            <span><ArrowUpRight size={28} strokeWidth={1.75} /><ArrowUpRight size={28} strokeWidth={1.75} /></span>
          </span>
        </a>
      </Obj>
    </Obj>
    </>
  )
}

function Contact() {
  async function copy() {
    try {
      await navigator.clipboard.writeText(socials.email)
      toast.success('Email copied')
    } catch {
      toast.error('Could not copy. Email: ' + socials.email)
    }
  }
  const links = [
    ['GitHub', socials.github],
    ['LinkedIn', socials.linkedin],
    ['Instagram', socials.instagram],
    ['Credly', socials.credly],
  ]
  return (
    <Obj id="contact" pos={LAYOUT.contact} far={1200} label="Contact">
      <div className="flex flex-col gap-7" style={{ width: 'min(1040px, 92vw)' }}>
        <span className="station-label">06 / Contact</span>
        <div>
          <Extruded size="clamp(48px, 9.5vw, 150px)">Let's build</Extruded>
          <Extruded size="clamp(48px, 9.5vw, 150px)" accent>something.</Extruded>
        </div>
        <p className="serif italic text-[clamp(20px,2.4vw,30px)] max-w-[34ch]" style={{ color: 'var(--fg-2)' }}>
          Open to full-time roles and internships. My inbox is the fastest way in.
        </p>
        <div className="flex flex-wrap gap-3">
          <a className="btn" href={`mailto:${socials.email}`}>{socials.email}</a>
          <button className="btn ghost" onClick={copy}>
            <Copy size={16} strokeWidth={1.75} aria-hidden="true" /> Copy email
          </button>
        </div>
        <ul className="flex flex-wrap gap-x-7 gap-y-3 pt-6 border-t" style={{ borderColor: 'var(--line-2)' }}>
          {links.map(([name, href]) => (
            <li key={name}>
              <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 py-2 text-[15px] hover:opacity-70 transition-opacity">
                {name} <ArrowUpRight size={15} strokeWidth={1.75} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="mono text-[11px]" style={{ color: 'var(--fg-3)' }}>© 2026 {profile.name} · {profile.location}</p>
          <LocalClock />
        </div>
      </div>
    </Obj>
  )
}


export default function Scene(props) {
  useSpotlight()
  return (
    <>
      <Hero {...props} />
      <About />
      <SkillsTunnel />
      <Projects flat={props.flat} />
      <Room />
      <Certs />
      <Contact />
    </>
  )
}
