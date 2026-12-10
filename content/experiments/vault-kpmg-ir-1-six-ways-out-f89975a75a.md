---
id: "EX-F89975"
title: "Six Ways Out"
date: "2026-10-10"
event: "KPMG CTF '26"
ctf: "KPMG CTF '26"
category: ir
field: ir
summary: "A packet-capture investigation reconstructed evidence spread across multiple protocols and data formats."
tags: ["pcap","network-forensics","incident-response"]
status: ended
draft: false
challengeNumber: 1
---

## Follow the traffic before decoding it

The notes work across a packet capture with evidence in several kinds of traffic. The useful distinctions were which conversation a fragment belonged to, where it appeared in the capture and whether the data was recognizable on its own.

## Document each reconstruction

Record the packet or stream reference for every fragment. Keep the raw bytes beside each interpreted result and record the transformations in order. A readable fragment is useful evidence, but it needs its position and relationship to the other traffic before it can support an incident timeline.
