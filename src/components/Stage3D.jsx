import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { FontLoader } from 'three/addons/loaders/FontLoader.js'
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { useWorldRenderer } from './World'
import { LAYOUT, certSpin } from './Scene'
import { projects, certifications } from '../data/portfolioData'

/*
 * Real 3D stage (3d travel reel).
 * A WebGL scene drawn behind the HTML world, rendered in the same frame with
 * a camera built from the exact CSS camera transform, so the 3D props and the
 * HTML panels move as one space. Authored in CSS px with y pointing down;
 * converted to three.js (y up) on placement.
 */

const D2R = Math.PI / 180
const PAL = {
  dark: {
    bg: 0x09090b, floor: 0x0d0d10, neutral: 0xe8e5df, accent: 0xff5a2a, wall: 0x141418,
    bezel: 0x1b1b20, disc: 0x17171b, fabric: 0xff5a2a, sky: 0xb8c2ff, ground: 0x0d0d10, hemi: 0.45, key: 2.6, env: 0.5, fog: [1700, 6400],
  },
  light: {
    bg: 0xece9e3, floor: 0xe2ded6, neutral: 0x1c1c20, accent: 0xe2421a, wall: 0xf3f0ea,
    bezel: 0x232328, disc: 0xd8d2c8, fabric: 0xe2421a, sky: 0xffffff, ground: 0xd6d0c4, hemi: 1.1, key: 2.2, env: 0.85, fog: [1900, 7400],
  },
}

const WORDS = [
  ['FULL STACK', [-900, -380, -1500], 'neutral', 12, 92],
  ['BUILD.', [1180, 320, -3300], 'accent', -16, 120],
  ['SHIP IT.', [-760, 330, -8600], 'neutral', 14, 100],
  ['LEARN.', [LAYOUT.PX - 1000, 380, LAYOUT.certs[2] + 700], 'neutral', 16, 100],
  ['SAY HI.', [LAYOUT.PX + 860, 380, LAYOUT.contact[2] + 1200], 'accent', -14, 96],
]
const SPHERES = [
  [[700, -300, -2100], 65, 'accent'],
  [[-680, 280, -3700], 100, 'glass'],
  [[LAYOUT.PX + 960, 460, -9500], 60, 'accent'],
  [[LAYOUT.PX - 800, -420, LAYOUT.room[2] - 1500], 95, 'glass'],
  [[LAYOUT.PX + 840, -320, LAYOUT.certs[2] + 1200], 75, 'accent'],
  [[LAYOUT.PX - 600, 340, LAYOUT.contact[2] + 600], 55, 'glass'],
]
const RINGS = [
  [[-760, -260, -6300], 130, 30, 'neutral'],
  [[LAYOUT.PX + 900, 200, LAYOUT.contact[2] + 1500], 150, -30, 'accent'],
]

