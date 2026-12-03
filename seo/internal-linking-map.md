# AttendanceSystem.lk — keyword & internal linking map

Not published (outside `public/`). Use this when you write new content, so every page keeps linking to the right target with the right anchor text.

## 1. Money pages and their anchor keywords

Link to these pages from articles and guides with the anchors in the third column. Vary the anchors naturally and avoid using the exact same anchor twice in one article.

| Priority | Target page | Anchor text to use |
|---|---|---|
| ★★★ | `/fingerprint-machine-sri-lanka/` | fingerprint machine · fingerprint machine Sri Lanka · fingerprint machines |
| ★★★ | `/fingerprint-machine-sri-lanka/#price-list` | fingerprint machine price in Sri Lanka · fingerprint machine price list |
| ★★★ | `/payroll-system-sri-lanka/` | payroll system · payroll system in Sri Lanka · HR payroll system |
| ★★★ | `/hr-system-sri-lanka/` | HR system · HR systems in Sri Lanka · HR management system |
| ★★ | `/attendance-management-system/` | attendance management system · attendance system |
| ★★ | `/biometric-attendance-system-sri-lanka/` | biometric attendance system · fingerprint based attendance system |
| ★★ | `/face-recognition-attendance-system-sri-lanka/` | face recognition attendance system |
| ★ | `/pricing/` | pricing · pricing page |
| ★ | `/industries/#manufacturing` (etc.) | attendance system for garment factories · construction attendance |
| ★ | `/guides/epf-etf-calculation-sri-lanka/` | EPF and ETF calculation guide |
| ★ | `/guides/apit-tax-calculation-sri-lanka/` | APIT tax calculation guide |
| ★ | `/guides/gratuity-calculation-sri-lanka/` | gratuity calculation guide |
| ★ | `/guides/leave-entitlements-sri-lanka/` | leave entitlements |
| — | `/contact/` | book a free demo · request a free demo |

## 2. Blog articles (supporting content)

| # | Article | Main search intent | Links to (money pages) |
|---|---|---|---|
| 1 | `/blog/how-to-choose-fingerprint-machine-sri-lanka/` | best / how to choose fingerprint machine | fingerprint, price list, biometric, face, attendance, payroll, pricing |
| 2 | `/blog/fingerprint-vs-face-recognition-attendance/` | fingerprint vs face attendance | biometric, face, fingerprint, price list, attendance |
| 3 | `/blog/manual-attendance-register-vs-biometric-attendance/` | manual register vs biometric | biometric, attendance, fingerprint, payroll, pricing, EPF guide, gratuity guide |
| 4 | `/blog/monthly-payroll-checklist-sri-lanka/` | how to run payroll in Sri Lanka | payroll, HR, attendance, EPF, APIT, gratuity and leave guides, pricing |
| 5 | `/blog/payroll-software-vs-excel/` | payroll software vs Excel | payroll, HR, APIT and EPF guides, pricing |
| 6 | `/blog/what-is-an-hr-system/` | what is an HR system / HRIS | HR, payroll, attendance, fingerprint, pricing, leave and gratuity guides |
| 7 | `/blog/reduce-late-coming-and-absenteeism/` | reduce late coming / absenteeism | attendance, biometric, payroll, HR, leave guide, fingerprint |
| 8 | `/blog/shift-roster-management-garment-factories/` | garment factory shifts / attendance | industries, face, biometric, payroll, attendance, EPF, leave and gratuity guides |
| 9 | `/blog/gps-mobile-attendance-field-staff/` | GPS / mobile attendance app | attendance, face, fingerprint, biometric, payroll, industries, leave guide |
| 10 | `/blog/cloud-vs-on-premise-hr-payroll-software/` | cloud vs on-premise payroll | payroll, HR, biometric, face, APIT and gratuity guides, pricing |
| 11 | `/blog/how-fingerprint-attendance-system-works/` | fingerprint based attendance system / how it works | biometric, fingerprint, price list, attendance, payroll, face |
| 12 | `/blog/fingerprint-attendance-system-cost-sri-lanka/` | fingerprint machine price / system cost | price list, fingerprint, attendance, payroll, pricing |
| 13 | `/blog/payroll-system-features-sri-lanka/` | payroll system in Sri Lanka / features | payroll, HR, attendance, fingerprint, EPF, APIT, gratuity and leave guides, pricing |
| 14 | `/blog/overtime-calculation-sri-lanka/` | overtime calculation Sri Lanka | payroll, attendance, fingerprint, EPF, APIT and leave guides |
| 15 | `/blog/hr-systems-sri-lanka-questions-to-ask/` | HR systems in Sri Lanka / how to compare | HR, payroll, attendance, price list, industries, all guides, pricing |
| 16 | `/blog/biometric-attendance-data-privacy-sri-lanka/` | biometric data privacy / PDPA | biometric, fingerprint, face, attendance, gratuity guide |
| 17 | `/blog/salary-calculation-sri-lanka/` | salary calculation / salary calculator Sri Lanka | payroll, attendance, fingerprint, EPF, APIT, leave and gratuity guides |
| 18 | `/blog/payslip-format-sri-lanka/` | payslip format / template Sri Lanka | payroll, attendance, HR, gratuity guide |
| 19 | `/blog/employee-attendance-sheet-excel/` | employee attendance sheet Excel / format | attendance, fingerprint, payroll, leave guide |
| 20 | `/blog/leave-policy-template-sri-lanka/` | leave policy Sri Lanka | HR, attendance, payroll, leave guide |
| 21 | `/blog/door-access-control-system-sri-lanka/` | door access control system (price) | biometric, attendance, payroll, price list, face, pricing |
| 22 | `/blog/payroll-for-small-business-sri-lanka/` | payroll for small business / payroll processing companies | payroll, HR, fingerprint, attendance, pricing |

