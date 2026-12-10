---
id: "EX-388CD5"
title: "Nexus API"
date: "2026-10-11"
event: "KPMG CTF '26"
ctf: "KPMG CTF '26"
category: api
field: api
summary: "A JWT signing secret crossed the API’s trust boundary, undermining the integrity of identity and role claims."
tags: ["jwt","authentication","api"]
status: ended
draft: false
challengeNumber: 3
---

## What the notes show

Nexus API used signed tokens to carry identity across its API. The challenge exposed signing material to a client that should only have received a signed token. That exposure changed the meaning of a valid signature. The verifier could confirm that a token was signed without establishing that the intended issuer had created it.

## What to check in a real service

Keep signing material in the trusted signing service. Check issuer, audience and expiry as appropriate, and enforce authorization on each privileged action. If signing material is exposed, treat tokens protected by it as suspect and plan key rotation together with session invalidation.
