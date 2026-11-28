import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import sharp from 'sharp'
import { loadPosts, POSTS_DIR, COVER_STYLES } from '../scripts/blog.mjs'
import { coverSvg, coverPng, measure } from '../scripts/covers.mjs'
import { laravelScene, LARAVEL_SCENES } from '../scripts/laravel-scenes.mjs'

const posts = loadPosts(POSTS_DIR, { includeDrafts: true }).filter((p) => p.cover?.style === 'stack')
const subjects = {
  tenancy: ['Tenant A', 'Tenant B', 'Tenant C', 'One database'],
  guard: ['Agent run', 'STOP', 'Repeated tool call'],
  controls: ['Tenant budget', 'Loop detection', 'HALT'],
  review: ['OrdersController.php', 'Tenant scope', 'Validation', 'Queue tests'],
  workflow: ['Laravel', 'Python', 'Redis', 'Logs + evaluation'],
  streaming: ['LIVE RESPONSE', 'Queued job', 'WORKER'],
}

test('each Laravel post selects a distinct, topic-specific illustration', async () => {
  assert.ok(COVER_STYLES.includes('stack'))
  assert.equal(posts.length, 6)
  assert.equal(new Set(posts.map(p => p.cover.scene)).size, 6)
  for (const p of posts) {
    const c = p.cover
    assert.ok(LARAVEL_SCENES.includes(c.scene), p.slug)
    assert.ok(c.hookLines.length >= 1 && c.hookLines.length <= 4, p.slug)
    assert.equal(c.hookLines.join(' '), c.hook, p.slug)
    for (const line of c.hookLines) assert.ok(measure(line, 68, 'Inter', 500) <= 610, line)
    assert.ok(c.alt.includes(c.hook), p.slug)
    assert.ok(!c.alt.includes('Isometric stack'), p.slug)
    const svg = await coverSvg(p)
    assert.ok(svg.includes(`data-scene="${c.scene}"`))
    for (const subject of subjects[c.scene]) assert.ok(svg.includes(subject), `${p.slug}: ${subject}`)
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

test('scenes have different geometry, not just different text or icons', () => {
  const geometry = LARAVEL_SCENES.map(scene => laravelScene(scene)
    .replace(/<text\b[^>]*>[\s\S]*?<\/text>/g, '')
    .replace(/data-scene="[^"]*"/, ''))
  assert.equal(new Set(geometry).size, 6)
})

test('all six social PNGs retain their unique artwork and leave room for branding', async () => {
  const hashes = []
  for (const p of posts) {
    const png = await coverPng(p)
    const meta = await sharp(png).metadata()
    assert.equal(meta.width, 1200)
    assert.equal(meta.height, 630)
    assert.equal(meta.format, 'png')
    const crop = { left: 706, top: 50, width: 480, height: 490 }
    const brandedArt = await sharp(png).extract(crop).raw().toBuffer()
    const plainArt = await sharp(await coverPng(p, { brand: false })).extract(crop).raw().toBuffer()
    assert.deepEqual(brandedArt, plainArt, `brand pill must not obscure ${p.slug}`)
    hashes.push(createHash('sha256').update(brandedArt).digest('hex'))
    assert.ok((await coverSvg(p, { brand: true })).includes('Gul’s Notebook'))
  }
  assert.equal(new Set(hashes).size, 6)
})

test('auto-wrapping, XML escaping and a safe default scene work', async () => {
  const svg = await coverSvg({ title: 'A Laravel guide', category: 'Engineering', cover: {
    style: 'stack', hook: 'Safe & reliable <agents>', scene: 'unknown',
  } })
  assert.ok(svg.includes('Safe &amp; reliable'))
  assert.ok(svg.includes('&lt;agents&gt;'))
  assert.ok(svg.includes('data-scene="workflow"'))
  assert.ok(!(svg.includes('undefined') || svg.includes('NaN')))
  assert.ok((await coverSvg({ title: 'Defaults', cover: { style: 'stack' } })).includes('data-scene="workflow"'))
  assert.equal(await coverSvg({}), null)
})
