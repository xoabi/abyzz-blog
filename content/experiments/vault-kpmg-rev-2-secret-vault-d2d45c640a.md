---
id: "EX-D2D45C"
title: "Secret Vault"
date: "2026-10-09"
event: "KPMG CTF '26"
ctf: "KPMG CTF '26"
category: reversing
field: reversing
summary: "An ELF analysis exercise identified a decoder and distinguished encoded content from meaningful protection."
tags: ["elf","binary-analysis","xor"]
status: ended
draft: false
challengeNumber: 2
---

## Initial analysis

I started by checking the binary and running it normally.

```
file challenge_rev2
strings challenge_rev2
./challenge_rev2
```

`file` identified a 64-bit PIE ELF, but also reported `bad note description size` and `no section header`. Running the program showed a SHA-256 password prompt. The challenge description suggested this was a distraction, so I focused on the ELF structure instead of cracking the hash.

## ELF headers

```
r2 -A challenge_rev2
```

```
iH
iSS
izz~KPMG
```

The flag prefix wasn't found in the strings. In `iH`, the section-header offset and count were both zero (`ShOff = 0`, `ShNum = 0`). `iSS` also showed a suspicious `NOTE` segment at `0x190`, overlapping the program header table.

`pxq 0x2d8 @ 0x40` showed unusual 64-bit values in the `p_paddr` fields, spaced `0x38` bytes apart (the size of an ELF64 program header). These were the encoded data.

![Challenge analysis figure 1](/entries/vault-kpmg-rev-2-secret-vault-d2d45c640a/9651c1fa2be1b9df.webp "obsidian-image:1078x999")


I also found an intact section-header table at `0x3140`. I restored the ELF header fields in a copy and confirmed that radare2 could list the sections again:

```
cp challenge_rev2 challenge_rev2_copy
r2 -nw challenge_rev2_copy
```

```
wv8 0x3140 @ 0x28
wv2 28 @ 0x3c
wv2 27 @ 0x3e
q
```

## Finding the decoder

In radare2, I inspected the main function:

```
af @ 0x1220
pdf @ 0x1220
```

The code checks for two command-line arguments at `0x1246`. It then reads seven `p_paddr` values (`0x12e0`), decodes them using rotations and XOR (`0x13a0`), and reverses the result into a buffer (`0x13d8`). At `0x13f7`, the decoded string is ready in the buffer pointed to by `r12`.

![Challenge analysis figure 2](/entries/vault-kpmg-rev-2-secret-vault-d2d45c640a/afd449e95e03c615.webp "obsidian-image:825x609")

## Extracting the flag

Instead of manually recreating the decoder, I used radare2's debugger and stopped just after the decoding finished:

```
r2 -d ./challenge_rev2
```

```
ood dummy
db entry0-0xa9
dc
dr r12
psz @r:r12
```

The `dummy` argument makes `argc == 2`, which enters the hidden branch. The breakpoint corresponds to `0x13f7` (adjusted for PIE). `psz @r:r12` prints the decoded string from memory.

```
KPMG_CTF{1Tp24isRrMkiZC6_Ig2bYOwXP3C25U5wqq29z3nkg8M}
```

![Challenge analysis figure 3](/entries/vault-kpmg-rev-2-secret-vault-d2d45c640a/caa8421afce8d61c.webp "obsidian-image:1423x319")
## Flag

KPMG_CTF{1Tp24isRrMkiZC6_Ig2bYOwXP3C25U5wqq29z3nkg8M}

The password prompt was a decoy. The actual flag was encoded inside the ELF program headers and decoded at runtime.