import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { test } from 'node:test'
import sharp from 'sharp'
import { loadPosts, POSTS_DIR, COVER_STYLES } from '../scripts/blog.mjs'
import { coverSvg, coverPng, measure } from '../scripts/covers.mjs'
import { RESEARCH_SCENES, GRADING_EVIDENCE, PROMPT_FIXTURE, researchArtworkFile, researchSvg } from '../scripts/research-covers.mjs'

const posts = loadPosts(POSTS_DIR, { includeDrafts: true }).filter(p => p.category === 'AI Research')
const hash = b => createHash('sha256').update(b).digest('hex')

test('all six AI Research posts have distinct, accessible, topic-specific covers', async () => {
  assert.ok(COVER_STYLES.includes('research'))
  assert.equal(posts.length, 6)
  assert.deepEqual(new Set(posts.map(p => p.cover.scene)), new Set(RESEARCH_SCENES))
  for (const p of posts) {
    const c = p.cover
    assert.equal(c.style, 'research')
    assert.equal(c.hookLines.join(' '), c.hook)
    assert.ok(c.alt.includes(c.hook))
    assert.ok(c.alt.length >= 80 && c.alt.length <= 160)
    const size = c.scene === 'workflow' ? 76 : c.scene === 'grounding' ? 73 : c.scene === 'verification' ? 66 : 70
    for (const line of c.hookLines) {
      const max = c.scene === 'workflow' || c.scene === 'regression' ? 548 : c.scene === 'grading' || c.scene === 'verification' ? 580 : 540
      assert.ok(measure(line, size, c.scene === 'grounding' ? 'Source Serif 4' : 'Inter', 600, -2.8) <= max, `${p.slug}: ${line}`)
    }
    const svg = await coverSvg(p)
    assert.ok(svg.includes(`data-research-scene="${c.scene}"`))
    const markup = svg.replace(/href="data:[^"]*"/g, '') // Base64 may legitimately contain the letters NaN.
    assert.ok(!markup.includes('undefined') && !markup.includes('NaN'))
    assert.equal((svg.match(/Gul’s Notebook/g) ?? []).length, 1)
    assert.equal(svg, await coverSvg(p, { brand: true }), 'built-in footer must not get an overlapping brand pill')
    assert.ok(svg.includes('gulzaib.vercel.app'))
    const source = researchArtworkFile(c)
    if (source) {
      const art = await sharp(new URL(`../assets/covers/${source}`, import.meta.url).pathname).metadata()
      assert.ok(art.width >= 1024 && art.height >= 1024)
    }
  }
})

test('featured WebPs and actual social PNGs meet size and dimension budgets', async () => {
  const artHashes = []
  for (const p of posts) {
    for (const [suffix, width, height] of [['', 1200, 630], ['-640', 640, 336]]) {
      const file = new URL(`../public/covers/${p.slug}${suffix}.webp`, import.meta.url)
      const meta = await sharp(file.pathname).metadata()
      assert.equal(meta.width, width)
      assert.equal(meta.height, height)
      assert.equal(meta.format, 'webp')
      assert.ok(fs.statSync(file).size < 350 * 1024)
    }
    const png = await coverPng(p)
    const meta = await sharp(png).metadata()
    assert.equal(meta.width, 1200)
    assert.equal(meta.height, 630)
    assert.equal(meta.format, 'png')
    assert.ok(png.length < 350 * 1024, `${p.slug}: ${png.length} bytes`)
    artHashes.push(hash(await sharp(png).extract({ left: 662, top: 121, width: 455, height: 371 }).raw().toBuffer()))
  }
  assert.equal(new Set(artHashes).size, posts.length, 'each post must have different artwork, not only a different headline')
})

