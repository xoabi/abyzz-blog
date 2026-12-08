# Sources and credits

## Fonts and artwork

- EB Garamond and EB Garamond Initials F2 supply the text, headings and drop initials. The local WOFF2 subsets ship with the SIL Open Font License. [EB Garamond](https://github.com/google/fonts/tree/main/ofl/ebgaramond) · [EB Garamond Initials](https://github.com/georgd/EB-Garamond-Initials)
- Handjet supplies proportional controls and labels. The self-hosted Latin subset is from Google Fonts Handjet 2.003. Its shared pixel glyph uses one rectangle in place of four identical overlapping outlines, preserving the weight axis and advance widths. A Japanese-only DotGothic16 subset covers Japanese glyphs, and Doto supplies the roundness-adjustable numerals. These fonts ship under the SIL Open Font License. [Handjet](https://github.com/google/fonts/tree/main/ofl/handjet) · [DotGothic16](https://github.com/google/fonts/tree/main/ofl/dotgothic16) · [Doto](https://github.com/google/fonts/tree/main/ofl/doto)
- Divergence meter lettering is BO NX by Black Ore Design, copyright 5pb./Nitroplus. This unlicensed fan font is used in small subsets on a non-commercial personal site and will be removed on request. [Max's Divergence Meter credits](https://github.com/zyf722/Max-s-Divergence-Meter#credit)
- Schematic wallpaper source unknown. Uploaded by the author and will be removed or replaced on request.
- The lab badge is the author's vectorisation of the franchise lab emblem. It will be removed or replaced on request. The site icons and Open Graph preview use that artwork.

## Interaction and audio

- The worldline trace was implemented for this blog. Cursify's canvas cursor inspired the trailing-line interaction. [Cursify canvas cursor](https://cursify.ui-layouts.com/components/canvas-cursor)
- ZzFX by Frank Force provides synthesized interface sounds under the MIT licence. [ZzFX source](https://github.com/KilledByAPixel/ZzFX) · [Bundled licence](lib/ZzFX-LICENSE.txt)
- D-Mail button and toast effects adapt Justin Finkelman's Sakuga VFX under the MIT licence. [Pinned Sakuga VFX source](https://github.com/finktheartist/sakuga-vfx/tree/58e1fae697fde98957d4bdad21e9ae8184bed7bf) · [Bundled licence](public/sakuga-vfx/LICENSE)
- Audio is streamed from YouTube embeds. Track titles, artists and video IDs are recorded in `content/music.json`. [YouTube Terms of Service](https://www.youtube.com/t/terms) · [Google Privacy Policy](https://policies.google.com/privacy)
- The blog began with the React Bits Pro Portfolio template. Early pointer work drew on React Bits Target Cursor. [Portfolio template](https://pro.reactbits.dev/docs/templates/portfolio-template) · [React Bits Pro licence](https://pro.reactbits.dev/license) · [React Bits Target Cursor](https://reactbits.dev/animations/target-cursor)

## Publishing and verification

Next.js, React, Tailwind CSS, MDX and gray-matter render the site and its content. Rehype Highlight uses highlight.js for server-rendered syntax. Playwright, axe-core and Lighthouse support the release checks. [Next.js](https://nextjs.org/) · [Rehype Highlight](https://github.com/rehypejs/rehype-highlight) · [Playwright](https://github.com/microsoft/playwright) · [axe-core](https://github.com/dequelabs/axe-core) · [Lighthouse](https://github.com/GoogleChrome/lighthouse)
