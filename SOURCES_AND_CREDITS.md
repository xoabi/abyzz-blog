# Design Sources, Components, Libraries, and Credits

Repository: [xoabi/abyzz-blog](https://github.com/xoabi/abyzz-blog)

Inventory checked: November 26, 2026.

This document records the sources identifiable from the repository, its credits,
imports, configuration, and direct dependencies. It is not a complete historical
browsing log: undocumented inspiration and the original provenance of every local
asset cannot be verified. During the review-and-fix work in this chat, the assistant
worked from the existing repository; external source links were researched afterward
for this inventory.

## 1. Main design and template sources

| Resource                 | Role in this project                                                                                                                  | Website / source                                                                                                                                       | Evidence and confidence                                                                                                                                                                            |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React Bits Pro Portfolio | Apparent base portfolio template, including its layout, shader backdrop, portrait effects, navigation, cards, and animation structure | [Template](https://pro.reactbits.dev/docs/templates/portfolio-template) · [GitHub](https://github.com/DavidHDev/rbp-portfolio)                         | Strong evidence: the contact-card footer credits React Bits Pro, and the local README matches the portfolio template description. Individual component origins were not independently established. |
| React Bits               | Animated React component collection; likely source of the Target Cursor implementation                                                | [Website](https://reactbits.dev) · [Target Cursor](https://reactbits.dev/animations/target-cursor) · [GitHub](https://github.com/DavidHDev/react-bits) | The local cursor closely matches the named component and its configuration. Attribution is inferred from that match; a source URL is not recorded in the local component.                          |
| Dribbble                 | Placeholder project mockup images                                                                                                     | [Website](https://dribbble.com)                                                                                                                        | Explicitly credited in `components/projects/projects.tsx`, which contains six Dribbble CDN URLs. Individual artists and original shot pages are not recorded.                                      |

## 2. Animation, interaction, and graphics libraries

These libraries are declared in `package.json` and imported by project components.
The version column shows the declared range, not necessarily the exact installed version.

| Library                     | Declared version | Used for                                                                                      | Website / documentation                                     | GitHub                                                                    |
| --------------------------- | ---------------- | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------- |
| Motion for React (`motion`) | `^12.23.26`      | Entrance animations, springs, hover interactions, layout transitions, and animated navigation | [Motion](https://motion.dev)                                | [motiondivision/motion](https://github.com/motiondivision/motion)         |
| GSAP (`gsap`)               | `^3.15.0`        | Target Cursor movement, corner animations, spinning, and animation timelines                  | [GSAP](https://gsap.com)                                    | [greensock/GSAP](https://github.com/greensock/GSAP)                       |
| Lenis (`lenis`)             | `^1.3.23`        | Smooth-scroll implementation in `components/layout/smooth-scroll.tsx`                         | [Lenis](https://lenis.darkroom.engineering)                 | [darkroomengineering/lenis](https://github.com/darkroomengineering/lenis) |
| OGL (`ogl`)                 | `^1.0.11`        | WebGL rendering for the flow shader and portrait morph                                        | [Documentation and examples](https://github.com/oframe/ogl) | [oframe/ogl](https://github.com/oframe/ogl)                               |
| Matter.js (`matter-js`)     | `^0.20.0`        | Physics simulation for the technology chips in the stack component                            | [Matter.js](https://brm.io/matter-js/)                      | [liabru/matter-js](https://github.com/liabru/matter-js)                   |

An implementation existing in the repository does not mean it is mounted on every
page. For example, smooth-scroll support exists, but its presence as a dependency
alone does not establish that the active provider tree enables it.

## 3. Icons and logos

| Resource                                  | Used for                                                                                                        | Website                                                                         | GitHub                                                                    |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Lucide React (`lucide-react`, `^0.562.0`) | Interface icons, arrows, theme controls, contact controls, and project icons                                    | [Lucide](https://lucide.dev)                                                    | [lucide-icons/lucide](https://github.com/lucide-icons/lucide)             |
| Simple Icons                              | Brand and technology logos loaded from `cdn.simpleicons.org` in the education, experience, and stack components | [Simple Icons](https://simpleicons.org)                                         | [simple-icons/simple-icons](https://github.com/simple-icons/simple-icons) |
| SVGL                                      | Figma logo referenced by the stack component                                                                    | [SVGL](https://svgl.app) · [Referenced SVG](https://svgl.app/library/figma.svg) | [pheralb/svgl](https://github.com/pheralb/svgl)                           |

## 4. Typography

These fonts are imported in `app/layout.tsx` through `next/font/google`.

| Font       | Role                                 | Reference                                                                                                           |
| ---------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Geist Sans | Main sans-serif font                 | [Google Fonts](https://fonts.google.com/specimen/Geist) · [Geist GitHub](https://github.com/vercel/geist-font)      |
| Geist Mono | Monospaced labels and technical text | [Google Fonts](https://fonts.google.com/specimen/Geist+Mono) · [Geist GitHub](https://github.com/vercel/geist-font) |

The divergence meter uses original SVG tubes, wire fallbacks, and decimal
artwork. Its lit digits, dim cathodes, and mesh use BONX Medium, Silhouette,
and Frame, respectively. The site owner supplied the OTF files. The meter-only
WOFF2 subsets retain the files' 5pb./Nitroplus copyright and rendat / Black
Ore Design credits. The layering reference is
[Max's Divergence Meter](https://github.com/zyf722/Max-s-Divergence-Meter#credit).

## 5. Framework, styling, and content stack

| Package                | Declared version | Purpose                                                                  | Website / source                                                                     | GitHub                                                                    |
| ---------------------- | ---------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| `react`                | `19.2.3`         | Component framework                                                      | [React](https://react.dev)                                                           | [facebook/react](https://github.com/facebook/react)                       |
| `react-dom`            | `19.2.3`         | DOM rendering and portals, including the custom cursor portal            | [React DOM](https://react.dev/reference/react-dom)                                   | [facebook/react](https://github.com/facebook/react)                       |
| `next`                 | `^16.3.3`        | App Router, page rendering, routing, metadata, fonts, and image handling | [Next.js](https://nextjs.org)                                                        | [vercel/next.js](https://github.com/vercel/next.js)                       |
| `tailwindcss`          | `^4`             | Utility CSS and styling                                                  | [Tailwind CSS](https://tailwindcss.com)                                              | [tailwindlabs/tailwindcss](https://github.com/tailwindlabs/tailwindcss)   |
| `@tailwindcss/postcss` | `^4`             | Tailwind integration with PostCSS                                        | [Integration documentation](https://tailwindcss.com/docs/installation/using-postcss) | [tailwindlabs/tailwindcss](https://github.com/tailwindlabs/tailwindcss)   |
| `@mdx-js/mdx`          | `^3.1.1`         | Compile/evaluate MDX content for archive and operation pages             | [MDX](https://mdxjs.com)                                                             | [mdx-js/mdx](https://github.com/mdx-js/mdx)                               |
| `gray-matter`          | `^4.0.3`         | Parse Markdown frontmatter                                               | [Documentation](https://github.com/jonschlinkert/gray-matter)                        | [jonschlinkert/gray-matter](https://github.com/jonschlinkert/gray-matter) |

## 6. Development and verification tools

| Tool / package                | Declared version             | Purpose                                                            | Source                                                                                        |
| ----------------------------- | ---------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| TypeScript (`typescript`)     | `^5`                         | Static type checking                                               | [Website](https://www.typescriptlang.org) · [GitHub](https://github.com/microsoft/TypeScript) |
| ESLint (`eslint`)             | `^9`                         | Code linting                                                       | [Website](https://eslint.org) · [GitHub](https://github.com/eslint/eslint)                    |
| `eslint-config-next`          | `16.1.1`                     | Next.js and React lint rules                                       | [Next.js repository](https://github.com/vercel/next.js)                                       |
| Prettier (`prettier`)         | `^3.7.4`                     | Formatting                                                         | [Website](https://prettier.io) · [GitHub](https://github.com/prettier/prettier)               |
| `prettier-plugin-tailwindcss` | `^0.7.2`                     | Tailwind class ordering                                            | [GitHub](https://github.com/tailwindlabs/prettier-plugin-tailwindcss)                         |
| `@types/node`                 | `^20`                        | Node.js type declarations                                          | [DefinitelyTyped](https://github.com/DefinitelyTyped/DefinitelyTyped)                         |
| `@types/react`                | `^19`                        | React type declarations                                            | [DefinitelyTyped](https://github.com/DefinitelyTyped/DefinitelyTyped)                         |
| `@types/react-dom`            | `^19`                        | React DOM type declarations                                        | [DefinitelyTyped](https://github.com/DefinitelyTyped/DefinitelyTyped)                         |
| `@types/matter-js`            | `^0.20.2`                    | Matter.js type declarations                                        | [DefinitelyTyped](https://github.com/DefinitelyTyped/DefinitelyTyped)                         |
| Node.js                       | Not pinned in `package.json` | JavaScript runtime and built-in regression test runner             | [Website](https://nodejs.org) · [GitHub](https://github.com/nodejs/node)                      |
| npm                           | Not pinned in `package.json` | Dependency installation and project scripts used during the review | [Documentation](https://docs.npmjs.com) · [GitHub](https://github.com/npm/cli)                |
| Git                           | Not pinned in `package.json` | Repository inspection and diff checks                              | [Website](https://git-scm.com) · [GitHub](https://github.com/git/git)                         |

The repository also contains `pnpm-lock.yaml`; its presence does not establish
that pnpm was used during this chat. The dependency lists above cover every direct
package in `package.json`. Transitive dependencies are recorded in the lockfiles.

## 7. Project mockup image URLs

These are the exact image references in `components/projects/projects.tsx`.
The labels are the template's local project names, not verified names of the
original Dribbble shots or their creators.

- Loom: [Image](https://cdn.dribbble.com/userupload/46128964/file/b92b9d268dd928642ca94bd49e32923a.jpg?resize=752x497&vertical=center)
- Atlas Studio: [Image](https://cdn.dribbble.com/userupload/24599416/file/original-1ae5075dcd129aebb16bdbca24b41ac7.png?resize=1024x768&vertical=center)
- Rhythm: [Image](https://cdn.dribbble.com/userupload/47357856/file/75841fa59f32f05ca6c5ddf02d08dfe6.png?resize=1024x768&vertical=center)
- Groove: [Image](https://cdn.dribbble.com/userupload/43955214/file/original-d4cde1de803e84b97d8892e3444c04b0.png?resize=1024x768&vertical=center)
- Fieldnote: [Image](https://cdn.dribbble.com/userupload/30310902/file/original-621e7fe47be9d11ee14544456c693bec.png?resize=1024x768&vertical=center)
- Talkback: [Image](https://cdn.dribbble.com/userupload/16560717/file/original-c6f745d50302d66609bfe080f99f5396.png?resize=1024x768&vertical=center)

## 8. Local design work and assets with incomplete provenance

- The Hunter × Hunter theme uses Spider, Chain, and Hunter labels, route accents,
  decorative presence components, and local masks. The repository does not establish
  which external websites or references inspired each customization.
- `public/hxh/phantom-spider-mask.png`: original artist/source is not recorded.
- `public/hxh/kurapika-chain-mask.svg`: original artwork/reference source is not recorded.
- Local portraits, social SVGs, and app icons should not be assigned an original
  creator solely from their filenames. Per-asset source attribution is incomplete.
- The flow shader and portrait morph are local implementations using OGL. The
  template match supports the overall attribution above, but does not establish
  the independent origin of every shader or visual effect.
- Custom CSS keyframes and browser APIs also implement effects locally. They do
  not imply use of another component website.

## 9. Mentioned or configured, but not established as used

- **shadcn/ui:** appears as a technology-chip label. This is not evidence that
  shadcn/ui components were installed or used to build the site.
- **Unsplash:** `images.unsplash.com` is allowed in `next.config.ts`, and the
  README mentions it. The checked components do not establish an active Unsplash
  image reference. [Website](https://unsplash.com)
- **next-themes:** mentioned in the README, but absent from direct dependencies.
  The current project uses its local theme provider.
- **Aceternity UI, Magic UI, Awwwards, and other inspiration galleries:** no
  attributable usage was found in the checked source and credits. They are not
  listed as sources used for this project.
- Social links to LinkedIn and X are contact placeholders, not design-source credits.

## 10. Evidence locations

- `package.json`: all direct runtime and development packages.
- `package-lock.json` and `pnpm-lock.yaml`: dependency lockfiles.
- `README.md`: base template description and feature list; some statements describe
  the original scaffold rather than the current implementation.
- `components/contact/contact-card.tsx`: React Bits Pro credit.
- `components/ui/target-cursor.tsx`: GSAP cursor implementation.
- `components/layout/smooth-scroll.tsx`: Lenis implementation.
- `components/hero/portrait-morph.tsx` and `components/shaders/shader-flow.tsx`: OGL effects.
- `components/about/stack.tsx`: Matter.js, Simple Icons, and SVGL references.
- `components/about/education.tsx` and `components/about/experience.tsx`: Simple Icons references.
- `components/projects/projects.tsx`: Dribbble credit and image URLs.
- `app/layout.tsx`: font imports.
- `lib/archive.ts`, `lib/operations.ts`, and article routes: gray-matter and MDX usage.
- `tests/content.test.mjs`: Node.js regression checks added during the review.

This inventory records attribution evidence; it does not replace the upstream
licenses or supply missing artist credits.
