import assert from 'node:assert/strict'
import { test } from 'node:test'
import sharp from 'sharp'
import { loadPosts, POSTS_DIR, COVER_STYLES } from '../scripts/blog.mjs'
import { coverSvg, coverPng, measure } from '../scripts/covers.mjs'

const posts = loadPosts(POSTS_DIR, { includeDrafts: true }).filter((p) => p.cover?.style === 'stack')

test('the six Laravel covers have readable headlines and four meaningful layers', async () => {
  assert.ok(COVER_STYLES.includes('stack'))
  assert.equal(posts.length, 6)
  for (const p of posts) {
    const c = p.cover
    assert.equal(c.layers.length, 4, p.slug)
    assert.ok(c.hookLines.length >= 1 && c.hookLines.length <= 4, p.slug)
    assert.equal(c.hookLines.join(' '), c.hook, p.slug)
    for (const line of c.hookLines) assert.ok(measure(line, 68, 'Inter', 500) <= 610, line)
    assert.ok(c.alt.includes(c.hook), p.slug)
    const svg = await coverSvg(p)
    for (const label of c.layers) assert.ok(svg.includes(`>${label}</text>`), `${p.slug}: ${label}`)
    assert.ok(svg.includes('id="grid"'))
    assert.ok(!svg.includes('undefined') && !svg.includes('NaN'), p.slug)
    for (const [suffix, width, height] of [['', 1200, 630], ['-640', 640, 336]]) {
      const meta = await sharp(new URL(`../public/covers/${p.slug}${suffix}.webp`, import.meta.url).pathname).metadata()
      assert.equal(meta.width, width)
      assert.equal(meta.height, height)
      assert.equal(meta.format, 'webp')
    }
  }
})

test('stack covers render a branded PNG for social sharing', async () => {
  const png = await coverPng(posts[0])
  const meta = await sharp(png).metadata()
  assert.equal(meta.width, 1200)
  assert.equal(meta.height, 630)
  assert.equal(meta.format, 'png')
  assert.ok((await coverSvg(posts[0], { brand: true })).includes('Gul’s Notebook'))
  assert.ok(!(await coverSvg(posts[0])).includes('Gul’s Notebook'))
})

test('stack defaults, auto-wrapping and XML escaping work without source artwork', async () => {
  const svg = await coverSvg({ title: 'A Laravel guide', category: 'Engineering', cover: {
    style: 'stack', hook: 'Safe & reliable <agents>', symbol: 'unknown',
    layers: ['Tools & agents', 'Laravel', '<workers>', 'Redis'],
  } })
  assert.ok(svg.includes('Safe &amp; reliable'))
  assert.ok(svg.includes('&lt;agents&gt;'))
  assert.ok(svg.includes('Tools &amp; agents'))
  assert.ok(svg.includes('&lt;workers&gt;'))
  assert.ok(!(svg.includes('undefined') || svg.includes('NaN')))
  assert.ok((await coverSvg({ title: 'Defaults', cover: { style: 'stack' } })).includes('AI agents'))
  assert.equal(await coverSvg({}), null)
})
