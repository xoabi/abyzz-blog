---
id: "EX-D57E13"
title: "No Noise"
date: "2026-09-30"
event: "Zephyr CTF '26"
ctf: "Zephyr CTF '26"
category: reversing
field: reversing
summary: "An offline reverse-engineering exercise combined separately interpreted data fragments and checked the reconstruction against a digest."
tags: ["binary-analysis","encoding","hashing"]
status: ended
draft: false
---

## The fragments used different representations

The notes break the analysis into parts, including hexadecimal, Base64 and ROT13. Each representation makes the bytes look different, so a workflow that assumes one transformation throughout would lose the intermediate structure.

## Use the digest to check the whole

Record each intermediate result and its order before joining the parts. Use the expected SHA-256 digest as an independent check of the reconstruction. A plausible-looking output may still contain a wrong byte or a fragment in the wrong position.
