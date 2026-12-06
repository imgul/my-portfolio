import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useStore } from '../lib/store'
import { scrollTo, prefersReducedMotion } from '../lib/scroll'
import { sceneRef } from '../three/sceneRef'
import { fx } from '../lib/feedback'
import { pipeline } from '../data/content'

/** Connector routes of the assembly diagram: stage → stage, then the last one into the finished system. */
const WIRES = [
  'M70,66 L70,109',
  'M70,151 L70,194',
  'M122,215 C 142,215 142,87 163,87',
  'M215,108 L215,151',
  'M215,193 C 278,193 290,137 297,132',
]

/** Box positions (top-left corner) of the assembly diagram, 104 × 42 each. */
const BOX_POS = [
  { x: 18, y: 24 },
  { x: 18, y: 109 },
  { x: 18, y: 194 },
  { x: 163, y: 66 },
  { x: 163, y: 151 },
]

/**
 * The shipping lifecycle, pinned: scrolling assembles the pipeline station by
 * station (full stack → AI → RAG & agents → DevOps → post-deployment) until the
 * pieces connect into one finished system — in the diagram, in the 3D scene and
 * in the telemetry strip. The rail doubles as a jump menu; with
 * prefers-reduced-motion the pin is skipped and every stage is listed.
 */
export default function Pipeline() {
  const entered = useStore((s) => s.entered)
  const root = useRef<HTMLElement>(null)
  const pin = useRef<HTMLDivElement>(null)
  const trigger = useRef<ScrollTrigger | null>(null)
  const reduced = prefersReducedMotion

  useEffect(() => {
    if (!entered || reduced) return
    const ctx = gsap.context(() => {
      const stops = Array.from(root.current!.querySelectorAll<HTMLElement>('.pipe__stop'))
      const panels = Array.from(root.current!.querySelectorAll<HTMLElement>('.pipe__panel'))
      const boxes = Array.from(root.current!.querySelectorAll<SVGElement>('.pipe__box'))
      const wires = Array.from(root.current!.querySelectorAll<SVGElement>('.pipe__wire'))
      const rail = root.current!.querySelector('.pipe__stops')
      const stage = root.current!.querySelector('.pipe__stage')
      const fill = root.current!.querySelector<HTMLElement>('.pipe__fill')!
      const packet = root.current!.querySelector<HTMLElement>('.pipe__packet')!
      let last = -1

      trigger.current = ScrollTrigger.create({
        trigger: pin.current,
        start: 'top top',
        end: () => `+=${pipeline.length * 650}`,
        pin: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const p = self.progress
          fill.style.transform = `scaleX(${p})`
          packet.style.left = `${p * 100}%`
          sceneRef.current?.assembly(p)
          const idx = Math.min(pipeline.length - 1, Math.round(p * (pipeline.length - 1)))
          if (idx === last) return
          last = idx
          rail?.setAttribute('data-active', String(idx))
          stage?.setAttribute('data-active', String(idx))
          stops.forEach((s, i) => s.classList.toggle('is-on', i <= idx))
          boxes.forEach((b, i) => b.classList.toggle('is-on', i <= idx))
          wires.forEach((w, i) => w.classList.toggle('is-drawn', i < idx || (i === pipeline.length - 1 && idx === pipeline.length - 1)))
          panels.forEach((el, i) => el.classList.toggle('is-on', i === idx))
          root.current!.classList.toggle('pipe--live', idx === pipeline.length - 1)
          fx.note(idx + 2)
        },
      })
    }, root)
    return () => ctx.revert()
  }, [entered])

  const pick = (i: number) => {
    fx.click()
    if (reduced) {
      // no pin: the panels stack, so a click just scrolls the stage into view
      const el = root.current!.querySelectorAll<HTMLElement>('.pipe__panel')[i]
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    const t = trigger.current
    if (t) scrollTo(t.start + (i / (pipeline.length - 1)) * (t.end - t.start) + 4)
  }

  return (
    <section className={`pipe ${reduced ? 'pipe--static' : ''}`} ref={root} data-shape="10" data-index="6" id="pipeline">
      <div className="pipe__pin" ref={pin}>
        <header className="section-head pipe__head">
          <p className="eyebrow mono">
            <span>(06)</span> Ship &amp; watch
          </p>
          <h2 className="display" data-reveal>
            From schema to <em>signal.</em>
          </h2>
          <p className="section-lead" data-reveal>
            Five stages, one system. Scroll and watch the pieces connect; tap a station to jump straight there.
          </p>
        </header>

        <div className="pipe__rail" data-reveal>
          <span className="pipe__track" aria-hidden="true">
            <span className="pipe__fill" />
            <span className="pipe__packet" />
          </span>
          <ol className="pipe__stops" data-active="0">
            {pipeline.map((s, i) => (
              <li key={s.id}>
                <button
                  className={`pipe__stop ${i === 0 ? 'is-on' : ''}`}
                  onClick={() => pick(i)}
                  onMouseEnter={fx.hover}
                  data-cursor="Jump"
                  aria-label={`Stage ${i + 1}: ${s.title}`}
                >
                  <span className="pipe__num mono">{String(i + 1).padStart(2, '0')}</span>
                  <span className="pipe__stop-name">{s.short}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>

        <div className="pipe__row">
          <div className="pipe__panels" data-reveal>
            {pipeline.map((s, i) => (
              <article className={`pipe__panel ${i === 0 ? 'is-on' : ''}`} key={s.id}>
                <p className="pipe__kicker mono">
                  <span>{s.kicker}</span>
                </p>
                <h3 className="pipe__title">{s.title}</h3>
                <p className="pipe__lead">{s.lead}</p>
                <p className="pipe__body">{s.body}</p>
                <ul className="tags pipe__tools">
                  {s.tools.map((t, k) => (
                    <li key={t} style={{ ['--ci' as string]: k }}>
                      {t}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          <div className="pipe__stage" data-reveal aria-hidden="true">
            <svg viewBox="0 0 460 300">
              {WIRES.map((d, i) => (
                <g className="pipe__wire" key={i}>
                  <path className="pipe__wire-base" d={d} />
                  <path className="pipe__wire-draw" d={d} pathLength={100} />
                  <circle className="pipe__pkt" r="3">
                    <animateMotion dur={`${2 + i * 0.3}s`} begin={`-${i * 0.8}s`} repeatCount="indefinite" path={d} />
                  </circle>
                </g>
              ))}
              {pipeline.map((s, i) => {
                const r = BOX_POS[i]
                return (
                  <g className="pipe__box" key={s.id} style={{ ['--bi' as string]: `${i * 0.9}s` }}>
                    <rect x={r.x} y={r.y} width="104" height="42" rx="12" />
                    <text className="pipe__box-num" x={r.x + 52} y={r.y + 17} textAnchor="middle">
                      {String(i + 1).padStart(2, '0')}
                    </text>
                    <text className="pipe__box-name" x={r.x + 52} y={r.y + 33} textAnchor="middle">
                      {s.short}
                    </text>
                  </g>
                )
              })}
              <g className="pipe__final">
                <circle className="pipe__final-dash" cx="350" cy="130" r="62" />
                <circle className="pipe__final-core" cx="350" cy="130" r="52" />
                <text className="pipe__final-name" x="350" y="126" textAnchor="middle">
                  Live system
                </text>
                <text className="pipe__final-sub" x="350" y="144" textAnchor="middle">
                  shipped · watched
                </text>
              </g>
            </svg>
          </div>
        </div>

        <div className="pipe__telemetry">
          <div className="pipe__metrics">
            <div className="pipe__metric">
              <strong>99.98%</strong>
              <span className="mono">uptime · 90d</span>
            </div>
            <div className="pipe__metric">
              <strong>240ms</strong>
              <span className="mono">p95 latency</span>
            </div>
            <div className="pipe__metric">
              <strong>0.03%</strong>
              <span className="mono">error rate</span>
            </div>
          </div>
          <figure className="pipe__spark">
            <figcaption className="mono">requests / min</figcaption>
            <svg viewBox="0 0 120 36" preserveAspectRatio="none" aria-hidden="true">
              <polyline
                className="pipe__spark-line"
                points="0,30 10,26 20,28 30,20 40,22 50,14 60,18 70,10 80,13 90,7 100,10 110,5 120,6"
              />
              <circle className="pipe__spark-dot" cx="120" cy="6" r="2.4" />
            </svg>
          </figure>
          <div className="pipe__logs mono" role="log" aria-live="off">
            <p>&gt; loki: ingesting 1.2k lines/min</p>
            <p>&gt; grafana: 3 alerts · 0 firing</p>
            <p className="ok">✓ sentry: no new issues today</p>
            <span className="pipe__caret" aria-hidden="true" />
          </div>
        </div>
      </div>
    </section>
  )
}
