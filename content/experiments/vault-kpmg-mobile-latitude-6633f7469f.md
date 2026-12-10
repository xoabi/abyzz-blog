---
id: "EX-6633F7"
title: "Latitude of Injection"
date: "2026-10-10"
event: "KPMG CTF '26"
ctf: "KPMG CTF '26"
category: mobile
field: mobile
summary: "Android package inspection and database behavior revealed missing isolation between user input and privileged data."
tags: ["android","sqlite","sqli"]
status: ended
draft: false
---

## The client is part of the evidence

The notes start by inspecting resources packaged with the Android application. They then connect a client-visible input to SQLite behavior and distinguish the app’s visible role controls from the checks that actually protect privileged data.

## Protect the data where it is accessed

Avoid shipping secrets or privileged assumptions in app resources. Bind database inputs as parameters and enforce access at the operation that reads or changes the data. Test the storage behavior independently of the UI so hidden controls do not get mistaken for an access boundary.
