# AI Research cover redesign

## Brief and scope

Redesign the five **AI Research** post covers and their production social PNGs. Leave Laravel and other categories visually unchanged. Use an original, content-specific visual for each article, rather than a shared illustration with changed labels. Covers, post headers and OG cards continue to use the same local build pipeline.

## Gallery research

Surveyed on 28 November 2026:

- [Main gallery](https://www.ogimage.gallery/): all seven text chunks of the first feed page, including the pagination link. This is **not** a claim that every archived item or every pagination page was visually inspected.
- All twelve category landing pages: [Animated](https://www.ogimage.gallery/category/animated), [App](https://www.ogimage.gallery/category/app), [Arts & Culture](https://www.ogimage.gallery/category/arts-culture), [Creative](https://www.ogimage.gallery/category/creative), [Dynamic](https://www.ogimage.gallery/category/dynamic), [Finance](https://www.ogimage.gallery/category/finance), [Food](https://www.ogimage.gallery/category/food), [Health](https://www.ogimage.gallery/category/health), [Portfolios](https://www.ogimage.gallery/category/portfolios), [Resources](https://www.ogimage.gallery/category/resources), [SaaS](https://www.ogimage.gallery/category/saas), [Stores](https://www.ogimage.gallery/category/stores). Longer category archives were sampled, not exhaustively paginated.
- [By Site](https://www.ogimage.gallery/sites), [guide library](https://www.ogimage.gallery/library), and the beginning of the [sitemap](https://www.ogimage.gallery/sitemap.xml).
- Individual catalogue entries: [Stripe Press](https://www.ogimage.gallery/og-images/stripe-press-2) and [Baseten](https://www.ogimage.gallery/og-images/baseten). No third-party artwork, logo, screenshot or font was copied from them.
- Read [What makes a great OG image](https://www.ogimage.gallery/libary/what-makes-a-great-og-image-heres-what-ive-learned) and [safe areas and testing](https://www.ogimage.gallery/libary/open-graph-image-safe-area) in full.

Applied the guides' emphasis on telling the article's story, readable type and testing small previews. The catalogue is inspiration and discovery, not a library of assets licensed for reuse. The request to explore the whole gallery was addressed as a broad site-wide survey; an exhaustive visual review of its complete archive was not performed.

## Design direction

**Research editorial, not a generic AI dashboard.** One clear subject per image. Matte paper and a physical workflow metaphor for concepts; deterministic, source-backed graphics for actual numbers. No holographic brains, robot mascots, fabricated product UI, model-written labels or invented benchmark improvements.

- Palette: paper lilac `#f4f0fa`, deep plum `#2d2045`, research purple `#6941a5`, muted ink `#5e506f`, dark paper `#281d42`, fixture blue `#eef1fa`.
- Type: existing Inter at 70–76 px for direct hooks; Source Serif 4 for the syllabus cover and the Notebook masthead. All text is typeset locally, not baked into generated art.
- Layout: a consistent publication footer and topic line; photographic concepts, a comparison matrix and a data graphic have different focal subjects. The grounded-generation cover uses an inverse plum field and serif type.
- Safety: important text is inset at least 64 px horizontally; footer sits in a reserved 82 px strip. Target format is the site's 1200×630 large social card. Tiny and centered-square crops are review tools, **not a promise that the complete wide headline survives arbitrary square cropping**.

## Article and evidence ledger

| Scene | Article | Original visual | Grounding |
|---|---|---|---|
| `workflow` | Agents that do real work | Matte track with a controlled branch and checkpoint | Workflows first, narrow tools, explicit state, human approval for irreversible actions |
| `grounding` | Grounded exam generation with RAG | An open textbook, evidence strips and exam sheet linked by thread | Retrieve source passages and check that generated questions are supported; not an actual textbook or exam screenshot |
| `parsing` | RAG over textbooks | A paper page separated into prose and table structure, with blank lower layers | Review source structure, headers, equations and Urdu. No fake Urdu or unverified equations in the artwork |
| `regression` | The evals I run before shipping a prompt change | Paired case matrix with the failing mixed case | Exactly the four fictional cases in `public/downloads/prompt-regression-demo.py`: baseline 4/4, candidate 3/4. Explicitly labelled **Offline fictional fixture** |
| `grading` | Grading written answers with AI | Proportional agreement ring with labelled outcomes | Byun, Rajwal & Choi (2026), cited in the post: 258 quiz cases, one course; 55% same, 38.8% lower, 6.2% higher. Not a local deployment result or a general accuracy claim |

The ring segments are calculated from the actual percentages in `GRADING_EVIDENCE`. The fixture counts are calculated from `PROMPT_FIXTURE`. Tests check both against their underlying article/script and check that qualifiers remain visible.

### Hook selection

Used the hook skill's reset-expectation, cautionary, process and evidence patterns, constrained by `docs/VOICE.md`. Retained the existing workflow hook. Considered alternatives, then chose short, truthful cover copy; no claims about virality, CTR or measured conversion gains are made.

| Selected | Other short candidates considered |
|---|---|
| Workflows first. Agents second. | Add autonomy carefully. / Keep the handoff human. |
| Keep questions inside the syllabus. | Evidence before questions. / Trace questions to the source. |
| A textbook is more than text. | Keep the headers. / Read the page first. |
| One regression. Release blocked. | Inspect what got worse. / Test before the release. |
| A confident score still needs review. | Check agreement locally. / Treat marks as proposals. |

These captions and hooks do not change the article titles, descriptions, dates, bodies or evidence.

## Skills installed and applied

Sources and resolved commits are recorded in `skills-lock.json`. Installed files live in `.agents/skills/`, with `.claude/skills/` links matching the existing repository convention.

| Skill | Application |
|---|---|
| `seo-blog-images` (illyism/seo-skills) | Select concepts vs. deterministic charts; inspect generated files; descriptive filenames and 80–160-character alt; image budgets; reuse the established pipeline |
| `viral-hook-creator` (ognjengt/founder-skills) | Read both pattern and trigger-word references; compare short hooks, avoid fabricated claims or forced hype |
| `open-graph` (kostja94/marketing-skills) | Check unique absolute image URLs, dimensions, alt, canonical identity and initial HTML |
| `opengraphio` (membranedev/application-skills) | Installed and reviewed. Its authenticated Membrane/OpenGraph.io actions are **not invoked**: external metadata extraction is unnecessary for these locally rendered images. No account, credentials, CLI or runtime service added |
| `open-graph-creator` (jeremylongshore/tons-of-skills-marketplace) | Follow its configuration and output-validation checklist; its guidance is generic, not an image-generation API |
| `twitter-cards` (additional skill from kostja94/marketing-skills) | Verify `summary_large_image`, absolute image URL, author handles and image alt in the generated HTML |
| Existing `frontend-design`, `accessibility`, `brand` | Content-led art direction, a consistent publication identity, contrast checks and descriptive text alternatives |

No new client-side dependency, tracking, external API request or authentication flow is needed to generate or view the covers.

## Source art

The three conceptual source PNGs in `assets/covers/` are newly AI-generated editorial illustrations. They contain no readable claims. The two evidence graphics are SVG, not generated images. Generated sources are kept separate from text so hooks, numbers and labels remain editable and sharp.

- `research-workflow-sculpture.png`: white mechanical workflow track, violet branching loop, approval gate, lavender studio.
- `research-grounded-exam.png`: open textbook, three blank evidence strips and a blank exam sheet connected with purple thread.
- `research-textbook-parsing.png`: layered paper sculpture, prose-like cuts and table grid. A correction removed generated mathematical/calligraphic glyphs from the lower layers; those layers are deliberately blank rather than pretending to show valid equations or Urdu.

## Pipeline and verification

- `scripts/research-covers.mjs`: curated scene rendering, known source assets, fixed evidence constants, deterministic type and publication footer.
- `scripts/covers.mjs`: embed source artwork; include renderer, scene source, frontmatter and artwork in cache hashes; export 1200×630 and 640×336 WebPs.
- `coverPng`: research-only palette optimisation keeps social PNGs below 350 KB. Existing styles are unchanged. Research covers have their own footer, so the generic brand pill is deliberately skipped.
- `scripts/blog.mjs`: validate scene names, headline lines and source artwork; reuse existing OG/Twitter metadata and alt handling.

```bash
npm run covers
npm run test:covers
npm run lint:blog
npm run lint:slop
LINK_PREVIEWS=off npm run build
```

Review every full-size cover and generated PNG, plus thumbnail and crop proofs. Tests check dimensions, 350 KB budgets, headline fit, distinct artwork, XML escaping, missing/unknown inputs, numeric chart proportions, the fictional fixture and AA text contrast. Post-build SEO validation checks the production metadata. Platform-side cache refresh and actual live social-share inspection remain deployment tasks; a local build cannot prove that a social network has refreshed its cached card.
