/**
 * npm run blog:indexnow [-- url1 url2 …]
 *
 * Tells Bing (which also powers ChatGPT search, DuckDuckGo and Copilot),
 * Yandex, Seznam, Naver and Yep that pages changed, so they're re-crawled
 * within minutes instead of days. Free, no account: the key file
 * /<INDEXNOW_KEY>.txt is published by the build. Without arguments it submits
 * the homepage, blog index, lessons, research, published series and every post.
 * Run after a deploy (it needs internet).
 */
import { pathToFileURL } from 'node:url'
import { INDEXNOW_KEY, SITE_URL, loadPosts } from './blog.mjs'
import { SERIES } from '../src/blog/series.mjs'

export function defaultIndexNowUrls({ posts = loadPosts(), siteUrl = SITE_URL } = {}) {
  return [
    `${siteUrl}/`,
    `${siteUrl}/blog`,
    `${siteUrl}/blog/lessons`,
    `${siteUrl}/blog/research`,
    ...SERIES.filter((s) => s.status === 'published').map((s) => `${siteUrl}/blog/series/${s.slug}`),
    ...posts.map((p) => `${siteUrl}/blog/${p.slug}`),
  ]
}

export async function submitIndexNow(urls = defaultIndexNowUrls()) {
  const host = new URL(SITE_URL).host
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host, key: INDEXNOW_KEY, keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`, urlList: urls }),
  })
  const text = await res.text()
  console.log(`IndexNow: ${res.status} ${res.statusText} for ${urls.length} URL${urls.length === 1 ? '' : 's'}`)
  if (res.status >= 400) {
    if (text) console.log(text)
    process.exitCode = 1
  }
  return { status: res.status, count: urls.length, body: text }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const args = process.argv.slice(2).filter((a) => a.startsWith('http'))
  await submitIndexNow(args.length ? args : defaultIndexNowUrls())
}
