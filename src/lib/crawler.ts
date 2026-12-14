export const CRAWLER_UA_RE =
  /\b(?:Googlebot|Google-InspectionTool|GoogleOther|Google-Extended|Storebot-Google|AdsBot-Google|APIs-Google|Mediapartners-Google|Google-Read-Aloud|FeedFetcher-Google|Bingbot|bingpreview|msnbot|Applebot|DuckDuckBot|DuckAssistBot|YandexBot|Baiduspider|Slurp|GPTBot|OAI-SearchBot|ChatGPT-User|ClaudeBot|Claude-User|Claude-SearchBot|PerplexityBot|Perplexity-User|Amazonbot|meta-externalagent|CCBot|LinkedInBot|Twitterbot|facebookexternalhit|WhatsApp|Slackbot|Discordbot|TelegramBot|Screaming Frog|Chrome-Lighthouse|Lighthouse|PageSpeed|PTST)\b/i

/** True when the visitor is a search/AI/social crawler or audit tool so the sound pre-landing gate is skipped. */
export function isCrawler(ua?: string): boolean {
  if (typeof navigator === 'undefined' && ua === undefined) return false
  return CRAWLER_UA_RE.test(ua ?? navigator.userAgent ?? '')
}
