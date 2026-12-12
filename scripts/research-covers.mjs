/** AI Research editorial covers. Typography and evidence are deterministic;
 * generated paper/track still lifes are illustrative, never product screenshots.
 * See docs/AI_RESEARCH_COVERS.md for the design survey and source ledger.
 */
const INK = '#2d2045'
const PURPLE = '#6941a5'
const LIGHT = '#f4f0fa'
export const RESEARCH_SCENES = Object.freeze(['workflow', 'grounding', 'parsing', 'regression', 'grading', 'verification'])
export const RESEARCH_ART = Object.freeze({
  workflow: 'research-workflow-sculpture.png',
  grounding: 'research-grounded-exam.png',
  parsing: 'research-textbook-parsing.png',
})
export const GRADING_EVIDENCE = Object.freeze({ same: 55, lower: 38.8, higher: 6.2, cases: 258 })
export const PROMPT_FIXTURE = Object.freeze([
  { id: 'fee', baseline: true, candidate: true },
  { id: 'attendance', baseline: true, candidate: true },
  { id: 'empty', baseline: true, candidate: true },
  { id: 'mixed', baseline: true, candidate: false },
])
export const researchArtworkFile = (c) => RESEARCH_ART[c.scene] ?? null
const xml = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const T = (x, y, s, size = 24, fill = INK, { weight = 500, serif = false, anchor = 'start', ls = 0 } = {}) =>
  `<text x="${x}" y="${y}" font-family="${serif ? 'Source Serif 4' : 'Inter'}" font-weight="${serif ? 600 : weight}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${ls}">${xml(s)}</text>`
const rule = (x, y, w, color = '#dcd4e8') => `<path d="M${x} ${y}h${w}" stroke="${color}"/>`
const heading = (c, y, size = 76, fill = INK, serif = false) => (c.hookLines ?? [c.hook]).map((s, i) => T(64, y + i * size * 1.06, s, size, fill, { weight: 600, serif, ls: -2.8 })).join('')
const footer = (dark) => `<rect y="548" width="1200" height="82" fill="${dark ? '#281d42' : LIGHT}"/>
  ${rule(64, 548, 1072, dark ? '#57436c' : '#dcd4e8')}
  ${T(64, 588, 'Gul’s Notebook', 22, dark ? '#fff' : INK, { serif: true })}
  ${T(279, 587, 'AI Research', 17, dark ? '#ddd1ee' : PURPLE)}
  ${T(1136, 587, 'gulzaib.vercel.app', 17, dark ? '#ddd1ee' : '#655875', { anchor: 'end' })}`
const photo = (image, x, y, w, h, fade = false) => `<image href="${image}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/>${fade ? `<rect x="${x}" y="${y}" width="160" height="${h}" fill="url(#research-photo-fade)"/>` : ''}`
const passMark = (x, y, pass) => `<circle cx="${x}" cy="${y}" r="12" fill="${pass ? '#e1efe7' : '#fae0dc'}"/>` +
  `<path d="${pass ? `M${x - 5} ${y}l4 4 7 -9` : `M${x - 4} ${y - 4}l8 8m0 -8l-8 8`}" stroke="${pass ? '#286647' : '#ac3626'}" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`

