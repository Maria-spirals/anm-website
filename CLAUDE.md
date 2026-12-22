# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

MAKE COMMITS AFTER EVERYTHING IS WORKING. MAKE THIS FILE ACTUAL AFTER CHANGES.

## Project Overview

Corporate website for **УК АНМ** (Александро-Невская Мануфактура) — a real estate management company in Saint Petersburg. Two business centers at Pr. Obukhovskoy Oborony, 70.

- **Domain:** https://ukanm.ru (main, production). a-n-m.ru is a secondary domain — should 301-redirect to ukanm.ru. A staging copy is deployed to GitHub Pages at `maria-spirals.github.io/anm-website`.
- **Languages:** Russian (default) and English (`/en/...`). RU and EN pages share one view component each (see *Views* below).
- **Purpose:** Office rental lead generation, building presentations, company info

## Commands

```bash
pnpm dev        # Dev server at localhost:4321
pnpm build      # Staging build (GitHub Pages, base /anm-website, noindex) to ./dist/
DEPLOY_TARGET=production pnpm build   # Production build for ukanm.ru (base /, indexable)
pnpm preview    # Preview production build locally
```

No linter, no test runner, no formatter configured. `pnpm build && pnpm check:media` is the only validation step.

## Tech Stack

- **Astro 5.x** — static output (`output: 'static'`), deployed to GitHub Pages via `peaceiris/actions-gh-pages`
- **React 19.x** — used only for interactive islands, not for pages
- **pnpm** — package manager (Node 24, pnpm 9 in CI)
- **TypeScript** — strict mode (`astro/tsconfigs/strict`)
- **Sharp** — image processing
- **Yandex Maps API 2.1** — loaded dynamically in `InteractiveMap.tsx`
- **`yet-another-react-lightbox`** — photo gallery lightbox

## Architecture

### Islands Pattern

Pages and layouts are Astro components (`.astro`) — zero JS shipped by default. Interactive widgets live in `src/components/islands/` as React `.tsx` files.

**Each React island has an Astro wrapper** (`*Island.astro`) that applies `client:visible` or `client:load`. To add a new island:
1. Create the React component in `src/components/islands/MyWidget.tsx`
2. Create `src/components/MyWidgetIsland.astro` that imports and renders it with a `client:*` directive
3. Use the island wrapper in pages, not the React component directly

Current islands: `InteractiveMap`, `OfficeFilter` , `TerritoryMap`.

### Views (v2 redesign)

Every page in `src/pages/` (RU) and `src/pages/en/` (EN) is a thin wrapper around a shared view in `src/components/views/` that takes `locale` and holds both languages' copy:
`HomeView`, `ArendaView`, `BuildingsView`, `BuildingView` (slug × locale), `TerritoryView`, `AboutView`, `CompanyView`, `ContactsView`.
Home sections live in `src/components/home/` (`HomeHero`, `BuildingShowcase`, `AmenitiesIndex`, `CompanyTeaser`); reusable sections in `src/components/sections/` (`ManagementServices`, `TrustSection`). Inner pages start with `PageHeader.astro`.
Building sub-pages (`offices`, `infrastructure`, `how-to-get`) and `legal` are still per-locale files.

### Media: public/ holds only what the site shows

Everything in `public/` is deployed, and this GitHub repo is public. So:

1. Every file in `public/` must be used by a page. `pnpm build && pnpm check:media` fails on unused, missing, oversized or badly named files; run it before every commit that touches media.
2. Web-ready formats only: WebP for images, MP4 (H.264) for video, SVG for icons. The one exception is `public/images/og/*.jpg`, the link-preview images, because some messengers do not show WebP.
3. Plain kebab-case names. No spaces, Cyrillic, dates or `(1)`.
4. Raw photos, video masters, presentations and drafts go in `originals/`, never in `public/`.

| Folder | What |
|--------|------|
| `public/images/photos/` | Site photos: `name.webp` (up to 2000px) + `name-sm.webp` (up to 1000px), sizes in `src/data/media.json` |
| `public/images/offices/<office>/` | Photos and plans used by `public/data/offices.json` |
| `public/images/drawings/`, `map/`, `tenants/`, `og/` | Plans, territory map, tenant logos, link previews |
| `public/video/` | Hero video and poster |

