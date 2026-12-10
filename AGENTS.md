Read DESIGN.md before any UI work and follow it.

Use npm and `package-lock.json`. Set `NEXT_PUBLIC_SITE_URL` for production builds. Create new articles as drafts with `npm run new:entry`. Keep supplied source artwork and mockups local.

The collections are `notes` and `experiments`. Browser tests use synthetic content and an isolated local-draft fixture directory.

Build in this checkout. Keep Playwright output under the shared OS temp directory and retain at most 20 failure files. Use the shared teardown helper in browser suites that save artifacts. Capture transition geometry in memory. Leave video and tracing off by default and retain any requested trace only on failure. Limit saved comparisons to 1920 px wide. Run `npm run clean:artifacts -- --dry-run` to preview the cleanup list.
