---
id: "EX-DA74EC"
title: "Tradebot"
date: "2026-10-09"
event: "KPMG CTF '26"
ctf: "KPMG CTF '26"
category: api
field: api
summary: "A trading API exercise compared individual requests with parallel requests around a state-changing operation."
tags: ["business-logic","concurrency","api"]
status: ended
draft: false
challengeNumber: 1
---

## Look at the final state

The notes compare a trade request in isolation with activity when requests run in parallel. For a trading workflow, a successful response is only part of the evidence. The final quantity and the recorded state change also need to be consistent.

## Protect the invariant

Validate the proposed change and apply it within the same atomic operation. Add tests that submit competing requests and verify the final inventory or balance alongside the response codes. Test duplicate submissions separately from legitimate concurrent orders.
