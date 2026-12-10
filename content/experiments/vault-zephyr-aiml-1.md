---
id: "EX-3B9721"
title: "Luke, I Am Your Dimension!"
date: "2026-09-30"
event: "Zephyr CTF '26"
ctf: "Zephyr CTF '26"
category: aiml
field: aiml
summary: "A NumPy archive hid lower-dimensional structure that became visible after projection and orientation checks."
tags: ["pca","numpy","data-forensics"]
status: ended
draft: false
challengeNumber: 1
---

# Luke, I Am Your Dimension! — CTF Writeup

  

**Event:** OWASP_TCET CTF

**Category:** Forensics / Data Science (dimensionality reduction)

**Flag format:** `OWASP_TCET{...}`

**Flag:** `OWASP_TCET{pC4_dr0ps_th3_d1m3ns10ns}`

  

---

  

## Challenge Description

  

> An Imperial Stormtrooper tried to upload a secret 2D flag to the Cloud, but missed the target (as usual) and blasted it across multi-dimensions.

> Vader is furious. The Imperial IT department claims the data is lost forever.

> Rebel intelligence suspects otherwise. Slice through the signal, reduce the coordinate space, and reveal what the Empire missed.

  

**Provided file:** `data.npz`

  

## Key Hints in the Description

  

| Phrase | Meaning |

|---|---|

| "secret **2D** flag" | The real data is two-dimensional (an image or plot of text) |

| "blasted it across **multi-dimensions**" | It was embedded into a much higher-dimensional space |

| "**reduce the coordinate space**" | Dimensionality reduction, e.g. PCA |

| "Slice through the signal" | Project onto the axes that carry the variance |

  

---

  

## Step 1: Inspect the file

  

```python

import numpy as np

  

d = np.load("data.npz", allow_pickle=True)

for k in d.files:

    a = d[k]

    print(k, a.shape, a.dtype, a.min(), a.max())

```

  

Output:

  

```

embeddings (3027, 128) float64 -467.88... 488.11...

```

  

The archive holds a single array, `embeddings`: **3027 points in 128 dimensions**.

  

## Step 2: Find the true dimensionality

  

Center the data and take an SVD to see how many directions actually carry information.

  

```python

X = d["embeddings"]

Xc = X - X.mean(axis=0)

U, S, Vt = np.linalg.svd(Xc, full_matrices=False)

  

print(np.round(S[:8], 2))

```

  

```

[15746.63   579.14     0.       0.       0.       0.       0.       0.  ]

```

  

Only **two** singular values are non-zero and all the rest are exactly `0`. So the 3027 points sit on a flat **2D plane** inside 128D space. The 128 coordinates are just a linear embedding of a 2D picture (about 99.86% of the variance is on PC1 and 0.14% on PC2).

  

## Step 3: Project back down to 2D (PCA)

  

Project the centered data onto the top two principal components and scatter-plot it.

  

```python

import matplotlib.pyplot as plt

  

Y = Xc @ Vt[:2].T          # 3027 x 2

  

plt.figure(figsize=(18, 3))

plt.scatter(Y[:, 0], Y[:, 1], s=12, c="k")

plt.gca().set_aspect("equal")

plt.axis("off")

plt.savefig("flag.png", dpi=90)

```

  

The scatter plot draws the flag as dotted text, but it comes out **mirrored/rotated**.

  

## Step 4: Fix the orientation

  

PCA axis signs are arbitrary, since an eigenvector and its negative are equally valid. Flipping the signs of the axes gives the four possible orientations:

  

```python

for sx, sy in [(1, 1), (-1, 1), (1, -1), (-1, -1)]:

    plt.scatter(sx * Y[:, 0], sy * Y[:, 1], s=12, c="k")

```

  

Flipping **only the y-axis** (`sx=1, sy=-1`) gives readable text:

  

```

OWASP_TCET{pC4_dr0ps_th3_d1m3ns10ns}

```

  

## Flag

  

```

OWASP_TCET{pC4_dr0ps_th3_d1m3ns10ns}

```

  

Leetspeak decode: **"PCA drops the dimensions"**, which is exactly the technique used to solve it.

  

---

  

## Takeaways

  

- A `(N, D)` array of "embeddings" with a huge `D` may have a much lower **intrinsic dimensionality**. Check the singular values (or PCA's explained variance) first.

- If the singular values drop to zero after `k` components, the data is an exact linear embedding of a `k`-dimensional object, and plotting the top `k` PCs recovers it.

- PCA sign/rotation ambiguity means the recovered image may be flipped, so try the axis flips before concluding the method failed.

  

## Tools

  

Python 3, NumPy (SVD/PCA), Matplotlib
