---
id: "EX-098B4C"
title: "Crypto 2 · A mislabeled JPEG"
date: "2026-10-10"
event: "KPMG CTF '26"
ctf: "KPMG CTF '26"
category: crypto
field: crypto
summary: "A mislabeled image required checking its JPEG structure and repairing inconsistent dimensions in a working copy."
tags: ["file-formats","jpeg","steganography"]
status: ended
draft: false
challengeNumber: 2
---

## The file label was the first false lead

The challenge described the file as a PNG, but the working theory became JPEG after inspecting the header. The notes then compare the dimensions stored in the JPEG data with how the image is displayed. Those are independent clues to a malformed file.

## Work from a copy

Keep the original bytes unchanged. Work on a copy, verify the file signature and structural markers, and compare the declared dimensions with what a decoder can render. This exercise is a good reminder to check the format before assuming the extension or the displayed image tells the whole story.
