import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'

/**
 * A real three.js scene for the Ship & watch section: a computer that
 * assembles itself from parts — motherboard → CPU → memory → storage →
 * cooling — as scroll progress (0..1) is applied. Deterministic scrub (the
 * same progress always renders the same pose): each part flies in along its
 * own arc, lands with a bounce, an emissive flash and a scale pop. When the
 * system goes live the fan races, the CPU die pulses and the board traces
 * carry a travelling light wave. Parts are raycast-hoverable (they lift and
 * brighten) and clickable. The canvas is transparent, so the machine sits
 * directly on the page; the camera leans toward the pointer and breathes.
 */

/** Progress window that contains the whole assembly; each part gets STEP·i offset and DUR. */
export const ASM = { STEP: 0.15, DUR: 0.3, WINDOW: 0.9 }

const TINTS = [0x5b8cff, 0x3dd6ff, 0x7ce8b0, 0xb8ff7a, 0xc6ff3d]
const DROP = 2.4

const easeOutBounce = (t: number) => {
  const n1 = 7.5625
  const d1 = 2.75
  if (t < 1 / d1) return n1 * t * t
  if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75
  if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375
  return n1 * (t -= 2.625 / d1) * t + 0.984375
}
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)

type Part = {
  group: THREE.Group
  mats: { m: THREE.MeshStandardMaterial; base: number; glow: boolean }[]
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

export class PcBuild {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera: THREE.PerspectiveCamera
  private composer: EffectComposer
  private rig = new THREE.Group()
  private parts: Part[] = []
  private blades: THREE.Group | null = null
  private die: { m: THREE.MeshStandardMaterial; base: number } | null = null
  private traces: { m: THREE.MeshStandardMaterial; phase: number }[] = []
  private clock = new THREE.Clock()
  private raf = 0
  private running = true
  private reduced: boolean
  private live = false
  private fanSpeed = 0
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

    this.scene.fog = new THREE.Fog(0x07070a, 9, 18)

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 40)
    this.camera.position.set(3.9, 3.2, 4.7)
    this.camera.lookAt(0.15, 0.25, 0.15)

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
    this.buildDesk()
    this.buildMachine()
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
    key.shadow.camera.left = -4
    key.shadow.camera.right = 4
    key.shadow.camera.top = 4
    key.shadow.camera.bottom = -4
    key.shadow.camera.far = 20
    key.shadow.bias = -0.0004
    this.scene.add(key)
    const rim = new THREE.PointLight(0x5b8cff, 18, 15)
    rim.position.set(-3.4, 2.8, -2.6)
    this.scene.add(rim)
    const warm = new THREE.PointLight(0xc6ff3d, 7, 11)
    warm.position.set(2.8, 2.0, 3.2)
    this.scene.add(warm)
  }

  private buildDesk() {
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
      new THREE.CircleGeometry(3.2, 40),
      new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false }),
    )
    glow.rotation.x = -Math.PI / 2
    glow.position.y = 0.002
    ;(glow.material as THREE.MeshBasicMaterial).fog = false
    this.rig.add(glow)

    const ground = new THREE.Mesh(new THREE.CircleGeometry(5.5, 40), new THREE.ShadowMaterial({ opacity: 0.4 }))
    ground.rotation.x = -Math.PI / 2
    ground.position.y = 0.001
    ground.receiveShadow = true
    ;(ground.material as THREE.ShadowMaterial).fog = false
    this.rig.add(ground)

    const grid = new THREE.GridHelper(11, 22, 0x1b212b, 0x11151c)
    grid.position.y = 0.004
    const gm = grid.material as THREE.Material
    gm.transparent = true
    gm.opacity = 0.42
    this.rig.add(grid)
  }

  private std(color: number, o: { rough?: number; metal?: number; emissive?: number; intensity?: number; glow?: boolean } = {}) {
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

  private cyl(r: number, h: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Group) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 14), m)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    parent.add(mesh)
    return mesh
  }

  /** Register a part: materials get fade/pulse handling, the group gets a flight path. */
  private part(group: THREE.Group, from: THREE.Vector3, spin: number) {
    const mats: Part['mats'] = []
    group.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (mesh.isMesh) {
        const m = mesh.material as THREE.MeshStandardMaterial
        if (m.isMeshStandardMaterial) {
          m.transparent = true
          m.opacity = 0
          mats.push({ m, base: m.emissiveIntensity, glow: m.fog === false })
        }
      }
    })
    group.userData.partIndex = this.parts.length
    group.position.y = DROP
    this.rig.add(group)
    this.parts.push({ group, mats, t: 0, pulse: 0, lift: 0, baseY: DROP, from, spin })
  }

  private buildMachine() {
    const tint = (i: number) => TINTS[i]

    /* 01 motherboard */
    const mobo = new THREE.Group()
    const pcb = this.std(0x0e1319, { rough: 0.5, metal: 0.25 })
    this.box(3.3, 0.09, 3.3, pcb, 0, 0.14, 0, mobo, true)
    const rimMat = this.std(0x0e1319, { emissive: tint(0), intensity: 0.3, glow: true })
    const rim = new THREE.Mesh(new THREE.BoxGeometry(3.36, 0.02, 3.36), rimMat)
    rim.position.y = 0.14
    rim.castShadow = false
    mobo.add(rim)
    // traces with via dots
    const traceMat = this.std(0x0e1319, { emissive: tint(0), intensity: 0.6, glow: true })
    const traces: [number, number, number, number][] = [
      [-0.1, 0.42, 1.5, 0.024],
      [0.2, -1.05, 0.024, 1.0],
      [-1.35, 0.55, 0.024, 0.9],
      [1.4, 0.5, 0.024, 0.7],
    ]
    traces.forEach(([x, z, w, d], i) => {
      const tr = new THREE.Mesh(new THREE.PlaneGeometry(w, d), traceMat.clone())
      tr.rotation.x = -Math.PI / 2
      tr.position.set(x, 0.192, z)
      ;(tr.material as THREE.MeshStandardMaterial).transparent = true
      mobo.add(tr)
      this.traces.push({ m: tr.material as THREE.MeshStandardMaterial, phase: i * 1.4 })
      const via = new THREE.Mesh(new THREE.CircleGeometry(0.032, 12), traceMat.clone())
      via.rotation.x = -Math.PI / 2
      via.position.set(x + (w > d ? w / 2 : 0), 0.193, z + (d > w ? d / 2 : 0))
      mobo.add(via)
    })
    // CPU socket
    const socketMat = this.std(0x161c24, { rough: 0.4, metal: 0.5 })
    this.box(0.74, 0.05, 0.74, socketMat, -0.62, 0.21, -0.62, mobo)
    this.box(0.5, 0.03, 0.5, this.std(0x0a0e12, { rough: 0.7 }), -0.62, 0.235, -0.62, mobo)
    // DIMM slots
    const slotMat = this.std(0x141a21, { emissive: tint(0), intensity: 0.35 })
    this.box(0.07, 0.05, 1.18, slotMat, 1.0, 0.21, -0.35, mobo)
    this.box(0.07, 0.05, 1.18, slotMat, 1.14, 0.21, -0.35, mobo)
    // PCIe slot
    this.box(0.06, 0.05, 1.4, slotMat, 0.35, 0.21, -0.15, mobo)
    // M.2 slot
    this.box(0.98, 0.03, 0.13, slotMat, -0.35, 0.205, 0.95, mobo)
    // chipset heatsink with fins
    const hsBase = this.box(0.44, 0.06, 0.44, this.std(0x1a2129, { metal: 0.6, rough: 0.35 }), 0.55, 0.22, 0.62, mobo, true)
    hsBase.castShadow = true
    const finMat = this.std(0x20262e, { metal: 0.7, rough: 0.3 })
    for (let i = 0; i < 5; i++) this.box(0.4, 0.09, 0.02, finMat, 0.55, 0.28, 0.5 + i * 0.06, mobo)
    // I/O block
    const ioMat = this.std(0x181f27, { metal: 0.55, rough: 0.35 })
    this.box(0.16, 0.14, 0.42, ioMat, -1.58, 0.22, -0.55, mobo)
    this.box(0.14, 0.1, 0.3, ioMat, -1.56, 0.2, -0.05, mobo)
    // capacitors
    const capBody = this.std(0x10161c, { rough: 0.4, metal: 0.5 })
    const capTop = this.std(0x10161c, { emissive: 0xd8b95c, intensity: 0.5, glow: true })
    for (const [x, z] of [
      [0.15, 1.1],
      [0.3, 1.1],
      [0.45, 1.1],
      [-1.0, 0.4],
      [-1.0, 0.55],
      [1.4, 0.6],
    ]) {
      this.cyl(0.028, 0.07, capBody, x, 0.22, z, mobo)
      const top = new THREE.Mesh(new THREE.CircleGeometry(0.024, 10), capTop)
      top.rotation.x = -Math.PI / 2
      top.position.set(x, 0.256, z)
      mobo.add(top)
    }
    // standoffs
    const leg = new THREE.CylinderGeometry(0.035, 0.035, 0.1, 10)
    const legMat = this.std(0x1a2129, { metal: 0.6, rough: 0.35 })
    for (const [x, z] of [
      [-1.5, -1.5],
      [1.5, -1.5],
      [-1.5, 1.5],
      [1.5, 1.5],
    ]) {
      const l = new THREE.Mesh(leg, legMat)
      l.position.set(x, 0.05, z)
      l.castShadow = true
      mobo.add(l)
    }
    this.part(mobo, new THREE.Vector3(0, 0, 0), 0)

    /* 02 cpu: substrate + IHS + exposed glowing die */
    const cpu = new THREE.Group()
    const substrate = this.std(0x2b3340, { metal: 0.65, rough: 0.3 })
    this.box(0.62, 0.09, 0.62, substrate, -0.62, 0.28, -0.62, cpu, true)
    const ihs = this.std(0x39424f, { metal: 0.85, rough: 0.25 })
    this.box(0.5, 0.045, 0.5, ihs, -0.62, 0.345, -0.62, cpu, true)
    const dieMat = this.std(0x0e1319, { emissive: tint(1), intensity: 1.8, glow: true })
    const die = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.24), dieMat)
    die.position.set(-0.62, 0.375, -0.62)
    cpu.add(die)
    this.die = { m: dieMat, base: 1.8 }
    // a tiny gold triangle marker
    const mark = this.std(0x2b3340, { emissive: 0xd8b95c, intensity: 0.6, glow: true })
    const mk = new THREE.Mesh(new THREE.CircleGeometry(0.03, 3), mark)
    mk.rotation.x = -Math.PI / 2
    mk.position.set(-0.82, 0.335, -0.42)
    cpu.add(mk)
    this.part(cpu, new THREE.Vector3(-1.5, 0, -0.9), 0.8)

    /* 03 memory: two sticks with glowing diffusers and gold contacts */
    const ram = new THREE.Group()
    const stickMat = this.std(0x141a21, { emissive: tint(2), intensity: 0.4 })
    const contactMat = this.std(0x141a21, { emissive: 0xd8b95c, intensity: 0.9, glow: true })
    const diffuser = this.std(0x141a21, { emissive: tint(2), intensity: 1.0, glow: true })
    for (const x of [1.0, 1.14]) {
      this.box(0.05, 0.6, 1.06, stickMat, x, 0.54, -0.35, ram)
      this.box(0.055, 0.05, 1.06, contactMat, x, 0.26, -0.35, ram)
      // top diffuser bar (RGB-stick look)
      this.box(0.058, 0.05, 1.06, diffuser, x, 0.865, -0.35, ram)
    }
    this.part(ram, new THREE.Vector3(1.7, 0, -0.6), -0.7)

    /* 04 storage: m.2 with a heatsink spreader */
    const ssd = new THREE.Group()
    const ssdMat = this.std(0x161c23, { emissive: tint(3), intensity: 0.45 })
    this.box(0.86, 0.04, 0.1, ssdMat, -0.35, 0.24, 0.95, ssd)
    const pads = this.std(0x161c23, { emissive: 0xd8b95c, intensity: 0.8, glow: true })
    this.box(0.2, 0.045, 0.09, pads, -0.72, 0.24, 0.95, ssd)
    const spreader = this.std(0x20262e, { metal: 0.7, rough: 0.3 })
    this.box(0.44, 0.05, 0.12, spreader, -0.25, 0.28, 0.95, ssd, true)
    this.cyl(0.03, 0.03, spreader, -0.75, 0.27, 0.95, ssd)
    this.part(ssd, new THREE.Vector3(-1.2, 0, 1.5), 0.5)

    /* 05 cooling: a framed fan with pitched extruded blades */
    const fan = new THREE.Group()
    const FX = 0.15
    const FZ = -0.5
    const FY = 0.34
    const frameMat = this.std(0x141a21, { rough: 0.55, emissive: tint(4), intensity: 0.25 })
    // square frame: four bars + corner posts
    this.box(1.3, 0.05, 0.09, frameMat, FX, FY, FZ - 0.585, fan)
    this.box(1.3, 0.05, 0.09, frameMat, FX, FY, FZ + 0.585, fan)
    this.box(0.09, 0.05, 1.08, frameMat, FX - 0.585, FY, FZ, fan)
    this.box(0.09, 0.05, 1.08, frameMat, FX + 0.585, FY, FZ, fan)
    const postGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.06, 10)
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(postGeo, frameMat)
        post.position.set(FX + sx * 0.585, FY, FZ + sz * 0.585)
        fan.add(post)
      }
    }
    // glow ring + inner shroud
    const ringMat = this.std(0x0e1319, { emissive: tint(4), intensity: 0.7, glow: true })
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.035, 12, 48), ringMat)
    ring.rotation.x = Math.PI / 2
    ring.position.set(FX, FY, FZ)
    fan.add(ring)
    const shroud = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.016, 8, 44), this.std(0x141a21, { rough: 0.6 }))
    shroud.rotation.x = Math.PI / 2
    shroud.position.set(FX, FY, FZ)
    fan.add(shroud)
    // blades: extruded aero shape, pitched around their radial axis
    this.blades = new THREE.Group()
    this.blades.position.set(FX, FY, FZ)
    const bladeMat = this.std(0x1a2028, { rough: 0.45, emissive: tint(4), intensity: 0.16 })
    const shape = new THREE.Shape()
    shape.moveTo(0.03, 0.05)
    shape.quadraticCurveTo(0.24, 0.15, 0.42, 0.02)
    shape.quadraticCurveTo(0.27, -0.1, 0.05, -0.06)
    shape.closePath()
    const bladeGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.016, bevelEnabled: false })
    bladeGeo.rotateX(-Math.PI / 2)
    for (let i = 0; i < 7; i++) {
      const arm = new THREE.Group()
      arm.rotation.y = (i / 7) * Math.PI * 2
      const b = new THREE.Mesh(bladeGeo, bladeMat)
      b.position.set(0.12, 0, 0)
      b.rotation.x = 0.52 // pitch
      b.castShadow = true
      arm.add(b)
      this.blades.add(arm)
    }
    fan.add(this.blades)
    this.cyl(0.12, 0.07, this.std(0x1a2129, { metal: 0.6, rough: 0.35 }), FX, FY, FZ, fan)
    const hubCap = new THREE.Mesh(new THREE.CircleGeometry(0.07, 18), this.std(0x0e1319, { emissive: tint(4), intensity: 0.9, glow: true }))
    hubCap.rotation.x = -Math.PI / 2
    hubCap.position.set(FX, FY + 0.04, FZ)
    fan.add(hubCap)
    this.part(fan, new THREE.Vector3(0.9, 0, -1.6), 1.2)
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
      for (const rec of part.mats) rec.m.opacity = o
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
    this.tilt.tx = -ny * 0.08
    this.tilt.tz = nx * 0.1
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

    // fan: off until mounted, quiet once running, racing when the system goes live
    const fanOn = this.parts[4]?.t >= 1
    const target = this.reduced ? 0 : fanOn ? (this.live ? 16 : 6.5) : 0
    this.fanSpeed += (target - this.fanSpeed) * 0.06
    if (this.blades) this.blades.rotation.y += this.fanSpeed * dt

    // parts: hover lift + landing flash decay
    for (let i = 0; i < this.parts.length; i++) {
      const part = this.parts[i]
      const liftTarget = this.hovered === i ? 0.12 : 0
      part.lift += (liftTarget - part.lift) * 0.12
      part.group.position.y = part.baseY + part.lift
      part.pulse *= 0.9
      const boost = this.hovered === i ? 1.5 : 1
      for (const rec of part.mats) {
        if (!rec.glow) continue
        rec.m.emissiveIntensity = rec.base * boost + part.pulse * 2.4
      }
    }

    // live effects: CPU die pulse, traces carrying a light wave
    const pulse = this.live && !this.reduced ? 1.35 + Math.sin(this.time * 3.2) * 0.55 : 1
    if (this.die) this.die.m.emissiveIntensity = this.die.base * pulse * (this.hovered === 1 ? 1.5 : 1) + (this.parts[1]?.pulse ?? 0) * 2.4
    for (const tr of this.traces) {
      tr.m.emissiveIntensity = this.live ? 0.55 + 0.4 * Math.sin(this.time * 2.4 - tr.phase * 2.2) : 0.6
    }

    // camera rig: pointer tilt + a slow breathing sway
    this.tilt.x += (this.tilt.tx - this.tilt.x) * 0.05
    this.tilt.z += (this.tilt.tz - this.tilt.z) * 0.05
    this.rig.rotation.x = this.tilt.x + Math.sin(this.time * 0.4) * 0.008
    this.rig.rotation.z = this.tilt.z + Math.cos(this.time * 0.3) * 0.008
    this.rig.rotation.y = Math.sin(this.time * 0.22) * 0.015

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
