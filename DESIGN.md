# DESIGN.md — abyzz blog

## Current design decisions

Phase 12 supersedes the earlier retheme. The three local HTML references govern static appearance at 1280 px. Stage A establishes a dark-only editorial shell, EB Garamond, DotGothic16, Doto, scooped corners, schematic wallpaper, and the home index. The serif display type and pixel fonts are author choices. Amber glow is confined to the meter because its cathodes depict light sources. Stage B builds the evidence tag from BONX mesh, cathode, and filament layers with a drawn decimal dot. Home starts on Log and counts published notes and experiments. Entry worldlines use the full MDX file hash. Catalog worldlines hash the sorted entry digests and their route or field. Lab time reads India Standard Time. The launch epoch is configured in `lib/config.ts`.

The centre and edge wallpaper layers share one fixed transition capture so they keep their normal screen blend during navigation. The masthead, footer, and settings UI have separate stationary captures.

Stage C adds a non-modal reading panel anchored under the masthead badge. The preferences sync between tabs and apply through CSS variables. The reading measure defaults to 66ch, with 54ch and 80ch alternatives. Reduced motion from either the operating system or the panel disables decorative motion. The lab badge uses the supplied contours in off-white and orange with transparent cutouts, and its inner gear rotates independently. The active nav underline is drawn by the link itself.

Desktop entries have a table of contents, a prose column, and a margin for provenance and author-supplied annotations. Below 1100 px, the table of contents collapses and notes return to the reading flow. Entries can include an optional `annotations` list of strings and a `revision` in MDX frontmatter.

Stage D uses a fixed scroll ruler with a proportional thumb and section readout. The document keeps its native scrolling and has no reserved scrollbar gutter. The cursor trace uses one canvas and seven spring-chained lines. It fades over code, form controls, and D-Mail, and respects reading preferences, reduced motion, touch, and Save-Data.

The lower-left music panel has independent Alpha and Beta playlists. It remembers each field's track and position, along with the volume and track-list disclosure. The off-screen playback engine loads on explicit Play and persists across routes. It pauses in a hidden tab and resumes on return if the music was playing. A development flag enables synthetic tones generated in browser memory.

Stage F uses the same belt index for Home, the catalogues, tag pages, and results on the profile. Entries retain navigation and annotations at the sides on desktop, with provenance at the end of the reading column. The foreground layer of EB Garamond Initials supplies drop capitals. About uses a dossier and a D-Mail ticket. Gadgets displays an empty index until there are real projects to publish.

Specifications below describe the previous design.

Status: v1 · Stack: Next.js 16 (App Router), React 19, Tailwind 4, TypeScript, MDX
Theme: **Steins;Gate, worn lightly.** Minimal, sharp, quietly alive.

---

## 1. Intent

A minimal, fast, text-first blog that feels like a well-kept lab notebook. Steins;Gate is a *flavour*, not a costume, but it is a clearly present flavour. A first-time visitor should think "clean, sharp, nicely animated, and oddly distinctive". A fan should smile within a minute.

**The 75/25 rule:**
- **75% pure minimal system.** Neutral typography, hairlines, generous space, calm motion. This part would look good with no anime connection at all.
- **25% Steins;Gate.** Everything listed in section 2 is the full 25% budget: the divergence meter, the worldline spine, route transitions, copy, sound, the 404, the footer, the easter eggs. If a new idea does not fit inside that list, it does not ship, or it replaces something already there.

Rough test: on any single screen, about one quarter of the visible "designed" elements carry a reference, and the reading area itself carries none.

**If in doubt, remove it.** Every effect must earn its place by making the page feel more responsive, more precise or more memorable.

### What makes it uniquely minimal

Generic minimal blogs are white pages with a serif. This one has a point of view: **an instrument panel for reading.**

