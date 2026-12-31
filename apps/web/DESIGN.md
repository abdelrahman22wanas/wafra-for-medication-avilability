# Wafra design rules

Layout, sizes and shapes are adapted from the "Wise-inspired" guide in
[awesome-design-md](https://github.com/VoltAgent/awesome-design-md) (MIT). Wafra keeps its own green, name and coast map.
Everything below lives in `src/app/globals.css` and `src/components/ui`. Use those, not new values.

## Type

| Class | Size | Use |
|---|---|---|
| `type-hero` | 40 to 64 px, weight 900 | One headline on the landing and home pages |
| `type-title` | 24 to 40 px, weight 900 | Page title (`TopBar` has it) |
| `type-section` | 20 to 24 px, weight 600 | Section heading |
| `text-base` / `text-sm` / `text-xs` | 16 / 14 / 12 px | Text, secondary text, fine print |

- Alexandria is for titles and the wordmark only. Inter sets Latin text and digits, IBM Plex Sans Arabic sets Arabic.
- Arabic titles get more line height and never letter spacing. The classes do this.

## Colour

- `bg` is the sage page and `surface` the white card on it. That contrast replaces card borders and shadows.
- `primary` is the only accent: main buttons, links, the current menu item.
- `in`, `low`, `out`, `unc` and `nc` are for status only, always with a word.
- `field` outlines inputs and secondary buttons. `band` is the dark footer.

## Shape and space

- Cards 24 px (`rounded-2xl`), buttons and menu items are pills, inputs 12 px (`rounded-xl`).
- Steps of 4 px. Card padding 16 to 20 px. Page width 1200 px. Buttons at least 44 px high.

## Motion

- Motion explains something or answers the reader. The landing page has the scroll story; working screens stay quiet.
- `scroll-reveal` (CSS only) lets a card settle as it scrolls into view. Use it on lists of cards, not on tables, forms or anything urgent.
- `useScrollMotion` loads GSAP after the page is on screen, for work CSS cannot do. Today that is `CoastMap travel`, `HowItWorks` and `StockStory`.
- `HowItWorks` is held in view with `position: sticky` while the scroll plays it. Its markup is the finished picture, so it is complete without the motion. Positions and timing are in `search-scene.ts`.
- `smoothWheel` makes the mouse wheel glide on the landing page only. Working screens keep the browser's own scrolling.
- Everything must be readable with no animation at all. Animate `transform`, `opacity` or `clip-path`, never size or position.
- Respect `prefers-reduced-motion`: `motion-safe:` in classes, `gsap.matchMedia()` in scripts.

## Before a pull request

Check 390 px and desktop, Arabic and English, light and dark. Text needs 4.5:1 contrast, or 3:1 from 24 px.
