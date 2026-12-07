# abyzz blog

A personal cybersecurity blog by Abijith Anna, with lab notes, investigation
writeups, and interface concepts. Built with Next.js, React, Tailwind CSS, and MDX.

The editorial shell uses a dark palette, a schematic background, and local fonts.
The home index lists published Lab Notes. The gear badge opens Reading Settings
for type size, spacing, accent, motion, background art, and sound. Settings are
saved in the browser and sync between tabs.

## Run locally

Use Node.js 22.18 or later in the 22.x series and npm. The release checks ran
with Node.js 22.23.1 in Ubuntu on WSL.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Run the checks before starting the production server.

```bash
npm run lint
npx next typegen
npm run typecheck
npm test
npm run build
npm run start
```

`package-lock.json` is the lockfile for npm installs. The repository also retains
the earlier `pnpm-lock.yaml`.

## Pages and publishing

| Page | Route | Source |
| --- | --- | --- |
| Home | `/` | `app/page.tsx` |
| Lab Notes | `/archive`, `/archive/[slug]` | `content/archive/` |
| Experiments | `/operations`, `/operations/[slug]` | `content/operations/` |
| Attractor fields | `/tags/[tag]` | Tags on published articles |
| About | `/about` | `app/about/page.tsx` |
| D-Mail | `/about#d-mail` | `components/contact/` |
| Gadgets | `/projects` | `components/projects/projects.tsx` |
| Profile | `/license` | `app/license/page.tsx` |

Use the example MDX files in the two content directories as starting points.
The filename determines the slug. Entries marked `draft: true` are available
in development and excluded from production. Both examples are drafts.

Set `NEXT_PUBLIC_SITE_URL` to the public origin before building to configure
canonical URLs, sharing metadata, and the sitemap. Set
`NEXT_PUBLIC_CONTACT_EMAIL` to show the contact address and fill the recipient
when D-Mail opens the visitor's email app. An unset address opens a blank draft.

## Music player

The player loads playlist metadata from `content/music.json` and starts its
off-screen playback engine on Play. It pauses in a hidden tab and resumes on
return if it was playing before you left. An empty manifest hides the player.

Alpha and Beta are separate playlists. The player opens on Alpha after a
reload and remembers each field's position independently.

To preview it, put `NEXT_PUBLIC_PLAYER_DEMO=1` in the ignored `.env.local` or
run `NEXT_PUBLIC_PLAYER_DEMO=1 npm run dev` in WSL. Dev mode generates three
short tones in browser memory. Production builds exclude the demo.

## Browser checks

`npm run test:browser` compares the production home page and evidence tag
to the local Phase 12 HTML reference at 1280 × 980. It checks for overflow and
wordmark clearance from 320 to 1920 pixels.
Set `PHASE12_URL` to the local preview origin. The default is
`http://localhost:3000`. Install Chromium with `npx playwright install chromium`
or set `PHASE12_BROWSER=msedge` to use Edge. Set `PHASE12_STAGE=stage-c` to
compare the open panel with the panel mock. Run `node tests/browser/navigation.mjs` to
check route geometry, `node tests/browser/meter.mjs` for meter modes and sound,
and `node tests/browser/reading-settings.mjs` for the maximum-spacing matrix and
preference sync.

Run `node tests/browser/stage-e.mjs` against a preview with the regular music
manifest. It stubs the embed API. Set `PHASE12_DEMO=1` when testing the
development preview with demo tones. The separate `zoom-layout.mjs` script
checks the page shell across eleven viewport sizes.

Build in this checkout. Browser comparison files go to
`abyzz-blog-browser-artifacts` inside the OS temporary directory. Passed suites
delete their outputs on exit. Failed suites retain up to 20 files in total,
with comparison images at most 1920 px wide. Video and tracing are disabled
by default.

After stopping the preview and browser checks, run
`npm run clean:artifacts -- --dry-run` to preview cleanup and
`npm run clean:artifacts` to remove the listed generated paths.

[Design specification](DESIGN.md) Â· [Sources and credits](SOURCES_AND_CREDITS.md)
