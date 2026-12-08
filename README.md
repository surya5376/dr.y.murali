# UrLungDoctor: urlungdoctor.in

Website for **Dr. Y. Murali, Pulmonologist**, Srikara Hospital, Mythri Nagar, Madeenaguda, Hyderabad.

Astro 7 (static output) · Tailwind CSS 4 · TypeScript · deployed on Vercel. Every page is static HTML; the only server code is the
booking form endpoint (`/api/book`).

---

## 1. Local setup

Requirements: **Node.js 22.23.4+** (Astro refuses to start on older versions) and npm.
Requirements: **Node.js 22.12+** and npm..

```bash
npm install
npm run dev        # http://localhost:4321 (shows drafts and "pending" markers)
npm run build      # production build into dist/ and .vercel/output/
npm run preview    # serve the production build locally, with vercel.json redirects and headers
npm run todos      # list every placeholder and draft still waiting on the doctor
npm run check      # TypeScript and Astro diagnostics
npm test           # unit tests (booking API, structured data, helpers)
npm run verify     # checks the production build: placeholders, titles, links, sitemap, CSP
npm run audit:prod # known vulnerabilities in production dependencies
```

> The project folder currently sits inside OneDrive. OneDrive tries to sync `node_modules` (tens of thousands of files), which slows
> installs and can lock files. Moving the folder outside OneDrive (e.g. `C:\dev\urlungdoctor`) is recommended. Git is the backup.

### Draft and review mode

| Where                         | Draft medical pages | "Pending" chips | Indexed by Google |
| ----------------------------- | ------------------- | --------------- | ----------------- |
| `npm run dev`                 | shown, with banner  | shown           | n/a               |
| Vercel **preview** deploys    | shown, with banner  | shown           | no (`noindex`)    |
| Vercel **production**         | hidden              | hidden          | yes               |

Force review mode on any build with `SHOW_DRAFTS=true`. `npm run verify` is for production builds and fails on review builds.

GitHub Actions (`.github/workflows/ci.yml`) runs check, test, build and verify on every pull request. Dependabot opens weekly update PRs.

### While nothing is approved

- **Blog:** with no approved article, `/blog` is `noindex` and left out of the menu, footer and sitemap.
- **Conditions:** unapproved conditions appear as plain cards without links. `/conditions` is `noindex` and the menu points to the homepage
  section until the first one is approved.

Both switch on automatically at the next build after a page is approved.

---

## 2. Editing content

**All clinic facts live in [`src/data/site.ts`](src/data/site.ts).** Components never hardcode facts.

- A value of `'TODO_…'`, `null` or `[]` means *not provided yet*. It is **hidden on the live site** and shown as a dashed orange chip in dev
  and preview, so nothing invented is ever published.
- Blocks marked `draft: true` (hero, philosophy, visit steps, pillars, FAQ) are proposed wording. Once the doctor approves, change to
  `draft: false`.
- Diagnostics with `confirmed: false` are hidden in production. Set `confirmed: true` once the service is confirmed as offered.

| What                    | Where                                                    |
| ----------------------- | -------------------------------------------------------- |
| Phone, WhatsApp, email  | `site.clinic.phone`, `.whatsapp`, `.email`               |
| Hours                   | `site.clinic.hours`, e.g. `[{ days: 'Mon–Sat', open: '10:00', close: '14:00' }]` |
| Qualifications          | `site.doctor.qualifications`                             |
| Registration number     | `site.doctor.registration`                               |
| Profile text            | `site.doctor.bio`                                        |
| Hero headline           | `site.hero`                                              |
| FAQ                     | `site.faq.items` (also feeds FAQPage schema)             |
| Map pin coordinates     | `site.clinic.geo` (used in LocalBusiness schema)         |
| Notice and its last day | `site.announcement`, `site.announcementUntil` (`'YYYY-MM-DD'`; later builds hide it and print a warning) |
| Default description     | `site.seo.defaultDescription` (120–165 characters)       |
| Areas served            | `site.serviceAreas` (structured data)                    |
| Search Console tag      | `site.verification.google` (not needed with DNS verification) |
| Social profiles         | `site.social`                                            |
| Analytics               | `site.analytics.plausibleDomain` **or** `site.analytics.ga4Id`, plus the CSP change below |

