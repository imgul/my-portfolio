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
 * same progress always renders the same pose), a spinning fan when mounted,
 * emissive glow through a bloom pass, soft shadows on a desk grid, and a
 * camera rig that leans toward the pointer. Parts are raycast-hoverable and
 * clickable (the component maps a part index back to a scroll jump).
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

type Part = {
  group: THREE.Group
  mats: { m: THREE.MeshStandardMaterial; base: number; glow: boolean }[]
  t: number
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

    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setSize(w, h, false)
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.15

    this.scene.background = new THREE.Color(0x07070a)
    this.scene.fog = new THREE.Fog(0x07070a, 10, 17)

    this.camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 40)
    this.camera.position.set(4.7, 4.4, 5.0)
    this.camera.lookAt(0, 0.3, 0)

    const composer = new EffectComposer(this.renderer)
    composer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    composer.setSize(w, h)
    composer.addPass(new RenderPass(this.scene, this.camera))
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), 0.55, 0.75, 0.5))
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
    this.scene.add(new THREE.HemisphereLight(0x8a94b8, 0x0a0c10, 0.75))
    const key = new THREE.DirectionalLight(0xffffff, 1.6)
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
    const rim = new THREE.PointLight(0x5b8cff, 14, 14)
    rim.position.set(-3.4, 2.6, -2.4)
    this.scene.add(rim)
    const warm = new THREE.PointLight(0xc6ff3d, 6, 10)
    warm.position.set(2.6, 1.8, 3)
    this.scene.add(warm)
  }

  private buildDesk() {
    const glowTex = (() => {
      const c = document.createElement('canvas')
      c.width = c.height = 256
      const g = c.getContext('2d')!
      const grad = g.createRadialGradient(128, 128, 8, 128, 128, 128)
      grad.addColorStop(0, 'rgba(91, 140, 255, 0.20)')
      grad.addColorStop(0.55, 'rgba(91, 140, 255, 0.06)')
      grad.addColorStop(1, 'rgba(91, 140, 255, 0)')
      g.fillStyle = grad
      g.fillRect(0, 0, 256, 256)
      const tex = new THREE.CanvasTexture(c)
      tex.colorSpace = THREE.SRGBColorSpace
      return tex
    })()
    const glow = new THREE.Mesh(
      new THREE.CircleGeometry(3.1, 40),
      new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false }),
    )
    glow.rotation.x = -Math.PI / 2
    glow.position.y = 0.002
    ;(glow.material as THREE.MeshBasicMaterial).fog = false
    this.rig.add(glow)

    const ground = new THREE.Mesh(new THREE.CircleGeometry(5.5, 40), new THREE.ShadowMaterial({ opacity: 0.38 }))
    ground.rotation.x = -Math.PI / 2
    ground.position.y = 0.001
    ground.receiveShadow = true
    ;(ground.material as THREE.ShadowMaterial).fog = false
    this.rig.add(ground)

    const grid = new THREE.GridHelper(11, 22, 0x1b212b, 0x11151c)
    grid.position.y = 0.004
    const gm = grid.material as THREE.Material
    gm.transparent = true
    gm.opacity = 0.5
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

  /** Register a part: its materials get fade/boost handling, the group gets dropped in. */
  private part(group: THREE.Group) {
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
    this.parts.push({ group, mats, t: 0 })
  }

  private buildMachine() {
    const tint = (i: number) => TINTS[i]

    /* 01 motherboard */
    const mobo = new THREE.Group()
    const pcb = this.std(0x0e1319, { rough: 0.5, metal: 0.25 })
    this.box(3.3, 0.09, 3.3, pcb, 0, 0.14, 0, mobo, true)
    const edge = this.std(0x0e1319, { emissive: tint(0), intensity: 0.25, glow: true })
    const rimGeo = new THREE.BoxGeometry(3.36, 0.02, 3.36)
    const rim = new THREE.Mesh(rimGeo, edge)
    rim.position.y = 0.14
    rim.castShadow = false
    mobo.add(rim)
    // traces
    const traceMat = this.std(0x0e1319, { emissive: tint(0), intensity: 0.7, glow: true })
    const traces: [number, number, number, number][] = [
      [-0.2, 0.4, 1.3, 0.024],
      [0.1, -1.0, 0.024, 0.9],
      [-1.3, 0.6, 0.024, 0.8],
    ]
    for (const [x, z, w, d] of traces) {
      const tr = new THREE.Mesh(new THREE.PlaneGeometry(w, d), traceMat)
      tr.rotation.x = -Math.PI / 2
      tr.position.set(x, 0.192, z)
      mobo.add(tr)
    }
    // CPU socket
    const socketMat = this.std(0x161c24, { rough: 0.4, metal: 0.5 })
    this.box(0.74, 0.05, 0.74, socketMat, -0.62, 0.21, -0.62, mobo)
    this.box(0.5, 0.03, 0.5, this.std(0x0a0e12, { rough: 0.7 }), -0.62, 0.235, -0.62, mobo)
    // DIMM slots
    const slotMat = this.std(0x141a21, { emissive: tint(0), intensity: 0.35 })
    this.box(0.07, 0.05, 1.18, slotMat, 1.0, 0.21, -0.35, mobo)
    this.box(0.07, 0.05, 1.18, slotMat, 1.14, 0.21, -0.35, mobo)
    // M.2 slot
    this.box(0.98, 0.03, 0.13, slotMat, -0.35, 0.205, 0.95, mobo)
    // chipset + I/O
    this.box(0.42, 0.07, 0.42, this.std(0x141a21, { rough: 0.45 }), 0.55, 0.22, 0.62, mobo, true)
    const ioMat = this.std(0x181f27, { metal: 0.55, rough: 0.35 })
    this.box(0.16, 0.14, 0.42, ioMat, -1.58, 0.22, -0.55, mobo)
    this.box(0.14, 0.1, 0.3, ioMat, -1.56, 0.2, -0.05, mobo)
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
    this.part(mobo)

    /* 02 cpu */
    const cpu = new THREE.Group()
    const substrate = this.std(0x2b3340, { metal: 0.65, rough: 0.3 })
    this.box(0.62, 0.1, 0.62, substrate, -0.62, 0.29, -0.62, cpu, true)
    const dieMat = this.std(0x0e1319, { emissive: tint(1), intensity: 1.7, glow: true })
    const die = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.015, 0.3), dieMat)
    die.position.set(-0.62, 0.35, -0.62)
    cpu.add(die)
    this.die = { m: dieMat, base: 1.7 }
    this.part(cpu)

    /* 03 memory: two sticks */
    const ram = new THREE.Group()
    const stickMat = this.std(0x141a21, { emissive: tint(2), intensity: 0.4 })
    const contactMat = this.std(0x141a21, { emissive: 0xd8b95c, intensity: 0.9, glow: true })
    for (const x of [1.0, 1.14]) {
      this.box(0.05, 0.62, 1.06, stickMat, x, 0.55, -0.35, ram)
      this.box(0.055, 0.05, 1.06, contactMat, x, 0.26, -0.35, ram)
    }
    this.part(ram)

    /* 04 storage: an m.2 stick */
    const ssd = new THREE.Group()
    const ssdMat = this.std(0x161c23, { emissive: tint(3), intensity: 0.45 })
    this.box(0.86, 0.04, 0.1, ssdMat, -0.35, 0.24, 0.95, ssd)
    const pads = this.std(0x161c23, { emissive: 0xd8b95c, intensity: 0.8, glow: true })
    this.box(0.2, 0.045, 0.09, pads, -0.72, 0.24, 0.95, ssd)
    this.part(ssd)

    /* 05 cooling: a fan that spins */
    const fan = new THREE.Group()
    const ringMat = this.std(0x0e1319, { emissive: tint(4), intensity: 0.6, glow: true })
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.045, 12, 44), ringMat)
    ring.rotation.x = Math.PI / 2
    ring.position.set(0.15, 0.4, -0.5)
    ring.castShadow = true
    fan.add(ring)
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.018, 8, 40), this.std(0x141a21, { rough: 0.6 }))
    frame.rotation.x = Math.PI / 2
    frame.position.copy(ring.position)
    fan.add(frame)
    this.blades = new THREE.Group()
    this.blades.position.copy(ring.position)
    const bladeMat = this.std(0x1a2028, { rough: 0.5, emissive: tint(4), intensity: 0.14 })
    const bladeGeo = new THREE.BoxGeometry(0.42, 0.02, 0.15)
    for (let i = 0; i < 7; i++) {
      const b = new THREE.Mesh(bladeGeo, bladeMat)
      const a = (i / 7) * Math.PI * 2
      b.position.set(0.15 + Math.cos(a) * 0.31, 0.4, -0.5 + Math.sin(a) * 0.31)
      b.rotation.order = 'YXZ'
      b.rotation.y = -a
      b.rotation.x = 0.5
      b.castShadow = true
      this.blades.add(b)
    }
    fan.add(this.blades)
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.07, 20), this.std(0x1a2129, { metal: 0.6, rough: 0.35, emissive: tint(4), intensity: 0.25 }))
    hub.position.set(0.15, 0.4, -0.5)
    hub.castShadow = true
    fan.add(hub)
    this.part(fan)
  }

  /* ------------------------------ public API ------------------------------ */

  /** 0..1 — where the assembly is. Deterministic, safe to call every scroll frame. */
  applyProgress(p: number) {
    for (let i = 0; i < this.parts.length; i++) {
      const t = Math.max(0, Math.min(1, (p * ASM.WINDOW - i * ASM.STEP) / ASM.DUR))
      const part = this.parts[i]
      part.t = t
      const e = easeOutBounce(t)
      const o = Math.min(1, t * 1.8)
      part.group.position.y = DROP * (1 - e)
      part.group.scale.setScalar(0.86 + 0.14 * easeOutCubic(t))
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
    this.tilt.tx = -ny * 0.07
    this.tilt.tz = nx * 0.09
    // hover pick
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

    // camera rig leans toward the pointer
    this.tilt.x += (this.tilt.tx - this.tilt.x) * 0.05
    this.tilt.z += (this.tilt.tz - this.tilt.z) * 0.05
    this.rig.rotation.x = this.tilt.x
    this.rig.rotation.z = this.tilt.z

    // glow: hovered parts brighten, the CPU die pulses when the system is live
    const pulse = this.live && !this.reduced ? 1.35 + Math.sin(this.time * 3.2) * 0.55 : 1
    for (let i = 0; i < this.parts.length; i++) {
      const boost = this.hovered === i ? 1.5 : 1
      for (const rec of this.parts[i].mats) {
        if (!rec.glow) continue
        rec.m.emissiveIntensity = rec.base * boost * (this.parts[i].t > 0 ? 1 : 0.4)
      }
    }
    if (this.die) this.die.m.emissiveIntensity = this.die.base * pulse * (this.hovered === 1 ? 1.5 : 1)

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
