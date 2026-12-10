---
id: "EX-CB6910"
title: "DevNote"
date: "2026-10-11"
event: "KPMG CTF '26"
ctf: "KPMG CTF '26"
category: web
field: web
summary: "A dashboard input reached a SQL query and exposed a boundary between search data and query logic."
tags: ["sqli","sqlite","web"]
status: ended
draft: false
challengeNumber: 2
---

## How the issue was identified

The writeup groups its observations around a dashboard parameter whose input changed database behavior. The problem was at the query boundary. User-controlled text was being interpreted as part of the query rather than as a value.

## What to change

Parameterize the query, constrain any selectable fields to an allowlist, and limit what the dashboard’s database role can read. Tests should cover ordinary searches and inputs with punctuation, and should verify that the query stays within its intended data scope.
