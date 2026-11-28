# Technical-writing and school workflow covers

Three article-specific editorial compositions using the same local featured/OG pipeline as the Founder and AI Research covers. Only these posts' `cover:` frontmatter changes; bodies, dates, titles, references and all other metadata are preserved.

| Scene | Post | Hook and original illustration | Content basis |
|---|---|---|---|
| `writing` | `how-i-write-technical-posts-a-field-guide-with-examples` | **Lead with the answer.** An edited page highlights its summary ahead of reasoning and details | The TLDR, answer-first section and editing-for-skimmers advice. No claims based on the article's explicitly illustrative bar-chart numbers |
| `schema` | `designing-the-database-for-a-school-erp` | **Keep the class history intact.** A focused relationship diagram joins students, dated enrolments and year-specific sections | Actual `students`, `enrollments`, `sections`, `tenant_id`, `student_id`, `section_id`, `starts_on`, `ends_on` names from the supplied SQL. Supporting copy also names composite tenant-safe keys and the append-only fee ledger. This is a conceptual three-table excerpt, not the entire ERD or a new database test run |
| `attendance` | `an-attendance-flow-teachers-finish-in-under-a-minute` | **Mark exceptions. Confirm the rest.** A fictional draft with one unmarked pupil, one absent pupil and one late pupil, plus an explicit bulk-present action | Proposed neutral-default workflow. The art says **Illustrative draft** and **Not submitted**. The cover explicitly calls one minute a design target, **not a measured result**, and does not claim a server save or an offline sync |

## Visual direction

- Common identity: Gul’s Notebook upper left, the actual category upper right, author/domain below.
- Writing: pale green paper `#eef3e9`, deep green `#183f32`, Source Serif 4 at 100 px, rotated page with an editorial rearrangement mark.
- Database: navy `#101e37`, light ink `#eff4ff`, 77 px Inter, blue relationship panels and real schema identifiers in bundled JetBrains Mono. Focus on enrolment history rather than a generic database cylinder or repeated Laravel tower.
- Attendance: pale peach `#fbf1e8`, ink `#302a28`, 76 px Inter, a compact phone register. Marks use full text labels, not colour alone. Fictional names are the same ones used by the article; the illustrated state is an earlier, incomplete draft.
- Artwork is original deterministic SVG, not a product screenshot, generated photograph or borrowed reference asset. No new runtime package, API, credentials, font download or tracking.

The complete wide composition targets 1200×630 social cards and featured images. Centred square crops are not guaranteed to preserve the full headline.

## Implementation and maintenance

`scripts/guide-covers.mjs` exports `GUIDE_BRIEFS`, `GUIDE_SCENES`, `ATTENDANCE_DRAFT` and `guideSvg`. The new `guide` style is registered in the blog validator and cover renderer. The source module is included in cache hashes. Unknown scenes, article/scene mismatches and missing headline lines fail validation/rendering. The built-in identity replaces the generic social brand pill.

```yaml
cover:
  style: guide
  scene: writing
  hook: "Lead with the answer."
  hookLines:
    - "Lead with"
    - "the answer."
  alt: "Lead with the answer. An edited article page puts its summary before the reasoning and details, with green editorial marks."
```

New subjects require a new scene and brief, not a relabelled existing illustration. For copy changes, edit the scene brief and article frontmatter together, keep supporting labels grounded in the article, and run the checks below. OG and Twitter metadata continue to use the article's descriptive `cover.alt` and versioned image URLs through the shared generator.

## Verification

```bash
npm run covers
npm run test:covers
npm run lint:blog
npm run lint:slop
LINK_PREVIEWS=off npm run build
```

Results for this update:

- **21 cover tests passed**, including the previous Laravel, Founder and AI Research tests.
- New checks cover distinct geometry, exact article assignments, headline widths, text canvas bounds, dimensions, alt metadata, contrast, XML escaping, invalid inputs and the attendance safety qualifications. Schema labels are checked against `public/downloads/school-erp-schema.sql`.
- Build passed; SEO checked **42 pages, 0 errors, 0 warnings**.
- Blog lint: 0 errors and the existing unrelated Laravel title-length warning. Writing lint: average 99/100, minimum 97/100.
- Compared all three bodies and non-cover frontmatter to Git: unchanged.
- Viewed all three full-size featured images and 350 px thumbnails. Checked all three production PNGs byte-match the renderer and initial HTML contains their unique versioned absolute image URLs, dimensions, image alt and matching Twitter cards.

| Scene | 1200 px WebP | 640 px WebP | Social PNG |
|---|---:|---:|---:|
| Writing | 31,838 B | 15,002 B | 65,689 B |
| Schema | 34,512 B | 16,396 B | 58,003 B |
| Attendance | 30,940 B | 15,034 B | 65,904 B |

Only the six requested featured WebP binaries change. Other covers keep their existing artwork; their manifest cache hashes refresh because the shared renderer changes. Actual social platform cache refresh is a post-deployment task, not something proven by the local build.