- Add or replace a photo: `pnpm add-photo <name> <source file>` (add `--og` when it is also a building page hero, which doubles as the link preview). It does not change colours.
- Use `<Img name="fidel-lounge" … />` or `<Img src="/images/photos/fidel-lounge.webp" … />`; both emit srcset and dimensions.
- Home showcase copy and photo selection: `src/data/showcase.ts`.
- Office photo file names containing `plan` are treated as floor plans by `OfficeFilter`.

### originals/ - gitignored, local only

Not backed up by git, so keep a separate copy.

- `originals/public/` - the whole old `public/` folder: raw photos, the 8K video master, the previous JPG set.
- `originals/unused-code/` - components, data and scripts no page uses, including the old image pipeline with its tone corrections.
- `originals/exports/`, `screenshots/`, `logo/` - old page exports and logo files.

When replacing or removing something in `public/`, move the source into `originals/` instead of deleting it.

### Hero video

`public/video/anm-top-scrub.mp4` (1920px, 24 fps, keyframe every 12 frames - required for smooth scroll-scrubbing), `anm-top-mobile.mp4` (1280px loop) and `anm-top-poster.webp`, all made from the 8K master `originals/public/territory/ANM_Top.mp4`. Desktop pins the hero for 260vh and maps scroll to `currentTime`; mobile / reduced-motion / Save-Data get a loop or the poster.

### Base URL Handling

`astro.config.mjs` switches on `DEPLOY_TARGET`: production → `site: https://ukanm.ru`, `base: '/'`; otherwise staging → `base: '/anm-website'`. All internal paths must go through `withBase()` from `@utils/withBase` — it prepends the base URL and correctly handles external URLs, anchors, `mailto:`, and `tel:` links. Use it in both Astro components and React islands.

### Data Flow

- Building and office data are TypeScript modules in `src/data/` with helpers: `getBuildingBySlug()`
- **Office listings:** `public/data/offices.json` is the source for the listing. `OfficeFilterIsland` imports it at build time and passes `initialOffices` (listings are server-rendered into the HTML → indexable), then the island re-fetches the JSON on the client. `ArendaView` builds Offer JSON-LD from the same file.
- Navigation structure (including nested dropdowns) is in `src/data/navigation.ts`

### SEO / GEO

