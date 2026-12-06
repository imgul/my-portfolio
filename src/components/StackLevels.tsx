import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useStore } from '../lib/store'
import { prefersReducedMotion } from '../lib/scroll'
import { fx } from '../lib/feedback'
import { profile, levels } from '../data/content'
import { TECH_LOGOS } from '../data/logos'

const STAMP_AT = 0.52 // where in a level's unit the role title stamps in

/** Deterministic per-chip scatter, so every visit plays the same. */
const scatter = (i: number) => ({
  x: (((i * 13) % 11) - 5) * 44,
  y: -110 - ((i * 7) % 8) * 22,
  r: (((i * 17) % 9) - 4) * 7,
})

/**
 * The career ladder as a level-up game, pinned: for each of the six levels
 * the skill chips fly in group by group with their brand marks, then the
 * role title stamps in with a flash, the XP bar fills one more segment and
 * the title joins the ladder on the right. The finale stamps today's title
 * (from profile.role). The markup itself is the assembled state — the
 * animation only exists once the visitor is in, so no-JS and
 * prefers-reduced-motion read it as a static career page.
 */
export default function StackLevels() {
  const entered = useStore((s) => s.entered)
  const root = useRef<HTMLElement>(null)
  const inView = useRef(false)
  const [lvl, setLvl] = useState(0)
  const reduced = prefersReducedMotion

  useEffect(() => {
    if (!entered) return
    const ctx = gsap.context(() => {
      const pin = root.current!.querySelector<HTMLElement>('.slv__pin')!
      const groups = gsap.utils.toArray<HTMLElement>('.slv__group')
      const stamps = gsap.utils.toArray<HTMLElement>('.slv__stamp')
      const pips = gsap.utils.toArray<HTMLElement>('.slv__pip')
      const railItems = gsap.utils.toArray<HTMLElement>('.slv__rail-item')
      const xpFill = root.current!.querySelector<HTMLElement>('.slv__xp-fill')!
      const finale = root.current!.querySelector<HTMLElement>('.slv__finale')!
      const total = levels.length + 1 // six levels + the finale
      let lastStamp = -1

      if (!reduced) {
        // start scattered: chips away, stamps invisible, hud empty, rail dim
        groups.forEach((g) => {
          gsap.utils.toArray<HTMLElement>('.slv__chip', g).forEach((chip, i) => {
            const s = scatter(i)
            gsap.set(chip, { x: s.x, y: s.y, rotation: s.r, opacity: 0, scale: 0.5 })
          })
        })
        gsap.set(stamps, { opacity: 0, scale: 1.5, rotation: -6, filter: 'blur(7px)' })
        gsap.set(finale, { opacity: 0, scale: 0.85 })
        gsap.set(xpFill, { scaleX: 0 })
        gsap.set(pips, { opacity: 0.22 })
        gsap.set(railItems, { opacity: 0.25, x: 14 })

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: pin,
            start: 'top top',
            end: () => '+=' + (window.innerWidth < 768 ? levels.length * 105 : levels.length * 140) + '%',
            scrub: 0.6,
            pin: true,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const u = self.progress * total
              const pending = stamps.findIndex((_, i) => u < i + 1 + STAMP_AT)
              setLvl(Math.min(levels.length - 1, pending === -1 ? levels.length : pending))
              const passed = stamps.map((_, i) => u >= i + 1 + STAMP_AT)
              stamps.forEach((st, i) => st.classList.toggle('is-in', passed[i]))
              const crossed = passed.lastIndexOf(true)
              if (crossed > lastStamp) {
                lastStamp = crossed
                if (inView.current) fx.note(crossed + 3)
              }
            },
          },
        })

        levels.forEach((_, i) => {
          const group = groups[i]
          const chips = gsap.utils.toArray<HTMLElement>('.slv__chip', group)
          chips.forEach((chip, k) => {
            tl.to(
              chip,
              { x: 0, y: 0, rotation: 0, opacity: 1, scale: 1, duration: 0.28, ease: 'back.out(1.5)' },
              i + 0.04 * k,
            )
          })
          // the role title stamps in, hud and rail follow
          tl.to(stamps[i], { opacity: 1, scale: 1, rotation: 0, filter: 'blur(0px)', duration: 0.22, ease: 'power3.out' }, i + STAMP_AT)
          tl.to(pips[i], { opacity: 1, scale: 1.3, duration: 0.1 }, i + STAMP_AT)
          tl.to(pips[i], { scale: 1, duration: 0.08 }, i + STAMP_AT + 0.11)
          tl.to(xpFill, { scaleX: (i + 1) / levels.length, duration: 0.2, ease: 'power1.inOut' }, i + STAMP_AT)
          tl.to(railItems[i], { opacity: 1, x: 0, duration: 0.16 }, i + STAMP_AT + 0.05)
          // dim this level before the next arrives
          if (i < levels.length - 1) tl.to(group, { opacity: 0.07, y: -34, scale: 0.97, duration: 0.14 }, i + 0.86)
        })

        // finale: today's title takes the stage
        tl.to(groups[levels.length - 1], { opacity: 0.07, y: -34, scale: 0.97, duration: 0.1 }, levels.length - 0.05)
        tl.to(finale, { opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(1.6)' }, total - 1 + 0.1)
        tl.to(xpFill, { scaleX: 1, duration: 0.2 }, total - 1 + 0.15)
        tl.to(railItems[railItems.length - 1], { opacity: 1, x: 0, duration: 0.18 }, total - 1 + 0.2)
      } else {
        setLvl(levels.length - 1)
        stamps.forEach((st) => st.classList.add('is-in'))
      }
    }, root)
    return () => ctx.revert()
  }, [entered])

  // sound only while the section is on screen
  useEffect(() => {
    if (!entered) return
    const st = ScrollTrigger.create({
      trigger: root.current,
      start: 'top 90%',
      end: 'bottom 10%',
      onToggle: (s) => (inView.current = s.isActive),
    })
    return () => st.kill()
  }, [entered])

  return (
    <section className="slevels" ref={root} data-shape="5" data-index="6" id="levels">
      <div className="slv__pin">
        <header className="section-head slv__head">
          <p className="eyebrow mono">
            <span>(06)</span> Levels
          </p>
          <h2 className="display" data-reveal>
            How I <em>leveled up.</em>
          </h2>
          <p className="section-lead" data-reveal>
            Skills unlock roles. Scroll, and each stack earns its title — every stamp below is a hat I have really worn.
          </p>
        </header>

        <div className="slv__hud" data-reveal>
          <span className="slv__lvl mono">
            LVL {String(lvl + 1).padStart(2, '0')}
            <i>/ 0{levels.length}</i>
          </span>
          <div className="slv__xp">
            <span className="slv__xp-fill" />
            {levels.slice(1).map((_, i) => (
              <i key={i} className="slv__notch" style={{ left: `${((i + 1) / levels.length) * 100}%` }} />
            ))}
          </div>
          <div className="slv__pips">
            {levels.map((l) => (
              <span key={l.id} className="slv__pip" style={{ ['--tint' as string]: l.tint }} />
            ))}
          </div>
        </div>

        <div className="slv__grid">
          <div className="slv__stage">
            {levels.map((l) => (
              <div className="slv__group" key={l.id} style={{ ['--tint' as string]: l.tint }}>
                <ul className="slv__chips">
                  {l.tools.map((tool) => {
                    const logo = TECH_LOGOS[tool.logo]
                    if (!logo) return null
                    return (
                      <li key={tool.name} className="slv__chip" style={{ ['--brand' as string]: logo.color }} title={logo.title}>
                        {logo.paths ? (
                          <svg viewBox="0 0 24 24" aria-hidden="true">
                            {logo.paths.map((d, k) => (
                              <path key={k} d={d} />
                            ))}
                          </svg>
                        ) : (
                          <b className="slv__mono" aria-hidden="true">
                            {logo.mono}
                          </b>
                        )}
                        <span>{tool.name}</span>
                      </li>
                    )
                  })}
                </ul>
                <div className="slv__stamp">
                  <span className="slv__rule" aria-hidden="true" />
                  <h3>{l.role}</h3>
                  <p>{l.line}</p>
                  <span className="slv__rule" aria-hidden="true" />
                </div>
              </div>
            ))}
            <div className="slv__finale">
              <p className="mono slv__finale-kicker">Today · boss level</p>
              <h3 className="slv__finale-role">{profile.role}</h3>
              <p className="slv__finale-org">Founder &amp; CEO, SynergyFlow Labs — the whole machine, end to end.</p>
            </div>
          </div>

          <aside className="slv__rail" data-reveal aria-hidden="true">
            <span className="slv__rail-cap mono">the ladder</span>
            {levels.map((l, i) => (
              <div className="slv__rail-item" key={l.id} style={{ ['--tint' as string]: l.tint }}>
                <span className="mono">{String(i + 1).padStart(2, '0')}</span>
                {l.role}
              </div>
            ))}
            <div className="slv__rail-item is-now" style={{ ['--tint' as string]: '#c6ff3d' }}>
              <span className="mono">★</span>
              {profile.role}
            </div>
          </aside>
        </div>
      </div>
    </section>
  )
}
