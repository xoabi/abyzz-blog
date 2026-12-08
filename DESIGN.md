# abyzz design record

## Editorial direction

abyzz is a personal notebook for digital forensics and security tooling. EB Garamond gives the articles and headings their print character. The evidence meter, file labels and schematic artwork carry the lab theme around the reading area. Pages share a sticky masthead, two rule weights, a perforated footer and a consistent left-to-right reading order.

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
| Headings and wordmark | EB Garamond 700–800 |
| Controls and metadata | Proportional Handjet, with DotGothic16 for Japanese glyphs |
| Digit controls and ordinals | Doto with the ROND axis resting at 50 |
| Drop initials | EB Garamond Initials F2 |
| Nixie lettering | Meter-only BO NX Medium, Silhouette and Frame subsets |

The three reading measures are 54ch, 66ch and 80ch. Reading settings support 85–140% text size, line and letter spacing, paragraph spacing, and stronger prose. Defaults use a 1.55 leading and 66ch measure. Truncated player labels use 1.3 leading and block padding so the descenders have room at every text setting. Both accents meet AA against the brightest theoretical wallpaper blend.

`--font-ui` uses a preloaded Latin Handjet subset with its default element grid and shape, a variable weight axis, and a 129.625% face scale. UI text uses weight 500 where specified and 0.01em tracking. The swap fallback uses matched widths and vertical metrics. The Japanese-only DotGothic16 subset loads when Japanese glyphs need it. Code uses a system monospace face.

## Edges and controls

Solid surfaces use concave scoops. The masthead has a Scotch rule. Entry indexes use a perforated belt, numbered pulleys and dot leaders. The scroll ruler reports document position and current article section. Focus adopts a visible accent outline. The reading panel and player follow the same surface language and return focus to their own controls on Escape.

Entries have collapsible contents at narrow widths, annotations and a provenance section with the record ID, date, revision and source digest. D-Mail opens a local email composer and offers address copying when an address is configured. About, Lab Notes, Experiments, Gadgets and the profile use the same shell.

## Motion and sound

A session-only 900 ms sequence lights the meter tubes in order and turns the lab gear. A key or click skips it. Same-document transitions move the content while the masthead, wallpaper, player key and ruler remain stationary. The wide wallpaper drifts up to 40 px while scrolling. Index rows rise on entry, Doto numerals briefly change roundness on selection, the stub separates on press, and the nixie bloom flickers on digit change. The native cursor stays visible alongside the idle-aware canvas trace.

Both the browser preference and Reading settings can suppress motion. When reduced motion is active, controls remain operable, route changes skip the animation, and meter values settle immediately. The app starts a native View Transition for the incoming content after the route commits and uses one canvas for the pointer trace.

ZzFX cues are opt-in. They indicate button interaction or state changes, and the meter uses a short lock sound per settled digit. The music player is independent. Open loads its controls and playback code. Play contacts the embed provider. The player pauses in a hidden tab and resumes on return only if it was previously playing. The synthetic dev playlist works offline.

## Deliberate design exceptions

| Exception | Reason |
| --- | --- |
| Nixie bloom | It depicts the light emitted inside a tube. Keep the effect inside the meter. |
| Serif display face | EB Garamond carries the notebook’s editorial hierarchy and oversized wordmark. |
| Pixel fonts | Handjet separates labels from prose, DotGothic16 covers Japanese glyphs, and Doto gives numeric displays a consistent voice. |
| Lab badge | The supplied vectorisation is the settings affordance and anchors the theme. The gear rotates inside the fixed outline. |

Sources, licences and permissions are tracked in [Sources and credits](SOURCES_AND_CREDITS.md).
