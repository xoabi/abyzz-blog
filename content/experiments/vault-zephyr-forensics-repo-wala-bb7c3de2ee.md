---
id: "EX-BB7C3D"
title: "The EvilCorp Mining Protocol"
date: "2026-09-30"
event: "Zephyr CTF '26"
ctf: "Zephyr CTF '26"
category: forensics
field: forensics
summary: "Repository event history helped identify a commit that was absent from the active branch."
tags: ["git","version-history","forensics"]
status: ended
draft: false
---

## A branch is a view of the repository

The source compares repository events with the history visible from a branch. The before and after reference values provided independent observations of how the branch moved, even when the commit of interest was missing from the current view.

## Verify the recovered history

Connect the reference changes to the object history before interpreting recovered content. Record the events that support the sequence and distinguish a commit that was once referenced from an assumption about who removed it or why.
