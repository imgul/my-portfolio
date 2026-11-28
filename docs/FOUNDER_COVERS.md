# Founder featured images

## Scope

All **17 Founder posts** get new 1200×630 featured covers, responsive 640×336 WebPs and matching production OG PNGs. Only their `cover:` blocks change in the articles. Bodies, titles, dates, references and other frontmatter stay unchanged. AI Research work from the previous task and the existing Laravel illustrations remain intact.

## Direction from the reference board

The user supplied eleven references: Rally, Framer, Beyond the Canvas, CodeRabbit, Afnizar Nur Ghifari, YALA!, Basement Studio, Artboard, Slite, Span and Lithic.

Applied their visual principles rather than reproducing their artwork:

- **Rally / CodeRabbit / Basement:** a short hook, generous type, a clear reading order. No borrowed performance claims.
- **Framer / Span:** one recognisable action or workflow detail as the focal subject. The print action and local receipt are original illustrative diagrams, not screenshots of an existing product.
- **Beyond the Canvas:** a dark composition where repeated contours converge on a single focal point, used for market concentration. The paths are newly drawn SVG geometry, not a traced asset.
- **Afnizar / YALA! / Slite:** editorial line art grounded in the subject. A shared table, telephone, school pricing balance and triplicate voucher replace generic startup icons.
- **Artboard / Lithic:** confident, limited colour fields and readable silhouettes. These references informed contrast and scale; their logos, card design, illustrations, people and UI are not reused.

### Tokens and layout

- Paper `#f7f6f0`, ink `#17201d`, orange `#f2693b`, blue `#2449d8`, forest `#145b45`.
- Article-specific pale blue, sage, yellow and dark-blue fields, all with AA main-text contrast.
- Bundled **Inter**, 51–106 px for hooks; the approximate customer count uses 259 px type. Supporting copy 19–24 px; identity 17–26 px.
- Brand at upper left; Founder category at upper right; author and domain in the lower safe margin. No added dark brand pill on social exports.
- Mostly left-led hooks with a distinct topic-specific subject. The approximate count splits the canvas; discovery uses a wide timeline; the avoidance cover uses a bottom split; the offline cover anchors the hook low. Community puts a shared table below the headline.

The priority is a readable wide social card and featured image. Arbitrary square cropping is **not** guaranteed to preserve the complete headline. The typography is rendered locally, so there are no generated-text artefacts, downloaded fonts or remote artwork requests at build time.

## Scene and content ledger

| Scene | Cover hook / subject | Article grounding |
|---|---|---|
| `pricing` | Per student? Per branch? / balance | The article compares these billing models and stresses setup and support costs. No current vendor quote appears on the cover. |
| `boundaries` | Know when to say no. / project brief with boundary | Decline unsafe scope, unworkable deadlines or terms. The art explicitly says **Fictional project scenarios**, matching the article's disclaimer. |
| `simplicity` | Make the next click obvious. / print action | Design for the least technical daily user; fee-voucher printing is the article's concrete example. This is an illustration, not an Oxygen LMS screenshot. |
| `calls` | The next lesson is a phone call. / handset and cord | The author's notes from cold-calling schools for Oxygen LMS. No invented call totals or conversion rate. |
| `twenty` | ~20 / Paying shops. A missed requirement. | The article says around 20 shops paid before usage stalled over offline requirements. The approximation symbol and stalled-usage qualifier remain visible. |
| `community` | Earn your place in the conversation. / shared table | Contribute useful work in existing customer communities before asking for attention or private discovery. |
| `content` | Start with a customer question. / note becomes article | Use customer conversations as the source of content that helps buyers and sales. |
| `scope` | One user. One workflow. / complete path | A first call produces a useful outline, not a validated specification or fixed-price promise. The cover retains that qualification. |
| `offline` | The internet stops. The shop can’t. / local receipt | InclinePOS failed to account for offline operation. The illustration is conceptual, with no invented transaction amounts. |
| `outbound` | 50 accounts. A focused test. / 50 account tiles | The proposed test has 10 high-fit, 20 probable-fit and 20 experimental accounts. Exactly 50 tiles are drawn; the cover says this is a proposed test, **not a conversion result**. |
| `sales` | Understand sales before you hire. / commitment steps | Discovery, focused demos and paid pilots precede delegating a sales process. Steps are conceptual, not measured funnel data. |
| `discovery` | Ask what happened last time. / event timeline | Reconstruct recent behaviour and the actual workaround instead of asking a prospect to predict adoption. No fabricated quote is attributed to a customer. |
| `profile` | A customer profile is a hypothesis. / selection frame | An early ICP is a testable account-selection system that should change with evidence. The shapes are a metaphor, not a dataset. |
| `beachhead` | Start with one market. / converging contours | Concentrate on a commercially meaningful initial segment before expanding. No market-size claim. |
| `learning` | Every conversation should teach you. / feedback loop | Early distribution reduces uncertainty about the market through questions, evidence and revision. |
| `avoidance` | Another feature. Or a customer call? / build vs. talk | Product work can postpone the customer conversations needed to answer market questions. No fabricated business outcome. |
| `vouchers` | Print the fee voucher. / triplicate paper | The article describes bank, school and parent voucher copies and explains why schools asked for fee collection before dashboards. No fake student data or rupee amounts. |

