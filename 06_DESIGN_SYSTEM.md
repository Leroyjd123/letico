# lectio — design system

**Version:** 1.0  
**North Star:** "The Tactile Pause"  
**Last Updated:** 2026-03-28

---

## 1. philosophy

Most digital tools are built for speed, urgency, and dopamine loops. Lectio is designed for the opposite: the deliberate slow-down of a physical bullet journal. The UI should feel like a well-curated gallery — balanced but never perfectly symmetrical. **Intentional asymmetry** is a feature, not a bug.

Every design decision asks: does this create calm, or does it create anxiety? If it creates anxiety, do not ship it.

---

## 2. colour palette

All colours are defined as CSS custom properties via `buildCssTokenString()` in `packages/types/src/tokens.ts`. **No hardcoded hex values in component files.**

### 2.1 surface hierarchy

Warm paper, one committed green. Surfaces are tonal steps of the page; the day's reading panel is the one solid colour surface on each screen.

| level | token | hex | usage |
|---|---|---|---|
| Base canvas | `--color-bg-page` | `#f6f3ec` | Page background, body, bottom nav |
| Section | `--color-bg-surface` | `#ece7dc` | Notices, hover fills, skeletons |
| Interactive card | `--color-bg-elevated` | `#fffdf8` | Verse picker, today's row in the plan, inputs, unread tiles |
| Day panel | `--color-hero-bg` / `--color-hero-fg` | `#1f4d36` / `#f6f3ec` | The reading screen's day and the journey summary |

No glass, no blur, no grain: the nav is the page colour with a 1px top rule.

### 2.2 primary palette

| role | token | hex | usage |
|---|---|---|---|
| Primary | `--color-primary` | `#1f4d36` | Read tiles, buttons, links, active nav, chart bars |
| Primary container | `--color-primary-container` | `#2c6447` | Primary button hover |
| Primary fixed | `--color-primary-fixed` | `#d6e7d8` | Active nav pill, selected verses, selected theme, text selection |
| On primary | `--color-on-primary` | `#f6f3ec` | Text on primary backgrounds |
| Track | `--color-track` | `rgba(22,26,22,0.12)` | Progress bar track on the page; `--color-hero-track` on the day panel |

### 2.3 text colours

| role | token | hex | usage |
|---|---|---|---|
| Primary text | `--color-text-primary` | `#161a16` | Body text, headings |
| Secondary text | `--color-text-secondary` | `#3b423b` | Descriptions, captions, meta |
| Muted text | `--color-text-muted` | `#5f655d` | Day numbers, inactive nav, placeholders (full opacity, 5.4:1) |

**rule: never use pure black (`#000000`).** Every text colour meets 4.5:1 on the page in every theme.

### 2.4 tertiary (warm accent)

| role | token | hex | usage |
|---|---|---|---|
| Tertiary | `--color-tertiary` | `#8a5212` | "not read yet" on earlier plan days (5.7:1 — safe for small text) |
| Tertiary fixed | `--color-tertiary-fixed` | `#f3e2c4` | The "waiting to sync" notice |

### 2.5 state colours

| state | background | text/icon |
|---|---|---|
| Read chapter tile | primary | on-primary |
| Partial chapter tile | elevated, primary border, `--chapter-partial-fill` from the bottom by share read | text-primary |
| Unread chapter tile | elevated + `--chapter-unread-border` | text-secondary |
| Success (day complete) | The day panel's button becomes a check + "day N complete" + 100% bar | hero-fg |
| Error / destructive | `--color-error` `#a3242f` | "clear reading" and its confirmation only |

### 2.6 the no-line rule

**1px solid borders are strictly prohibited for sectioning content.**

Structural boundaries must be defined through:
1. Background colour shifts (`surface-container-low` on `surface`)
2. Tonal transitions (`surface-container-highest` for callouts)
3. Spatial separation (use `space-8` or `space-10` tokens)

