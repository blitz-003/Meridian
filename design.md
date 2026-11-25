# Meridian Bank – Admin Design System

Extracted from `admin-customers.html`. It builds on the Meridian homepage (saved as `design-homepage.md`) and records every change made since: softer grays instead of dark text, flat surfaces, orange glow stat cards, pill controls, and one unified motion language.

## Principles
- Calm, confident fintech. Dark slate chrome, a white working canvas, one electric blue for action, one orange used only as a glow.
- Pill shapes for anything you tap or type in; large rounded panels for containers.
- No black anywhere. Every piece of text is a shade of slate gray (or white on dark surfaces).
- Flat surfaces. No gradients inside cards. The only gradient is the glow in the sidebar.
- Motion answers the person's action (hover, open, confirm) and reveals content once on load. Nothing loops.

## Color tokens

| Token | Value | Use |
|---|---|---|
| `--bg` | `#1e232c` | sidebar, add button, toast, dark balance card (always flat) |
| `--blue` | `#1c69d4` | primary buttons, active nav, selected states, row accent bar |
| `--blue-h` / `--blue-d` | `#2a7ae8` / `#154f9f` | button hover / pressed, tinted-badge text |
| `--blue-t` | `#e8f0fc` | tinted pills, avatars, selected dropdown option |
| `--blue-l` | `#6aa5ee` | accents on dark, focus ring, logo dot in sidebar |
| `--ink` | `#4a5362` | headings, primary text, names, values |
| `--ink-soft` | `#5a6475` | body text, table cells, labels |
| `--muted` | `#6f7a8b` | captions, column headers, placeholders, inactive nav links |
| `--muted-d` | `#b4bcc8` | secondary text on dark |
| `--line` | `#e1e5eb` | borders and dividers |
| canvas | `#f4f6f9` | page background |
| surface | `#ffffff` | cards, inputs, drawers, dialogs |
| orange glow | `#f28c28` | stat card glow and label dots only |

Status badges (soft tint background + matching text):
ok `#e6f4ec` / `#1f7a45` · pending `#fdf2dc` / `#8a5a00` · blocked `#fbe6e6` / `#a42a2a` · inactive `#eef0f3` / `--muted`. Destructive buttons use `#a42a2a` text on white with a `#efc5c5` border.

On dark surfaces: text `#ffffff`, secondary `--muted-d` (or `rgba(255,255,255,.75)`), dividers `rgba(255,255,255,.16)`.

## Typography
Inter 400 / 500 / 600 / 700, sentence case throughout, no all-caps labels.

| Role | Style |
|---|---|
| Page title (h1) | 32px / 700 / line-height 1.12 / tracking -.02em |
| Page description | 17px / 400 / `--muted` |
| Card or dialog title (h2) | 20–22px / 700 |
| Logo | 20px / 700 / tracking -.01em |
| Stat value | 30px / 700 / tracking -.02em / tabular numbers |
| Body, inputs, dropdown | 15px / 400 |
| Buttons, nav links, table names | 14–15px / 600 |
| Add customer button | 16px / 600 |
| Table text | 14px |
| Labels, column headers, captions, stat labels | 13px / 600 (labels) or 400 (stat label) |
| Badges | 12px / 600 |

All numbers use `font-variant-numeric: tabular-nums`.

## Shape and radius scale

| Radius | Used for |
|---|---|
| 9999px | buttons, inputs, dropdown trigger, nav pill, badges, avatars, burger, toast, add button |
| 32px | sidebar, drawer, dialogs |
| 20px | standard cards, dropdown list |
| 14px | dropdown options |
| 8px | the four stat cards |

## Depth and glow
- Standard card shadow: `0 0 0 1px rgba(74,83,98,.05), 0 4px 12px rgba(74,83,98,.07), 0 12px 28px rgba(74,83,98,.09)`.
- Glass navbar shadow: `0 8px 32px rgba(74,83,98,.18), 0 2px 8px rgba(74,83,98,.1)`.
- Overlays (drawer, dialog, mobile menu): `0 30px 60px -24px rgba(24,28,36,.5)`.
- **Stat cards:** no border, no inner gradient. Glow above and below: `0 -8px 24px rgba(242,140,40,.3), 0 8px 24px rgba(242,140,40,.3)`. On hover: `0 -16px 36px … .48, 0 16px 36px … .48`.
- **Sidebar glow:** the only gradient, `radial-gradient(circle at calc(100% - 84px) 50%, rgba(28,105,212,.5) 0, rgba(30,35,44,0) 140px)` on `--bg`. It sits at the vertical middle and is anchored at the right border so about 20% of it is cut off by the edge.
- Backdrops: `rgba(24,28,36,.55)` with `blur(4px)`.

## Layout
- App shell: grid `264px 1fr`, 20px gap, 16px outer padding (12px on small screens). Content max width 1160px.
- Sidebar: sticky, full height minus 32px, 28px / 16px padding, 6px gap between items, user block pinned to the bottom.
- Sticky glass navbar centered above the content, max width 860px, 28px below it.
- Heading row: grid `1fr auto`. Title and description on the left, **Add customer** pill on the right aligned to the title, 32px below.
- Stat row: 4 equal columns, 16px gap (2 columns under 1000px, 1 under 520px).
- Working card: filters on one row, then the table, then pagination.

