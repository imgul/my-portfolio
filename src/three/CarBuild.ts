import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'

/**
 * Ship & watch, as a car assembling itself from parts — blueprint style:
 * translucent chassis shell → engine → transmission → wheels → dashboard.
 * Scroll progress (0..1) drives a deterministic assembly: each part flies in
 * along its own arc, lands with a bounce, a scale pop and an emissive flash.
 * When the car goes live the headlights and taillights switch on, the gauges
 * glow, the engine warms up and the frame rails carry a travelling light
 * wave. Parts are raycast-hoverable (lift + brighten) and clickable. The
 * canvas is transparent, so the car sits directly on the page; the camera
 * leans toward the pointer and breathes.
 */

/** Progress window that contains the whole assembly; each part gets STEP·i offset and DUR. */
export const ASM = { STEP: 0.15, DUR: 0.3, WINDOW: 0.9 }

const TINTS = [0x5b8cff, 0x3dd6ff, 0x7ce8b0, 0xb8ff7a, 0xc6ff3d]
const DROP = 2.6

const easeOutBounce = (t: number) => {
  const n1 = 7.5625
  const d1 = 2.75
  if (t < 1 / d1) return n1 * t * t
  if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75
  if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375
  return n1 * (t -= 2.625 / d1) * t + 0.984375
}
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)

type MatRec = { m: THREE.MeshStandardMaterial; base: number; glow: boolean; target: number }
type Part = {
  group: THREE.Group
  mats: MatRec[]
  t: number
  pulse: number
  lift: number
  baseY: number
  from: THREE.Vector3
  spin: number
}

type Opts = {
  canvas: HTMLCanvasElement
  reduced: boolean
  onHover?: (i: number | null) => void
  onPick?: (i: number) => void
}

export class CarBuild {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera: THREE.PerspectiveCamera
  private composer: EffectComposer
  private rig = new THREE.Group()
  private parts: Part[] = []
  private rails: { m: THREE.MeshStandardMaterial; phase: number }[] = []
  private gauges: THREE.MeshStandardMaterial[] = []
  private headlights: THREE.MeshStandardMaterial[] = []
  private tails: THREE.MeshStandardMaterial[] = []
  private engineGlow: { m: THREE.MeshStandardMaterial; base: number } | null = null
  private clock = new THREE.Clock()
  private raf = 0
  private running = true
  private reduced: boolean
  private live = false
  private hovered: number | null = null
  private pointerNdc = new THREE.Vector2()
  private raycaster = new THREE.Raycaster()
  private tilt = { x: 0, z: 0, tx: 0, tz: 0 }
  private ro: ResizeObserver
  private canvas: HTMLCanvasElement
  private onHover?: (i: number | null) => void
  private onPick?: (i: number) => void
  private time = 0

  constructor(opts: Opts) {
    this.canvas = opts.canvas
    this.reduced = opts.reduced
    this.onHover = opts.onHover
    this.onPick = opts.onPick

    const parent = this.canvas.parentElement as HTMLElement
    const w = Math.max(1, parent.clientWidth)
    const h = Math.max(1, parent.clientHeight)
    const dpr = Math.min(window.devicePixelRatio, 1.75)

    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(w, h, false)
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.2

    this.scene.fog = new THREE.Fog(0x07070a, 10, 19)

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 40)
    this.camera.position.set(4.4, 3.3, 5.4)
    this.camera.lookAt(0, 0.6, 0.1)

