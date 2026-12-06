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

Run `npm run audio:sync` before starting the local server. The script copies
the named MP3s from `docs/reference/` to `public/audio/local/` under ASCII
filenames. The manifest stores only each track's title, artist, field, and slug.
Missing destination files are skipped. The player is hidden when no tracks are
available. These local recordings are excluded from Git and Vercel, and
deploy builds fail if they find files in the local audio directory.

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
compare the open panel with the panel mock and save the images under the excluded
`docs/reference/diffs/stage-c/`. Run `node tests/browser/navigation.mjs` to
check route geometry, `node tests/browser/meter.mjs` for meter modes and sound,
and `node tests/browser/reading-settings.mjs` for the maximum-spacing matrix and
preference sync.

With music demo mode active, run `node tests/browser/stage-e.mjs` for playback,
Media Session, persistence, and overlay checks. Run
`node tests/browser/player-fidelity.mjs` for the collapsed and expanded mock
comparisons under `docs/reference/diffs/player-fields/`.

[Design specification](DESIGN.md) Â· [Sources and credits](SOURCES_AND_CREDITS.md)
