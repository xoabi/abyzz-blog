---
id: "EX-1011DE"
title: "Operation Dead Drop"
date: "2026-10-10"
event: "KPMG CTF '26"
ctf: "KPMG CTF '26"
category: ir
field: ir
summary: "HTTP activity, DNS observations and hidden content in a recovered image provided separate clues in a packet capture."
tags: ["pcap","dns","steganography"]
status: ended
draft: false
challengeNumber: 2
---

## Different artifacts, one investigation

The notes connect HTTP requests, DNS activity and content recovered from an image. Each artifact answers a different question. Headers help group requests, DNS shows name lookups, and the image holds evidence that is easy to miss when treated only as a picture.

## Keep the chain of evidence

Record the source packet or stream for each artifact and keep the recovered bytes along with the interpreted text. When observations appear to belong together, confirm the relationship with timing or another independent clue.
