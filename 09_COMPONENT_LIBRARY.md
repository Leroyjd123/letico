# lectio — component library

**Version:** 1.0  
**Last Updated:** 2026-03-28

---

## overview

Every UI element in Lectio is built from this component library. Components are:
- Token-enforced (no hardcoded values)
- Documented in Storybook
- Accessible (WCAG 2.1 AA)
- Tested for key interaction paths

---

## primitives (ui/)

### Text

The only way to render text in Lectio.

| prop | type | default | description |
|---|---|---|---|
| `variant` | `'display' \| 'heading' \| 'subheading' \| 'body' \| 'verse' \| 'label' \| 'caption'` | `'body'` | Typography scale variant |
| `color` | `'primary' \| 'secondary' \| 'muted' \| 'inverse'` | `'primary'` | Text colour token |
| `as` | keyof JSX.IntrinsicElements | variant default | Semantic HTML element override |
| `lowercase` | boolean | `true` | Applies `text-transform: lowercase` |

**storybook stories:** Display, Heading, Subheading, Body, Verse, Label, Caption, AllVariants, ColorVariations

---

### Button

The one button vocabulary — every action in the app is a `Button` (or a link given its classes).

| prop | type | default | description |
|---|---|---|---|
| `variant` | `'primary' \| 'inverse' \| 'ghost' \| 'text'` | `'primary'` | primary: solid green pill (the main action). inverse: solid pill for the green day panel. ghost: outlined pill (second action). text: no fill (row actions) |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Size preset |
| `fullWidth` | boolean | `false` | Width 100% |
| `disabled` | boolean | `false` | Disabled state (opacity 0.45) |

Solid colours only, weight 600. Primary hover uses `--color-primary-container`.

**storybook stories:** Primary, Ghost, TextVariant, Sizes, Disabled

---

### ProgressBar

| prop | type | description |
|---|---|---|
| `value` | number (0–100) | Current percentage |
| `label` | string (optional) | Accessible name of the progressbar |
| `height` | number \| string | Bar height (default 6px; 3px in plan rows) |
| `trackColor` | string | Defaults to `--color-track`; `--color-hero-track` on the day panel |
| `fillColor` | string | Defaults to `--color-primary`; `--color-hero-fg` on the day panel |

**storybook stories:** Empty, Half, Full, WithLabel, Small

---

## layout components (layout/)

### PageHeader

| prop | type | description |
|---|---|---|
| `title` | string | The screen's h1 |
| `subtitle` | ReactNode (optional) | One line under the title |
| `action` | ReactNode (optional) | Right of the title, e.g. "today" on the plan |
| `sticky` | boolean | Keeps the header in view on long lists |

Sits in the shared `.page` column (36rem, 20px / 24px gutter).

### BottomNav

No props. Fixed to the bottom; four items: read, plan, journey, settings, with drawn SVG icons. The active item (by pathname) has its icon in a primary-fixed pill and a 700 label. Hidden on /login. Held to the 36rem column on wide screens.

---

## reader components (reader/)

### TodayCard

The green day panel at the top of the reading screen.

| prop | type | description |
|---|---|---|
| `dayNumber` / `totalDays` | number | "day 58 of 365" |
| `label` | string | The passage — rendered as the screen's h1 |
| `completionPct` | number | 0–100 for the progress bar |
| `isComplete` | boolean | Shows "day N complete" with a check instead of the button |
| `isToday` | boolean | "today" in the meta line, or a "back to today" link |
| `dayHref` / `todayHref` | (n) => string / string | Previous / next day and back-to-today links |
| `onMarkDayComplete` | () => void | "mark day N complete" |
| `readLink` | { href, text, label } (optional) | The one jw.org link, opening where reading stopped ("deuteronomy 34:10 on jw.org") |

---

### ChapterGrid

| prop | type | description |
|---|---|---|
| `chapters` | ChapterGridItem[] | The day's chapters, across books |
| `onTap` | (item) => void | Tap: mark read, or undo when read |
| `onLongPress` | (item) => void | Hold / Alt+Enter: open the verse picker |

```typescript
interface ChapterGridItem {
  chapterId: number;
  chapterNumber: number;
  book: string;
  bookName: string;
  readState: 'read' | 'partial' | 'unread';
  versesRead: number;
  totalVerses: number;
}
```

Chapters are grouped under each book's name (an h3, in a `role="group"` labelled "<book> chapters in this reading"); groups flow side by side, and tiles are fixed 4.5rem slots that wrap.

---

### ChapterTile