## Implementation

- `scripts/founder-covers.mjs` owns `FOUNDER_BRIEFS`, scene-to-article assignments, palettes, original SVG illustrations and deterministic captions.
- `scripts/covers.mjs` registers the `founder` style. Its module is included in cover hashes; changing the scene code invalidates the correct covers. Featured WebPs render at 2× then downsample as before.
- `scripts/blog.mjs` validates scene names, article assignment, headline lines and joined hook. OG and Twitter alt use the actual descriptive `cover.alt`, with the existing article-based fallback for posts without a cover.
- No image generation API, new package, copied reference file, runtime dependency or account credential is needed. The supplied reference files remain reference material only.
- Existing frontend-design, brand, seo-blog-images, viral-hook-creator and open-graph/Twitter guidance informed the work. Voice and article evidence take precedence over hype or unsupported engagement claims in third-party skills.

### Updating a cover

```yaml
cover:
  style: founder
  scene: pricing
  hook: "Per student? Per branch?"
  hookLines:
    - "Per student?"
    - "Per branch?"
  alt: "Per student? Per branch? A balance compares student counters with a school building."
```

For a new topic, add a brief, palette and original scene rather than reusing an unrelated illustration. Keep lines fitted to their allocated space; the tests measure bundled-font widths. Update the article's alt and the corresponding brief/test when changing its hook. Keep supporting captions grounded in the body.

## Verification

```bash
npm run covers
npm run test:covers
npm run lint:blog
npm run lint:slop
LINK_PREVIEWS=off npm run build
```

Verified for this redesign:

- All **16 cover tests** pass, including the existing Laravel and AI Research checks.
- New Founder tests cover all 17 scene assignments, unique geometry after stripping labels/colours, horizontal headline fit, text canvas bounds, XML escaping, invalid inputs, alt lengths, AA main-text contrast, both featured dimensions, actual social PNG dimensions and 350 KB budgets.
- The approximate shop count, proposed outreach split, fictional scenarios and first-call qualification have explicit regression checks.
- Compared every Founder body and all non-cover frontmatter to Git: unchanged.
- Production build succeeds. SEO: **42 pages, 0 errors, 0 warnings**.
- Blog lint: 0 errors; the pre-existing unrelated 72-character Laravel title warning remains.
- Writing lint: average 99/100, lowest 97/100; no article prose edited.
- Checked every production Founder HTML page for the matching versioned absolute image URL, dimensions, large Twitter card and descriptive OG/Twitter image alt. Each emitted PNG byte-matches `coverPng`.
- Featured WebPs are at most **39,180 bytes**; 640 px versions at most **20,792 bytes**. Social PNGs are **43,490–64,057 bytes**, about 42–63 KiB.
- Reviewed all compositions as 600 px previews; corrected headline/art overlaps in the content, profile and learning covers and supporting-copy spacing in community and avoidance; reviewed those corrected covers at full size.

Local build verification does not refresh a social network's cached card. Live deployment and platform cache refresh remain separate actions.