Every article also links to 2–3 other articles in the text, and gets 3 "Related articles" cards automatically (chosen by shared `tags`).

## 3. Site-wide link structure

```
Home ──► money pages (cards, quick tiles) ──► "Latest articles" (3 featured posts)
Money pages ──► "Related reading" (3 posts each, set in each page's META "reading")
Guides ──► "Related reading" posts ──► money pages
Blog hub /blog/ ──► all posts + money pages
Every post ──► money pages (keyword anchors) + guides + 2–3 posts + 3 related cards + demo
Header: Solutions / Resources (Blog, Guides) · Footer: Solutions, Resources (Blog, Guides)
Breadcrumbs: Home › Blog › Article (with BreadcrumbList schema)
```

## 4. Adding images later

When your images are ready, save them in `public/assets/img/blog/` as `.webp`, roughly 1200×675 px. Then add these lines inside the article's `"blog": { ... }` block in `src/pages/blog-*.html`:

```json
"image": "assets/img/blog/monthly-payroll-checklist.webp",
"image_alt": "HR officer running monthly payroll with EPF, ETF and APIT in Sri Lanka",
"image_w": 1200, "image_h": 675,
```

Run `python build.py`. The image then:
- appears at the top of the article
- becomes the social share (OG) image
- becomes the image in the article's structured data for Google

Suggested image file names, which also help image SEO:

| Article | File name |
|---|---|
| 1 | `how-to-choose-fingerprint-machine-sri-lanka.webp` |
| 2 | `fingerprint-vs-face-recognition-attendance.webp` |
| 3 | `manual-attendance-register-vs-biometric.webp` |
| 4 | `monthly-payroll-checklist-sri-lanka.webp` |
| 5 | `payroll-software-vs-excel.webp` |
| 6 | `what-is-an-hr-system-hris.webp` |
| 7 | `reduce-late-coming-absenteeism.webp` |
| 8 | `garment-factory-shift-attendance.webp` |
| 9 | `gps-mobile-attendance-app.webp` |
| 10 | `cloud-vs-on-premise-payroll-software.webp` |

## 5. Writing the next article

1. Copy any `src/pages/blog-*.html` file and change `path`, `crumbs`, `title`, `description`, `h1` and the `blog` block.
2. Give every `<h2>` an `id`. The table of contents is built from these automatically.
3. Link to 2–4 money pages using anchors from section 1, plus at least one guide and two other articles.
4. Add the new post to the `reading` list of the money page it supports.
5. Run `python build.py`. The sitemap, blog hub, related-article cards and structured data all update automatically.

## Images still needed (posts 11–22)

Posts without an image show an icon placeholder on cards until you add an image. Save a 1672×941 WebP in `public/assets/img/` and add these lines inside the post's `"blog"` meta:

```
"image": "assets/img/<file>.webp", "image_alt": "<describe the photo>", "image_w": 1672, "image_h": 941
```
and `"ogimage": "assets/img/<file>.webp"` at the top level. Suggested files: `blog-how-fingerprint-attendance-works.webp`, `blog-payroll-software-features.webp`, `blog-fingerprint-system-cost.webp`, `blog-overtime-calculation.webp`, `blog-hr-system-questions.webp`, `blog-biometric-data-privacy.webp`, `blog-salary-calculation.webp`, `blog-payslip-format.webp`, `blog-attendance-sheet-excel.webp`, `blog-leave-policy.webp`, `blog-access-control.webp`, `blog-small-business-payroll.webp`.