1. **The worldline spine.** A single 1 px vertical line runs down the left gutter of every page, with small square nodes marking sections (home), posts (archive) or headings (post pages). The active node is amber and fills as you scroll. It is the site's one structural signature: navigation, progress and theme in one hairline. It doubles as a timeline, which suits log-style writing.
2. **Instrument details.** Tiny registration corners on cards and the hero, mono coordinates and indices (`G-01`, `Log 014`, `x 0.42 y 0.17` in the cursor reticle), and measurement ticks along the spine. Always 1 px, always `--ink-faint`.
3. **Oversized type, tiny labels.** Very large Geist headings next to very small mono labels. No middle sizes competing.
4. **Asymmetric grid.** Content sits on a 12-column grid but leans right of the spine; the left is air. No centred hero blocks.
5. **Hard edges, sharp motion.** 2 px corners, no shadows, stepped glitch frames, snap easing.

### Principles

1. **Content first.** Reading comfort beats spectacle. Posts are calm; the chrome is where the personality lives.
2. **Sharp, not floaty.** Fast in, fast out, small overshoot. No slow fades, no bouncy cartoon physics.
3. **One accent.** Nixie amber. Everything else is ink, paper and hairlines.
4. **Subtle references.** Words and numbers, not logos, characters or quotes.
5. **Cheap to run.** Animate `transform` and `opacity` only. One WebGL canvas at most. Lazy-load anything heavy.
6. **Everything has an off switch.** Reduced motion is honoured, sound is opt-in, and the site works with JS effects disabled.

### Gate exceptions

- The divergence meter may use amber bloom because its SVG cathodes depict a physical light source. The bloom stays within roughly one third of a tube width of the housing.

---

## 2. Theme language (the 25%)

This table is the entire theme budget (see the 75/25 rule). All references are original wording or generic fan vocabulary. Do **not** use anime screenshots, logos, character art, ripped audio or lengthy quotes.

| Surface | Reference | Treatment |
| --- | --- | --- |
| Worldline spine | Worldlines | The left-gutter hairline timeline described in section 1. Nodes lock in with a nixie-style flicker. Active node is amber. |
| Header meter | Divergence Meter | Small amber filament tubes beside the logo. Activating the meter rolls through temporary digits and settles on the other known worldline. Navigation also rolls the digits. Reduced motion switches immediately. |
| Route transitions | Worldline shift | Content swaps in 160–200 ms while the meter digits roll to a new number. |
| Tags | Attractor fields | Tag pages are titled "Attractor field: …". |
| Posts | Lab notes / logs | Posts numbered `Log 014`. Reading time reads "Observation time: 4 min". |
| Contact / newsletter | D-Mail | Button label "Send D-Mail". Success toast: "D-Mail sent. The worldline may have shifted." |
| About | Lab member | Page eyebrow reads "Lab Member 001". |
| Projects | Gadgets | Section label "Gadgets" with a mono index (`G-01`). |
| Theme toggle | Attractor field | Dark = "Alpha", light = "Beta" (aria-label and tooltip only). |
| Loading / pending | Observation | "Observing…" in mono, with a flickering digit. |
| 404 | Lost worldline | "This worldline doesn't exist." Meter shows `0.000000`. Link: "Return to 1.048596". |
| Footer sign-off | Catchphrase | `El Psy Kongroo` in small mono, low contrast. |
| Console | Easter egg | One tasteful `console.log` greeting. |

The header meter alternates between `1.048596` (the site default) and `0.571024` (the starting worldline).

### Easter egg

- Console greeting for the curious.

Because the budget is 25%, these references should feel *present on every page* (the spine and meter are global) but never loud. One extra wink per screen at most, beyond the meter and spine.

---

## 3. Design tokens

Define as CSS variables in `app/globals.css` and map into Tailwind 4 via `@theme`.

### Colour

Dark is the default ("Alpha"); light is "Beta".

