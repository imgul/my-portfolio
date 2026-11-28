/** Original editorial covers for the technical-writing and school workflow guides.
 * All labels are deterministic; illustrations are not product screenshots.
 * Provenance and maintenance: docs/GUIDE_COVERS.md. */
const xml = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
export const GUIDE_BRIEFS = Object.freeze({
  writing: {
    slug: 'how-i-write-technical-posts-a-field-guide-with-examples', category: 'Writing',
    lines: ['Lead with', 'the answer.'], size: 100, family: 'Source Serif 4', weight: 600,
    ink: '#183f32', bg: '#eef3e9', sub: ['Write for one reader.', 'Edit for the skimmer.'],
    alt: 'Lead with the answer. An edited article page puts its summary before the reasoning and details, with green editorial marks.',
  },
  schema: {
    slug: 'designing-the-database-for-a-school-erp', category: 'Engineering',
    lines: ['Keep the class', 'history intact.'], size: 77, family: 'Inter', weight: 700,
    ink: '#eff4ff', bg: '#101e37', sub: ['Dated enrolments. Tenant-safe keys.', 'An append-only fee ledger.'],
    alt: 'Keep the class history intact. A school ERP relationship diagram links students and year-specific sections through dated enrolments.',
  },
  attendance: {
    slug: 'an-attendance-flow-teachers-finish-in-under-a-minute', category: 'Engineering',
    lines: ['Mark exceptions.', 'Confirm the rest.'], size: 76, family: 'Inter', weight: 700,
    ink: '#302a28', bg: '#fbf1e8', sub: ['A one-minute design target,', 'not a measured result.'],
    alt: 'Mark exceptions. Confirm the rest. An illustrative attendance draft shows absent, late and unmarked pupils, with a deliberate bulk-present action.',
  },
})
export const GUIDE_SCENES = Object.freeze(Object.keys(GUIDE_BRIEFS))
export const ATTENDANCE_DRAFT = Object.freeze([
  { name: 'Ali', status: 'Unmarked' },
  { name: 'Sara', status: 'Absent' },
  { name: 'Hamza', status: 'Late' },
])
const T = (x,y,s,size=22,fill='#183f32',weight=500,family='Inter',ls=0,anchor='start') => `<text x="${x}" y="${y}" fill="${fill}" font-family="${family}" font-size="${size}" font-weight="${weight}" letter-spacing="${ls}" text-anchor="${anchor}">${xml(s)}</text>`
const R = (x,y,w,h,fill,rx=0,stroke='none') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" rx="${rx}" stroke="${stroke}" stroke-width="2"/>`
const P = (d,stroke,sw=2,extra='') => `<path d="${d}" stroke="${stroke}" stroke-width="${sw}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`
const ART = {
  writing() {
    return `<g data-guide-art="edited-page" transform="rotate(5 900 319)">
      ${R(724,128,370,385,'#d2ddce',5)}${R(708,114,370,385,'#fffefa',5)}
      ${T(737,153,'A technical post',23,'#183f32',600)}
      ${R(732,178,322,79,'#dceccf',4)}${T(750,207,'The answer, first.',24,'#183f32',700)}
      ${P('M750 225h262m-262 13h226','#809a75',3)}
      ${T(737,299,'The reasoning',20,'#465e4d',600)}
      ${[0,1,2].map(i=>P(`M737 ${319+i*16}h${i===2?214:307}`,'#c3cec0',4)).join('')}
      ${T(737,403,'The details',20,'#465e4d',600)}
      ${P('M737 424h305m-305 17h261m-261 17h288','#c3cec0',4)}
      ${P('M701 226h-32v224h32m-15-239 16 15-16 15','#347155',3)}
    </g>`
  },
  schema() {
    return `<g data-guide-art="dated-enrolment-relations">
      ${P('M902 223v56m0 138v44','#81a6f8',3)}
      ${R(754,141,306,86,'#1b3053',8,'#526c96')}
      ${T(775,174,'students',26,'#fff',600)}${T(775,204,'Identity, independent of class',17,'#c2d2ec')}
      ${R(690,279,425,138,'#243f72',8,'#96b7ff')}
      ${T(714,316,'enrollments',29,'#fff',600)}
      ${T(714,351,'tenant_id / student_id / section_id',18,'#dce7ff',500,'JetBrains Mono')}
      ${T(714,388,'starts_on → ends_on',20,'#dce7ff',500,'JetBrains Mono')}
      ${R(754,461,306,82,'#1b3053',8,'#526c96')}
      ${T(775,494,'sections',26,'#fff',600)}${T(775,522,'One academic year per section',17,'#c2d2ec')}
      ${P('M892 234l10-10 10 10m-20 36 10 10 10-10m-20 156 10-10 10 10m-20 16 10 10 10-10','#96b7ff',2)}
    </g>`
  },
  attendance() {
    const statuses = { Unmarked: ['#eeeae5','#62564d'], Absent: ['#f4ded7','#813b2b'], Late: ['#f5e9c6','#725713'] }
    return `<g data-guide-art="unsubmitted-register">
      ${R(759,119,355,427,'#dfc9b9',28)}${R(748,108,355,427,'#fffefa',28,'#c9b7a9')}
      ${R(871,121,110,6,'#d4c7bc',3)}
      ${T(771,164,'Illustrative draft',23,'#302a28',700)}
      ${T(771,193,'Class 5 / Morning session',17,'#62564d')}
      ${ATTENDANCE_DRAFT.map((r,i)=>{
        const y=237+i*62, [bg,fg]=statuses[r.status]
        return `${P(`M771 ${y+27}h307`,'#e8ded3',1)}${T(775,y+5,r.name,23,'#302a28',600)}${R(935,y-20,143,34,bg,17)}${T(1006,y+3,r.status,17,fg,600,'Inter',0,'middle')}`
      }).join('')}
      ${T(771,421,'1 unmarked / 1 absent / 1 late',17,'#62564d')}
      ${R(770,441,310,48,'#275c48',8)}${T(925,472,'Mark remaining present',20,'#fff',600,'Inter',-.4,'middle')}
      ${T(925,516,'Not submitted',17,'#813b2b',600,'Inter',0,'middle')}
    </g>`
  },
}
export function guideSvg(c, p = {}) {
  const b=GUIDE_BRIEFS[c.scene]
  if (!b) throw new Error(`Unknown guide cover scene: ${c.scene}`)
  if (p.slug && p.slug!==b.slug) throw new Error('Guide scene does not match its article')
  if (!Array.isArray(c.hookLines)||c.hookLines.length!==2||c.hookLines.some(l=>typeof l!=='string'||!l.trim())) throw new Error('Guide cover requires two non-empty headline lines')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" data-guide-scene="${c.scene}">
    ${R(0,0,1200,630,b.bg)}
    ${T(64,72,'Gul’s Notebook',26,b.ink,700,'Inter',-.8)}${T(1136,71,b.category,20,b.ink,500,'Inter',0,'end')}
    ${ART[c.scene]()}
    ${c.hookLines.map((s,i)=>T(64,242+i*b.size*1.06,s,b.size,b.ink,b.weight,b.family,-2.8)).join('')}
    ${b.sub.map((s,i)=>T(64,436+i*34,s,23,b.ink)).join('')}
    ${T(64,597,'Muhammad Gulzaib',17,b.ink)}${T(1136,597,'gulzaib.vercel.app',17,b.ink,500,'Inter',0,'end')}
  </svg>`
}
