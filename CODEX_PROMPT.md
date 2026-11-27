Your job is to retheme it into a uniquely minimal, sharp blog with tight animations and light sound, balanced **75% neutral minimal design and 25% Steins;Gate flavour**. The 25% is exactly the list in `DESIGN.md` §2; do not add theme elements beyond it. Dark and light modes must work properly on every page.

## Read first

1. Read `DESIGN.md` in the repo root in full. It is the single source of truth for tokens, motion, sound, components, copy and budgets. Where this prompt and `DESIGN.md` disagree, `DESIGN.md` wins.
2. Read `SOURCES_AND_CREDITS.md`, `package.json`, `app/layout.tsx`, `app/globals.css`, and the `components/` tree to understand what exists before changing anything.
3. Create or update `AGENTS.md` with one line: "Read DESIGN.md before any UI work and follow it."

## Operating rules

- Work decisively. Do not stop to ask questions; make a reasonable choice, and list assumptions in your final report.
- Work on a new branch `retheme/steins-gate`. Make one commit per phase below with a clear message.
- Re-skin and refactor the existing components; do not rewrite the app from scratch. Keep routes, slugs, MDX content loading and the `lib/archive.ts` and `lib/operations.ts` logic working. Only visible labels change (see the label table in `DESIGN.md`).
- After each phase run `npm run lint`, `npx tsc --noEmit`, `npm test` (if a test script exists, otherwise `node --test tests/`) and `npm run build`. Fix failures before moving on.
- Use the package manager already in use for installs, and keep the lockfiles consistent (the repo has both `package-lock.json` and `pnpm-lock.yaml`; update whichever the scripts rely on and note the other in your report).
- Do not add heavy dependencies. New dependencies allowed: `zzfx` (or inline its micro build). Anything else needs a one-line justification in the report.
- Never use audio, images, logos, character art or long quotes from Steins;Gate. References are words, numbers and original design only.
- No `localStorage` access during server rendering; guard all browser APIs.
- Respect `prefers-reduced-motion` everywhere, as specified in `DESIGN.md`.
- No hard-coded colours in components. Everything uses theme tokens so dark and light both work (see `DESIGN.md` §3.1).
- Keep the 75/25 balance. If a screen starts to feel themed, remove something.

## Phases

### Phase 1 — Audit and cleanup

- Produce a short list of every Hunter × Hunter reference (labels, components, `public/hxh/*`, route accents) and every third-party placeholder asset (Dribbble URLs in `components/projects/projects.tsx`).
- Remove the Hunter × Hunter theme code and assets. Replace the Dribbble images with original abstract placeholders (hairline frames with a mono label is fine). Remove `images.unsplash.com` and `cdn.dribbble.com` from `next.config.ts` if no longer used.
- Remove the Fraunces import. Remove the "shadcn/ui" chip unless shadcn is actually used.
- Acceptance: the site builds and runs, with no HxH strings or assets left (`grep -ri "hxh\|hunter\|spider\|kurapika"` returns nothing except credits history if you choose to keep a note).



### Phase 2 — Tokens, theming system and typography

- Implement the colour, type, spacing, radius and motion tokens from `DESIGN.md` §3–4 in `app/globals.css` and Tailwind `@theme`.
- Implement the full theming system in `DESIGN.md` §3.1: three modes (`system`, `dark`, `light`), `data-theme` plus `color-scheme` on `<html>`, a pre-paint inline script, live OS-change following in `system` mode, persistence under `abyzz:theme`, cross-tab sync, `theme-color` meta for both themes, and the quick colour transition on switch. Keep the existing local theme provider (do not add `next-themes`) and extend it.
- Replace any hard-coded colours across the codebase with tokens. Search for hex and `rgb(` values outside `globals.css` and fix them.
- Load Nixie One via `next/font/google`, subset to digits and the decimal point; use it only for the meter.
- Acceptance: both themes pass AA contrast for text and the amber accent; no flash of the wrong theme on hard reload of any route; `grep` finds no stray hard-coded colours in components.



### Phase 3 — Layout and components

- Re-skin header, footer, cards, buttons, post list, post page, About, Projects ("Gadgets"), contact ("D-Mail") and 404 to the spec in `DESIGN.md` §6, including the label table.
- Build the **worldline spine** (`components/layout/worldline-spine.tsx`) exactly as specified in `DESIGN.md` §1 and §6, and apply the "uniquely minimal" details: asymmetric grid leaning right of the spine, oversized headings with tiny mono labels, 1 px registration corners and indices.
- Build `components/ui/divergence-meter.tsx` (nixie cells, glow, accessible label) and the `useScramble` hook (`lib/use-scramble.ts`).
- Add the scroll progress bar on post pages and the "Log 0xx" numbering and "Observation time" label on posts.
- Acceptance: pages look consistent at 360, 768 and 1280 px widths; no horizontal scroll; keyboard navigation works.

### Phase 4 — Motion system

- Implement the animations in `DESIGN.md` §4.2: boot reveal (once per session, skippable), worldline-shift route transition, link underline sweep, hover glitch (logo and archive titles only), card hover, scroll progress, nixie flicker.
- Re-skin the existing GSAP Target Cursor as thin amber corner brackets; disable on touch and for reduced motion.
- Make sure Lenis and GSAP share a single rAF loop, and confirm smooth scroll is actually mounted in the provider tree (it may currently exist but be unused). Disable for reduced motion.
- Retune or replace the OGL flow shader per §4.3. One canvas, DPR cap 1.5, pause when hidden or offscreen, flat-colour fallback.
- For route transitions, check whether the installed Next and React versions support `<ViewTransition>` or the View Transitions API reliably; if yes use it, otherwise use Motion's `AnimatePresence` pattern. Record the choice in the report.
- Acceptance: only `transform` and `opacity` are animated; no layout thrash; the page stays at 60 fps in a performance trace on a throttled CPU (4x).