```css
:root {
  /* Dark (default) */
  --bg:        #0a0a0b;   /* near-black, faint warm tint */
  --bg-raised: #111113;
  --line:      #232326;   /* hairlines */
  --ink:       #ece8e1;   /* warm paper white */
  --ink-dim:   #8e8a84;
  --ink-faint: #5a5752;
  --nixie:     #ff9a3c;   /* the one accent */
  --nixie-deep:#e0701a;
  --nixie-glow: rgb(255 154 60 / 0.35);
  --glitch-a:  #00e5ff;   /* only for RGB-split glitch frames */
  --glitch-b:  #ff2e63;
}

[data-theme="light"] {
  --bg:        #f4f1ea;
  --bg-raised: #ebe7de;
  --line:      #d9d4c8;
  --ink:       #141414;
  --ink-dim:   #5f5b54;
  --ink-faint: #9a958b;
  --nixie:     #c8600f;   /* darker for AA contrast on paper */
  --nixie-deep:#a14c0a;
  --nixie-glow: rgb(200 96 15 / 0.22);
}
```

Rules:
- Amber is used for: the meter, focus rings, active nav item, link hover, selection, progress and the single primary button per view. Nothing else.
- Glitch colours (`--glitch-a/b`) appear only inside glitch keyframes, never as static colours.
- Body text on `--bg` must pass WCAG AA (4.5:1). Check `--ink-dim` and `--nixie` on both themes.
- `::selection` = amber background, `--bg` text.

### Typography

| Role | Font | Notes |
| --- | --- | --- |
| UI and body | Geist Sans | Already loaded. 16–18 px body, line-height 1.65 for prose. |
| Labels, metadata, code | Geist Mono | Uppercase micro-labels at 11–12 px, letter-spacing 0.08em. |
| Divergence meter | BONX Medium, Silhouette and Frame | Meter-only WOFF2 subsets loaded together. The hand-drawn SVG remains visible during loading and provides the fallback. |
| Display headings | Geist Sans, 600, tight tracking (−0.02em) | **Remove Fraunces** to keep the page sharp and light. |

Scale (fluid with `clamp`): 12 / 14 / 16 / 18 / 24 / 36 / 56 / 88.
Prose measure: 62–68 characters.

### Space, shape, depth
- 4 px base grid. Page gutters: 20 px mobile, 32 px tablet, 48 px desktop. Content max-width 1120 px; prose 680 px.
- Radius: 2 px for controls and cards. Sharp corners are the look; no pills except the sound toggle.
- Borders: 1 px hairlines in `--line`. No drop shadows. Depth comes from borders and a faint amber glow on hover and focus only.
- Backdrop: near-flat `--bg` with a very low-opacity film grain (static PNG or CSS noise, ≤ 4% opacity) and an optional faint scanline overlay (≤ 3%). No gradients behind text.

### 3.1 Theming system: dark and light, working everywhere

Dark and light are equal citizens. Neither is an afterthought, and **every page, component and effect must work correctly in both.**

**Modes:** three-way control: `system` (default for first visit), `dark` ("Alpha"), `light` ("Beta"). The toggle cycles or opens a tiny menu; the current mode is always visible.

**Mechanics**
- `data-theme="dark|light"` on `<html>` plus `color-scheme: dark|light` so native controls, scrollbars and form fields follow.
- A tiny inline script in `<head>` (before first paint) reads the stored choice (`abyzz:theme`), falls back to `prefers-color-scheme`, and sets `data-theme`. No flash of the wrong theme on any route or on hard reload. Use `suppressHydrationWarning` on `<html>` where needed.
- While mode is `system`, follow OS changes live via `matchMedia('(prefers-color-scheme: dark)')`.
- Persist across all pages and sync across open tabs via the `storage` event.
- Update `<meta name="theme-color">` for both themes (use two media-queried tags, or update on change).
- Switch with a quick 200 ms colour transition on `background-color`, `color` and `border-color` only, applied via a temporary class so it never runs during normal navigation. Optional upgrade: a View Transitions circular wipe from the toggle if supported. Always instant for reduced motion.
- Only use tokens (`var(--bg)` and friends). **No hard-coded colours in components.** Add a lint-style grep check for `#` hex values and raw `rgb(` outside `globals.css`.