    const composer = new EffectComposer(this.renderer)
    composer.setPixelRatio(dpr)
    composer.setSize(w, h)
    const renderPass = new RenderPass(this.scene, this.camera)
    renderPass.clearAlpha = 0
    composer.addPass(renderPass)
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), 0.7, 0.8, 0.45))
    composer.addPass(new OutputPass())
    this.composer = composer

    this.buildLights()
    this.buildGround()
    this.buildCar()
    this.scene.add(this.rig)

    this.ro = new ResizeObserver(() => this.resize())
    this.ro.observe(parent)

    this.canvas.addEventListener('pointermove', this.onPointerMove)
    this.canvas.addEventListener('pointerleave', this.onPointerLeave)
    this.canvas.addEventListener('click', this.onClick)

    this.applyProgress(this.reduced ? 1 : 0)
    this.tick()
  }

  /* ------------------------------- the scene ------------------------------- */

  private buildLights() {
    this.scene.add(new THREE.HemisphereLight(0x8a94b8, 0x0a0c10, 0.85))
    const key = new THREE.DirectionalLight(0xffffff, 1.8)
    key.position.set(4, 7, 3)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    key.shadow.camera.left = -4.5
    key.shadow.camera.right = 4.5
    key.shadow.camera.top = 4.5
    key.shadow.camera.bottom = -4.5
    key.shadow.camera.far = 20
    key.shadow.bias = -0.0004
    this.scene.add(key)
    const rim = new THREE.PointLight(0x5b8cff, 20, 16)
    rim.position.set(-3.6, 3.0, -2.8)
    this.scene.add(rim)
    const warm = new THREE.PointLight(0xc6ff3d, 7, 11)
    warm.position.set(3.0, 2.2, 3.4)
    this.scene.add(warm)
  }

  private buildGround() {
    const glowTex = (() => {
      const c = document.createElement('canvas')
      c.width = c.height = 256
      const g = c.getContext('2d')!
      const grad = g.createRadialGradient(128, 128, 8, 128, 128, 128)
      grad.addColorStop(0, 'rgba(91, 140, 255, 0.22)')
      grad.addColorStop(0.55, 'rgba(91, 140, 255, 0.06)')
      grad.addColorStop(1, 'rgba(91, 140, 255, 0)')
      g.fillStyle = grad
      g.fillRect(0, 0, 256, 256)
      const tex = new THREE.CanvasTexture(c)
      tex.colorSpace = THREE.SRGBColorSpace
      return tex
    })()
    const glow = new THREE.Mesh(
      new THREE.CircleGeometry(3.4, 40),
      new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false }),
    )
    glow.rotation.x = -Math.PI / 2
    glow.position.y = 0.002
    ;(glow.material as THREE.MeshBasicMaterial).fog = false
    this.rig.add(glow)

    const ground = new THREE.Mesh(new THREE.CircleGeometry(6, 40), new THREE.ShadowMaterial({ opacity: 0.4 }))
    ground.rotation.x = -Math.PI / 2
    ground.position.y = 0.001
    ground.receiveShadow = true
    ;(ground.material as THREE.ShadowMaterial).fog = false
    this.rig.add(ground)

    const grid = new THREE.GridHelper(12, 24, 0x1b212b, 0x11151c)
    grid.position.y = 0.004
    const gm = grid.material as THREE.Material
    gm.transparent = true
    gm.opacity = 0.4
    this.rig.add(grid)
  }

  private std(color: number, o: { rough?: number; metal?: number; emissive?: number; intensity?: number; glow?: boolean; op?: number; depthWrite?: boolean } = {}) {
    const m = new THREE.MeshStandardMaterial({
      color,
      roughness: o.rough ?? 0.55,
      metalness: o.metal ?? 0.3,
    })
    if (o.emissive !== undefined) {
      m.emissive = new THREE.Color(o.emissive)
      m.emissiveIntensity = o.intensity ?? 1
      if (o.glow) m.fog = false
    }
    if (o.op !== undefined) {
      m.transparent = true
      m.opacity = o.op
      m.depthWrite = o.depthWrite ?? true
    }
    return m
  }

  private box(w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Group, rounded = false) {
    const geo = rounded ? new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.22) : new THREE.BoxGeometry(w, h, d)
    const mesh = new THREE.Mesh(geo, m)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    parent.add(mesh)
    return mesh
  }

  private cyl(rt: number, rb: number, h: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Group, axis: 'y' | 'x' | 'z' = 'y') {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 16), m)
    if (axis === 'x') mesh.rotation.z = Math.PI / 2
    if (axis === 'z') mesh.rotation.x = Math.PI / 2
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    parent.add(mesh)
    return mesh
  }

  /** Register a part: materials get fade/pulse handling, the group gets a flight path. */
  private part(group: THREE.Group, from: THREE.Vector3, spin: number) {
    const mats: MatRec[] = []
    group.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (mesh.isMesh) {
        const m = mesh.material as THREE.MeshStandardMaterial
        if (m.isMeshStandardMaterial && !m.userData.registered) {
          m.userData.registered = true
          m.transparent = true
          mats.push({ m, base: m.emissiveIntensity, glow: m.fog === false, target: m.opacity || 1 })
          m.opacity = 0
        }
      }
    })
    group.userData.partIndex = this.parts.length
    group.position.y = DROP
    this.rig.add(group)
    this.parts.push({ group, mats, t: 0, pulse: 0, lift: 0, baseY: DROP, from, spin })
  }

  /* --------------------------------- the car -------------------------------- */

  private buildCar() {
    const tint = (i: number) => TINTS[i]

    /* 01 chassis: floor, rails, bulkheads, an x-ray shell and aero (full stack) */
    const chassis = new THREE.Group()
    const metal = this.std(0x10151c, { rough: 0.45, metal: 0.5 })
    // floor pan + rear diffuser hint
    this.box(1.6, 0.08, 3.8, metal, 0, 0.5, 0.05, chassis, true)
    this.box(1.55, 0.12, 0.18, metal, 0, 0.44, -1.95, chassis, true)
    this.box(1.55, 0.12, 0.18, metal, 0, 0.44, 2.0, chassis, true)
    this.box(0.12, 0.14, 2.6, metal, 0.8, 0.44, 0.1, chassis)
    this.box(0.12, 0.14, 2.6, metal, -0.8, 0.44, 0.1, chassis)
    // frame rails: they carry the live light wave
    const railMat = this.std(0x10151c, { emissive: tint(0), intensity: 0.5, glow: true })
    this.rails.push({ m: railMat, phase: 0 })
    this.box(0.1, 0.09, 3.6, railMat, 0.55, 0.58, 0.05, chassis)
    this.box(0.1, 0.09, 3.6, railMat, -0.55, 0.58, 0.05, chassis)
    // firewall + driveshaft tunnel
    this.box(1.5, 0.5, 0.08, metal, 0, 0.78, -0.8, chassis)
    this.box(0.3, 0.14, 1.9, metal, 0, 0.58, 0.55, chassis, true)
    // cross members
    this.box(1.5, 0.07, 0.12, metal, 0, 0.56, -1.6, chassis)
    this.box(1.5, 0.07, 0.12, metal, 0, 0.56, 1.6, chassis)
    // the x-ray shell: translucent pillars, roof, windshield and rear window
    const shell = (w: number, h: number, d: number, x: number, y: number, z: number, rx = 0) => {
      const m = this.std(0x121a26, { rough: 0.2, metal: 0.15, emissive: tint(0), intensity: 0.3, op: 0.26, depthWrite: false })
      const mesh = this.box(w, h, d, m, x, y, z, chassis, true)
      mesh.rotation.x = rx
      mesh.castShadow = false
      return mesh
    }
    shell(0.08, 0.85, 0.1, 0.66, 1.16, -0.38, 0.58) // A pillar R
    shell(0.08, 0.85, 0.1, -0.66, 1.16, -0.38, 0.58) // A pillar L
    shell(0.07, 0.7, 0.09, 0.68, 1.14, 0.32) // B pillar R
    shell(0.07, 0.7, 0.09, -0.68, 1.14, 0.32) // B pillar L
    shell(0.08, 0.9, 0.1, 0.64, 1.14, 0.9, -0.66) // C pillar R
    shell(0.08, 0.9, 0.1, -0.64, 1.14, 0.9, -0.66) // C pillar L
    shell(1.42, 0.05, 1.75, 0, 1.55, 0.28) // roof
    shell(1.28, 0.6, 0.03, 0, 1.14, -0.52, 0.62) // windshield
    shell(1.3, 0.6, 0.03, 0, 1.12, 1.08, -0.55) // rear window
    this.part(chassis, new THREE.Vector3(0, 0, 0), 0)

    /* 02 engine: block, valve cover, intakes, turbo, headers (AI engineering) */
    const engine = new THREE.Group()
    const blockMat = this.std(0x1a222b, { metal: 0.7, rough: 0.35 })
    this.box(0.66, 0.4, 0.52, blockMat, 0, 0.72, -1.2, engine, true)
    this.box(0.6, 0.1, 0.46, blockMat, 0, 0.97, -1.2, engine, true) // valve cover
    const coverGlow = this.std(0x1a222b, { emissive: tint(1), intensity: 0.8, glow: true })
    this.box(0.5, 0.03, 0.36, coverGlow, 0, 1.03, -1.2, engine) // accent stripe
    this.engineGlow = { m: coverGlow, base: 0.8 }
    // intake runners into a plenum
    const intakeMat = this.std(0x1a222b, { emissive: tint(1), intensity: 0.7, glow: true })
    for (const x of [-0.21, -0.07, 0.07, 0.21]) {
      this.cyl(0.045, 0.045, 0.16, intakeMat, x, 0.86, -0.94, engine, 'z')
    }
    this.box(0.56, 0.12, 0.1, intakeMat, 0, 0.86, -0.86, engine, true)
    // turbo on the side: housing + compressor snail
    const turboMat = this.std(0x222a33, { metal: 0.8, rough: 0.3 })
    this.cyl(0.11, 0.11, 0.1, turboMat, -0.44, 0.78, -1.3, engine, 'x')
    const turboRing = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.025, 10, 20), turboMat)
    turboRing.rotation.y = Math.PI / 2
    turboRing.position.set(-0.52, 0.78, -1.3)
    engine.add(turboRing)
    // exhaust headers
    const exhMat = this.std(0x2a2f36, { metal: 0.75, rough: 0.35 })
    for (const x of [-0.2, 0, 0.2]) this.cyl(0.032, 0.032, 0.26, exhMat, x, 0.56, -1.44, engine, 'y')
    // oil pan + ECU box
    this.box(0.5, 0.12, 0.4, blockMat, 0, 0.5, -1.2, engine)
    this.box(0.18, 0.1, 0.26, this.std(0x141a21, { rough: 0.5 }), 0.42, 0.62, -1.05, engine)
    this.part(engine, new THREE.Vector3(-1.6, 0, -1.0), 0.7)

    /* 03 transmission: gearbox, driveshaft, diff (RAG & agentic workflows) */
    const drivetrain = new THREE.Group()
    const gearMat = this.std(0x1a222b, { metal: 0.7, rough: 0.35 })
    const bell = this.cyl(0.26, 0.18, 0.34, gearMat, 0, 0.68, -0.82, drivetrain, 'z')
    bell.rotation.x = Math.PI // taper toward the engine
    this.box(0.3, 0.28, 0.52, gearMat, 0, 0.64, -0.42, drivetrain, true)
    const shiftMat = this.std(0x1a222b, { emissive: tint(2), intensity: 0.8, glow: true })
    this.cyl(0.02, 0.02, 0.22, shiftMat, 0, 0.86, -0.42, drivetrain)
    const shaftMat = this.std(0x1a222b, { metal: 0.75, rough: 0.3 })
    this.cyl(0.035, 0.035, 1.7, shaftMat, 0, 0.5, 0.72, drivetrain, 'z')
    this.cyl(0.13, 0.13, 0.3, gearMat, 0, 0.46, 1.62, drivetrain, 'x') // differential
    const diffRing = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.02, 8, 20), shiftMat)
    diffRing.rotation.y = Math.PI / 2
    diffRing.position.set(0, 0.46, 1.78)
    drivetrain.add(diffRing)
    this.part(drivetrain, new THREE.Vector3(1.4, 0, 0.9), -0.6)

    /* 04 wheels & suspension: four corners with coilovers (DevOps) */
    const wheels = new THREE.Group()
    const tireMat = this.std(0x0d1013, { rough: 0.92, metal: 0.05 })
    const rimMat = this.std(0x1c232c, { metal: 0.85, rough: 0.25 })
    const ringMat = this.std(0x0d1013, { emissive: tint(3), intensity: 0.8, glow: true })
    const caliperMat = this.std(0x0d1013, { emissive: tint(3), intensity: 0.6, glow: true })
    const springMat = this.std(0x1c232c, { emissive: tint(3), intensity: 0.4 })
    const tireGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.22, 22)
    const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.23, 18)
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const x = sx * 0.88
        const z = sz * 1.25
        const tire = new THREE.Mesh(tireGeo, tireMat)
        tire.rotation.z = Math.PI / 2
        tire.position.set(x, 0.34, z)
        tire.castShadow = true
        wheels.add(tire)
        const rim = new THREE.Mesh(rimGeo, rimMat)
        rim.rotation.z = Math.PI / 2
        rim.position.set(x + sx * 0.01, 0.34, z)
        wheels.add(rim)
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.018, 8, 26), ringMat.clone())
        ring.rotation.y = Math.PI / 2
        ring.position.set(x + sx * 0.12, 0.34, z)
        wheels.add(ring)
        const caliper = this.box(0.06, 0.12, 0.1, caliperMat.clone(), x + sx * 0.13, 0.36, z + 0.08, wheels)
        caliper.castShadow = false
        // coilover: shock + three spring rings
        this.cyl(0.025, 0.025, 0.3, rimMat, x + sx * 0.5, 0.72, z, wheels)
        for (let s = 0; s < 3; s++) {
          const spring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.014, 6, 16), springMat.clone())
          spring.rotation.y = Math.PI / 2
          spring.position.set(x + sx * 0.5, 0.62 + s * 0.09, z)
          wheels.add(spring)
        }
      }
    }
    this.part(wheels, new THREE.Vector3(0.6, 0, 0), 1.4)

    /* 05 dashboard & lights: gauges, wheel, seats, head/tail lights (post-deploy) */
    const cabin = new THREE.Group()
    const dashMat = this.std(0x141a21, { rough: 0.6 })
    this.box(1.4, 0.12, 0.34, dashMat, 0, 0.98, -0.6, cabin, true)
    // gauge cluster with two dials
    this.box(0.36, 0.15, 0.06, this.std(0x0d1013, { rough: 0.5 }), -0.38, 1.06, -0.5, cabin, true)
    const gaugeMat = this.std(0x0d1013, { emissive: tint(4), intensity: 0.35, glow: true })
    this.gauges.push(gaugeMat)
    for (const gx of [-0.46, -0.3]) {
      const dial = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 20), gaugeMat.clone())
      dial.position.set(gx, 1.06, -0.465)
      cabin.add(dial)
    }
    // steering wheel + column
    const wheelRing = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.02, 10, 26), this.std(0x1c232c, { rough: 0.5 }))
    wheelRing.rotation.x = 0.42
    wheelRing.position.set(-0.38, 0.86, -0.32)
    cabin.add(wheelRing)
    for (const a of [0, 2.1, 4.2]) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.13, 0.02), dashMat)
      spoke.position.set(-0.38, 0.86, -0.32)
      spoke.rotation.x = 0.42
      spoke.rotation.z = a
      spoke.translateY(0.065)
      cabin.add(spoke)
    }
    this.cyl(0.02, 0.02, 0.22, dashMat, -0.38, 0.95, -0.42, cabin, 'x')
    // seats
    for (const sx of [-1, 1]) {
      this.box(0.4, 0.12, 0.44, dashMat, sx * 0.35, 0.72, 0.3, cabin, true)
      this.box(0.38, 0.42, 0.1, dashMat, sx * 0.35, 0.92, 0.5, cabin, true)
    }
    // mirrors
    this.box(0.1, 0.06, 0.05, dashMat, 0.86, 1.1, -0.48, cabin)
    this.box(0.1, 0.06, 0.05, dashMat, -0.86, 1.1, -0.48, cabin)
    // headlights: dim until the car goes live
    const headMat = this.std(0xeef2ff, { emissive: 0xdfe8ff, intensity: 0.25, glow: true })
    this.headlights.push(headMat)
    this.box(0.36, 0.11, 0.06, headMat, 0.52, 0.72, -1.93, cabin, true)
    this.box(0.36, 0.11, 0.06, headMat, -0.52, 0.72, -1.93, cabin, true)
    // taillight strip
    const tailMat = this.std(0x141a21, { emissive: 0xff3b30, intensity: 0.3, glow: true })
    this.tails.push(tailMat)
    this.box(1.1, 0.08, 0.05, tailMat, 0, 0.8, 1.98, cabin, true)
    this.part(cabin, new THREE.Vector3(0, 0, 1.7), 0.5)
  }

  /* ------------------------------ public API ------------------------------ */

  /** 0..1 — where the assembly is. Deterministic, safe to call every scroll frame. */
  applyProgress(p: number) {
    for (let i = 0; i < this.parts.length; i++) {
      const t = Math.max(0, Math.min(1, (p * ASM.WINDOW - i * ASM.STEP) / ASM.DUR))
      const part = this.parts[i]
      if (part.t < 1 && t >= 1) part.pulse = 1
      part.t = t
      const e = easeOutBounce(t)
      const o = Math.min(1, t * 2)
      part.baseY = DROP * (1 - e)
      const k = 1 - e
      part.group.position.x = part.from.x * k
      part.group.position.z = part.from.z * k
      part.group.rotation.y = part.spin * k
      part.group.scale.setScalar(0.88 + 0.12 * easeOutCubic(t))
      for (const rec of part.mats) rec.m.opacity = o * rec.target
    }
  }

  setLive(b: boolean) {
    this.live = b
  }

  setRunning(b: boolean) {
    if (b === this.running) return
    this.running = b
    if (b) {
      this.clock.getDelta()
      this.tick()
    } else cancelAnimationFrame(this.raf)
  }

  /* -------------------------------- internals ------------------------------ */

  private resize() {
    const parent = this.canvas.parentElement as HTMLElement
    const w = Math.max(1, parent.clientWidth)
    const h = Math.max(1, parent.clientHeight)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h, false)
    this.composer.setSize(w, h)
  }

  private onPointerMove = (e: PointerEvent) => {
    const r = this.canvas.getBoundingClientRect()
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1
    const ny = ((e.clientY - r.top) / r.height) * 2 - 1
    this.pointerNdc.set(nx, -ny)
    this.tilt.tx = -ny * 0.07
    this.tilt.tz = nx * 0.09
    this.raycaster.setFromCamera(this.pointerNdc, this.camera)
    const hits = this.raycaster.intersectObjects(this.rig.children, true)
    let found: number | null = null
    for (const h of hits) {
      let o: THREE.Object3D | null = h.object
      while (o && o.userData.partIndex === undefined) o = o.parent
      if (o) {
        found = o.userData.partIndex as number
        break
      }
    }
    if (found !== this.hovered) {
      this.hovered = found
      this.canvas.style.cursor = found !== null ? 'pointer' : ''
      this.onHover?.(found)
    }
  }

  private onPointerLeave = () => {
    this.pointerNdc.set(-2, -2)
    this.tilt.tx = 0
    this.tilt.tz = 0
    if (this.hovered !== null) {
      this.hovered = null
      this.canvas.style.cursor = ''
      this.onHover?.(null)
    }
  }

  private onClick = () => {
    if (this.hovered === null || !this.onPick) return
    this.onPick(this.hovered)
  }

  private tick = () => {
    if (!this.running) return
    this.raf = requestAnimationFrame(this.tick)
    const dt = Math.min(this.clock.getDelta(), 0.05)
    this.time += dt

    // parts: hover lift + landing flash decay
    for (let i = 0; i < this.parts.length; i++) {
      const part = this.parts[i]
      const liftTarget = this.hovered === i ? 0.1 : 0
      part.lift += (liftTarget - part.lift) * 0.12
      part.group.position.y = part.baseY + part.lift
      part.pulse *= 0.9
      const boost = this.hovered === i ? 1.5 : 1
      for (const rec of part.mats) {
        if (!rec.glow) continue
        rec.m.emissiveIntensity = rec.base * boost + part.pulse * 2.4
      }
    }

    // live: headlights + taillights on, gauges glow, engine warms up, rails carry a light wave
    const on = this.live && !this.reduced
    const k = on ? 1 : 0
    for (const m of this.headlights) m.emissiveIntensity += (0.25 + 2.4 * k - m.emissiveIntensity) * 0.08
    for (const m of this.tails) m.emissiveIntensity += (0.3 + 1.6 * k - m.emissiveIntensity) * 0.08
    const gaugePulse = on ? 1.15 + Math.sin(this.time * 2.6) * 0.4 : 0.35
    for (const m of this.gauges) m.emissiveIntensity += (gaugePulse - m.emissiveIntensity) * 0.1
    if (this.engineGlow) {
      const warm = on ? 0.8 + Math.sin(this.time * 5) * 0.25 : 0.8
      this.engineGlow.m.emissiveIntensity = warm * (this.hovered === 1 ? 1.5 : 1) + (this.parts[1]?.pulse ?? 0) * 2.4
    }
    for (const rail of this.rails) {
      rail.m.emissiveIntensity = on ? 0.5 + 0.45 * Math.sin(this.time * 2.2 - rail.phase * 2.4) : 0.5
    }

    // camera rig: pointer tilt + a slow breathing sway
    this.tilt.x += (this.tilt.tx - this.tilt.x) * 0.05
    this.tilt.z += (this.tilt.tz - this.tilt.z) * 0.05
    this.rig.rotation.x = this.tilt.x + Math.sin(this.time * 0.4) * 0.008
    this.rig.rotation.z = this.tilt.z + Math.cos(this.time * 0.3) * 0.008
    this.rig.rotation.y = Math.sin(this.time * 0.22) * 0.02

    this.composer.render()
  }

  dispose() {
    this.running = false
    cancelAnimationFrame(this.raf)
    this.ro.disconnect()
    this.canvas.removeEventListener('pointermove', this.onPointerMove)
    this.canvas.removeEventListener('pointerleave', this.onPointerLeave)
    this.canvas.removeEventListener('click', this.onClick)
    this.scene.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (mesh.isMesh) {
        mesh.geometry.dispose()
        const m = mesh.material as THREE.Material | THREE.Material[]
        if (Array.isArray(m)) m.forEach((x) => x.dispose())
        else m.dispose()
      }
    })
    this.composer.dispose()
    this.renderer.dispose()
  }
}