## Components

**Sidebar** – dark flat panel with the glow. Logo and all nav text are white. Links are pills (padding 11px 16px); hover `rgba(255,255,255,.12)`; current page solid `--blue`. Bottom block: name, role, and a solid white **Sign out** pill button.

**Navbar** – glass pill (`rgba(255,255,255,.78)`, `blur(18px) saturate(170%)`). Left: logo with a blue dot. Center: page-specific filter links (All customers, Active, Under review, Blocked); inactive `--muted`, hover tint, selected `--blue-t` with `--blue-d` text. Right: primary **Export list** button.

**Burger menu (under 860px)** – 40px round button at the left of the navbar. The three 2px lines turn into an X when open. It opens the sidebar as an off-canvas panel (280px, from the left) over a blurred scrim. The panel holds every link: the four pages, a "Customer views" group with the four filters, and the user block with Sign out. It closes on scrim tap, Escape, link choice, or when the screen grows past 860px.

**Stat card** – white, 8px radius, 22px padding, orange glow, label with an 8px orange dot, 30px value.

**Add customer** – dark `--bg` pill, 44px high, padding `0 23px 0 9px`, 16px text, with a 28px blue circle holding a "+".

**Buttons** – pill, 600 weight. Primary blue; ghost white with `--line` border; danger white with red text; white on dark; `sm` is 7px 14px / 13px.

**Inputs** – 13px 18px padding, pill, 1px `--line` border, 15px text, placeholder `--muted`. Focus: 2px `--blue-l` outline and blue border.

**Custom dropdown** – replaces the native select. Trigger matches the input (pill, 15px Inter). The chevron sits 22px from the right edge, with 46px right padding so text never touches it. The list is a white panel, 20px radius, 6px padding, 8px below the trigger, with 14px-radius options (hover `#f1f6fd`, selected `--blue-t` + `--blue-d` + 600 weight). Keyboard: arrows, Enter, Escape.

**Table** – 13px muted headers, 14px cells, 14px 12px padding, 1px row dividers. Customer cell has a 38px initials avatar (`--blue-t` background), name and a muted email below. Amounts are right-aligned tabular numbers.

**Drawer** – 440px panel from the right, 32px radius, 12px inset. A flat dark balance card sits inside; below it, label/value rows with 1px dividers.

**Dialog** – white, 32px radius, 32px padding, max 440px, blurred backdrop. Used for confirm and add customer.

**Toast** – dark pill, white 600 text, bottom center.

## Animation
One easing for everything: `cubic-bezier(.22,1,.36,1)` (`--ease`).

| Name | Behaviour |
|---|---|
| Card reveal | On load: opacity 0→1, translateY 32px→0, scale .97→1, blur 6px→0, .8s. Stagger by 0.1s per item (4-step loop). Triggered once at 14% visibility. After 1.4s the stagger delay is cleared and the element switches to hover-friendly transitions (`.done`). |
| Stat hover | Lifts 4px; glow grows (shadow above). .35s |
| Add button hover | Lifts 3px, deeper shadow; the "+" rotates 90° and scales 1.08. .35s |
| Table row hover | Background `#f1f6fd` (.25s), a 3px blue bar slides in on the left edge, the avatar scales 1.1 (.3s). |
| Buttons | Hover lifts 1px and lightens; press returns to rest and darkens. .2s |
| Nav and menu links | Hover tint fades in (.2s). |
| Dropdown | List pops in (opacity, scale .95→1, blur 6px→0, .25s); chevron rotates 180° (.3s). Options tint on hover (.2s). |
| Drawer | Slides in from the right, translateX 110%→0, .6s. Content dissolves in after a .15s delay: blur 10px→0, translateY 16px→0, opacity, .9s. |
| Dialog | Pops: scale .95→1, blur 6px→0, opacity, .45s. |
| Scrim | Fades in .4s. |
| Mobile menu | Panel slides translateX -115%→0 in .5s; hidden from keyboard and screen readers while closed via delayed `visibility`. |
| Burger | Lines morph to an X (translate ±6px, rotate ±45°, middle fades), .35s. |
| Toast | Rises 20px and fades in, .5s; auto-hides after 2.6s. |
| Status change | Badges and counters update instantly after the confirm dialog; the toast confirms. |

**Reduced motion:** reveals show immediately, hover movement is removed, drawer content, dialog and dropdown animations are off, and all transitions drop to about 0ms.

## Responsive behavior
- Under 1000px: stat cards in 2 columns.
- Under 860px: sidebar becomes the burger menu, navbar filter links move into it, the heading row stacks and the add button aligns left.
- Under 520px: stat cards in 1 column.
- The table scrolls horizontally inside its card (min width 720px).

## Implementation notes
- Hover transforms on revealed elements need selectors like `.stat.in-view:hover` so they outrank `.rv.in-view { transform:none }`.
- Base rules must come before the `@media` blocks that override them; a late `display:none` can silently beat a media query with equal specificity. Use more specific selectors in media queries (`nav .burger`, `.side .mv`) when needed.
- Native `<select>` options can't be rounded, so dropdowns are custom components that keep a hidden `<select>` as the source of truth and fire a bubbling `input` event on change.
- Sentence case, plain verbs, and one name per action (Block account → confirm dialog → "Account blocked" toast).
