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


![Pasted image 20261010220732](/experiments/vault-kpmg-rev-3/Pasted%20image%2020261010220732.png)


![Pasted image 20261010221308](/experiments/vault-kpmg-rev-3/Pasted%20image%2020261010221308.png)

The binary contains an XOR-encoded instruction table. The key is stored at `data_446670`, and the encoded data begins at `data_402040`.

![Pasted image 20261010222208](/experiments/vault-kpmg-rev-3/Pasted%20image%2020261010222208.png)

![Pasted image 20261010222712](/experiments/vault-kpmg-rev-3/Pasted%20image%2020261010222712.png)

![Pasted image 20261010223922](/experiments/vault-kpmg-rev-3/Pasted%20image%2020261010223922.png)

![Pasted image 20261010223907](/experiments/vault-kpmg-rev-3/Pasted%20image%2020261010223907.png)

The decompiled code revealed an XOR-encoded instruction table and a repeating 8-byte key. I extracted the encoded header and decoded it using CyberChef. The header identified 14,000 virtual instructions, seven result comparisons, and a required input length of 56 bytes.

![Pasted image 20261010230220](/experiments/vault-kpmg-rev-3/Pasted%20image%2020261010230220.png)

- `0x2058` is where the first instruction starts.
    
- Each instruction occupies 20 bytes.
    
- `140 = 7 × 20`, so we're extracting seven instructions.


- XOR
    
- Key format: `HEX`
    
- Key: `78d0136c8ed271fb`
    
- Add To Hex to display the decoded bytes.

![Pasted image 20261010230210](/experiments/vault-kpmg-rev-3/Pasted%20image%2020261010230210.png)


| Field     | Size    | Meaning                    |
| --------- | ------- | -------------------------- |
| Opcode    | 1 byte  | Operation to execute       |
| Padding   | 3 bytes | Ignored                    |
| Operand A | 4 bytes | First operand index        |
| Operand B | 4 bytes | Second operand index       |
| Immediate | 8 bytes | Constant or input selector |