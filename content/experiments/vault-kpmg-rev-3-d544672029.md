---
id: "EX-D54467"
title: "Reverse 3 · Interpreting an encoded binary"
date: "2026-10-10"
event: "KPMG CTF '26"
ctf: "KPMG CTF '26"
category: reversing
field: reversing
summary: "A binary format exercise used header inspection to distinguish framing information from encoded data."
tags: ["binary-analysis","xor","file-formats"]
status: ended
draft: false
challengeNumber: 3
---



![Challenge analysis figure 1](/entries/vault-kpmg-rev-3-d544672029/948791d365e36d49.webp "obsidian-image:1233x414")


![Challenge analysis figure 2](/entries/vault-kpmg-rev-3-d544672029/94e882cee28da1be.webp "obsidian-image:745x139")

The binary contains an XOR-encoded instruction table. The key is stored at `data_446670`, and the encoded data begins at `data_402040`.

![Challenge analysis figure 3](/entries/vault-kpmg-rev-3-d544672029/82ad270f325f5d8c.webp "obsidian-image:641x222")

![Challenge analysis figure 4](/entries/vault-kpmg-rev-3-d544672029/1afccfbe76560f37.webp "obsidian-image:883x314")

![Challenge analysis figure 5](/entries/vault-kpmg-rev-3-d544672029/9a1d3cda60d85ad4.webp "obsidian-image:741x75")

![Challenge analysis figure 6](/entries/vault-kpmg-rev-3-d544672029/42f6ffd4d67812af.webp "obsidian-image:1600x675")

The decompiled code revealed an XOR-encoded instruction table and a repeating 8-byte key. I extracted the encoded header and decoded it using CyberChef. The header identified 14,000 virtual instructions, seven result comparisons, and a required input length of 56 bytes.

![Challenge analysis figure 7](/entries/vault-kpmg-rev-3-d544672029/473e0a9ab12b5db8.webp "obsidian-image:752x87")

- `0x2058` is where the first instruction starts.
    
- Each instruction occupies 20 bytes.
    
- `140 = 7 × 20`, so we're extracting seven instructions.


- XOR
    
- Key format: `HEX`
    
- Key: `78d0136c8ed271fb`
    
- Add To Hex to display the decoded bytes.

![Challenge analysis figure 8](/entries/vault-kpmg-rev-3-d544672029/591eb0e4e867433e.webp "obsidian-image:1600x653")


| Field     | Size    | Meaning                    |
| --------- | ------- | -------------------------- |
| Opcode    | 1 byte  | Operation to execute       |
| Padding   | 3 bytes | Ignored                    |
| Operand A | 4 bytes | First operand index        |
| Operand B | 4 bytes | Second operand index       |
| Immediate | 8 bytes | Constant or input selector |