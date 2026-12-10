---
id: "EX-F64747"
title: "Baud Intentions"
date: "2026-10-11"
event: "KPMG CTF '26"
ctf: "KPMG CTF '26"
category: ot
field: ot
summary: "A controller’s diagnostic and maintenance interfaces exposed the security boundary between routine reads and service operations."
tags: ["firmware","access-control","ot"]
status: ended
draft: false
challengeNumber: 1
---

## Read access and maintenance access

The notes distinguish routine device information from maintenance and debugging functionality. A useful part of the exercise was identifying which capabilities belonged to normal monitoring and which should have been reserved for authorized service work.

## Design the separation explicitly

Restrict diagnostics that can reveal internal state, scope maintenance authentication to distinct roles, and record maintenance actions. Review firmware and help text for material that exposes service credentials or sensitive behavior to normal clients.
