---
id: "EX-D069C3"
title: "Arclight 1 and 2"
date: "2026-10-11"
event: "KPMG CTF '26"
ctf: "KPMG CTF '26"
category: api
field: api
summary: "Two GraphQL exercises examined access to user data and the authorization boundary around access requests."
tags: ["graphql","authorization","api"]
status: ended
draft: false
challengeNumber: 2
---

## Two different checks

The first exercise explored the difference between discovering the GraphQL schema and being entitled to read the user records it describes. The second focused on an access-request workflow. It raised a separate question about who may advance a request and whether that action actually changes permissions.

## What to test

Test GraphQL permissions at the object and field level using accounts with different roles. Treat request submission, approval and the eventual privilege change as distinct decisions. An audit trail should show who made each decision and what scope was granted.