**Everything that must be themed (checklist)**
- Header, footer, nav, spine and its nodes, meter mount, cursor reticle, progress bar.
- Cards, buttons, inputs, toasts, tooltips, Sakuga components (`--sk-*` mapped per theme).
- MDX prose: headings, links, blockquotes, tables, inline code, footnotes, `hr`.
- Code blocks and syntax highlighting: two palettes (dark and light), both AA-readable; copy button states.
- Images and screenshots: slight brightness reduction (`filter: brightness(0.9)`) in dark; transparent SVGs use `currentColor`.
- Background layer: grain and scanlines have separate opacity per theme (e.g. grain 4% dark, 2.5% light; scanlines off in light); shader/background uses theme-aware colours.
- 404, loading states, error boundary, empty states, selection colour, focus ring, scrollbars.
- Open Graph image: one neutral design that reads well in feeds regardless of theme.

**Light theme character:** warm paper (`#f4f1ea`), ink-black text, darker amber (`#c8600f`) so the accent still passes contrast. It should feel like a printed lab notebook page: same layout, same hairlines, same motion. The meter keeps its dark glass and lit amber wires. A 1 px border in `--line` defines its mount on paper.

**Verification (required, per page, per theme)**
- Routes to cover: home, Lab Notes (archive) list, a post, Experiments list and a detail page, About, Gadgets, D-Mail, 404, plus any other route found in the repo.
- Screenshot every route at 390 px and 1280 px in dark and light (use Playwright as a dev dependency if it installs cleanly; otherwise a manual checklist in the report). Look for: invisible text, low contrast, white or black flashes, unthemed borders, broken images, unreadable code.
- Test: first visit with OS dark, first visit with OS light, switching mid-session, hard reload on a deep page, new tab sync, and reduced-motion on.

---

## 4. Motion system

Library roles (all already in the project):
- **Motion** (`motion/react`) → entrances, layout and shared transitions, presence, hover springs.
- **GSAP** → the cursor reticle, the digit scramble timeline and any multi-step sequence.
- **Lenis** → smooth scroll, driven from a **single** requestAnimationFrame loop shared with GSAP's ticker. Disable when reduced motion is set.
- **OGL** → one optional background canvas (see 4.3).
- **CSS keyframes** → glitch, flicker, underline sweep. Prefer CSS when it is enough.

### 4.1 Timing and easing

| Token | Value | Use |
| --- | --- | --- |
| `--dur-fast` | 120 ms | hover, press, colour changes |
| `--dur-base` | 200 ms | most UI transitions |
| `--dur-slow` | 320 ms | route content, overlays |
| `--dur-hero` | 600 ms | first-load reveal only |
| `--ease-snap` | `cubic-bezier(0.2, 0.8, 0.2, 1)` | default; fast start, soft settle |
| `--ease-out-hard` | `cubic-bezier(0.1, 0.9, 0.2, 1)` | entrances |
| Spring | `stiffness 420, damping 32, mass 0.8` | Motion hover/tap, slight overshoot |

Stagger: 40 ms between siblings, max 8 items, then the rest appear together.

### 4.2 Signature animations

