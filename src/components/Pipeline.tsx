import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useStore } from '../lib/store'
import { scrollTo, prefersReducedMotion } from '../lib/scroll'
import { fx } from '../lib/feedback'
import { pipeline } from '../data/content'

/** Landing height of each part above the board (px, along the scene normal). */
const HEIGHTS = [0, 18, 12, 10, 40]
const STEP = 0.15
const DUR = 0.3
/** Part tints, board (blue) → fans (accent). */
const TINTS = ['#5b8cff', '#3dd6ff', '#7ce8b0', '#b8ff7a', '#c6ff3d']
/** Per-part scene class (geometry lives in styles.css). */
const PART_CLASS = ['pipe__mobo', 'pipe__cpu', 'pipe__ram', 'pipe__ssd', 'pipe__fan']

/**
 * A computer builds itself from parts as you scroll: motherboard (full stack)
 * → CPU (AI) → memory (RAG & agents) → storage (DevOps) → cooling fans
 * (post-deploy). Everything renders flat in a real CSS-3D scene, so the
 * isometric look comes from the scene tilt and the pointer keeps it alive.
 * The fan spins up when the last part mounts and races while the system is
 * live. Hover a part or tap a label to jump; prefers-reduced-motion gets the
 * finished machine standing still.
 */
export default function Pipeline() {
  const entered = useStore((s) => s.entered)
  const root = useRef<HTMLElement>(null)
  const scene = useRef<HTMLDivElement>(null)
  const st = useRef<ScrollTrigger | null>(null)
  const [active, setActive] = useState(0)
  const inView = useRef(false)
  const reduced = prefersReducedMotion

  useEffect(() => {
    if (!entered) return
    const ctx = gsap.context(() => {
      const stackEl = root.current!.querySelector<HTMLElement>('.pipe__stack3d')!
      const parts = gsap.utils.toArray<HTMLElement>('.pipe__part')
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

      ScrollTrigger.create({
        trigger: root.current,
        start: 'top 90%',
        end: 'bottom 10%',
        onToggle: (s) => (inView.current = s.isActive),
      })

      if (!reduced) {
        // all parts start floating far above the desk
        parts.forEach((p) => gsap.set(p, { z: 300, opacity: 0, scale: 0.9 }))

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: stackEl,
            start: 'top 85%',
            end: 'center 48%',
            scrub: 0.6,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const p = self.progress
              parts.forEach((part, i) => part.classList.toggle('is-mounted', p >= (i * STEP + DUR) / 0.9))
              setLayer(Math.min(pipeline.length - 1, Math.floor(p * pipeline.length)))
              root.current!.classList.toggle('pipe--live', p > 0.96)
            },
          },
        })
        parts.forEach((part, i) => {
          tl.to(part, { z: HEIGHTS[i], opacity: 1, scale: 1, duration: DUR, ease: 'power2.out' }, i * STEP)
        })
        st.current = tl.scrollTrigger ?? null

        // the whole scene tilts toward the pointer (fine pointers only)
        if (matchMedia('(hover: hover) and (pointer: fine)').matches && scene.current) {
          const el = scene.current
          const rx = gsap.quickTo(el, 'rotationX', { duration: 0.7, ease: 'power2.out' })
          const rz = gsap.quickTo(el, 'rotationZ', { duration: 0.7, ease: 'power2.out' })
          const onMove = (e: PointerEvent) => {
            const r = el.getBoundingClientRect()
            rx(61 + ((e.clientY - r.top) / r.height - 0.5) * -7)
            rz(-44 + ((e.clientX - r.left) / r.width - 0.5) * 7)
          }
          const onLeave = () => {
            rx(61)
            rz(-44)
          }
          el.addEventListener('pointermove', onMove)
          el.addEventListener('pointerleave', onLeave)
          return () => {
            el.removeEventListener('pointermove', onMove)
            el.removeEventListener('pointerleave', onLeave)
          }
        }
      } else {
        parts.forEach((p) => p.classList.add('is-mounted'))
        setLayer(pipeline.length - 1)
        tags.forEach((t) => t.classList.add('is-passed'))
        root.current!.classList.add('pipe--live')
      }
    }, root)
    return () => ctx.revert()
  }, [entered])

  /** Scroll to the point where part i has just mounted. */
  const jump = (i: number) => {
    fx.click()
    const t = st.current
    if (reduced || !t) {
      scrollTo(root.current!.querySelector<HTMLElement>('.pipe__stack3d')!)
      return
    }
    scrollTo(t.start + ((i * STEP + DUR) / 0.9) * (t.end - t.start))
  }

  const partProps = (i: number) => ({
    className: `pipe__part ${PART_CLASS[i]}`,
    style: { ['--z' as string]: `${HEIGHTS[i]}px`, ['--tint' as string]: TINTS[i] } as React.CSSProperties,
    onPointerEnter: () => fx.hover(),
    onClick: () => jump(i),
    'data-cursor': 'Build',
  })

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
          <div className="pipe__scene" ref={scene} aria-hidden="true">
            <div {...partProps(0)}>
              <div className="pipe__part-in">
                <span className="mb-io" />
                <i className="mb-trace tr-a" />
                <i className="mb-trace tr-b" />
                <i className="mb-trace tr-c" />
                <span className="mb-chipset" />
                <span className="mb-socket" />
                <span className="mb-slot mb-slot--a" />
                <span className="mb-slot mb-slot--b" />
                <span className="mb-m2" />
                <i className="mb-screw s-a" />
                <i className="mb-screw s-b" />
                <i className="mb-screw s-c" />
                <i className="mb-screw s-d" />
              </div>
            </div>
            <div {...partProps(1)}>
              <div className="pipe__part-in">
                <span className="cpu-die" />
                <span className="cpu-dot" />
              </div>
            </div>
            <div {...partProps(2)}>
              <div className="pipe__part-in">
                <span className="ram-stick" />
                <span className="ram-stick stick-b" />
              </div>
            </div>
            <div {...partProps(3)}>
              <div className="pipe__part-in">
                <span className="ssd-stick">
                  <span className="ssd-chip" />
                </span>
              </div>
            </div>
            <div {...partProps(4)}>
              <div className="pipe__part-in">
                <span className="fan-blades" />
                <span className="fan-ring" />
                <span className="fan-hub" />
              </div>
            </div>
          </div>
          <span className="pipe__ground" aria-hidden="true" />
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
