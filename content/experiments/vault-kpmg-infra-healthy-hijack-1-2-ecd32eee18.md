---
id: "EX-ECD32E"
title: "Healthy Hijack 1 and 2"
date: "2026-10-11"
event: "KPMG CTF '26"
ctf: "KPMG CTF '26"
category: infra
field: infra
summary: "A system health check crossed from application input into a more trusted execution context."
tags: ["command-injection","least-privilege","infrastructure"]
status: ended
draft: false
---

## Why a health check matters

The notes follow a system health-check feature from the application boundary to the host. Input reached command execution, and the surrounding permission model made that path more consequential than the original diagnostic task.

## Separate the boundaries

The application should accept a fixed set of diagnostic actions and pass validated arguments to a dedicated program without a shell. Run the service and scheduled checks under narrowly scoped accounts. Check which users can modify the scripts, configuration and directories used by those checks.
