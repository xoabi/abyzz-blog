---
id: "EX-598068"
title: "Watch Out"
date: "2026-09-30"
event: "Zephyr CTF '26"
ctf: "Zephyr CTF '26"
category: steg
field: steg
summary: "A PNG steganography challenge hid separate pieces along all four image borders."
tags: ["steganography","png","image-analysis"]
status: ended
draft: false
---

## The whole image was the wrong unit

The first pass missed the evidence because it treated the image uniformly. The source instead examines each border as its own ordered region. Direction around the frame affected how each piece was interpreted.

## Preserve orientation as evidence

Record which edge a fragment came from and in what order it was read. Keep the original image intact while trying different traversals on a copy. The resulting reconstruction can then be checked against both the visual layout and the individual extracted parts.