The only permitted border usage:
- `0.5px solid rgba(195,200,192,0.2)` — the "ghost border" fallback in high-density areas
- `2px solid` — accent border for the selected plan option only

---

## 3. typography

### 3.1 font families

| role | font | token |
|---|---|---|
| Headlines, labels, UI chrome | Manrope | `var(--font-headline)` |
| Body text, verse text | Inter | `var(--font-body)` |

Both fonts loaded from Google Fonts via `next/font/google` in root layout. Variable font axis: `wght 200..800`.

### 3.2 the lowercase philosophy

**All headline, title, and label text is rendered in lowercase.** This removes the "authority" of the UI and makes the app feel like a personal, private space.

- CSS: `text-transform: lowercase` applied via the `<Text>` component
- Exceptions: proper nouns within Bible verse text (verse text is never transformed)
- The `<Text>` component accepts a `lowercase={false}` prop for the rare exception

### 3.3 type scale

| variant | font | size | weight | line-height | usage |
|---|---|---|---|---|---|
| display | Manrope | 2rem (32px) | 600 | 1.25 | Page titles ("lectio") |
| heading | Manrope | 1.5rem (24px) | 600 | 1.25 | Screen headings |
| subheading | Manrope | 1.25rem (20px) | 500 | 1.25 | Chapter labels, card headings |
| body | Inter | 1rem (16px) | 400 | 1.5 | Default prose |
| verse | Inter | 1.125rem (18px) | 400 | 1.75 | Reading comfort, external link label |
| label | Manrope | 0.875rem (14px) | 500 | 1.25 | UI labels, meta, buttons |
| caption | Inter | 0.75rem (12px) | 400 | 1.5 | Timestamps, fine print |

**rule: weight carries hierarchy, not size alone.** Screen titles, the passage and section headings are 700; buttons and labels 600; body 400. Never 800 or 900. Numbers that are data (figures, verse buttons, plan days) use tabular figures.

### 3.4 hierarchy tip

One clear title per screen (the PageHeader h1, or the passage on the reading screen), then h2 section headings at 1.125rem / 700, then readable body text. Lead with the sentence that matters ("currently 11 days behind your reading intention"), then the figures that back it. Never tiny spaced capitals as labels.

---

## 4. spacing

Base unit: 4px. All spacing must use tokens.

| token | rem | px |
|---|---|---|
| `--space-1` | 0.25rem | 4px |
| `--space-2` | 0.5rem | 8px |
| `--space-3` | 0.75rem | 12px |
| `--space-4` | 1rem | 16px |
| `--space-5` | 1.25rem | 20px |
| `--space-6` | 1.5rem | 24px |
| `--space-8` | 2rem | 32px |
| `--space-10` | 2.5rem | 40px |
| `--space-12` | 3rem | 48px |
| `--space-16` | 4rem | 64px |

**minimum horizontal screen margin:** `--space-6` (24px). Never less.

---

## 5. border radius

| token | value | usage |
|---|---|---|
| `--radius-sm` | 4px | Tags, small chips, verse dots |
| `--radius-md` | 8px | Inputs, small cards, chapter tiles |
| `--radius-lg` | 12px | Main cards, today card, modals |
| `--radius-xl` | 16px | Today card outer container |
| `--radius-full` | 9999px | Buttons (pill), the jw.org link, nav pills |

---

## 6. elevation & shadows

Depth is conveyed through **tonal layering**, not shadows.

