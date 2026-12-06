import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useStore } from '../lib/store'
import { scrollTo } from '../lib/scroll'
import { fx } from '../lib/feedback'
import { pipeline } from '../data/content'

/**
 * The shipping lifecycle as a vertical trace: five stage cards sit along one
 * line that fills as you scroll. A sticky indicator tracks the current stage,
 * the meter dots jump between stages, and each card types its own status line
 * the first time it scrolls into view.
 */
export default function Pipeline() {
  const entered = useStore((s) => s.entered)
  const root = useRef<HTMLElement>(null)
  const [active, setActive] = useState(0)
  const inView = useRef(false)

  useEffect(() => {
    if (!entered) return
    const ctx = gsap.context(() => {
      const flow = root.current!.querySelector<HTMLElement>('.pipe__flow')!
      const cards = gsap.utils.toArray<HTMLElement>('.pipe__card', flow)

      // the trace fills top to bottom while you scroll the flow
      gsap.fromTo(
        '.pipe__trace-fill',
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: { trigger: flow, start: 'top 72%', end: 'bottom 58%', scrub: 0.5 },
        },
      )

      cards.forEach((card, i) => {
        ScrollTrigger.create({
          trigger: card,
          start: 'top 62%',
          end: 'bottom 62%',
          onToggle: (self) => {
            if (!self.isActive) return
            setActive(i)
            cards.forEach((c, j) => c.classList.toggle('is-passed', j <= i))
            if (inView.current) fx.note(i + 2)
          },
        })
      })

      // sound only while the section is actually on screen
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top 85%',
        end: 'bottom 15%',
        onToggle: (s) => (inView.current = s.isActive),
      })

      // each card types its status line the first time it appears
      cards.forEach((card, i) => {
        const text = card.querySelector<HTMLElement>('.pipe__log-text')
        const ok = card.querySelector<HTMLElement>('.pipe__log-ok')
        if (!text || !ok) return
        ScrollTrigger.create({
          trigger: card,
          start: 'top 78%',
          once: true,
          onEnter: () => {
            card.classList.add('is-typing')
            let ci = 0
            const id = setInterval(() => {
              ci += 2
              text.textContent = pipeline[i].log.slice(0, ci)
              if (ci >= pipeline[i].log.length) {
                clearInterval(id)
                card.classList.remove('is-typing')
                card.classList.add('is-done')
                ok.textContent = pipeline[i].result
              }
            }, 24)
          },
        })
      })
    }, root)
    return () => ctx.revert()
  }, [entered])

  const jump = (i: number) => {
    fx.click()
    const card = root.current!.querySelectorAll<HTMLElement>('.pipe__card')[i]
    if (card) scrollTo(card)
  }

  return (
    <section className="pipe" ref={root} data-shape="10" data-index="6" id="pipeline">
      <header className="section-head">
        <p className="eyebrow mono">
          <span>(06)</span> Ship &amp; watch
        </p>
        <h2 className="display" data-reveal>
          From schema to <em>signal.</em>
        </h2>
        <p className="section-lead" data-reveal>
          Five stages, one system. Every product I ship travels this line — scroll it end to end, or jump to a stage.
        </p>
      </header>

      <div className="pipe__wrap">
        <aside className="pipe__aside" data-reveal>
          <div className="pipe__now" key={active}>
            <span className="pipe__now-num">{String(active + 1).padStart(2, '0')}</span>
            <span className="pipe__now-name">{pipeline[active].short}</span>
          </div>
          <div className="pipe__meter">
            {pipeline.map((s, i) => (
              <button
                key={s.id}
                className={i === active ? 'is-on' : ''}
                onClick={() => jump(i)}
                onMouseEnter={fx.hover}
                data-cursor="Jump"
                aria-label={`Stage ${i + 1}: ${s.title}`}
              />
            ))}
          </div>
        </aside>

        <div className="pipe__flow">
          <span className="pipe__trace" aria-hidden="true">
            <span className="pipe__trace-fill" />
          </span>
          {pipeline.map((s) => (
            <article className="pipe__card" key={s.id} data-reveal>
              <p className="pipe__kicker mono">{s.kicker}</p>
              <h3>{s.title}</h3>
              <p className="pipe__card-lead">{s.lead}</p>
              <p className="pipe__card-body">{s.body}</p>
              <ul className="tags pipe__tools">
                {s.tools.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              <p className="pipe__log mono">
                <span className="pipe__log-text" />
                <span className="pipe__log-ok" />
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
