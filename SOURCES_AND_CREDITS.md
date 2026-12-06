# Sources and credits

## Template and interaction

- The blog began from the React Bits Pro Portfolio template. Adapted template code remains. Review the original purchase terms before distributing that source. [Portfolio template](https://pro.reactbits.dev/docs/templates/portfolio-template) · [React Bits Pro license](https://pro.reactbits.dev/license)
- The desktop pointer brackets adapt the Target Cursor from React Bits. [Target Cursor documentation](https://reactbits.dev/animations/target-cursor) · [React Bits repository](https://github.com/DavidHDev/react-bits)
- GSAP animates the pointer brackets and shares a ticker with Lenis for smooth scrolling. Motion supports smaller interface animations. Lucide supplies interface icons. [GSAP](https://gsap.com/) · [Lenis](https://github.com/darkroomengineering/lenis) · [Motion](https://motion.dev/) · [Lucide](https://lucide.dev/)
- The button and toast effects adapt Justin Finkelman's Sakuga VFX under the MIT license. The license and adaptation notes ship with the scripts. [Pinned Sakuga VFX source](https://github.com/finktheartist/sakuga-vfx/tree/58e1fae697fde98957d4bdad21e9ae8184bed7bf) · [Bundled license](public/sakuga-vfx/LICENSE) · [Adaptation notes](public/sakuga-vfx/README.md)
- The sound generator adapts Frank Force's ZzFX under the MIT license. Presets in `lib/sfx.ts` synthesize the sounds in the browser. [ZzFX source](https://github.com/KilledByAPixel/ZzFX) · [Bundled license](lib/ZzFX-LICENSE.txt)
- Cursify's canvas cursor inspired the worldline trace. The blog implements the drawing and motion directly. [Cursify canvas cursor](https://cursify.ui-layouts.com/components/canvas-cursor)

## Type, artwork, and inspiration

- EB Garamond, DotGothic16, and Doto supply editorial text, controls, and index numbers. Their SIL Open Font Licenses ship beside the local font files. [EB Garamond](https://github.com/google/fonts/tree/main/ofl/ebgaramond) · [DotGothic16](https://github.com/google/fonts/tree/main/ofl/dotgothic16) · [Doto](https://github.com/google/fonts/tree/main/ofl/doto)
- Drop capitals use the foreground glyphs from EB Garamond Initials F2, subset and packaged as WOFF2. [EB Garamond Initials](https://github.com/georgd/EB-Garamond-Initials) · [Bundled OFL](app/fonts/garamond-initials-LICENSE.txt)
- Schematic wallpaper: source unknown, uploaded by the author; will be removed or replaced on request.
- Divergence meter lettering: BO NX by Black Ore Design, copyright 5pb./Nitroplus. Unlicensed fan font used on a non-commercial personal site; will be removed on request. [Max's Divergence Meter credits](https://github.com/zyf722/Max-s-Divergence-Meter#credit)
- The static grain uses Spamrakuen's dissolve noise texture, released under CC0. Gadget placeholders are drawn locally in CSS. [Dissolve Noise Texture](https://commons.wikimedia.org/wiki/File:256x256_Dissolve_Noise_Texture.png)
- Insposite and Emil Kowalski's site were references for layout and motion. The divergence readings and selected interface labels reference *Steins;Gate*. [Insposite](https://www.insposite.com/) · [Emil Kowalski](https://emilkowal.ski/)
- The repository retains unused template portraits and social icons in `public/`. Their individual sources remain unverified. Inactive education and experience components retain references to the Simple Icons CDN. [Simple Icons](https://simpleicons.org/)

## Publishing and verification

- Next.js and React render the app. Tailwind CSS provides utilities. MDX and gray-matter load articles and their frontmatter. [Next.js](https://nextjs.org/) · [React](https://react.dev/) · [Tailwind CSS](https://tailwindcss.com/) · [MDX](https://mdxjs.com/) · [gray-matter](https://github.com/jonschlinkert/gray-matter)
- Rehype Highlight and lowlight use MIT licenses. Highlight.js uses the BSD 3-Clause license. Syntax highlighting runs during server rendering. [Rehype Highlight](https://github.com/rehypejs/rehype-highlight) · [lowlight](https://github.com/wooorm/lowlight) · [Highlight.js](https://github.com/highlightjs/highlight.js)
- Playwright checks routes, themes, and interactions in development under the Apache 2.0 license. Lighthouse measures accessibility, performance, and best practices. [Playwright](https://github.com/microsoft/playwright) · [Lighthouse](https://github.com/GoogleChrome/lighthouse)
