import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import sharp from 'sharp'
import { loadPosts, POSTS_DIR, COVER_STYLES, headTags } from '../scripts/blog.mjs'
import { coverSvg, coverPng, measure } from '../scripts/covers.mjs'
import { FOUNDER_BRIEFS, FOUNDER_SCENES, FOUNDER_PALETTES, founderSvg } from '../scripts/founder-covers.mjs'

const posts = loadPosts(POSTS_DIR, { includeDrafts: true }).filter(p => p.category === 'Founder')
const digest = b => createHash('sha256').update(b).digest('hex')

test('all 17 Founder posts use their own original composition and descriptive alt', async () => {
  assert.ok(COVER_STYLES.includes('founder'))
  assert.equal(posts.length, 17)
  assert.deepEqual(new Set(posts.map(p => p.cover.scene)), new Set(FOUNDER_SCENES))
  const art = []
  for (const p of posts) {
    const c = p.cover, brief = FOUNDER_BRIEFS[c.scene]
    assert.equal(c.style, 'founder')
    assert.equal(brief.slug, p.slug)
    assert.deepEqual(c.hookLines, brief.lines)
    assert.equal(c.hook, c.hookLines.join(' '))
    assert.ok(c.alt.startsWith(c.hook))
    assert.ok(c.alt.length >= 80 && c.alt.length <= 160)
    const escapedAlt = c.alt.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    const head = headTags({ post: p })
    assert.ok(head.includes(`property="og:image:alt" content="${escapedAlt}"`))
    assert.ok(head.includes(`name="twitter:image:alt" content="${escapedAlt}"`))
    const svg = await coverSvg(p)
    assert.ok(svg.includes(`data-founder-scene="${c.scene}"`))
    assert.equal(svg, await coverSvg(p, { brand: true }), 'no overlapping generic brand pill')
    assert.equal((svg.match(/Gul’s Notebook/g) ?? []).length, 1)
    assert.ok(!/undefined|NaN|<image|https?:/.test(svg.replace('http://www.w3.org/2000/svg','')))
    // Strip every word and colour: geometry must differ, not just labels or palette.
    art.push(digest(svg.replace(/<text\b[^>]*>[\s\S]*?<\/text>/g, '').replace(/data-[\w-]+="[^"]*"/g, '').replace(/#[\da-f]{3,8}/gi, '#000')))
  }
  assert.equal(new Set(art).size, posts.length)
})

test('headlines fit their composition and all text fits within the canvas', async () => {
  for (const p of posts) {
    const b = FOUNDER_BRIEFS[p.cover.scene]
    const max = ['content','pricing','boundaries','simplicity','calls','profile','learning','sales','vouchers'].includes(p.cover.scene) ? 646 : 1072
    for (const line of b.lines) {
      const w = measure(line, b.size, 'Inter', 700, -3.8)
      assert.ok(w <= (p.cover.scene === 'twenty' ? 490 : max), `${p.cover.scene}: ${line} (${w}px)`)
    }
    const svg = await coverSvg(p)
    for (const m of svg.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)) {
      const a = Object.fromEntries([...m[1].matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1], m[2]]))
      const text = m[2].replaceAll('&amp;', '&').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"')
      const w = measure(text, Number(a['font-size']), 'Inter', Number(a['font-weight']), Number(a['letter-spacing']))
      const x = Number(a.x) - (a['text-anchor'] === 'end' ? w : 0)
      assert.ok(x >= 20 && x + w <= 1180, `${p.slug}: text outside canvas: ${text}`)
      assert.ok(Number(a.y) <= 600 && Number(a.y) - Number(a['font-size']) >= 20, `${p.slug}: text outside vertical safe margin`)
    }
  }
})

test('all featured sizes and actual social PNGs meet dimensions and image budgets', async () => {
  const images = []
  for (const p of posts) {
    for (const [suffix,width,height] of [['',1200,630],['-640',640,336]]) {
      const file = new URL(`../public/covers/${p.slug}${suffix}.webp`, import.meta.url)
      const m = await sharp(file.pathname).metadata()
      assert.equal(m.width,width)
      assert.equal(m.height,height)
      assert.equal(m.format,'webp')
      assert.ok(fs.statSync(file).size < 350 * 1024)
    }
    const png = await coverPng(p)
    const m = await sharp(png).metadata()
    assert.equal(m.width,1200)
    assert.equal(m.height,630)
    assert.equal(m.format,'png')
    assert.ok(png.length < 350 * 1024, `${p.slug}: ${png.length} PNG bytes`)
    images.push(digest(png))
  }
  assert.equal(new Set(images).size,posts.length)
})

test('main text meets AA contrast in every Founder palette', () => {
  const luminance = h => {
    const v=h.match(/[a-f\d]{2}/gi).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
    return v[0]*.2126+v[1]*.7152+v[2]*.0722
  }
  for (const [scene,[fg,bg]] of Object.entries(FOUNDER_PALETTES)) {
    const [a,b]=[luminance(fg),luminance(bg)].sort((a,b)=>b-a)
    assert.ok((a+.05)/(b+.05)>=4.5,scene)
  }
})

test('numerical and illustrative claims retain their qualifiers', async () => {
  const find = scene => posts.find(p=>p.cover.scene===scene)
  const fifty = await coverSvg(find('outbound'))
  assert.equal((fifty.match(/width="29" height="40"/g)??[]).length,50)
  assert.ok(fifty.includes('10 high-fit'))
  assert.ok(fifty.includes('20 probable / 20 experimental'))
  assert.ok(fifty.includes('A proposed outreach test, not a conversion result'))
  const source=fs.readFileSync(`${POSTS_DIR}/${find('outbound').slug}.mdx`,'utf8')
  assert.match(source,/10 high-fit/)
  assert.match(source,/20 probable/)
  assert.match(source,/20 experimental/)
  const twenty=await coverSvg(find('twenty'))
  assert.ok(twenty.includes('~20'))
  assert.ok(twenty.includes('usage stalled'))
  const boundary=await coverSvg(find('boundaries'))
  assert.ok(boundary.includes('Fictional project scenarios'))
  const scope=await coverSvg(find('scope'))
  assert.ok(scope.includes('A first-call outline, not a fixed-price promise'))
})

test('invalid scenes and lines are rejected and XML is escaped', () => {
  assert.throws(()=>founderSvg({scene:'missing'}),/Unknown founder cover scene/)
  assert.throws(()=>founderSvg({scene:'scope',hookLines:[]}),/headline lines/)
  assert.throws(()=>founderSvg({scene:'scope',hookLines:['Example',null]}),/headline lines/)
  const svg=founderSvg({scene:'scope',hookLines:['<script> & evidence','One workflow.']})
  assert.ok(svg.includes('&lt;script&gt; &amp; evidence'))
  assert.ok(!svg.includes('<script>'))
})
