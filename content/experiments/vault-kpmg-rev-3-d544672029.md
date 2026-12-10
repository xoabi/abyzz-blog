---
id: "EX-D54467"
title: "Reverse 3 · Interpreting an encoded binary"
date: "2026-10-10"
event: "KPMG CTF '26"
ctf: "KPMG CTF '26"
category: reversing
field: reversing
summary: "A binary format exercise used header inspection to distinguish framing information from encoded data."
tags: ["binary-analysis","xor","file-formats"]
status: ended
draft: false
challengeNumber: 3
---

## Why the header helps

The notes distinguish the header from the encoded portion and identify XOR and hexadecimal representation as separate parts of the analysis. Hex describes how bytes are displayed. It does not on its own identify the transformation applied to them.

## A useful verification habit

Keep the original byte boundaries visible while testing an interpretation on a working copy. A plausible preview is weaker evidence than an interpretation that accounts for the format, structure and expected output together.
