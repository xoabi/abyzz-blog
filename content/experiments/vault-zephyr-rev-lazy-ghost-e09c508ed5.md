---
id: "EX-E09C50"
title: "Lazy Ghost"
date: "2026-09-30"
event: "Zephyr CTF '26"
ctf: "Zephyr CTF '26"
category: reversing
field: reversing
summary: "A reverse-engineering exercise mapped a virtual machine whose pages were materialized only when needed."
tags: ["virtual-machines","binary-analysis","memory"]
status: ended
draft: false
---

## Understand memory before instructions

The notes separate the interpreter from its virtual memory model. Pages had different permissions and some became available only when accessed. That explains why reading the backing data as a continuous string would miss some of the behavior.

## Verify behavior at two levels

Record how the interpreter reaches a page and how it dispatches the instructions stored there. Treat inferred instruction names as provisional until the surrounding behavior agrees. Separating those two questions makes long traces easier to check.