1. **Boot reveal** *(once per session, ≤ 900 ms, skippable by any key or click).* Meter digits scramble from `0.000000` to `1.048596`; hairlines draw in; content rises 8 px and fades in. Store a `sessionStorage` flag to prevent repeats.
2. **Worldline shift (route change).** Outgoing content fades and slides −6 px in 120 ms; incoming content enters in 200 ms from +8 px. In parallel the header meter digits scramble to a new value (each digit cycles through 3–5 random digits, staggered 35 ms, then locks). Total ≤ 450 ms.
3. **Digit scramble.** On meter activation, the digits roll for 400 ms and lock in sequence. `useScramble(target, { duration })` returns the displayed string. Respect reduced motion by returning the target immediately.
4. **Link underline sweep.** A 1 px amber line wipes in from the left on hover (CSS `background-size` or `scaleX`, 160 ms).
5. **Heading glitch (hover only).** 180 ms, two pseudo-element copies offset ±2 px in `--glitch-a/b`, stepped keyframes. Only on the logo and on hovered post titles in the archive list.
6. **Card hover.** Border to amber at 40% opacity, `translateY(-2px)`, soft amber glow. No scale, no tilt.
7. **Reticle cursor.** Keep the existing Target Cursor (GSAP). Re-skin: thin amber corner brackets, 1 px, no fill. Disabled on touch devices and when reduced motion is set. Brackets contract onto interactive elements.
8. **Scroll progress.** A 1 px amber line at the very top of post pages.
9. **Spine fill.** The spine's active segment fills amber as you scroll (`scaleY` on a pseudo-element, driven by scroll progress). Nodes flicker once when they lock in.
10. **Cathode strike.** The outgoing wire fades over 40 ms. The next wire lights after a brief delay, and the bloom peaks for one or two frames. At rest the bloom shimmers gently over an eight-second cycle. Reduced motion holds the display static.

### 4.3 Background shader (optional, keep tiny)
- Retune the existing OGL flow shader to a near-black field with slow amber-tinted noise at ≤ 8% intensity, or replace it with static grain plus scanlines.
- Cap device pixel ratio at 1.5. Pause when the tab is hidden or the canvas is offscreen (IntersectionObserver + `visibilitychange`).
- Mount once in the root layout. Never one per page. Fall back to flat `--bg` for reduced motion, `Save-Data`, or if WebGL fails.

### 4.4 Sakuga VFX (selective, accent only)

Source: `finktheartist/sakuga-vfx` (MIT). Twelve dependency-free web components (`<sakuga-button>`, `-toggle`, `-slider`, `-checkbox`, `-radio`, `-input`, `-tabs`, `-progress`, `-rating`, `-toast`, `-tooltip`, plus gallery) drawn on one shared canvas, with colours controlled by `--sk-*` CSS variables.

Use only these, and only where they feel earned:

| Component | Where | Why |
| --- | --- | --- |
| `sakuga-button` | The "Send D-Mail" button and one hero CTA | A single impactful press moment |
| `sakuga-toggle` | The sound on/off and theme toggles | Satisfying, small |
| `sakuga-toast` | D-Mail success / error feedback | Replaces a plain toast |
| `sakuga-tooltip` | Nav icon hints (optional) | Light touch |

Do **not** use input, checkbox, radio, slider, rating, progress or tabs on a reading-focused blog.

Integration rules:
- Install with the shadcn CLI so files land in `public/sakuga-vfx/`, e.g. `npx shadcn add finktheartist/sakuga-vfx/button`.
- Load each script with `next/script` using `strategy="lazyOnload"`, or on first pointer interaction. The toggle file is about 500 KB (it embeds painted frames), so load it only on pages that show it, or replace it with a hand-built CSS toggle if the weight is not worth it.
- Override palette in `:root`: map `--sk-acc`, `--sk-pri` and friends to `--nixie` and `--ink`/`--bg` equivalents so effects read amber and ink, not the default pink and lavender.
- The effects canvas sits above everything (highest z-index, ignores pointer). Test it against the sticky header and any overlay; if it looks wrong, don't use it on that screen.
- The components ship manga-style lettering (katakana sound effects). Inspect `core.js`; if there is a clean way to turn lettering off, do so. If not, accept it only on the D-Mail button for one distinctive moment.
- **Accessibility fallback is mandatory.** The upstream README states it has not been tested with screen readers, Safari or Firefox. Therefore critical actions (navigation, forms, theme and sound toggles) must remain operable with native elements or accessible primitives, with Sakuga as progressive enhancement on top. Reduced motion disables its effects.
- React 19 supports custom elements natively. Add JSX typings for the `sakuga-*` tags in a `types/sakuga.d.ts` file.

