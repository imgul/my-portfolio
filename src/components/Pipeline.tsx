import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useStore } from '../lib/store'
import { scrollTo, prefersReducedMotion } from '../lib/scroll'
import { fx } from '../lib/feedback'
import { pipeline } from '../data/content'

const GAP = 64 // resting distance between layers (px, along the scene normal)
/** Layer tints, foundation (blue) → live edge (accent). */
const TINTS = ['#5b8cff', '#3dd6ff', '#7ce8b0', '#b8ff7a', '#c6ff3d']

/**
 * The anatomy of my system, in 3D: five glass layers stack together as you
 * scroll (schema → AI → agents → DevOps → post-deploy). Hover a slab or tap a
 * label to jump; the sticky indicator flips with the layer being placed.
 * With prefers-reduced-motion the stack simply stands assembled.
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
      const slabs = gsap.utils.toArray<HTMLElement>('.pipe__slab')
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
        // start exploded: faces hidden, slabs floating far above their slot
        slabs.forEach((slab, i) => {
          gsap.set(slab, { z: i * GAP + 240 })
          const faces = slab.querySelectorAll<HTMLElement>('.pipe__slab-glass, .pipe__slab-edge')
          gsap.set(faces, { opacity: 0 })
        })

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: stackEl,
            start: 'top 82%',
            end: 'center 45%',
            scrub: 0.6,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              setLayer(Math.min(pipeline.length - 1, Math.floor(self.progress * pipeline.length)))
              root.current!.classList.toggle('pipe--live', self.progress > 0.96)
            },
          },
        })
        slabs.forEach((slab, i) => {
          const faces = slab.querySelectorAll<HTMLElement>('.pipe__slab-glass, .pipe__slab-edge')
          tl.to(slab, { z: i * GAP, duration: 0.3, ease: 'power2.out' }, i * 0.15)
          tl.to(faces, { opacity: 1, duration: 0.22, ease: 'power1.out' }, i * 0.15)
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
          stackEl.addEventListener('pointermove', onMove)
          stackEl.addEventListener('pointerleave', onLeave)
          return () => {
            stackEl.removeEventListener('pointermove', onMove)
            stackEl.removeEventListener('pointerleave', onLeave)
          }
        }
      } else {
        setLayer(pipeline.length - 1)
        tags.forEach((t) => t.classList.add('is-passed'))
      }
    }, root)
    return () => ctx.revert()
  }, [entered])

  /** Scroll to the point where layer i has just landed. */
  const jump = (i: number) => {
    fx.click()
    const t = st.current
    if (reduced || !t) {
      scrollTo(root.current!.querySelector<HTMLElement>('.pipe__stack3d')!)
      return
    }
    const p = Math.min(1, (i * 0.15 + 0.3) / 0.9)
    scrollTo(t.start + p * (t.end - t.start))
  }

  return (
    <section className="pipe" ref={root} data-shape="10" data-index="6" id="pipeline">
      <header className="section-head">
        <p className="eyebrow mono">
          <span>(06)</span> Ship &amp; watch
        </p>
        <h2 className="display" data-reveal>
          Anatomy of <em>my system.</em>
        </h2>
        <p className="section-lead" data-reveal>
          Five layers, stacked in the order I build them. Scroll and it assembles; tap a layer to jump.
        </p>
      </header>

      <div className="pipe__grid">
        <aside className="pipe__aside" data-reveal>
          <div className="pipe__now" key={active}>
            <span className="pipe__now-num">{String(active + 1).padStart(2, '0')}</span>
            <span className="pipe__now-name">{pipeline[active].short}</span>
            <span className="pipe__now-live mono">● live</span>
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
                aria-label={`Layer ${i + 1}: ${s.title}`}
              />
            ))}
          </div>
        </aside>

        <div className="pipe__stack3d">
          <div className="pipe__scene" ref={scene} aria-hidden="true">
            {pipeline.map((s, i) => (
              <div
                key={s.id}
                className="pipe__slab"
                style={{ ['--z' as string]: `${i * GAP}px`, ['--tint' as string]: TINTS[i] }}
                onPointerEnter={() => fx.hover()}
                onClick={() => jump(i)}
                data-cursor="Jump"
              >
                <div className="pipe__slab-in">
                  <span className="pipe__slab-edge" />
                  <span className="pipe__slab-glass">
                    <b>{String(i + 1).padStart(2, '0')}</b>
                  </span>
                </div>
              </div>
            ))}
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
                aria-label={`Layer ${i + 1}: ${s.title}`}
              >
                <span className="pipe__tag-num mono">{String(i + 1).padStart(2, '0')}</span>
                <span className="pipe__tag-name">{s.short}</span>
                <span className="pipe__tag-tools mono">{s.tools.join(' · ')}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