| prop | type | description |
|---|---|---|
| `chapterNumber` | number | Display number |
| `label` | string (optional) | Accessible name, e.g. "matthew 1" |
| `readState` | `'read' \| 'partial' \| 'unread'` | Visual state |
| `versesRead` / `totalVerses` | number (optional) | Sets the partial fill and the spoken count ("9 of 18 verses read") |
| `onTap` | () => void | Tap / click / Enter / Space |
| `onLongPress` | () => void | Hold (600ms) or Alt+Enter |

- A real `click` handler, so keyboards work; pointer events only detect the hold, which then suppresses the click
- `user-select: none`, `touch-action: manipulation`
- Mouse hover: "hold to choose verses" fades in
- Press: `transform: scale(0.94)`

---

### GuestBackupNudge

Shown once per browser session to a guest after 10 chapters: "your reading is saved on this device — sign in to keep it across devices", with "sign in" (primary) and "not now" (text).

---

## modals (modals/)

### VerseSelectorModal

The verse picker: a sheet from the bottom on phones, a centred dialog from 640px.

| prop | type | description |
|---|---|---|
| `isOpen` | boolean | Controls visibility (stays mounted through the 200ms exit) |
| `chapterName` | string | e.g. "deuteronomy 34" — the dialog's h2 |
| `totalVerses` | number | Verse count for the chapter |
| `readVerseNumbers` | Set\<number\> | Verses already read (filled) |
| `isReady` | boolean | False while verses load — actions disabled |
| `previousChapter` / `nextChapter` | { name, onSelect } (optional) | The day's neighbouring chapters, for the arrows |
| `onMarkFull` | () => void | "whole chapter" |
| `onSaveRange` | (startVerse, endVerse) => void | "mark N verses read" |
| `onClose` / `onExited` | () => void | Close (Escape, overlay, close button); after the exit transition |

Every verse is a button: tap the first verse read, then the last; a third tap starts again. The instruction line follows the selection and is the dialog's description. The verses are one tab stop (arrows / Home / End move between them). Opens at the first unread verse; locks page scroll; returns focus to the opener.

---

## plan components (plan/)

### PlanDayRow

| prop | type | description |
|---|---|---|
| `dayNumber` | number | Plan day number |
| `label` | string | e.g. "genesis 12–14" |
| `completionPct` | number | 0–100 |
| `isToday` | boolean | Raised card, "today" under the passage, `aria-current="date"` |
| `offsetFromToday` | number | Negative = earlier day; an earlier day not finished shows "not read yet" (or its % ) in the accent colour |
| `href` | string | `/read?day=N` (or `/read` for today) |

The plan screen groups rows under week headings: "week 8 · 5 of 7 read · days 50–56".

---

## journey components (analytics/)

### StatusCard

The journey summary panel (same green as the day panel).

| prop | type | description |
|---|---|---|
| `aheadBehindDays` | number \| null | Positive = ahead, negative = behind, 0 = on track, null = no start date |
| `completionPct` | number | Lead sentence when there's no start date ("15% of your plan read so far") |
| `children` | StatCard[] | The figures, in a row under a hairline |

**language rules:**
- Ahead: "currently X days ahead of your reading intention"
- Behind: "currently X days behind your reading intention" — never "you missed" or "you're late"
- On plan: "you're right on track with your reading intention"

The sentence is the screen's first h2.

---

### StatCard

| prop | type | description |
|---|---|---|
| `label` | string | What it counts, e.g. "verses read" |
| `value` | string \| number | Numbers are formatted for the locale ("4,741") |

Value first (Manrope 700, sized from the row's width so long numbers fit on 320px), label under it. Plain text — never a heading.

---

### ProgressGraph

| prop | type | description |
|---|---|---|
| `data` | Array<{ date: string; count: number }> | One point per day (7) |

One-hue bars (≤ 24px wide, 4px rounded tops) on a single baseline. The best day is labelled; tapping, hovering or focusing a day shows its count. Each day is a button named with its day and count ("today: 93 verses"), so the numbers reach screen readers. The last day reads "today".

---

## component file template

```tsx
/**
 * ComponentName.tsx
 *
 * One-line description of what this component does.
 * Any important interaction notes.
 */

import type { CSSProperties } from 'react';

interface ComponentNameProps {
  // props here
}

/**
 * Brief description for JSDoc.
 */
export function ComponentName({ ...props }: ComponentNameProps) {
  return (
    <div style={{ /* tokens only */ }}>
      {/* content */}
    </div>
  );
}
```

---

## version history

| version | date | notes |
|---|---|---|
| 1.0 | 2026-03-28 | Initial draft |
| 2.0 | 2026-12-03 | Matches the redesign: PageHeader, four-item nav, day panel with one jw.org link, verse picker buttons, partial fill by share read, journey summary and bars, plan rows by week. ContinuePill, OpenInJWButton and TopBar removed |