---

## 5. Sound system

**Principle:** tiny, dry, mechanical sounds, like lab equipment. Never music, never speech, never anything that plays unprompted.

### Rules
- **Off by default.** A small speaker toggle in the header turns it on. Persist the choice in `localStorage` (`abyzz:sound`). Never play before the first user gesture.
- Master volume ≤ 0.34. Each sound ≤ 250 ms.
- Rate-limit: at most one hover sound per 80 ms, and no hover sounds on touch devices.
- Mute automatically when the tab is hidden.
- Reduced motion does not itself enable sound, but the toggle is the only way sound turns on.

### Engine: ZzFX (recommended)
- ZzFX is a tiny procedural sound generator (MIT, under 1 KB compressed, no dependencies, no audio files). It sidesteps asset licensing entirely and keeps the bundle small. Install `zzfx` from npm, or paste the micro build into `lib/sfx.ts`.
- Wrap it in one `lib/sfx.ts` module exposing `sfx.play(name)`, `sfx.setEnabled(bool)` and `sfx.isEnabled()`. Components never call `zzfx` directly.
- Design and tune the sounds in the ZzFX sound designer (zzfx.3d2k.com), then paste the parameter arrays into `lib/sfx.ts` with a comment per sound.
- **Alternative if you want sampled audio:** `use-sound` (a React hook on top of Howler.js, ~1 KB plus ~10 KB loaded async, supports sprites). Only use original or properly licensed CC0 samples, and record the licence in the credits file. **Never use audio ripped from the anime.**

### Sound palette (design intent; tune by ear)

| Name | Trigger | Character |
| --- | --- | --- |
| `tick` | Nav hover, link focus | Barely-there relay tick, 20–30 ms, very quiet |
| `press` | Button down | Short dry mechanical click |
| `confirm` | Button release, success | Click plus tiny rising blip |
| `nixie` | Digit scramble | Rapid soft ticking, one tick per digit lock, plus faint electrical buzz |
| `dmail` | D-Mail sent | Two-note rising "message sent" chirp |
| `warble` | Theme toggle | Short filtered warble, a nod to a phone-microwave |
| `error` | Failed submit | Low double-blip |

---

## 6. Components

Keep the existing component structure and file layout. Re-skin rather than rewrite.

- **Header:** logo (text wordmark `abyzz`), nav, divergence meter, sound toggle, theme toggle. Sticky, transparent with `backdrop-filter: blur(8px)` and a bottom hairline that appears after scroll.
- **Worldline spine:** `components/layout/worldline-spine.tsx`. Fixed 1 px line in the left gutter (hidden below 768 px, where the scroll progress bar at the top takes over). Square 5 px nodes with 1 px borders; labels appear in mono on hover or focus. Nodes are real anchor links (keyboard focusable, `aria-current` on the active one). Uses `IntersectionObserver` for the active section.
- **Divergence meter:** Eight straight-sided SVG glass tubes with metal pins and a dedicated decimal tube. BONX Medium supplies the lit digits, Silhouette supplies the dark cathodes, and Frame supplies the mesh. The decimal retains the original round SVG dot. Use one inline SVG per meter and scale it with `--meter-tube-width`. Component props: `value`, `size`, `interactive`. Use `useScramble` for the stagger and lock sound. The artwork is hidden from assistive technology. A labelled image conveys the reading, and the header keeps a native button.
- **Post list item:** `Log 014` mono label, title, date, observation time, attractor-field tags. Hover per 4.2.
- **Post page:** 680 px prose, mono metadata line, scroll progress bar, code blocks with hairline border and copy button, footnote-style sidenotes on wide screens if cheap to build.
- **Buttons:** primary (amber fill, `--bg` text, one per view), secondary (hairline border). 2 px radius. Press = `scale(0.98)`.
- **Toast:** `sakuga-toast` with a plain accessible live-region fallback.
- **Footer:** hairline, small mono links, `El Psy Kongroo` sign-off, credits link.
- **404:** centred meter at `0.000000`, one line, one link.