### Analytics and the Content Security Policy

`vercel.json` sends a strict Content Security Policy, so analytics stays blocked until its hosts are added there:

- **Plausible:** add `https://plausible.io` to `script-src`, and add `connect-src 'self' https://plausible.io`.
- **GA4:** add `https://www.googletagmanager.com` to `script-src` and `img-src`, and add
  `connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com`. GA4 also uses an
  inline script: run `npm run build && npm run verify`, which prints the `sha256` to add to `script-src`.

Any change to the inline script in `Base.astro` needs a new hash too; `npm run verify` reports it.

### Condition pages and blog articles

Markdown files in `src/content/conditions/` and `src/content/blog/`. Each has `status: draft` in its frontmatter.

**To publish after the doctor reviews a page:**

```yaml
status: approved
reviewedBy: Dr. Y. Murali
reviewedOn: 2026-12-01
```

To add a blog post, copy an existing file in `src/content/blog/`, change the frontmatter, and write in Markdown. The `description` must be
120–165 characters and a condition's `metaTitle` at most 60 (the build will tell you if not).

---

## 3. Replacing placeholder photos

Placeholder images live in `src/assets/photos/`. Replace each file **with the same filename** (JPG or PNG):

| File                 | Use                      | Minimum size |
| -------------------- | ------------------------ | ------------ |
| `doctor-portrait.jpg`| Hero and About portrait  | 960 × 1200 (4:5) |
| `doctor-at-desk.jpg` | Homepage About section   | 960 × 1200 (4:5) |
| `clinic-1.jpg` … `clinic-5.jpg` | Gallery       | 1200 × 900 (4:3) |

Then set `pending: false` for that photo in `site.ts`, and for gallery photos write a real `alt` description. AVIF/WebP versions and
responsive sizes are generated automatically at build time. The homepage gallery shows only real photos (`pending: false` **and** a real
`alt`), and is hidden until there is at least one.

Run `node scripts/make-placeholders.mjs` to recreate any missing placeholder (it never overwrites real photos).

---

## 4. Connecting the booking form email