test('grading segments use the course-specific published figures without inventing an experiment', async () => {
  assert.equal(GRADING_EVIDENCE.same + GRADING_EVIDENCE.lower + GRADING_EVIDENCE.higher, 100)
  const p = posts.find(p => p.cover.scene === 'grading')
  const post = fs.readFileSync(`${POSTS_DIR}/${p.slug}.mdx`, 'utf8')
  for (const value of Object.values(GRADING_EVIDENCE)) assert.ok(post.includes(String(value)))
  const svg = await coverSvg(p)
  assert.ok(svg.includes('One course.'))
  assert.ok(svg.includes('Byun, Rajwal &amp; Choi (2026)'))
  assert.ok(svg.includes('GPT-4o vs. human-assigned marks'))
  const arcs = [...svg.matchAll(/stroke-dasharray="([\d.]+) ([\d.]+)"/g)]
  assert.equal(arcs.length, 3)
  for (const [i, value] of [55, 38.8, 6.2].entries()) assert.ok(Math.abs(Number(arcs[i][1]) / Number(arcs[i][2]) * 100 - value) < 1e-9)
})

test('the regression matrix agrees with the runnable fictional fixture', async () => {
  const run = spawnSync('python3', ['public/downloads/prompt-regression-demo.py'], { encoding: 'utf8' })
  assert.equal(run.status, 1, 'the deliberate regression must block release')
  assert.ok(run.stdout.includes('Baseline: 4/4 passed'))
  assert.ok(run.stdout.includes('Candidate: 3/4 passed'))
  assert.ok(run.stdout.includes('Regressions: mixed'))
  assert.equal(PROMPT_FIXTURE.filter(r => r.baseline).length, 4)
  assert.equal(PROMPT_FIXTURE.filter(r => r.candidate).length, 3)
  assert.deepEqual(PROMPT_FIXTURE.filter(r => r.baseline && !r.candidate).map(r => r.id), ['mixed'])
  const svg = await coverSvg(posts.find(p => p.cover.scene === 'regression'))
  assert.ok(svg.includes('Offline fictional fixture'))
  assert.ok(svg.includes('Release blocked: inspect failures'))
})

test('the verification triage card matches the illustrative worked example in the post', async () => {
  const p = posts.find(p => p.cover.scene === 'verification')
  const post = fs.readFileSync(`${POSTS_DIR}/${p.slug}.mdx`, 'utf8')
  const svg = await coverSvg(p)
  for (const label of ['Illustrative example', 'Storage costs fell 89% 2010–2023', 'source resolves', 'passage does not', 'Status: not verified']) {
    assert.ok(svg.includes(label), `missing in svg: ${label}`)
  }
  assert.ok(post.includes('Storage costs fell 89% 2010–2023'))
  assert.match(post, /traces to a 2019 projection/i)
  assert.ok(post.includes('not verified'))
})

test('research renderer rejects invalid compositions and safely escapes headline text', () => {
  assert.throws(() => researchSvg({ scene: 'unknown' }, {}), /Unknown research cover scene/)
  assert.throws(() => researchSvg({ scene: 'workflow', hookLines: ['Example'] }, {}), /requires source artwork/)
  assert.throws(() => researchSvg({ scene: 'grading', hookLines: [] }, {}), /headline lines/)
  const svg = researchSvg({ scene: 'grading', hookLines: ['<script> & evidence'] }, {})
  assert.ok(svg.includes('&lt;script&gt; &amp; evidence'))
  assert.ok(!svg.includes('<script>'))
})

test('all critical research-cover text colours meet WCAG AA', () => {
  const luminance = hex => {
    const v = hex.match(/[a-f\d]{2}/gi).map(s => parseInt(s, 16) / 255).map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4)
    return v[0] * .2126 + v[1] * .7152 + v[2] * .0722
  }
  for (const [fg, bg] of [
    ['#2d2045', '#f4f0fa'], ['#6941a5', '#f4f0fa'], ['#5e506f', '#f4f0fa'],
    ['#6d5c7b', '#f4f0fa'], ['#655875', '#f4f0fa'], ['#ffffff', '#281d42'],
    ['#d7c3f4', '#281d42'], ['#ded2ee', '#281d42'], ['#c7b4df', '#281d42'],
    ['#ddd1ee', '#281d42'], ['#ffffff', '#7f322c'], ['#286647', '#ffffff'], ['#ac3626', '#ffffff'],
    ['#ac3626', '#fdf0ed'], ['#ffffff', '#2d2045'],
  ]) {
    const [a, b] = [luminance(fg), luminance(bg)].sort((a, b) => b - a)
    assert.ok((a + .05) / (b + .05) >= 4.5, `${fg} on ${bg}`)
  }
})
