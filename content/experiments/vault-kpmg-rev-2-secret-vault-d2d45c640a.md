---
id: "EX-D2D45C"
title: "Secret Vault"
date: "2026-10-09"
event: "KPMG CTF '26"
ctf: "KPMG CTF '26"
category: reversing
field: reversing
summary: "An ELF analysis exercise identified a decoder and distinguished encoded content from meaningful protection."
tags: ["elf","binary-analysis","xor"]
status: ended
draft: false
challengeNumber: 2
---

## From headers to the decoder

The source starts by examining the ELF headers, then uses strings and code references to narrow down the decoder. That approach matters because the interesting data becomes meaningful in the context of the code that interprets it.

## Obfuscation and protection

In a challenge binary, encoding can make the investigation harder without creating a genuine secrecy boundary. In a real product, avoid embedding material the client must never learn. Treat anything required for local decoding as potentially recoverable.