function theme() {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

export default function Stage3D() {
  const canvasRef = useRef(null)
  const world = useWorldRenderer()

  useEffect(() => {
    const canvas = canvasRef.current
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    } catch {
      return // no WebGL: the HTML world still works on its own
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, innerWidth < 700 ? 1.25 : 1.5))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.NoToneMapping
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = envTex

    const camera = new THREE.PerspectiveCamera(50, 1, 10, 14000)
    camera.matrixAutoUpdate = false

    // ---- materials (registered so a theme switch can recolour them) ----
    const themed = [] // [material, paletteKey, prop]
    const reg = (m, key, prop = 'color') => { themed.push([m, key, prop]); return m }
    const P0 = PAL[theme()]
    const M = {
      neutral: reg(new THREE.MeshPhysicalMaterial({ color: P0.neutral, roughness: 0.3, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.12 }), 'neutral'),
      accent: reg(new THREE.MeshPhysicalMaterial({ color: P0.accent, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 }), 'accent'),
      glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, transmission: 1, thickness: 80, ior: 1.45, iridescence: 0.4, iridescenceIOR: 1.3 }),
      chrome: new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.14 }),
      floor: reg(new THREE.MeshStandardMaterial({ color: P0.floor, roughness: 0.92 }), 'floor'),
      tunnel: reg(new THREE.MeshBasicMaterial({ color: P0.accent, transparent: true, opacity: 0.55 }), 'accent'),
      stars: reg(new THREE.PointsMaterial({ color: P0.neutral, size: 2.6, sizeAttenuation: true, transparent: true, opacity: 0.75 }), 'neutral'),
    }
    // fading materials are per-object clones
    const fadeMat = (base, key) => {
      const m = base.clone()
      m.transparent = true
      if (key) reg(m, key)
      return m
    }

    // ---- lights ----
    const hemi = new THREE.HemisphereLight(P0.sky, P0.ground, P0.hemi)
    scene.add(hemi)
    const key = new THREE.DirectionalLight(0xffffff, P0.key)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    Object.assign(key.shadow.camera, { left: -1900, right: 1900, top: 1900, bottom: -1900, near: 50, far: 5200 })
    key.shadow.bias = -0.0004
    key.shadow.normalBias = 2
    scene.add(key, key.target)

    // ---- floor ----
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14000, 44000), M.floor)
    floor.rotation.x = -Math.PI / 2
    floor.position.set(LAYOUT.PX / 2, -LAYOUT.FLOOR_Y, -12000)
    floor.receiveShadow = true
    scene.add(floor)

    // things placed in CSS coordinates; x and y follow the world's responsive scale
    const placed = [] // { obj, css, k (scale weight) }
    const anim = [] // per-frame animators (t, view) => void
    const fades = [] // { mats, z } faded like HTML objects as the camera passes
    let S = 1

    const place = (obj, css) => { placed.push({ obj, css }); scene.add(obj); return obj }
    const applyPlacement = () => {
      for (const p of placed) {
        p.obj.position.set(p.css[0] * S, -p.css[1] * S, p.css[2])
        if (p.obj.userData.scaleWithWorld) p.obj.scale.setScalar(Math.max(S, 0.45))
      }
    }

    // ---- spheres, rings ----
    SPHERES.forEach(([css, r, kind], i) => {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), kind === 'glass' ? M.glass : M.accent)
      mesh.castShadow = true
      mesh.userData.scaleWithWorld = true
      place(mesh, css)
      anim.push((t) => { mesh.position.y = -css[1] * S + Math.sin(t * 0.9 + i) * 14 })
    })
    RINGS.forEach(([css, r, ry, kind], i) => {
      const mesh = new THREE.Mesh(new THREE.TorusGeometry(r, 12, 24, 96), M[kind])
      mesh.castShadow = true
      mesh.rotation.y = ry * D2R
      mesh.userData.scaleWithWorld = true
      place(mesh, css)
      anim.push((t) => { mesh.rotation.x = Math.sin(t * 0.4 + i) * 0.25; mesh.rotation.z = t * 0.2 })
    })

    // ---- hyperspace tunnel (skills) ----
    const tunnel = new THREE.Group()
    const ringCount = 16
    for (let i = 0; i < ringCount; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.004, 6, 160), M.tunnel)
      ring.position.z = LAYOUT.tunnel.from - (i / (ringCount - 1)) * (LAYOUT.tunnel.from - LAYOUT.tunnel.to)
      ring.rotation.z = i * 0.4
      tunnel.add(ring)
    }
    scene.add(tunnel)
    anim.push((t, view) => {
      const R = Math.max(1050 * view.S, 520)
      tunnel.children.forEach((ring, i) => {
        // clean circles that pulse gently, like gates of a hyperspace tunnel
        ring.scale.setScalar(R * (1 + 0.03 * Math.sin(t * 1.6 + i * 0.7)))
      })
    })
    {
      const n = 1600
      const pos = new Float32Array(n * 3)
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2
        const r = 650 + Math.random() * 1400
        pos[i * 3] = Math.cos(a) * r
        pos[i * 3 + 1] = Math.sin(a) * r * 0.66
        pos[i * 3 + 2] = -3800 - Math.random() * 5200
      }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      scene.add(new THREE.Points(g, M.stars))
    }

    // ---- achievements room ----
    const room = new THREE.Group()
    place(room, LAYOUT.room)
    const roomMats = {
      wall: fadeMat(new THREE.MeshStandardMaterial({ roughness: 0.95 }), 'wall'),
      fabric: fadeMat(new THREE.MeshStandardMaterial({ roughness: 0.82 }), 'fabric'),
      chrome: fadeMat(M.chrome),
      shade: fadeMat(new THREE.MeshStandardMaterial({ roughness: 0.6 }), 'accent'),
      bulb: fadeMat(new THREE.MeshBasicMaterial({ color: 0xfff1d6 })),
    }
    fades.push({ mats: Object.values(roomMats), css: [LAYOUT.room[0], 0, LAYOUT.room[2] - 600], near: true, far: 2300 })
    {
      const F = -LAYOUT.FLOOR_Y
      const back = new THREE.Mesh(new THREE.PlaneGeometry(2600, 1600), roomMats.wall)
      back.position.set(0, F + 800, -600)
      back.receiveShadow = true
      const left = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1600), roomMats.wall)
      left.rotation.y = Math.PI / 2
      left.position.set(-1300, F + 800, 150)
      left.receiveShadow = true
      room.add(back, left)

      // couch, sitting under the posters
      const couch = new THREE.Group()
      const box = (w, h, d, x, y, z) => {
        const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, 28), roomMats.fabric)
        m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true
        couch.add(m)
      }
      box(1000, 120, 380, 0, F + 120, 0) // seat
      box(1000, 230, 120, 0, F + 250, -150) // back
      box(130, 200, 400, -560, F + 160, 0) // arms
      box(130, 200, 400, 560, F + 160, 0)
      couch.position.set(0, 0, -300)
      room.add(couch)

      // floor lamp
      const lamp = new THREE.Group()
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 760, 16), roomMats.chrome)
      pole.position.y = F + 380
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(90, 100, 14, 40), roomMats.chrome)
      foot.position.y = F + 7
      const shade = new THREE.Mesh(new THREE.ConeGeometry(150, 110, 48, 1, true), roomMats.shade)
      shade.material.side = THREE.DoubleSide
      shade.position.y = F + 790
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(34, 24, 16), roomMats.bulb)
      bulb.position.y = F + 745
      ;[pole, foot, shade].forEach((m) => { m.castShadow = true })
      const glow = new THREE.PointLight(0xffd9a8, 2.2, 1400, 0)
      glow.position.y = F + 720
      lamp.add(pole, foot, shade, bulb, glow)
      lamp.position.set(-950, 0, -250)
      room.add(lamp)
      room.userData.couch = couch
    }

    // ---- certs turntable ----
    const turntable = new THREE.Group()
    place(turntable, LAYOUT.certs)
    const discMat = fadeMat(new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.2 }), 'disc')
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 22, 120), discMat)
    disc.receiveShadow = true
    disc.castShadow = true
    const discRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 8, 160), M.accent)
    discRing.rotation.x = Math.PI / 2
    turntable.add(disc, discRing)
    // tick marks so the rotation reads
    const ticks = new THREE.Group()
    for (let i = 0; i < certifications.length + 1; i++) {
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.12, 6, 0.012), M.accent)
      const a = (i / (certifications.length + 1)) * Math.PI * 2
      tick.position.set(Math.sin(a) * 0.93, 13, Math.cos(a) * 0.93)
      tick.rotation.y = a
      ticks.add(tick)
    }
    turntable.add(ticks)
    anim.push((t, view) => {
      const r = Math.max(560 * view.S, 330) + 190
      disc.scale.set(r, 1, r)
      discRing.scale.setScalar(r)
      ticks.scale.set(r, 1, r)
      disc.position.y = discRing.position.y = ticks.position.y = -205
      turntable.rotation.y = certSpin(view.u) * D2R
    })

    // ---- 3D text (Kanit Black Italic) ----
    let disposed = false
    new FontLoader().load('/fonts/kanit-black-italic.typeface.json', (font) => {
      if (disposed) return
      const text = (str, size, mat) => {
        const g = new TextGeometry(str, {
          font, size, depth: size * 0.38, curveSegments: 5,
          bevelEnabled: true, bevelThickness: size * 0.045, bevelSize: size * 0.03, bevelSegments: 3,
        })
        g.center()
        const mesh = new THREE.Mesh(g, mat)
        mesh.castShadow = true
        return mesh
      }
      WORDS.forEach(([str, css, kind, ry, size], i) => {
        const mesh = text(str, size, M[kind])
        mesh.rotation.y = ry * D2R
        mesh.userData.scaleWithWorld = true
        place(mesh, css)
        anim.push((t) => {
          mesh.position.y = -css[1] * S + Math.sin(t * 0.7 + i * 1.7) * 12
          mesh.rotation.y = ry * D2R + Math.sin(t * 0.45 + i) * 0.07
        })
      })
      // AK monogram resting on the couch, like the logo in the reel
      const ak = text('AK', 150, fadeMat(M.chrome))
      fades.find((f) => f.mats.includes(roomMats.wall)).mats.push(ak.material)
      ak.position.set(0, -LAYOUT.FLOOR_Y + 260, -250)
      ak.rotation.set(-0.08, 0.25, 0)
      room.add(ak)
      // a spinning @ at contact
      const at = text('@', 260, M.accent)
      at.userData.scaleWithWorld = true
      place(at, [LAYOUT.contact[0] + 760, -60, LAYOUT.contact[2] - 300])
      anim.push((t) => { at.rotation.y = t * 0.6 })
      applyPlacement()
    })


    // ---- theme ----
    function applyTheme() {
      const P = PAL[theme()]
      scene.background = new THREE.Color(P.bg)
      scene.fog = new THREE.Fog(P.bg, P.fog[0], P.fog[1])
      hemi.color.set(P.sky); hemi.groundColor.set(P.ground); hemi.intensity = P.hemi
      key.intensity = P.key
      scene.environmentIntensity = P.env
      for (const [m, k, prop] of themed) m[prop].set(P[k])
    }
    applyTheme()
    const mo = new MutationObserver(applyTheme)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    // ---- per-frame render, driven by the World ----
    const V = new THREE.Matrix4(), tmp = new THREE.Matrix4()
    const FLIP = new THREE.Matrix4().makeScale(1, -1, 1)
    let lastVW = 0, lastVH = 0, lastS = 0
    const t0 = performance.now()

    function relayout(view) {
      S = view.S
      renderer.setSize(view.VW, view.VH, false)
      camera.aspect = view.VW / view.VH
      camera.fov = 2 * Math.atan(view.VH / 2 / view.P) / D2R
      camera.updateProjectionMatrix()
      applyPlacement()
    }

    const render = (view) => {
      if (view.VW !== lastVW || view.VH !== lastVH || view.S !== lastS) {
        lastVW = view.VW; lastVH = view.VH; lastS = view.S
        relayout(view)
      }

      // camera = inverse of the CSS view transform, moved back to the eye (z = P), y flipped
      V.makeRotationZ(view.roll * D2R)
        .multiply(tmp.makeRotationY(view.yaw))
        .multiply(tmp.makeRotationX(view.rx * D2R))
        .multiply(tmp.makeTranslation(-view.x, -view.y, -view.z))
      const camCss = V.clone().invert().multiply(tmp.makeTranslation(0, 0, view.P))
      camera.matrix.copy(FLIP).multiply(camCss).multiply(FLIP)
      camera.updateMatrixWorld(true)

      // key light follows the focal point so shadows stay sharp everywhere
      key.target.position.set(view.x, -view.y, view.z)
      key.position.set(view.x + 700, -view.y + 1700, view.z + 900)
      key.target.updateMatrixWorld()

      const t = (performance.now() - t0) / 1000
      for (const a of anim) a(t, view)

      // fade the room like their HTML counterparts as the camera flies through
      const sin = Math.sin(view.yaw), cos = Math.cos(view.yaw)
      for (const f of fades) {
        const dx = f.css[0] * S - view.x, dz = f.css[2] - view.z
        const zv = -dx * sin + dz * cos
        let o = 1
        const start = view.P * (f.near ? 0.35 : 0.12)
        if (zv > start) o = 1 - (zv - start) / (view.P * 0.5)
        if (f.far && zv < -f.far) o = Math.min(o, 1 - (-zv - f.far) / 900)
        o = Math.max(0, Math.min(1, o))
        for (const m of f.mats) m.opacity = o
        if (f.group) f.group.visible = o > 0.01
      }

      renderer.render(scene, camera)
    }
    const unsub = world.addRenderer(render)

    return () => {
      disposed = true
      unsub()
      mo.disconnect()
      scene.traverse((o) => {
        o.geometry?.dispose()
        const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
        mats.forEach((m) => m.dispose())
      })
      envTex.dispose()
      pmrem.dispose()
      renderer.dispose()
    }
  }, [world])

  return <canvas ref={canvasRef} className="stage3d" aria-hidden="true" />
}
