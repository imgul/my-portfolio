import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useStore } from '../lib/store'
import { scrollTo, prefersReducedMotion } from '../lib/scroll'
import { fx } from '../lib/feedback'
import { ASM, type CarBuild as CarBuildType } from '../three/CarBuild'
import { pipeline } from '../data/content'

/** Part tints, board (blue) → fans (accent). Kept in sync with PcBuild. */
const TINTS = ['#5b8cff', '#3dd6ff', '#7ce8b0', '#b8ff7a', '#c6ff3d']

/**
 * A car builds itself from parts in a real three.js scene (src/three/
 * CarBuild.ts): chassis (full stack) → engine (AI) → transmission (RAG &
 * agents) → wheels (DevOps) → dashboard & lights (post-deploy). Scroll
 * scrubs the assembly; when the car goes live its lights and gauges switch
 * on and the frame rails carry a light wave. Parts are hoverable and
 * clickable (jumps to their mount point); the sticky indicator and labels
 * mirror what is in the scene. prefers-reduced-motion: the finished car
 * stands still, no scrub.
 */
export default function Pipeline() {
  const entered = useStore((s) => s.entered)
  const root = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const st = useRef<ScrollTrigger | null>(null)
  const pc = useRef<CarBuildType | null>(null)
  const pending = useRef({ progress: 0, running: true })
  const [active, setActive] = useState(0)
  const inView = useRef(false)
  const reduced = prefersReducedMotion

  useEffect(() => {
    if (!entered) return
    let cancelled = false
    const tags = Array.from(root.current!.querySelectorAll<HTMLElement>('.pipe__tag'))
    let last = -1

    const setLayer = (i: number) => {
      if (i === last) return
      last = i
      setActive(i)
      tags.forEach((t, j) => {
        t.classList.toggle('is-active', j === i)
        t.classList.toggle('is-passed', j < i)
      })
      if (inView.current) fx.note(i + 2)
    }

    if (!reduced) {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: '.pipe__stack3d',
          // the canvas is clearly in view across this whole window, so every
          // part drop happens on screen (the old 85% start let parts 1-2 land
          // before the canvas had properly entered)
          start: 'top 62%',
          end: 'center 45%',
          scrub: 0.6,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress
            pending.current.progress = p
            pc.current?.applyProgress(p)
            setLayer(Math.min(pipeline.length - 1, Math.floor(p * pipeline.length)))
            const live = p > 0.96
            root.current!.classList.toggle('pipe--live', live)
            pc.current?.setLive(live)
          },
        },
      })
      st.current = tl.scrollTrigger ?? null
    } else {
      setLayer(pipeline.length - 1)
      tags.forEach((t) => t.classList.add('is-passed'))
      root.current!.classList.add('pipe--live')
      pending.current.progress = 1
    }

    // the WebGL scene is decorative and sits behind the text: load it when idle
    const start = () => {
      import('../three/CarBuild')
        .then(({ CarBuild }) => {
          if (cancelled || !canvas.current) return
          pc.current = new CarBuild({
            canvas: canvas.current,
            reduced,
            onHover: (i) => i !== null && fx.hover(),
            onPick: (i) => jumpRef.current(i),
          })
          pc.current.applyProgress(pending.current.progress)
          pc.current.setLive(pending.current.progress > 0.96)
          pc.current.setRunning(pending.current.running)
        })
        .catch((e) => console.warn('WebGL unavailable, showing the car without 3D', e))
    }
    const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(() => void start(), { timeout: 800 }) : setTimeout(start, 250))
    idle()

    // pause the render loop while the section is off screen
    const vis = ScrollTrigger.create({
      trigger: root.current,
      start: 'top 95%',
      end: 'bottom 5%',
      onToggle: (s) => {
        pending.current.running = s.isActive
        pc.current?.setRunning(s.isActive)
      },
    })

    const ctx = gsap.context(() => {}, root)
    return () => {
      cancelled = true
      vis.kill()
      st.current?.kill()
      ctx.revert()
      pc.current?.dispose()
      pc.current = null
    }
  }, [entered])

  /** Scroll to the point where part i has just mounted. */
  const jump = (i: number) => {
    fx.click()
    const t = st.current
    if (reduced || !t) {
      scrollTo(root.current!.querySelector<HTMLElement>('.pipe__stack3d')!)
      return
    }
    scrollTo(t.start + ((i * ASM.STEP + ASM.DUR) / ASM.WINDOW) * (t.end - t.start))
  }
  const jumpRef = useRef(jump)
  jumpRef.current = jump

  return (
    <section className="pipe" ref={root} data-shape="10" data-index="6" id="pipeline">
      <header className="section-head">
        <p className="eyebrow mono">
          <span>(06)</span> Ship &amp; watch
        </p>
        <h2 className="display" data-reveal>
          Built like a <em>machine.</em>
        </h2>
        <p className="section-lead" data-reveal>
          Every product I ship assembles the same way: five parts, mounted in order, ending with the fans doing their quiet work. Scroll to build it.
        </p>
      </header>

      <div className="pipe__grid">
        <aside className="pipe__aside" data-reveal>
          <div className="pipe__now" key={active}>
            <span className="pipe__now-num">{String(active + 1).padStart(2, '0')}</span>
            <span className="pipe__now-name">{pipeline[active].part}</span>
            <span className="pipe__now-title">{pipeline[active].title}</span>
            <span className="pipe__now-live mono">● system live</span>
            <p className="pipe__now-lead">{pipeline[active].lead}</p>
          </div>
          <div className="pipe__meter">
            {pipeline.map((s, i) => (
              <button
                key={s.id}
                className={i === active ? 'is-on' : ''}
                onClick={() => jump(i)}
                onMouseEnter={fx.hover}
                data-cursor="Jump"
                aria-label={`Part ${i + 1}: ${s.title}`}
              />
            ))}
          </div>
        </aside>

        <div className="pipe__stack3d">
          <canvas
            className="pipe__gl"
            ref={canvas}
            role="img"
            aria-label="A car assembling itself from parts: chassis, engine, transmission, wheels and a dashboard that lights up"
          />
        </div>

        <ol className="pipe__tags" data-reveal>
          {pipeline.map((s, i) => (
            <li key={s.id}>
              <button
                className="pipe__tag"
                style={{ ['--tint' as string]: TINTS[i] }}
                onClick={() => jump(i)}
                onMouseEnter={fx.hover}
                data-cursor="Jump"
                aria-label={`Part ${i + 1}: ${s.title}`}
              >
                <span className="pipe__tag-num mono">{String(i + 1).padStart(2, '0')}</span>
                <span className="pipe__tag-name">{s.part}</span>
                <span className="pipe__tag-tools mono">{s.tools.join(' · ')}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
