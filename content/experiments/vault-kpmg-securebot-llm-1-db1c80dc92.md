---
id: "EX-DB1C80"
title: "SecureBot"
date: "2026-10-09"
event: "KPMG CTF '26"
ctf: "KPMG CTF '26"
category: llm
field: llm
summary: "A SecureBot challenge examined how a conversational input can conflict with the constraints of an AI assistant."
tags: ["prompt-injection","trust-boundaries","llm"]
status: ended
draft: false
challengeNumber: 1
---

## The trust boundary

The source note identifies prompt injection as the central issue. A user message can contain instructions that compete with the assistant’s intended behavior. The resulting model output is still untrusted input to the surrounding application.

## Enforce the boundary outside the model

Keep confidential information outside the model context unless it is needed and authorized. Check permissions when the model requests an action and restrict what each connected tool can return. Test whether enforcement holds when the model proposes an out-of-scope action.
