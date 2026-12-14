import test from 'node:test'
import assert from 'node:assert/strict'
import { headTags, homeHeadTags, legalHeadTags, parseGoogleVerification } from '../scripts/blog.mjs'

const SAMPLE_CONTENT = {
  profile: { name: 'Test Name', short: 'Test', role: 'Engineer', tagline: 'Tagline', headline: 'Stack', location: 'Islamabad', availability: 'Open' },
  ventures: [{ name: 'Acme', role: 'Founder', kicker: 'My company', tagline: 'One.', body: 'Two.' }],
  manifesto: 'Manifesto.',
  education: { school: 'University', url: 'https://example.edu' },
  stack: [{ skills: [{ name: 'TypeScript', level: 5 }] }],
  languages: [{ name: 'English' }],
}

const SAMPLE_LEGAL = { path: '/privacy', title: 'Privacy', description: 'Privacy policy.' }

test('parseGoogleVerification accepts raw tokens, full meta tags, and blanks', () => {
  assert.equal(parseGoogleVerification(''), '')
  assert.equal(parseGoogleVerification('   '), '')
  assert.equal(parseGoogleVerification('  abc123_XYZ-9  '), 'abc123_XYZ-9')
  assert.equal(parseGoogleVerification('<meta name="google-site-verification" content="token-from-tag" />'), 'token-from-tag')
  assert.equal(parseGoogleVerification("<meta name='google-site-verification' content='single-quoted'>"), 'single-quoted')
})

test('head generators omit google-site-verification when unset and emit it when configured', () => {
  const prevGsc = process.env.GOOGLE_SITE_VERIFICATION
  const prevVite = process.env.VITE_GOOGLE_SITE_VERIFICATION
  try {
    delete process.env.GOOGLE_SITE_VERIFICATION
    delete process.env.VITE_GOOGLE_SITE_VERIFICATION
    assert.doesNotMatch(homeHeadTags(SAMPLE_CONTENT, []), /google-site-verification/)
    assert.doesNotMatch(headTags({ posts: [] }), /google-site-verification/)
    assert.doesNotMatch(legalHeadTags(SAMPLE_LEGAL), /google-site-verification/)

    process.env.GOOGLE_SITE_VERIFICATION = '<meta name="google-site-verification" content="gsc-test-token-123" />'
    const expected = '<meta name="google-site-verification" content="gsc-test-token-123" />'
    assert.ok(homeHeadTags(SAMPLE_CONTENT, []).includes(expected))
    assert.ok(headTags({ posts: [] }).includes(expected))
    assert.ok(legalHeadTags(SAMPLE_LEGAL).includes(expected))
  } finally {
    if (prevGsc === undefined) delete process.env.GOOGLE_SITE_VERIFICATION
    else process.env.GOOGLE_SITE_VERIFICATION = prevGsc
    if (prevVite === undefined) delete process.env.VITE_GOOGLE_SITE_VERIFICATION
    else process.env.VITE_GOOGLE_SITE_VERIFICATION = prevVite
  }
})
