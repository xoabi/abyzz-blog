---
id: "EX-4B75A3"
title: "F-Corporate"
date: "2026-09-30"
event: "Zephyr CTF '26"
ctf: "Zephyr CTF '26"
category: forensics
field: forensics
summary: "A forensic packet capture contained several fragments that only made sense after stream reconstruction."
tags: ["pcap","tls","network-forensics"]
status: ended
draft: false
---

## Move from packets to conversations

The notes begin with a packet-level clue, then reconstruct conversations using lab-supplied material for the encrypted traffic. Once the application data is in context, the fragments can be traced to separate places in the capture.

## Verify the assembled result

The fragments included plain text and data represented with ROT13 or Base64. Track stream and packet references beside each decoded fragment. Use those references to justify ordering and preserve the original bytes for repeatable verification.
