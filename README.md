# abyzz blog

A personal cybersecurity blog by Abijith Anna, with lab notes, investigation
writeups, and interface concepts. Built with Next.js, React, Tailwind CSS, and MDX.

The site follows the system colour scheme by default. The header control can
pin light or dark, or return to System. Sound starts off. The header sound
button enables short, synthesized cues and remembers the choice on that browser.
The divergence meter alternates between `1.048596` and `0.571024`.
Reduced motion skips the digit roll and other decorative movement.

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

## Browser checks

`npm run test:browser` captures both themes at widths of 390 and 1280 pixels.
Run it against a local preview with `PHASE8_URL` set to its origin. In a temporary
copy, publish both sample entries, give both a `windows` tag and fenced code
examples, and build with `NEXT_PUBLIC_CONTACT_EMAIL=phase8@example.invalid`.
Run `npx playwright install chromium` for the default browser, or set
`PHASE8_BROWSER=msedge` to use an installed Edge on Windows. The default output
directory is `.dist/phase8`.

[Design specification](DESIGN.md) · [Sources and credits](SOURCES_AND_CREDITS.md)