The form posts to `/api/book`, which emails the clinic through [Resend](https://resend.com) (free tier: 3,000 emails/month).

1. Create a Resend account and **add the domain `urlungdoctor.in`**. Add the DNS records Resend shows (SPF, DKIM) at your domain registrar,
   and wait for verification.
2. Create an API key.
3. In **Vercel → Project → Settings → Environment Variables** add (for Production and Preview):
   - `RESEND_API_KEY`: the key
   - `BOOKING_EMAIL_TO`: the clinic inbox (comma-separate several addresses)
   - `BOOKING_EMAIL_FROM`: e.g. `UrLungDoctor <bookings@urlungdoctor.in>`
4. Redeploy, then submit a test booking.

Until these are set, the form shows a friendly message asking people to call or WhatsApp.

**Protections in `/api/book`:** same-origin requests only, 10 KB limit, every field checked against the lists in `src/lib/booking.ts` (shared
with the form), required consent, a honeypot field, a minimum fill time, and 5 requests per 10 minutes per IP address. Logs contain status
codes only, never patient details.

The built-in rate limit is kept in memory per server instance, so also add one in **Vercel → Project → Firewall → Rate limiting**: path
equals `/api/book`, method `POST`, 5 requests per 10 minutes per IP (or the longest window your plan offers), action *Deny*. Many mobile
users in India share an IP address, so raise the limit if real patients are blocked.

---

## 5. Deploying and pointing urlungdoctor.in to Vercel

1. Push this repository to GitHub (private).
2. In Vercel: **Add New → Project → Import** the repo. The framework is detected as Astro, so no settings need changing.
3. **Settings → Domains:** add `urlungdoctor.in` and `www.urlungdoctor.in`. Set **`urlungdoctor.in` as primary**; `www` redirects to it
   (also enforced in `vercel.json`).
4. At your domain registrar's DNS settings:

   | Type  | Name  | Value                  |
   | ----- | ----- | ---------------------- |
   | A     | `@`   | `76.76.21.21`          |
   | CNAME | `www` | `cname.vercel-dns.com` |

   (Vercel's Domains screen shows the exact values to use; follow it if they differ.)
5. Wait for DNS to propagate (minutes to a few hours). Vercel issues the HTTPS certificate automatically.

Every push to `main` deploys to production; every other branch or pull request gets its own preview URL with drafts visible.

---

## 6. Launch checklist

**Content (from the doctor)**
- [ ] `npm run todos` shows no launch gaps or placeholders that matter (email, hours, registration number, qualifications, coordinates)
- [ ] Real portrait and clinic photos added
- [ ] Hero, philosophy, visit steps, pillars and FAQ copy approved (`draft: false`)
- [ ] Each condition page and blog article reviewed and set to `status: approved`
- [ ] Privacy notice reviewed by a legal adviser; disclaimer reviewed
- [ ] Copy checked against the National Medical Commission's professional conduct guidance (no superlatives, claims or testimonials)

**Technical**
- [ ] Production deploy live on https://urlungdoctor.in, and `www` redirects to the apex domain
- [ ] `npm run check`, `npm test`, `npm run build` and `npm run verify` pass
- [ ] Booking form tested end to end: email arrives, consent required, honeypot works
- [ ] Vercel Firewall rate limit added for `/api/book`
- [ ] `/404`, `/privacy` and `/disclaimer` load
- [ ] `/robots.txt`, `/sitemap.xml`, `/llms.txt` and `/manifest.json` load
- [ ] Analytics configured (including the CSP hosts), and events visible: `booking_click`, `call_click`, `whatsapp_click`, `form_submit`, `map_directions_click`

**Search and sharing**
- [ ] Google Search Console: verify the domain property (DNS TXT record), then submit `https://urlungdoctor.in/sitemap-index.xml`
- [ ] Google Business Profile: name, address and phone **exactly** match `site.ts` (NAP consistency); website set to https://urlungdoctor.in;
      add its URL to `site.social.googleBusinessProfile`
- [ ] Rich Results Test (search.google.com/test/rich-results) passes for the homepage
- [ ] OG preview checked by pasting the URL into WhatsApp and the LinkedIn Post Inspector (linkedin.com/post-inspector)
- [ ] Remove `site.announcement` once consultations have started, or set `site.announcementUntil`

---

## Project structure

```
src/
  data/site.ts            ← all clinic facts and short copy
  data/nav.ts             ← navigation
  content/conditions/*.md ← six condition pages
  content/blog/*.md       ← articles
  assets/photos/          ← photos (replace placeholders here)
  styles/tokens.css       ← design tokens (colours, type scale, motion)
  styles/global.css       ← fonts, base styles, motion system
  components/             ← sections and UI pieces
  layouts/                ← Base and Legal layouts
  lib/                    ← schema (JSON-LD), SEO, content helpers, booking rules
  pages/                  ← routes, /api/book, /og/*.png, robots.txt, llms.txt, manifest.json
  scripts/enhance.ts      ← small progressive enhancements (reveals, lazy map, analytics events)
scripts/                  ← todos report, build verification, local preview, icon generators, screenshots
tests/                    ← unit tests
vercel.json               ← redirects (www → apex), sitemap rewrite, security and cache headers
```

## Design and motion notes

- Palette and type are defined only in `src/styles/tokens.css`. Fraunces (headings) and Inter (body), self-hosted, two weights each.
- Motion respects `prefers-reduced-motion`; with reduced motion, all non-essential animation is switched off.
- JavaScript on the homepage is limited to the booking form and one small enhancement script. The FAQ uses native `<details>` and the mobile
  menu uses the native popover API, so neither needs JavaScript.