- `src/utils/seo.ts`: `PRODUCTION_ORIGIN` (https://ukanm.ru), `absoluteUrl()`, `stripBase()`, `IS_PRODUCTION`. Canonical, hreflang (ru/en/x-default), og:url/og:image and JSON-LD URLs always point to ukanm.ru — even on staging.
- Staging builds add `<meta name="robots" content="noindex, nofollow">` (never let the GitHub Pages copy compete with ukanm.ru).
- `BaseLayout` emits an `@graph`: Organization (`#organization`), RealEstateAgent (`#business`, "аренда офисов у м. Елизаровская", geo, 24/7) and WebSite. Pages add their own via `jsonLd` (object or array).
- `Breadcrumbs` → BreadcrumbList; building pages → OfficeSpace; home → ItemList of buildings; arenda → ItemList of Offer (available offices); contacts → ContactPage.
- FAQ: `src/components/sections/FaqSection.astro` renders the visible accordion AND the matching FAQPage JSON-LD (building pages, territory page). Structured data must always match visible text.
- Target query «офисы/аренда офисов у м. Елизаровская»: carried by `<title>`/meta descriptions (home, arenda, territory, buildings, how-to-get), the territory FAQ and body copy. Never use hidden text for keywords (search-engine spam).
- `public/robots.txt` (allows search + AI crawlers, sitemap on ukanm.ru) and `public/llms.txt` (company facts for AI assistants — keep in sync with real data).
- Sitemap auto-generated with ru/en hreflang alternates.

### Styling

- **No CSS framework** — custom CSS with CSS custom properties in `src/styles/variables.css`
- Component styles use Astro's scoped `<style>` blocks; global styles in `src/styles/` imported via `BaseLayout`
- BEM-like naming: `.block__element--modifier`
- Responsive breakpoints: 768px (mobile), 1024px (tablet), 1440px (desktop)
- Spacing based on 8px scale (`--space-xs` through `--space-5xl`)

### Path Aliases (tsconfig)

`@/*` → `src/*`, `@components/*`, `@layouts/*`, `@islands/*` → `src/components/islands/*`, `@data/*`, `@styles/*`, `@utils/*`

## Design System (v2 — "editorial architecture")

Thin Montserrat, square geometry, hairlines, generous white space, gold eyebrows, burgundy CTAs. Tokens in `src/styles/variables.css` (legacy token names are aliased onto the new ones).

| Token | Value | Usage |
|-------|-------|-------|
| `--color-cta` (= `--color-primary`) | `#8A1538` | Buttons, key accents (logo burgundy-red) |
| `--color-accent` | `#9C6E1E` | Gold eyebrows ("Наши объекты:") — brand gold darkened for contrast |
| `--color-ink` / `--color-text-primary` | `#141414` / `#161616` | Text |
| `--color-text-secondary` / `--color-text-muted` | `#5C5C5C` / `#767676` | Body copy / labels |
| `--color-line`, `--color-line-strong` | `#E3E0DA`, `#CFCBC4` | Hairlines |
| `--color-surface-warm` | `#F5F3EF` | Alternating sections |
| `--color-surface-dark` | `#141414` | Footer, CTA band, management-services section |

### Typography

- **Montserrat** variable (100–900), self-hosted in `public/fonts/Montserrat-*.woff2` (cyrillic, cyrillic-ext, latin, latin-ext — latin-ext carries ₽).
- Headings weight 200–300 with negative tracking; body 400. Scale: `--text-display`, `--text-h1`, `--text-h2`, `--text-h3`, `--text-lead`, `--text-body`, `--text-small`, `--text-caption`, `--text-micro`.
- Helpers: `.eyebrow`, `.text-lead`, `.spec`, `.figure__caption`, `.link-arrow`.

### Buttons & motion

- `.btn--primary` (burgundy), `.btn--outline` (ink), `.btn--dark`, `.btn--light` (on photos/dark); all rectangular with a CSS chevron. `.btn--wide`, `.btn--block`. Text link: `.link-arrow` (alias `.btn--link`).
- Border radius is 0 everywhere by design.
- Add `data-reveal` (+ optional `style="--reveal-delay: 120ms"`) for a one-time fade-up on scroll (script in `BaseLayout`, respects reduced motion).
- Header: transparent over the home hero (`BaseLayout headerOverlay`), solid on scroll, hides on scroll down.

## Buildings Data

Two buildings on the same territory:

| Building | Slug | Class | Address |
|----------|------|-------|---------|
| Бизнес-Лофт Фидель | `fidel` | B+ | Пр. Обуховской Обороны, 70 |
| Бизнес-Центр АНМ | `anm` | B | Пр. Обуховской Обороны, 70к2 |

Both near metro **Елизаровская** (9 min walk).

## Contact Information

| Type | Value |
|------|-------|
| Phone (main) | +7 (812) 313-18-04 |
| Reception | +7 (812) 703-50-09 |
| Commercial dept | +7 (812) 336-55-64 |
| Email | arenda@ukanm.ru |
| Address | СПб, Пр. Обуховской Обороны д. 70, корпус 2, лит А |

## Development Guidelines

1. **Pages** are `.astro` files — keep static unless interactivity is needed
2. **Interactive features** go in `src/components/islands/` as React TSX with a corresponding `*Island.astro` wrapper
3. **All text** — RU and EN copy live side by side in the view components (`const t = isEn ? {…} : {…}`)
   - **Every change made to the Russian version must also be applied to the English version** (and vice versa).
4. **Styles** go in scoped `<style>` blocks; only add to `src/styles/` for truly shared utilities
5. **Data changes** — office listings live only in `public/data/offices.json`
6. **Number formatting** — Russian convention: space as thousands separator
7. **Internal links** — always use `withBase()` from `@utils/withBase`
8. **SEO** — every page must have title, description, and appropriate JSON-LD

## Known Issues

- The Yandex Maps API key in `InteractiveMap.tsx` is visible to every visitor; restrict it to the site domains in the Yandex developer console
- The GitHub Actions workflow still builds the staging version; production deploy to ukanm.ru (hosting, `DEPLOY_TARGET=production`) is not set up yet
- Yandex Webmaster / Google Search Console verification codes not added yet
- No lead form yet — CTAs use phone / `mailto:` (static hosting)
