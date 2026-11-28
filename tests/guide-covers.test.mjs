import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import sharp from 'sharp'
import { loadPosts, POSTS_DIR, COVER_STYLES, headTags } from '../scripts/blog.mjs'
import { coverSvg, coverPng, measure } from '../scripts/covers.mjs'
import { GUIDE_BRIEFS, GUIDE_SCENES, ATTENDANCE_DRAFT, guideSvg } from '../scripts/guide-covers.mjs'

const all = loadPosts(POSTS_DIR, { includeDrafts: true })
const posts = Object.values(GUIDE_BRIEFS).map(b => all.find(p => p.slug === b.slug))
const digest = s => createHash('sha256').update(s).digest('hex')

test('three guide posts use distinct, article-specific compositions and descriptive image alt', async () => {
  assert.ok(COVER_STYLES.includes('guide'))
  assert.equal(posts.length, 3)
  assert.deepEqual(new Set(posts.map(p => p.cover.scene)), new Set(GUIDE_SCENES))
  const geometry = []
  for (const p of posts) {
    const c = p.cover, b = GUIDE_BRIEFS[c.scene]
    assert.equal(c.style, 'guide')
    assert.equal(p.category, b.category)
    assert.equal(p.slug, b.slug)
    assert.deepEqual(c.hookLines, b.lines)
    assert.equal(c.hookLines.join(' '), c.hook)
    assert.equal(c.alt, b.alt)
    assert.ok(c.alt.startsWith(c.hook))
    assert.ok(c.alt.length >= 80 && c.alt.length <= 160)
    const svg = await coverSvg(p)
    assert.equal(svg, await coverSvg(p, { brand: true }))
    assert.equal((svg.match(/Gul’s Notebook/g) ?? []).length, 1)
    assert.ok(svg.includes(`data-guide-scene="${c.scene}"`))
    assert.ok(!/NaN|undefined|<image/.test(svg))
    geometry.push(digest(svg.replace(/<text\b[^>]*>[\s\S]*?<\/text>/g, '').replace(/data-[\w-]+="[^"]*"/g, '').replace(/#[\da-f]{3,8}/gi, '#000')))
    const alt = c.alt.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
    const head = headTags({ post: p })
    assert.ok(head.includes(`property="og:image:alt" content="${alt}"`))
    assert.ok(head.includes(`name="twitter:image:alt" content="${alt}"`))
  }
  assert.equal(new Set(geometry).size, 3, 'artwork must differ beyond text and colours')
})

test('guide headline fit and all text canvas bounds are checked with bundled fonts', async () => {
  for (const p of posts) {
    const b = GUIDE_BRIEFS[p.cover.scene]
    for (const l of b.lines) assert.ok(measure(l, b.size, b.family, b.weight, -2.8) <= 606, `${p.slug}: ${l}`)
    for (const m of (await coverSvg(p)).matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)) {
      const a = Object.fromEntries([...m[1].matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1], m[2]]))
      const text = m[2].replaceAll('&amp;', '&').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"')
      const w = measure(text, Number(a['font-size']), a['font-family'], Number(a['font-weight']), Number(a['letter-spacing']))
      const x = Number(a.x) - (a['text-anchor'] === 'end' ? w : a['text-anchor'] === 'middle' ? w / 2 : 0)
      assert.ok(x >= 32 && x + w <= 1168, `${p.slug}: ${text}`)
      assert.ok(Number(a.y) <= 600 && Number(a.y) - Number(a['font-size']) >= 25)
    }
  }
})

test('full and responsive WebPs plus actual social PNGs have correct dimensions and budgets', async () => {
  for (const p of posts) {
    for (const [suffix,width,height] of [['',1200,630],['-640',640,336]]) {
      const f = new URL(`../public/covers/${p.slug}${suffix}.webp`, import.meta.url)
      const m = await sharp(f.pathname).metadata()
      assert.equal(m.width,width)
      assert.equal(m.height,height)
      assert.equal(m.format,'webp')
      assert.ok(fs.statSync(f).size < 350 * 1024)
    }
    const png = await coverPng(p), m = await sharp(png).metadata()
    assert.equal(m.width,1200)
    assert.equal(m.height,630)
    assert.equal(m.format,'png')
    assert.ok(png.length < 350 * 1024)
  }
})

test('attendance preserves neutral defaults and unmeasured-target qualifiers; schema uses actual fields', async () => {
  const attendance = await coverSvg(posts.find(p=>p.cover.scene==='attendance'))
  assert.deepEqual(ATTENDANCE_DRAFT.map(r=>r.status),['Unmarked','Absent','Late'])
  for (const label of ['Illustrative draft','Not submitted','Mark remaining present','not a measured result.','1 unmarked / 1 absent / 1 late']) assert.ok(attendance.includes(label))
  assert.ok(!attendance.includes('Saved'))
  const schema = await coverSvg(posts.find(p=>p.cover.scene==='schema'))
  const sql = fs.readFileSync(new URL('../public/downloads/school-erp-schema.sql', import.meta.url),'utf8')
  for (const field of ['students','enrollments','sections','tenant_id','student_id','section_id','starts_on','ends_on']) {
    assert.ok(schema.includes(field))
    assert.ok(sql.includes(field))
  }
  assert.ok(!schema.includes('29 passed'), 'no claim of rerunning MySQL during image generation')
})

test('guide text colours meet AA, invalid inputs fail clearly, and XML is escaped', () => {
  const lum = h => {
    const v=h.match(/[a-f\d]{2}/gi).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
    return v[0]*.2126+v[1]*.7152+v[2]*.0722
  }
  const pairs = [...Object.values(GUIDE_BRIEFS).map(b=>[b.ink,b.bg]),
    ['#465e4d','#fffefa'],['#183f32','#dceccf'],['#c2d2ec','#1b3053'],['#dce7ff','#243f72'],
    ['#62564d','#eeeae5'],['#813b2b','#f4ded7'],['#725713','#f5e9c6'],['#ffffff','#275c48'],['#813b2b','#fffefa']]
  for (const [fg,bg] of pairs) {
    const [a,b]=[lum(fg),lum(bg)].sort((a,b)=>b-a)
    assert.ok((a+.05)/(b+.05)>=4.5,`${fg} on ${bg}`)
  }
  assert.throws(()=>guideSvg({scene:'missing'}),/Unknown guide cover scene/)
  assert.throws(()=>guideSvg({scene:'writing',hookLines:[]}),/headline lines/)
  assert.throws(()=>guideSvg({scene:'writing',hookLines:['One',null]}),/headline lines/)
  assert.throws(()=>guideSvg({scene:'writing',hookLines:['One','Two']},{slug:'wrong-article'}),/match its article/)
  const svg=guideSvg({scene:'writing',hookLines:['<script> & evidence','Two']})
  assert.ok(svg.includes('&lt;script&gt; &amp; evidence'))
  assert.ok(!svg.includes('<script>'))
})
