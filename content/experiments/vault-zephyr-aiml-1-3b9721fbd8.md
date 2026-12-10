---
id: "EX-3B9721"
title: "Finding a hidden shape with PCA"
date: "2026-09-30"
event: "Zephyr CTF '26"
ctf: "Zephyr CTF '26"
category: aiml
field: aiml
summary: "A NumPy archive hid lower-dimensional structure that became visible after projection and orientation checks."
tags: ["pca","numpy","data-forensics"]
status: ended
draft: false
challengeNumber: 1
---

## Inspect the array first

The source starts with a NumPy archive and asks how many dimensions carry meaningful variation. The number of array columns is only the stored dimensionality. Looking at how variance is distributed helps decide whether a lower-dimensional representation is worth testing.

## Project and check orientation

The notes project the samples onto two principal components and inspect the result as a scatter plot. The sign of a principal component is arbitrary, so a projection can be mirrored. Checking orientation after projection was necessary to interpret the shape consistently.
