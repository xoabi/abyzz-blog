---
tags: ["ctf", "zephyr"]
title: "steg watch out"
id: "EX-098B4C"
event: "KPMG CTF '26"
ctf: "KPMG CTF '26"
category: crypto
field: crypto
summary: "A mislabeled image required checking its JPEG structure and repairing inconsistent dimensions in a working copy."
status: ended
draft: false
challengeNumber: 2
---

## Exact extraction layout

Coordinates below use the usual image convention: `(0, 0)` is the top-left pixel, `x` increases to the right, and `y` increases downward. For this image, the last valid coordinate on either axis is 1253.

| Fragment order | Edge | Starting pixel | Direction | Pixel step | Length byte | Text |

| --- | --- | --- | --- | ---: | --- | --- |

| 1 | Top | `(0, 0)` | Left to right | 12 | `0x0b` = 11 | `OWASP_TCET{` |

| 2 | Left | `(0, 1253)` | Bottom to top | 3 | `0x05` = 5 | `TIM3_` |

| 3 | Bottom | `(1253, 1253)` | Right to left | 6 | `0x05` = 5 | `4G41N` |

| 4 | Right | `(1253, 0)` | Top to bottom | 9 | `0x01` = 1 | `}` |

The metadata supplies the **sampling-step order** `12 → 3 → 6 → 9`. The verified fragments are on the top, left, bottom, and right edges respectively; treating those numbers only as conventional clock-face positions would give the wrong mapping.

For each edge:

1. Start at the specified corner, including that corner pixel.

2. Select every `step`-th pixel along the stated direction.

3. Extract the red-channel LSB using `red & 1`.

4. Group successive bits into bytes, with the first bit as the most significant bit.

5. Read the first byte as the fragment length.

6. Decode exactly that many following bytes as ASCII. Ignore the remaining edge data.

For example, the first eight sampled bits on the top edge are:

```text

00001011 = 0x0b = 11

```

The next eight are:

```text

01001111 = 0x4f = 'O'

```

The remaining payload bytes spell `WASP_TCET{`.

## Reproducible solver

Save the following as `solve.py`. It requires Python 3 and Pillow, and accepts the PNG path as its argument.

```python

import sys

from PIL import Image

def decode_edge(pixels, step):

bits = [pixel[0] & 1 for pixel in pixels[::step]]

data = bytes(

sum(bits[i + j] << (7 - j) for j in range(8))

for i in range(0, len(bits) - 7, 8)

)

return data[1:1 + data[0]].decode("ascii")

with Image.open(sys.argv[1]) as source:

image = source.convert("RGB")

w, h = image.size

edges = [

(

"top, left to right", 12,

[image.getpixel((x, 0)) for x in range(w)],

),

(

"left, bottom to top", 3,

[image.getpixel((0, y)) for y in range(h - 1, -1, -1)],

),

(

"bottom, right to left", 6,

[image.getpixel((x, h - 1)) for x in range(w - 1, -1, -1)],

),

(

"right, top to bottom", 9,

[image.getpixel((w - 1, y)) for y in range(h)],

),

]

chunks = []

for name, step, pixels in edges:

chunk = decode_edge(pixels, step)

print(f"{name}; step {step}: {chunk}")

chunks.append(chunk)

print("Flag:", "".join(chunks))

```

Run:

```bash

python -m pip install Pillow

python solve.py participant_package/clock_challenge.png

```

If already inside `participant_package`, pass `clock_challenge.png` instead.

### Verified output

```text

top, left to right; step 12: OWASP_TCET{

left, bottom to top; step 3: TIM3_

bottom, right to left; step 6: 4G41N

right, top to bottom; step 9: }

Flag: OWASP_TCET{TIM3_4G41N}

```

## Why the initial scan missed it

The payload is split across four edge-specific streams with different sampling intervals and directions. A normal contiguous row-by-row extraction interleaves the hidden bits with unrelated image bits, so it does not reconstruct the ASCII flag.

The clock metadata provided the useful sampling values. The description reinforced the time theme, but **51 was not needed as an extraction parameter** in the verified solution.

## Final flag

```text

OWASP_TCET{TIM3_4G41N}

```
