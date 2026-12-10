# abyzz blog

Personal notes on digital forensics, incident response, security tooling and experiments by Abijith Anna. The site uses Next.js, React, TypeScript, Tailwind CSS and MDX. Reading settings and playback preferences are saved in the browser.

The author's bio and selected CTF placements are at `/profile`.
Set optional `DISCORD_USER_ID` to link the Discord ticket to a numeric profile ID. With no ID, the ticket copies the username.

## Run and verify

Use Node.js 22.18 or later in the 22.x series and npm. Run the commands in this checkout.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Use `npm run dev:warm` in place of `npm run dev` to compile the pages, entries and tag routes at startup. Wait for the warmup summary before opening the site. Pass `-- --port 3001` to use a different port.

Run the release checks as follows.

```bash
export NEXT_PUBLIC_SITE_URL=http://localhost:3000
npm run lint
npx --no-install next typegen
npm run typecheck
npm test
npm run build
npm run start
```

## Environment and deployment

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public origin for canonical URLs, the sitemap, robots and social metadata. Development defaults to `http://localhost:3000`. Production builds require a valid origin and reject `example.com`. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Optional address for D-Mail. Visitors can copy it or open their email client. |
| `NEXT_PUBLIC_PLAYER_DEMO` | Set to `1` in development to replace the playlists with three synthetic tones. |

Cloudflare Pages uses the **Next.js (Static HTML Export)** preset, `main` as the production branch, `npm run build` as the command, and `out` as the output directory. Leave the root directory blank and set `NEXT_PUBLIC_SITE_URL` to the public HTTPS origin. Pages supplies `CF_PAGES=1`, which selects the static build. To reproduce it locally, run `CF_PAGES=1 NEXT_PUBLIC_SITE_URL=http://localhost:3000 npm run build`.

Pages picks the daily homepage writeups at build time. To refresh the site after midnight in Kolkata, create a Pages deploy hook for `main` under **Settings → Build**. Store its URL in the GitHub repository's **Settings → Secrets and variables → Actions** as the secret `CLOUDFLARE_PAGES_DEPLOY_HOOK`. The **Refresh Cloudflare Pages** workflow calls it at 00:05 Asia/Kolkata and can also be run manually.

GitHub Actions checks both production builds. The usual `npm run build` and `npm run start` retain the Next.js server and its hourly homepage revalidation for local production testing.

## Author content

```bash
npm run new:entry -- notes "Recovering a timeline"
npm run new:entry -- notes "A take on an inspection tool" --kind take
npm run new:entry -- experiments "Testing a parser"
```

The command writes an MDX draft with a stable ID, today's date, a revision list and an empty tag list. It refuses to overwrite an existing slug. Add the summary, tags and article body. The filename determines the URL. Set `draft: false` to publish and redeploy. Production routes, indexes and sitemap omit drafts. Optional `annotations` appear in the article margin on wide screens and inline on narrow screens.

| Folder | Contents |
| --- | --- |
| `app/` | Route pages, metadata, crawler files, typography and shell CSS |
| `components/` | Editorial layout, reader controls, the meter, playback and D-Mail |
| `content/notes/` and `content/experiments/` | Lab Notes and Experiments in MDX |
| `content/music.json` | Alpha and Beta track metadata |
| `lib/` | Content loaders, settings, rendering and shared domain logic |
| `public/` | App icons, share image and served visual assets |
| `scripts/` and `tests/` | Authoring commands and automated verification |

## Browser checks

Set `PHASE12_URL` to the running preview. Install Chromium with `npx playwright install chromium` or set `PHASE12_BROWSER=msedge` to use an existing Edge installation. Run individual suites with `node tests/browser/<suite>.mjs`.

- `launch` checks production canonical links, icons, the manifest, sitemap, robots and draft exclusion.
- `stage-g-accessibility` checks both accents in default, settings-open and player-open states with axe-core.
- `stage-g-matrix` and `zoom-layout` check responsive geometry. `stage-f` includes the editorial tells scan.
- `stage-g-motion`, `navigation`, `transition-visibility` and `stage-e` cover motion, playback and route changes. `PHASE12_PRODUCTION=1` enables the player network-order check.
- `test:browser` compares against the local Phase 12 mock. The mock files live under `docs/design-reference/`.

Windows Prefetch Notes is published. Browser sweeps that also cover an experiment use a local QA build with the example experiment temporarily published. Run those sweeps with `PHASE12_PUBLISHED_FIXTURE=1` and restore the example experiment to a draft after the test.

Playwright output goes to `abyzz-blog-browser-artifacts` inside the OS temporary directory. Passed suites delete their output. Failed suites keep up to 20 files in total. Run `npm run clean:artifacts -- --dry-run` to preview the allowlist and `npm run clean:artifacts` after stopping the preview to clear generated artifacts.


## Lab Members

Get consent before adding someone to Lab Members. Add entries in consent order
with `npm run new:member -- "Name" https://site "One-line tagline"`. The list is
stored in `content/members.json`. Add a `blog` HTTPS URL to prefer it over the
member's main site for the Visit button.

[Design record](DESIGN.md) · [Sources and credits](SOURCES_AND_CREDITS.md)

## Obsidian drafts

Lab Notes defaults to `kind: note`. A Take adds `subject`, a one-line
`verdict` of at most 140 characters, `stance: alpha | beta | mixed`, and an
optional `released` date. Dates stay in ISO format in frontmatter and display
as DD/MM/YYYY. The public metadata indexes are `/notes/index.json` and
`/experiments/index.json`. Lab Notes can be filtered by entry type and
tags. Experiments groups CTF writeups by event and also supports field,
difficulty, tags, and metadata search.

Run `npm run import:obsidian -- --audit-only` for a read-only inventory of the
configured KPMG and Zephyr folders. The ignored report at
`docs/reference/import-report.md` records fidelity counts, attachment references
and the locations of possible credentials, flags and IP addresses.

For reviewed Markdown notes, specify the vault and the folder explicitly:

```bash
npm run import:obsidian -- --vault /path/to/vault --notes notes-folder
```

Repeat `--notes` for another folder. The importer reads Obsidian's attachment
settings. Local experiments live under `content/_drafts/experiments/` and appear in
development. Media at `/_drafts/` comes from a development-only route.
Set `edited: true` to keep a draft under manual control.

Run `npm run publish:entry -- <slug>` after reviewing the note and its images.
The command scans the Markdown for credentials, moves the note and referenced
media to their public paths, and prints Git review commands. Run
`npm run unpublish:entry -- <slug>` to move it back. Both commands leave
committing and deployment to the author.

Only publish an edited, reviewed copy for a challenge that has ended or been retired
and whose event rules allow writeups. Move approved assets into a reviewed public
location with the same entry structure when preparing a publication.