### Phase 5 — Sound

- Create `lib/sfx.ts` using ZzFX with the API in `DESIGN.md` §5: `sfx.play(name)`, `sfx.setEnabled`, `sfx.isEnabled`. One lazily created AudioContext, created only after a user gesture.
- Implement the sound palette (tick, press, confirm, nixie, dmail, warble, error, chime). Tune parameters by reasoning about the ZzFX parameters, keep each sound short and quiet, and leave a comment per sound so the author can retune in the ZzFX designer.
- Add the header sound toggle: off by default, persisted in `localStorage` key `abyzz:sound`, hydrated safely on the client.
- Rate-limit hover sounds (one per 80 ms), skip them on touch, and mute when the tab is hidden.
- Acceptance: no sound before the user opts in; no console errors on first load; the toggle state survives reload.

### Phase 6 — Sakuga VFX (selective)

- Install only `button`, `toggle`, `toast` and `tooltip` from `finktheartist/sakuga-vfx` (shadcn CLI installs into `public/sakuga-vfx/`).
- Load them with `next/script` (`lazyOnload`) or on first interaction. Load the toggle only on pages that use it; if its \~500 KB weight is not justified, build a CSS toggle instead and note it.
- Map the `--sk-*` variables to the site tokens so effects render amber and ink. Add `types/sakuga.d.ts` JSX typings.
- Wire: D-Mail button (`sakuga-button`), D-Mail feedback (`sakuga-toast`), sound/theme toggles (`sakuga-toggle` or the CSS fallback). Keep a native, accessible fallback underneath every one of them.
- Inspect `core.js` for a lettering on/off option; follow `DESIGN.md` §4.4.
- Verify the effects canvas does not render over the sticky header in a bad way.
- Acceptance: with scripts for Sakuga blocked, every control still works; reduced motion disables the effects; no layout shift when the scripts load.

### Phase 7 — Copy, references and easter eggs

- Apply the theme language table in `DESIGN.md` §2: tags as attractor fields, "Send D-Mail", toast copy, footer `El Psy Kongroo`, the 404 copy with meter at `0.000000`, theme toggle aria labels (Alpha/Beta), "Observing…" pending state.
- Implement at most the three easter eggs listed (meter click cycle, `kongroo` typed sequence, console greeting). The key listener must ignore inputs and textareas.
- Acceptance: one wink per screen at most; no quote dumps; copy reads dry and precise.



### Phase 8 — Theme verification, accessibility and performance

- **Theme matrix (required):** for every route in the repo (home, Lab Notes list and a post, Experiments list and a detail page, About, Gadgets, D-Mail, 404, and any others you find), check dark and light at 390 px and 1280 px. Use Playwright as a dev dependency if it installs cleanly and capture screenshots; otherwise do a manual walkthrough and record findings. Look for invisible text, low contrast, flashes of the wrong theme, unthemed borders, broken images, unreadable code blocks, and unthemed effects (grain, shader, glow, cursor, Sakuga, spine, meter).
- Test these scenarios and fix anything broken: first visit with OS dark, first visit with OS light, switching mid-session, hard reload on a deep page, theme sync across two tabs, reduced motion on.
- Make code-block syntax highlighting work in both themes with AA-readable palettes.
- Run Lighthouse (mobile) against the home page, an archive list, a post page and the 404 in both themes. Targets are in `DESIGN.md` §8. Fix regressions.
- Verify: focus rings, skip link, landmarks, 44 px touch targets, reduced-motion behaviour.
- Dynamically import OGL, Matter.js and Sakuga loaders so none block first paint. Decide whether Matter.js tech chips stay; if kept, load only on About and pause when offscreen.
- Add or extend Node tests in `tests/` for: label mapping, `useScramble` reduced-motion behaviour (unit-level), `sfx` opt-in default (off), theme resolution logic (stored choice beats system, system follows OS), and that routes and slugs are unchanged.
- Acceptance: the theme matrix has no defects left, and the report includes the table of routes checked.

### Phase 9 — Credits and docs

- Update `SOURCES_AND_CREDITS.md`: add Sakuga VFX (MIT), ZzFX (MIT), Nixie One (SIL OFL), Insposite as an inspiration reference, and any other new source. Remove the HxH section and Dribbble entries that no longer apply. Keep the React Bits Pro and React Bits attributions.
- Update `README.md` to describe the current site, theme, sound opt-in, and how to run, lint, test and build. Remove stale statements (next-themes, Unsplash).

## Final report (required)

End with a concise report containing:

1. What changed, per phase, with commit hashes.
2. Results of lint, typecheck, tests, build, and Lighthouse scores before and after, plus the route-by-theme verification table.
3. How you kept the 75/25 balance (what you cut or toned down), plus assumptions and judgement calls (route transition method, Sakuga components kept or dropped, Matter.js decision, lockfile handling).
4. Anything in `DESIGN.md` you could not implement and why.
5. A short list of sounds to retune by ear in the ZzFX designer.
6. Any licence or attribution risks you noticed (for example, third-party assets or template terms).



Start with Phase 1 now.



also my github is [https://github.com/xoabi/abyzz-blog](https://github.com/xoabi/abyzz-blog) just so you know, when pushing and other modifications are required.



i hope youre gonna do it in wsl.
