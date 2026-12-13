# abyzz design record

## Editorial direction

abyzz is a personal notebook for digital forensics and security tooling. EB Garamond gives the articles and headings their print character. The evidence meter, file labels and schematic artwork carry the lab theme around the reading area. Pages share a sticky masthead, a matching footer rule and a consistent left-to-right reading order.

Lab Notes lives at /notes and Experiments at /experiments.

The interface uses one dark ground. Alpha (orange) and Beta (red) change the page accent independently of the music player's two playlists. The content frame uses 1360 px at the reference desktop widths and expands to 1900 px on ultra-wide layouts. Short pages reach the viewport footer. Narrow layouts stack the evidence tag and move entry annotations into the reading flow.

## Tokens and type

| Role | Value or token |
| --- | --- |
| Ground and raised surfaces | `--bg` #0C0A09 and `--bg-raised` #1A1511 |
| Text | `--ink` #F3EFE8 and `--ink-dim` #A89F94 |
| Alpha and Beta | #FF9A2E and #F47C6B |
| Decorative red and perforations | #B3261E and #7A6F63 |
| Evidence tag | Paper ink background with dark type and `--tag-caption-ink` |
| Article type | EB Garamond, weight 500, with 700 available in Reading settings |
| Headings | EB Garamond 700–800 |
| Controls and metadata | VT323, with DotGothic16 for Japanese glyphs |
| Digit controls and ordinals | Doto with the ROND axis resting at 50 |
| Drop initials | EB Garamond Initials F2 |
| Nixie lettering | Meter-only BO NX Medium, Silhouette and Frame subsets |

The three reading measures are 54ch, 66ch and 80ch. Reading settings support 85–140% text size, line and letter spacing, paragraph spacing, and stronger prose. Defaults use a 1.55 leading and 66ch measure. Truncated player labels use 1.3 leading and block padding so the descenders have room at every text setting. Both accents meet AA against the brightest theoretical wallpaper blend.

`--font-ui` uses the preloaded Latin VT323 regular face, based on the DEC VT320 terminal bitmap. UI labels have 24, 27 and 29 px base sizes. The masthead uses a 28 px base size at standard widths. Pixel text rounds to the device pixel grid after design and reading size adjustments. Labels use zero extra tracking, native weight and speed-oriented text rendering. The evidence tag rotates 2° as one piece, including its lettering and meter. DotGothic16 covers Japanese glyphs, and code uses a system monospace face.

At 1024 px and wider, `--scale` is 0.82. Desktop type, spacing, cut-outs and container sizes use this factor. The reading size control applies its 85–140% range to that baseline, with a 16 px floor for entry prose. Below 1024 px the factor is 1.

## Edges and controls

Solid surfaces use concave scoops. The masthead and footer use the same mirrored circuit with a central diamond. The homepage evidence tag hangs from this rule, with the cord following the edge of the hero on narrow screens. On phones, the Menu key opens the numbered navigation beneath the wordmark row. Entry index belts, pulley outlines, fine rule leaders, and the footer signal rails use the neutral perforation tone. The ruler track and player seek track use the same tone. The active ruler thumb and seek progress take the selected field accent. The scroll ruler reports document position and current article section. Focus adopts a visible accent outline. On phones the reading panel opens as a short bottom sheet with Text, Spacing and Display sections so the article stays visible as preferences change. The reading panel and player return focus to their own controls on Escape.

Note and experiment entries have collapsible contents at narrow widths, annotations and a Provenance section showing ID, Born, Status and Field. Their breadcrumbs contain the record ID and link to the experiment event when present. Topic tags are the only chips on those entries. D-Mail opens a local email composer. About me has a working platter dial with synthetic file signatures. The masthead iris and homepage lettering echo this instrument. The music key uses two cassette reels that turn during playback. The profile provides the author's bio and social tickets.

Lab Notes and Experiments share the belt catalogue and URL-synced filters. Experiments groups numbered challenges by event and field. Lab Notes Takes pair a subject and one-line verdict with a cut-out Alpha, Beta or Mixed stamp. Entry and ledger dates display as DD/MM/YYYY.

## Motion and sound

A session-only 900 ms sequence lights the meter tubes in order and turns the lab gear. A key or click skips it. Same-document transitions move the content while the masthead, wallpaper, player key and ruler remain stationary. The wide wallpaper drifts up to 40 px while scrolling. Index rows rise on entry, Doto numerals briefly change roundness on selection, the stub separates on press, and the nixie bloom flickers on digit change. Reading settings offers a custom SVG nib on fine pointers. Links and actions switch to the field accent. Text controls, code, drag handles and image zoom retain their native cursors.

Both the browser preference and Reading settings can suppress motion. When reduced motion is active, controls remain operable, route changes skip the animation, and meter values settle immediately. The app starts a native View Transition for the incoming content after the route commits.

ZzFX cues are opt-in. They indicate button interaction or state changes, and the meter uses a short lock sound per settled digit. The music player is independent. Open loads its controls and playback code. Play contacts the embed provider. The player pauses in a hidden tab and resumes on return only if it was previously playing. The synthetic dev playlist works offline.

## Deliberate design exceptions

| Exception | Reason |
| --- | --- |
| Nixie bloom | It depicts the light emitted inside a tube. Keep the effect inside the meter. |
| Serif display face | EB Garamond carries the notebook’s editorial hierarchy and masthead. Custom lowercase SVG lettering on the homepage draws in once on entry. |
| Pixel fonts | VT323 separates labels from prose, DotGothic16 covers Japanese glyphs, and Doto gives numeric displays a consistent voice. |
| Lab badge | The supplied vectorisation is the settings affordance and anchors the theme. The gear rotates inside the fixed outline. |
| Ruler readout | The temporary position label uses a plain raised rectangle so its compact text stays clear alongside the thin scroll track. |

Sources, licences and permissions are tracked in [Sources and credits](SOURCES_AND_CREDITS.md).
