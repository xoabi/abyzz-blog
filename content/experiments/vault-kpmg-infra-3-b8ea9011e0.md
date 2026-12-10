---
id: "EX-B8EA90"
title: "Infrastructure 3 · Redis and host privilege"
date: "2026-10-10"
event: "KPMG CTF '26"
ctf: "KPMG CTF '26"
category: infra
field: infra
summary: "A Redis exposure and an unpatched privilege boundary illustrated two independent failures on the same host."
tags: ["redis","ssh","patch-management"]
status: ended
draft: false
challengeNumber: 3
---

## Two findings on one host

The notes connect an exposed data service to credential risk, then examine the host’s local privilege boundary as a separate issue. Each finding matters on its own. Together they made a weakness in a supporting service relevant to system-level access.

## Containment and follow-up

Restrict the data service to intended clients, remove credentials from stored application data where possible, and rotate any credentials that were exposed. Check the host’s actual package versions against vendor advisories and review authentication and privilege events for the affected period.