const SCENES = {
  workflow(c, image) {
    return `<rect width="1200" height="630" fill="${LIGHT}"/>` +
      photo(image, 580, 0, 620, 548, true) +
      T(64, 91, 'AI Research / Agent design', 21, PURPLE) +
      heading(c, 245, 76) +
      T(64, 432, 'Narrow tools. Explicit state.', 23, '#5e506f') +
      T(64, 467, 'Humans approve the irreversible.', 23, '#5e506f') + footer(false)
  },

  grounding(c, image) {
    return `<rect width="1200" height="630" fill="#281d42"/>` +
      photo(image, 620, 0, 580, 548) +
      T(64, 91, 'AI Research / Grounded generation', 21, '#d7c3f4') +
      heading(c, 222, 73, '#fff', true) +
      T(64, 475, 'Retrieve the evidence. Check the question.', 22, '#ded2ee') +
      T(64, 510, 'ZeroExam AI / RAG architecture', 17, '#c7b4df') + footer(true)
  },

  parsing(c, image) {
    return `<rect width="1200" height="630" fill="${LIGHT}"/>` +
      photo(image, 638, 0, 562, 548) +
      T(64, 91, 'AI Research / Textbook retrieval', 21, PURPLE) +
      heading(c, 226, 70) +
      T(64, 401, 'Keep each table’s headers with its rows.', 22, '#5e506f') +
      T(64, 437, 'Preserve formulas and their definitions.', 22, '#5e506f') +
      T(64, 473, 'Check Urdu against the source page.', 22, '#5e506f') + footer(false)
  },

  regression(c) {
    const base = PROMPT_FIXTURE.filter(r => r.baseline).length
    const candidate = PROMPT_FIXTURE.filter(r => r.candidate).length
    return `<rect width="1200" height="630" fill="#eef1fa"/>` +
      T(64, 91, 'AI Research / Prompt evaluation', 21, PURPLE) +
      heading(c, 245, 70) +
      T(64, 430, 'Compare the same cases.', 23, '#5e506f') +
      T(64, 466, 'Inspect what got worse.', 23, '#5e506f') +
      `<g data-evidence="offline-fictional-fixture">
        <path d="M674 143l14 -12h443v356l-14 12H674Z" fill="#dadfee"/>
        <rect x="662" y="121" width="455" height="371" rx="6" fill="#fff" stroke="#d5d4e1"/>
        ${T(688, 158, 'Offline fictional fixture', 21, INK, { weight: 600 })}
        ${T(851, 203, 'Baseline', 17, '#5e506f')}${T(982, 203, 'Candidate', 17, '#5e506f')}
        ${rule(686, 220, 406)}
        ${PROMPT_FIXTURE.map((r, i) => {
          const y = 251 + i * 46
          return `${!r.candidate ? `<rect x="676" y="${y - 21}" width="427" height="41" rx="4" fill="#fdf0ed"/>` : ''}${T(688, y + 6, r.id, 19)}${passMark(886, y, r.baseline)}${passMark(1027, y, r.candidate)}`
        }).join('')}
        ${rule(686, 419, 406)}
        ${T(863, 454, `${base}/${PROMPT_FIXTURE.length}`, 26, '#286647', { weight: 600 })}
        ${T(1004, 454, `${candidate}/${PROMPT_FIXTURE.length}`, 26, '#ac3626', { weight: 600 })}
        <rect x="710" y="475" width="372" height="43" rx="4" fill="#7f322c"/>
        ${T(896, 504, 'Release blocked: inspect failures', 18, '#fff', { anchor: 'middle' })}
      </g>` + footer(false)
  },

  grading(c) {
    const { same, lower, higher, cases } = GRADING_EVIDENCE
    const r = 112, circumference = 2 * Math.PI * r
    let used = 0
    const segments = [[same, PURPLE], [lower, '#bc9cdd'], [higher, '#e4d6f2']].map(([v, color]) => {
      const seg = `<circle cx="906" cy="270" r="${r}" fill="none" stroke="${color}" stroke-width="38" stroke-dasharray="${v / 100 * circumference} ${circumference}" stroke-dashoffset="${-used / 100 * circumference}" transform="rotate(-90 906 270)"/>`
      used += v
      return seg
    }).join('')
    return `<rect width="1200" height="630" fill="${LIGHT}"/>` +
      T(64, 91, 'AI Research / Written-answer grading', 21, PURPLE) +
      heading(c, 235, 70) +
      T(64, 421, 'GPT-4o vs. human-assigned marks', 22, '#5e506f') +
      T(64, 457, `${cases} quiz cases. One course.`, 22, '#5e506f') +
      T(64, 507, 'Byun, Rajwal & Choi (2026)', 17, '#6d5c7b') +
      `<g data-evidence="byun2026-course-specific">
        ${T(906, 126, 'Exact score agreement', 20, INK, { anchor: 'middle' })}
        ${segments}
        ${T(906, 282, `${same}%`, 64, INK, { anchor: 'middle', weight: 600, ls: -3 })}
        ${T(906, 314, 'same mark', 18, '#5e506f', { anchor: 'middle' })}
        ${[[same, 'same mark', PURPLE], [lower, 'model lower', '#bc9cdd'], [higher, 'model higher', '#e4d6f2']].map(([v, label, color], i) => `<circle cx="777" cy="${432 + i * 34}" r="6" fill="${color}" stroke="${PURPLE}" stroke-width=".5"/>${T(796, 438 + i * 34, `${v}% ${label}`, 19, INK)}`).join('')}
      </g>` + footer(false)
  },

  verification(c) {
    return `<rect width="1200" height="630" fill="${LIGHT}"/>` +
      T(64, 91, 'AI Research / Claim verification', 21, PURPLE) +
      heading(c, 215, 66) +
      T(64, 430, 'The source opens.', 22, '#5e506f') +
      T(64, 465, 'The passage says something else.', 22, '#5e506f') +
      `<g data-evidence="illustrative-terminal-worked-example">
        <path d="M674 143l14 -12h443v356l-14 12H674Z" fill="#dadfee"/>
        <rect x="662" y="121" width="455" height="371" rx="6" fill="#fff" stroke="#d5d4e1"/>
        ${T(688, 158, 'Claim check', 21, INK, { weight: 600 })}
        ${T(1092, 158, 'Illustrative example', 15, '#655875', { anchor: 'end' })}
        ${rule(686, 178, 406)}
        <rect x="676" y="192" width="427" height="44" rx="4" fill="#f4f0fa"/>
        ${T(690, 220, 'Storage costs fell 89% 2010–2023', 18, INK, { weight: 600 })}
        ${T(688, 282, 'Citation URL', 18)}
        ${passMark(896, 276, true)}
        ${T(920, 282, 'source resolves', 16, '#286647', { weight: 600 })}
        <rect x="676" y="308" width="427" height="46" rx="4" fill="#fdf0ed"/>
        ${T(688, 337, 'Quoted span', 18)}
        ${passMark(896, 331, false)}
        ${T(920, 337, 'passage does not', 16, '#ac3626', { weight: 600 })}
        ${rule(686, 374, 406)}
        ${T(688, 404, 'Traces to a 2019 projection, not a measured series', 15, '#5e506f')}
        <rect x="710" y="424" width="360" height="44" rx="4" fill="${INK}"/>
        ${T(890, 452, 'Status: not verified', 18, '#fff', { anchor: 'middle', weight: 600 })}
      </g>` + footer(false)
  },
}

export function researchSvg(c, p, { image } = {}) {
  if (!RESEARCH_SCENES.includes(c.scene)) throw new Error(`Unknown research cover scene: ${c.scene}`)
  if (!Array.isArray(c.hookLines) || !c.hookLines.length || c.hookLines.length > 3 || c.hookLines.some(l => typeof l !== 'string' || !l.trim())) throw new Error('Research cover requires 1–3 non-empty headline lines')
  if (researchArtworkFile(c) && !image) throw new Error(`Research cover ${p.slug ?? p.title} requires source artwork`)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" data-research-scene="${c.scene}">
    <defs><linearGradient id="research-photo-fade"><stop stop-color="${LIGHT}"/><stop offset="1" stop-color="${LIGHT}" stop-opacity="0"/></linearGradient></defs>
    ${SCENES[c.scene](c, image)}
  </svg>`
}
