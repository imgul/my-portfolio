import test from 'node:test'
import assert from 'node:assert/strict'
import {
  headTags,
  homeHeadTags,
  legalHeadTags,
  parseBingVerification,
  parseGoogleVerification,
  parseNaverVerification,
  parseYandexVerification,
} from '../scripts/blog.mjs'
import { defaultIndexNowUrls } from '../scripts/indexnow.mjs'

const SAMPLE_CONTENT = {
  profile: { name: 'Test Name', short: 'Test', role: 'Engineer', tagline: 'Tagline', headline: 'Stack', location: 'Islamabad', availability: 'Open' },
  ventures: [{ name: 'Acme', role: 'Founder', kicker: 'My company', tagline: 'One.', body: 'Two.' }],
  manifesto: 'Manifesto.',
  education: { school: 'University', url: 'https://example.edu' },
  stack: [{ skills: [{ name: 'TypeScript', level: 5 }] }],
  languages: [{ name: 'English' }],
}

const SAMPLE_LEGAL = { path: '/privacy', title: 'Privacy', description: 'Privacy policy.' }

test('verification parsers accept raw tokens, full meta tags, and blanks', () => {
  assert.equal(parseGoogleVerification(''), '')
  assert.equal(parseGoogleVerification('   '), '')
  assert.equal(parseGoogleVerification('  abc123_XYZ-9  '), 'abc123_XYZ-9')
  assert.equal(parseGoogleVerification('<meta name="google-site-verification" content="token-from-tag" />'), 'token-from-tag')
  assert.equal(parseGoogleVerification("<meta name='google-site-verification' content='single-quoted'>"), 'single-quoted')
  assert.equal(parseBingVerification('<meta name="msvalidate.01" content="BING123" />'), 'BING123')
  assert.equal(parseYandexVerification('<meta name="yandex-verification" content="YANDEX123" />'), 'YANDEX123')
  assert.equal(parseNaverVerification('<meta name="naver-site-verification" content="NAVER123" />'), 'NAVER123')
})

test('head generators omit verification tags when unset and emit them when configured', () => {
  const keys = [
    'GOOGLE_SITE_VERIFICATION',
    'VITE_GOOGLE_SITE_VERIFICATION',
    'BING_SITE_VERIFICATION',
    'VITE_BING_SITE_VERIFICATION',
    'YANDEX_SITE_VERIFICATION',
    'VITE_YANDEX_SITE_VERIFICATION',
    'NAVER_SITE_VERIFICATION',
    'VITE_NAVER_SITE_VERIFICATION',
  ]
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]))
  try {
    for (const k of keys) delete process.env[k]
    for (const html of [homeHeadTags(SAMPLE_CONTENT, []), headTags({ posts: [] }), legalHeadTags(SAMPLE_LEGAL)]) {
      assert.doesNotMatch(html, /google-site-verification|msvalidate\.01|yandex-verification|naver-site-verification/)
    }

    process.env.GOOGLE_SITE_VERIFICATION = '<meta name="google-site-verification" content="gsc-test-token-123" />'
    process.env.BING_SITE_VERIFICATION = 'bing-token-456'
    process.env.YANDEX_SITE_VERIFICATION = 'yandex-token-789'
    process.env.NAVER_SITE_VERIFICATION = 'naver-token-012'
    const expectedTags = [
      '<meta name="google-site-verification" content="gsc-test-token-123" />',
      '<meta name="msvalidate.01" content="bing-token-456" />',
      '<meta name="yandex-verification" content="yandex-token-789" />',
      '<meta name="naver-site-verification" content="naver-token-012" />',
    ]
    for (const html of [homeHeadTags(SAMPLE_CONTENT, []), headTags({ posts: [] }), legalHeadTags(SAMPLE_LEGAL)]) {
      for (const tag of expectedTags) assert.ok(html.includes(tag), `missing ${tag}`)
    }
  } finally {
    for (const k of keys) {
      if (saved[k] === undefined) delete process.env[k]
      else process.env[k] = saved[k]
    }
  }
})

test('defaultIndexNowUrls includes homepage, blog pages, series, and posts', () => {
  const urls = defaultIndexNowUrls({ posts: [{ slug: 'hello-world' }], siteUrl: 'https://example.com' })
  assert.ok(urls.includes('https://example.com/'))
  assert.ok(urls.includes('https://example.com/blog'))
  assert.ok(urls.includes('https://example.com/blog/lessons'))
  assert.ok(urls.includes('https://example.com/blog/research'))
  assert.ok(urls.some((u) => u.startsWith('https://example.com/blog/series/')))
  assert.ok(urls.includes('https://example.com/blog/hello-world'))
})
