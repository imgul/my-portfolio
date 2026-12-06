import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useStore, store } from '../lib/store'
import { audio } from '../lib/audio'
import { prefersReducedMotion } from '../lib/scroll'
import { fx } from '../lib/feedback'
import { stackSteps } from '../data/content'
import { TECH_LOGOS } from '../data/logos'

/** Deterministic per-tile scatter, so every visit assembles the same way. */
const scatter = (i: number) => ({
  x: (((i * 7) % 11) - 5) * 26,
  y: -130 - ((i * 5) % 9) * 16,
  r: (((i * 11) % 9) - 4) * 4,
})

/**
 * The toolkit, assembled box by box: six steps (backend → frontend → AI →
 * data → ops → craft) and, as each one scrolls through view, its box frame
 * draws itself while the tool tiles fly in with their original brand marks.
 * A counter ticks up per box and the box seals in the group's colour when
 * every tile has landed. Markup and prefers-reduced-motion render the boxes
 * already assembled; the animation only exists once the visitor is in.
 */
export default function StackFlow() {
  const entered = useStore((s) => s.entered)
  const sound = useStore((s) => s.sound)
  const root = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!entered) return
    const reduced = prefersReducedMotion
    const ctx = gsap.context(() => {
      const steps = gsap.utils.toArray<HTMLElement>('.sflow__step')
      const offResize: (() => void)[] = []

      steps.forEach((step, si) => {
        const box = step.querySelector<HTMLElement>('.sflow__box')!
        const svg = box.querySelector<SVGElement>('.sflow__frame')!
        const frame = svg.querySelector<SVGRectElement>('rect')!
        const count = step.querySelector<HTMLElement>('.sflow__count')!
        const tiles = gsap.utils.toArray<HTMLElement>('.sflow__tile', box)

        // the frame rect follows the box's real pixel size
        const fit = () => {
          const w = box.offsetWidth
          const h = box.offsetHeight
          svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
          frame.setAttribute('width', String(Math.max(1, w - 2)))
          frame.setAttribute('height', String(Math.max(1, h - 2)))
        }
        fit()
        const onResize = () => fit()
        window.addEventListener('resize', onResize)
        offResize.push(() => window.removeEventListener('resize', onResize))

        if (reduced) return

        count.textContent = `0 / ${tiles.length}`
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: step,
            start: 'top 80%',
            end: 'top 32%',
            scrub: 0.5,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              count.textContent = `${Math.round(self.progress * tiles.length)} / ${tiles.length}`
              box.classList.toggle('is-sealed', self.progress >= 0.999)
            },
          },
        })
        tl.fromTo(frame, { strokeDashoffset: 100 }, { strokeDashoffset: 0, duration: 0.9, ease: 'none' }, 0)
        tiles.forEach((tile, i) => {
          const s = scatter(i)
          tl.fromTo(
            tile,
            { x: s.x, y: s.y, rotation: s.r, opacity: 0, scale: 0.55 },
            { x: 0, y: 0, rotation: 0, opacity: 1, scale: 1, duration: 0.4, ease: 'power2.out' },
            0.06 * i,
          )
        })

        // a soft note as the box starts to fill
        ScrollTrigger.create({
          trigger: step,
          start: 'top 62%',
          once: true,
          onEnter: () => fx.note(si + 2),
        })
      })

      return () => offResize.forEach((fn) => fn())
    }, root)
    return () => ctx.revert()
  }, [entered])

  const turnSoundOn = () => {
    store.set({ sound: true })
    audio.setMuted(false).then(() => audio.success())
  }

  return (
    <section className="sflow" ref={root} data-shape="5" data-index="6" id="toolkit">
      <header className="section-head">
        <p className="eyebrow mono">
          <span>(06)</span> The toolkit
        </p>
        <h2 className="display" data-reveal>
          Six boxes, <em>one stack.</em>
        </h2>
        <p className="section-lead" data-reveal>
          Scroll, and each box fills itself with the tools I reach for daily — original logos included.
        </p>
        {!sound && (
          <button className="btn btn--small btn--primary" data-reveal onClick={turnSoundOn}>
            ♪ Turn sound on for the full effect
          </button>
        )}
      </header>

      <div className="sflow__steps">
        {stackSteps.map((step, si) => (
          <article className="sflow__step" key={step.id}>
            <div className="sflow__meta" data-reveal>
              <span className="sflow__num" style={{ color: step.tint }}>
                {String(si + 1).padStart(2, '0')}
              </span>
              <div className="sflow__meta-txt">
                <h3 className="sflow__name">{step.group}</h3>
                <p className="sflow__line">{step.line}</p>
              </div>
              <span className="sflow__count mono">{`${step.tools.length} / ${step.tools.length}`}</span>
            </div>
            <div className="sflow__box" style={{ ['--tint' as string]: step.tint }}>
              <svg className="sflow__frame" aria-hidden="true">
                <rect x="1" y="1" rx="20" pathLength={100} fill="none" stroke={step.tint} strokeWidth="1.5" />
              </svg>
              <ul className="sflow__tiles">
                {step.tools.map((tool) => {
                  const logo = TECH_LOGOS[tool.logo]
                  if (!logo) return null
                  return (
                    <li key={tool.name} className="sflow__tile" style={{ ['--brand' as string]: logo.color }} title={logo.title}>
                      {logo.paths ? (
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          {logo.paths.map((d, k) => (
                            <path key={k} d={d} />
                          ))}
                        </svg>
                      ) : (
                        <b className="sflow__mono" aria-hidden="true">
                          {logo.mono}
                        </b>
                      )}
                      <span>{tool.name}</span>
                    </li>
                  )
                })}
              </ul>
            </div>
          </article>
        ))}
      </div>

      <p className="sflow__cap" data-reveal>
        25+ technologies, one workflow. Every box above is running in production somewhere.
      </p>
    </section>
  )
}
