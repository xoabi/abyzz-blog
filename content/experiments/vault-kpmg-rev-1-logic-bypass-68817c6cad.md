---
id: "EX-68817C"
title: "Logic Bypass"
date: "2026-10-09"
event: "KPMG CTF '26"
ctf: "KPMG CTF '26"
category: reversing
field: reversing
summary: "A stripped ELF exercise compared the apparent authentication check with the program’s decision path."
tags: ["binary-analysis","elf","validation"]
status: ended
draft: false
challengeNumber: 1
---

## What the binary checks

The notes use static inspection of a stripped Linux binary to distinguish the visible authentication prompt from the code that decides whether to accept input. Strings help locate relevant parts of a binary, but the surrounding control flow explains what the program actually trusts.

## What the exercise illustrates

A local client can enforce its own interface behavior. Security-sensitive authorization needs an independently trusted boundary. In a review, follow both acceptance and rejection paths and identify which decision protects the underlying resource.