- **For content:** a `bg-elevated` card on the page background creates the lift (today's row in the plan)
- **For floating elements only** (the verse picker, today's row in the plan): `--shadow-floating` / `--shadow-card` — soft, low-opacity shadows, never a hard drop shadow
- Shadows must use `#1b1c1a` (on-surface) at **4–8% opacity** with ≥ 24px blur. Never a hard shadow.

---

## 7. components

### 7.1 text

The only way to render text in Lectio. Enforces font, size, weight, and token-based colour.

```tsx
<Text variant="display">lectio</Text>
<Text variant="label" color="secondary">day 42</Text>
<Text variant="verse" lowercase={false}>In the beginning...</Text>
```

Props: `variant`, `color`, `as`, `lowercase`, `className`, `style`.

### 7.2 button

The one button vocabulary. Every action in the app is a `Button` (or a link styled as one), so actions never look like disabled grey text.

```tsx
<Button variant="primary">mark 5 verses read</Button>   // solid green pill — the main action
<Button variant="inverse">mark day 58 complete</Button> // solid pill on the green day panel
<Button variant="ghost">keep my reading</Button>        // outlined pill — the second action
<Button variant="text">download</Button>                // no fill — row actions, "not now"
```

Solid colours only — no gradients. Weight 600, lowercase.

### 7.3 chapter tile

States: `read`, `partial`, `unread`. Every day is open — nothing is locked.

- `read`: filled primary, on-primary number, small check bottom-right
- `partial`: elevated background, primary border, filled from the bottom by the share of verses read (kept between 15% and 85% so it never looks done or untouched); announced as "deuteronomy 34, 9 of 18 verses read"
- `unread`: elevated background, faint primary border, secondary number

Tiles are grouped under each book's name (h3) and flow side by side, so a day that crosses books stays on one row.

Interaction:
- Tap: mark the chapter read; tap a read chapter to undo
- Hold (600ms) or Alt+Enter: open the verse picker on that chapter
- "choose verses" beside the chapters heading opens the picker where reading stopped
- CSS: `user-select: none; touch-action: manipulation`

### 7.4 verse picker

A sheet from the bottom on phones, a centred dialog from 640px.

- Header: the chapter (h2), previous / next chapter of the day, close
- One line of instruction that follows the selection: "tap the first verse you read, then the last" → "verse 10 · now tap the last verse you read" → "verses 10–14 · tap a verse to start again"
- Every verse is a button (44px): read verses filled, selected verses in primary-fixed with the two ends outlined
- Actions: "whole chapter" (ghost) and "mark N verses read" (primary; counts only verses not read yet)
- Keyboard: the verses are one tab stop; arrows, Home and End move between them

### 7.5 today card (the day panel)

- Background: `--color-hero-bg`, text `--color-hero-fg`, radius-xl
- Meta line "day 58 of 365 · today" with previous / next day arrows
- The passage is the screen's h1 (2rem, weight 700)
- Progress bar on `--color-hero-track` with the percentage beside it
- "mark day N complete" (inverse button), then "day N complete" with a check
- One jw.org link (outlined pill) that opens where reading stopped: "deuteronomy 34:10 on jw.org"

### 7.6 journey summary

- The same green panel as the day, so "where am I" looks the same on both screens
- Leads with a sentence as the first h2: "currently 11 days behind your reading intention" (or plan progress when there's no start date)
- Three figures under a hairline, value first: "15% / of your plan", "5 / days in a row", "4,741 / verses read". Figures are text, never headings
- Below: "last 7 days" (h2), a plain total ("397 verses on 5 of the last 7 days") and one-hue bars on a baseline; the best day is labelled, any day can be tapped for its count

### 7.7 navigation bar

Fixed to the bottom. Four items: read, plan, journey, settings — drawn SVG icons in one stroke weight.

- Background: the page colour, 1px top rule; held to the 36rem content column on wide screens
- Active item: primary icon in a primary-fixed pill, label weight 700
- Inactive item: muted icon and label

### 7.8 page header

Every screen starts with `PageHeader`: the h1 (1.75rem, weight 700), an optional subtitle, an optional action on the right ("today" on the plan). It sits in the shared `.page` column (36rem, 20px gutter / 24px from 640px).

---

## 8. layout principles

### 8.1 chapter grid

The grid shows exactly the day's chapters, grouped under each book's name and flowing side by side (fixed 4.5rem tiles, wrapping). A day that crosses books ("deuteronomy 33 – joshua 1") stays on one row; a long day wraps onto more rows. No filler cards.

### 8.2 lists

Settings and the plan are lists of rows: a label (with an optional description under it) on the left, the value or action on the right, a 1px outline rule between rows, 3.5rem minimum height. The plan groups its days under week headings ("week 8 · 5 of 7 read · days 50–56").

### 8.3 page column

Every screen uses the `.page` column: `max-width: 36rem`, centred, gutter 1.25rem (1.5rem from 640px). The bottom nav holds to the same column.

---

## 9. animation

| property | value | usage |
|---|---|---|
| `--duration-fast` | 100ms | Tap feedback |
| `--duration-base` | 200ms | State transitions (tile read) |
| `--duration-slow` | 300ms | Modal enter/exit |
| `--easing-standard` | `cubic-bezier(0.4,0,0.2,1)` | All transitions |

**rules:**
- No bouncing, elastic, or spring animations — they feel playful, not calm
- No pulsing or looping animations — this is not a game
- Scale on active/tap: `transform: scale(0.94)` — feels tactile, not bouncy
- Modal: slides up from bottom (`translateY(100%)` → `translateY(0)`)

---

## 10. do's and don'ts

### do
- Use lowercase for all UI text (headlines, labels, buttons, nav)
- Use Manrope for all UI chrome (labels, buttons, headings)
- Use Inter for all reading text (verse labels, body)
- Define depth through background colour shifts; use a 1px outline rule only between list rows
- Give each screen one committed colour moment (the green day panel), and keep the rest quiet
- Lead with the sentence, then the numbers; numbers are text, never headings
- Keep the page gutter at 20px (24px from 640px)

### don't
- Never hardcode a hex value in a component file
- Never use weight 800 or 900, gradients, glass / blur, or text-glyph icons (✕ › ✓) — icons are drawn SVG
- Never use pure black (`#000000`) — use `#161a16`
- Never add badges, pulsing effects, fire emojis, or streak celebrations
- Never use "you're behind" on its own or "you missed" anywhere — an earlier unread day is "not read yet"
- Never render Bible verse text inline in Lectio — all reading happens in jw.org

---

## 11. accessibility

- All interactive elements: `aria-label` describing the action
- Focus ring: `outline: 2px solid var(--color-primary); outline-offset: 2px` (focus-visible only)
- Colour contrast: all text/background combinations must meet WCAG 2.1 AA (4.5:1 for body, 3:1 for large text)
- Touch targets: minimum 44×44px for all tappable elements
- Long-press: must also be triggerable via keyboard (Alt+Enter or context menu key)
- Screen readers: chapter tile state must be announced ("genesis 12, read" / "genesis 14, partially read")

---

## 12. theming

Four choices in settings: **match device** (the default), light, dark, sepia. "match device" follows the system's light / dark setting and keeps following it while the app is open; a saved choice is kept in localStorage. An inline script in `app/layout.tsx` applies the theme before first paint.

| theme | bg-page | bg-surface | primary |
|---|---|---|---|
| light | `#f6f3ec` | `#ece7dc` | `#1f4d36` |
| dark | `#121512` | `#1c211d` | `#9fd0ac` |
| sepia | `#f3ecdf` | `#e8dfcd` | `#4d5a24` |

Dark and sepia re-define the custom properties on `html[data-theme="dark"]` / `html[data-theme="sepia"]`. Each theme sets `color-scheme` so the browser's own controls (date picker, scrollbars) match. Components use tokens only — they never need to know which theme is active.

---

## 13. version history

| version | date | notes |
|---|---|---|
| 1.0 | 2026-03-28 | Initial draft, based on stitch_letico reference designs |
| 2.0 | 2026-12-03 | Bolder identity after the design critique: warm paper and one committed green, solid buttons, green day panel; verse picker with tap-first / tap-last verses; journey summary; plan grouped by week; "match device" theme |