### Page structure (labels only; keep existing routes and slugs)

| Existing | New label |
| --- | --- |
| Home | Home |
| Archive | Lab Notes |
| Operations | Experiments (keep slug) |
| About | Lab Member 001 |
| Projects | Gadgets |
| Contact | D-Mail |

Rename visible labels only. Do not change URLs unless explicitly asked.

---

## 7. Accessibility

- `prefers-reduced-motion: reduce` → disable scramble, glitch, shader, cursor, Lenis, Sakuga effects and route slide. Keep instant state changes and opacity-only fades ≤ 100 ms.
- Visible focus: 2 px amber outline with 2 px offset on every interactive element.
- Full keyboard navigation; skip-to-content link; semantic landmarks.
- No information conveyed by colour alone. Meter and decorative effects are `aria-hidden` or labelled.
- Sound is never required to understand or operate anything.
- Touch targets ≥ 44 px.
- Light and dark themes both meet WCAG AA, on every page and every component state (hover, focus, disabled, error).

---

## 8. Performance budget

- Lighthouse (mobile): Performance ≥ 95, Accessibility 100, Best Practices ≥ 95.
- LCP ≤ 2.0 s, CLS ≤ 0.02, INP ≤ 150 ms on a mid-range phone profile.
- First-load JS for a post page ≤ 150 KB gzipped. Heavy modules (OGL shader, Matter.js, Sakuga toggle) are dynamically imported and never block first paint.
- At most one WebGL context and one fullscreen canvas on a page (Sakuga's canvas counts).
- Animate only `transform` and `opacity`. Add `will-change` only during an active animation.
- Fonts: Geist Sans and Geist Mono via `next/font`, with small BONX subsets for the meter.
- Decide whether Matter.js tech chips are worth their weight. If kept, load only on the About page and pause offscreen.

---

## 9. Voice

Short, dry, precise, slightly playful. Lowercase UI where it suits, sentence case in prose. One wink per screen at most.

- Good: "Observation time: 4 min." "D-Mail sent. The worldline may have shifted."
- Bad: quote dumps, in-joke walls, "tuturu" everywhere, rhetorical anime shout-outs in headings.

---

## 10. Remove / replace from the current site

- Hunter × Hunter theme: Spider / Chain / Hunter labels, route accents, decorative presence components, and `public/hxh/*` masks. Delete them and any code that references them.
- Dribbble placeholder mockup images in `components/projects/projects.tsx`. Replace with original screenshots or abstract hairline placeholders. Do not ship third-party images you cannot attribute or licence.
- The "shadcn/ui" technology chip, unless it is actually used.
- Stale README claims (next-themes, Unsplash) and any unused dependency.
- Fraunces font import.

## 11. Libraries (summary)

| Keep (already installed) | Add | Optional / evaluate | Avoid |
| --- | --- | --- | --- |
| `motion`, `gsap`, `lenis`, `ogl`, `lucide-react`, `matter-js` (only if justified), Geist Sans and Mono | `zzfx` (or inlined micro build), `sakuga-vfx` (button, toggle, toast, tooltip) | `use-sound` + Howler for sampled audio; Radix primitives for accessible tooltip, toggle and dialog; React's `<ViewTransition>` or the browser View Transitions API for route transitions, if stable in the installed Next version | Ripped anime audio or imagery; heavy Three.js scenes; more than one animation library per job; autoplay audio |

## 12. Credits and licences

Keep `SOURCES_AND_CREDITS.md` current. Record the SVG meter and BONX typefaces, Sakuga VFX (MIT), ZzFX (MIT), and any sample audio with its licence. Keep the React Bits Pro and React Bits attributions, and respect the Pro template's licence terms.

Inspiration (reference for craft, not to copy): the Insposite hub (curated portfolios and inspiration), including Emil Kowalski's site for animation polish.
