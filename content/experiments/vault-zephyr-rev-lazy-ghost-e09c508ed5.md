---
id: "EX-E09C50"
title: "Lazy Ghost"
date: "2026-09-30"
event: "Zephyr CTF '26"
ctf: "Zephyr CTF '26"
category: reversing
field: reversing
summary: "A reverse-engineering exercise mapped a virtual machine whose pages were materialized only when needed."
tags: ["virtual-machines","binary-analysis","memory"]
status: ended
draft: false
---



**Category:** Reverse Engineering  
**Flag format:** `OWASP_CTF{...}`

## Challenge

> Our incident team pulled a strange binary off a decommissioned appliance. It asks for a flag, says yes or no, and gives nothing else away. Static analysis got the team nowhere: the strings are gibberish, the checker logic isn't in the code you can see, and the data only seems to exist once something touches it.
> 
> Whoever built this didn't write a checker. They built a tiny machine with its own memory rules, and the real program runs inside it. Find out how that machine thinks and how it decides what a page is allowed to do. Then work out which flag it will accept.

## 1. Initial triage

The supplied file is a stripped, statically linked x86-64 ELF:

```
$ file chall
ELF 64-bit LSB executable, x86-64, version 1 (SYSV), statically linked, stripped
```

The entry point is normal glibc startup code, but the interesting function is `main` at `0x401830`.

Normal string extraction is not useful because the actual VM code/data are encrypted or generated at runtime:

```
$ strings -n 5 chall
```

The useful path is therefore to inspect `main` and the small helper functions it calls rather than trying to recover the flag from plaintext strings.

## 2. Finding the virtual machine

At `0x401830`, the program constructs a table of 256 page descriptors and then enters a fetch/decode/execute loop.

Two read-only tables are copied into a writable descriptor area:

- `0x482180`: per-page backing-page identifiers
    
- `0x482280`: per-page permission/attribute bytes
    
- `0x4acbc0`: runtime page descriptors, 3 bytes per virtual page
    

The page number comes from the high byte of a 16-bit VM address, so the VM uses:

- **16-bit virtual addresses**
    
- **256-byte pages**
    
- **256 virtual pages**
    
- a separate physical-page buffer starting at `0x4acec0`
    
- a four-entry direct-mapped page cache keyed by `VPN & 3`
    

The resolver is the function at `0x401e50`.

The VM address is split as:

```
15              8 7               0
+----------------+----------------+
| virtual page   | page offset    |
+----------------+----------------+
```

For each access the resolver checks the cache entry selected by `VPN & 3`. On a miss it checks the page permissions, allocates a physical page, and materialises the page.

## 3. Page permissions

The page attribute byte contains the access bits used by the resolver:

```
0x02 = readable
0x04 = writable
0x08 = executable
0x10 = zero-filled page
0x01 = page already materialised in the runtime descriptor
```

The meaningful VM pages are:

|VM page|Flags|Backing page|Meaning|
|---|---|---|---|
|`0x10`|`0x0a`|`1`|Read + execute, encrypted VM program|
|`0x20`|`0x02`|`2`|Read-only checker constants|
|`0x21`|`0x02`|`0`|Read-only output strings|
|`0x30`|`0x16`|`0`|Read/write zero-filled input page|

This explains the challenge description's emphasis on "memory rules" and "what a page is allowed to do". The resolver is effectively a tiny software MMU.

## 4. Lazy page materialisation and decryption

The interesting part of `0x401e50` is reached when a requested page is not currently cached.

For normal encrypted pages, the program takes a 256-byte ciphertext page from the blob beginning at file VA `0x482380` and decrypts it into a newly allocated physical page.

The backing-page selector is stored as the second byte of the 3-byte VM page descriptor.

The keystream is generated from the **virtual page number**, not the backing-page number:

```
uint32_t x = ((vpn + 1) * 0x9e3779b1) ^ 0xa5f00d42;

for (int i = 0; i < 0x100; i++) {
    x = (x << 13) ^ x;
    x ^= x >> 17;
    x = (x << 5) ^ x;
    out[i] = ciphertext[i] ^ ((x >> 8) & 0xff);
}
```

All operations are 32-bit, so the intermediate value wraps modulo `2^32`.

For a page with the `0x10` attribute set, the resolver instead creates a zero-filled page with `rep stosq`. That is how page `0x30` becomes the input buffer without any ciphertext backing.

### Decrypting the important pages

The following Python code reproduces the page decryption:

```
from pathlib import Path

BIN = Path("chall").read_bytes()

VA_TO_FILE = lambda va: va - 0x400000
CIPHER_BASE = 0x482380


def decrypt_page(vpn: int, backing: int) -> bytes:
    start = VA_TO_FILE(CIPHER_BASE) + backing * 0x100
    ciphertext = BIN[start:start + 0x100]

    x = (((vpn + 1) * 0x9e3779b1) ^ 0xa5f00d42) & 0xffffffff
    out = bytearray()

    for byte in ciphertext:
        x = ((x << 13) ^ x) & 0xffffffff
        x ^= x >> 17
        x &= 0xffffffff
        x = ((x << 5) ^ x) & 0xffffffff
        out.append(byte ^ ((x >> 8) & 0xff))

    return bytes(out)


code = decrypt_page(0x10, 1)
constants = decrypt_page(0x20, 2)
strings = decrypt_page(0x21, 0)

Path("vm_code.bin").write_bytes(code)
Path("vm_constants.bin").write_bytes(constants)
Path("vm_strings.bin").write_bytes(strings)

print(strings[:64].decode(errors="replace"))
```

The decrypted page at VM address `0x2100` contains:

```
Enter flag: Access granted. Flag accepted.
Access denied.
```

The decrypted code page at `0x1000` is no longer gibberish and can be decoded as 4-byte VM instructions.

## 5. VM instruction format

Each instruction is exactly 4 bytes:

```
+--------+--------+--------+--------+
| opcode | byte 1 | byte 2 | byte 3 |
+--------+--------+--------+--------+
```

For register-based instructions, there are eight 32-bit VM registers at runtime address `0x4acb40`:

```
r0 r1 r2 r3 r4 r5 r6 r7
```

The handler jump table is at `0x482140` and dispatches opcodes `0x00` through `0x0f`.

### Reconstructed instruction set

|Opcode|Instruction|Semantics|
|---|---|---|
|`0x00`|`HALT`|Return from the VM with success result|
|`0x01`|`MOVI`|`r[a] = imm16` where `imm16 = b \| (c << 8)`|
|`0x02`|`SET16`|Replace upper 16 bits of `r[a]` with `imm16`|
|`0x03`|`ADD`|`r[a] = r[b] + r[c]`|
|`0x04`|`XOR`|`r[a] = r[b] ^ r[c]`|
|`0x05`|`MUL`|`r[a] = r[b] * r[c]` modulo `2^32`|
|`0x06`|`ROL`|`r[a] = ROL32(r[b], c)`|
|`0x07`|`LOAD8`|`r[a] = mem8[r[b] & 0xffff]`|
|`0x08`|`LOAD32`|`r[a] = mem32le[r[b] & 0xffff]`|
|`0x09`|`STORE8`|`mem8[r[a] & 0xffff] = r[b] & 0xff`|
|`0x0a`|`ADDI`|`r[a] = r[b] + c`|
|`0x0b`|`SUB`|`r[a] = r[b] - r[c]`|
|`0x0c`|`JMP`|`pc = imm16`|
|`0x0d`|`JNZ`|`if r[a] != 0: pc = imm16`|
|`0x0e`|`SYS`|VM I/O/exit syscall, selected by `r0`|
|`0x0f`|`SHR`|`r[a] = r[b] >> c`|

The VM program starts at virtual address `0x1000`.

## 6. Recovering the VM program

After decrypting page `0x10`, the first instructions are:

```
1000: 01 00 01 00    MOVI  r0, 0x0001
1004: 01 01 00 21    MOVI  r1, 0x2100
1008: 01 02 0c 00    MOVI  r2, 0x000c
100c: 0e 00 00 00    SYS
```

This prints 12 bytes from `0x2100`, which is `Enter flag:` .

The next block is:

```
1010: 01 00 02 00    MOVI  r0, 0x0002
1014: 01 01 00 30    MOVI  r1, 0x3000
1018: 01 02 40 00    MOVI  r2, 0x0040
101c: 0e 00 00 00    SYS
```

This is the input syscall. It reads the flag into VM memory at `0x3000`, trims the trailing newline/CR, and places the resulting length in `r0`.

### Syscalls

The host-side handler at `0x401bb7` implements three VM syscalls:

```
r0 = 1    print r2 bytes starting at VM address r1
r0 = 2    read up to 0x100 input bytes into VM address r1; r0 <- length
r0 = 3    exit(r1)
```

## 7. Length check

The VM then does:

```
1020: 01 03 19 00    MOVI  r3, 25
1024: 04 03 03 00    XOR   r3, r3, r0
1028: 0d 03 a4 10    JNZ   r3, 0x10a4
```

So the condition is simply:

```
if (length != 25)
    goto failure;
```

The failure block at `0x10a4` prints `Access denied.` and exits with status 1.

## 8. The actual flag transformation

The checker initialises these registers:

```
102c: 01 04 de c0    MOVI  r4, 0xc0de
1030: 02 04 37 13    SET16 r4, 0x1337
1034: 01 05 00 00    MOVI  r5, 0
1038: 01 06 00 30    MOVI  r6, 0x3000
103c: 01 07 00 20    MOVI  r7, 0x2000
```

After `SET16`, the state is:

```
r4 = 0x1337c0de
```

Each iteration processes one input byte:

```
1040: 07 01 06 00    LOAD8  r1, [r6]
1044: 04 04 04 01    XOR    r4, r4, r1
1048: 06 04 04 05    ROL    r4, r4, 5
104c: 01 02 b1 79    MOVI   r2, 0x79b1
1050: 02 02 37 9e    SET16  r2, 0x9e37
1054: 05 04 04 02    MUL    r4, r4, r2
1058: 0f 01 04 0d    SHR    r1, r4, 13
105c: 04 04 04 01    XOR    r4, r4, r1
1060: 08 03 07 00    LOAD32 r3, [r7]
1064: 04 03 03 04    XOR    r3, r3, r4
1068: 0d 03 a4 10    JNZ    r3, 0x10a4
106c: 0a 06 06 01    ADDI   r6, r6, 1
1070: 0a 07 07 04    ADDI   r7, r7, 4
1074: 0a 05 05 01    ADDI   r5, r5, 1
```

Thus the per-byte transform is:

```
state ^= input[i];
state = ROL32(state, 5);
state = (state * 0x9e3779b1) & 0xffffffff;
state ^= state >> 13;
```

Then the VM compares the resulting state against the next 32-bit little-endian value from VM page `0x20`.

The `r5` counter is otherwise not needed for the comparison; it is simply incremented once per successful iteration.

## 9. Extracting the expected states

Page `0x20` is decrypted with backing page 2. Its first 25 dwords are the values the checker expects after processing each byte.

In little-endian order they are:

```
536600a6
661f85ef
362eaf74
037de2e9
be43af12
7d4cfcff
87b75d44
c9f2d2b4
06327d1b
b964270f
19121951
928f426d
415c6001
2cce60f0
114fc96f
440a8e27
adf1802f
b79edb1e
75825959
05a8432d
aea93b02
4fc7cfe8
b0dbad88
711bddb4
2ff2b950
```

For example, starting from `0x1337c0de`, feeding the first character `W` produces:

```
0x1337c0de
    XOR 0x57
-> 0x1337c0a9
    ROL32(..., 5)
-> ...
    * 0x9e3779b1
-> ...
    XOR (... >> 13)
-> 0x536600a6
```

which matches the first embedded dword.

## 10. Recovering the flag

There is no need to guess the whole string. Because each iteration has only one unknown byte, recover the flag one byte at a time.

For each expected 32-bit state, try all 256 possible byte values and keep the byte that transforms the previous state into the expected value.

A compact solver is:

```
from pathlib import Path
import struct

BIN = Path("chall").read_bytes()


def decrypt_page(vpn: int, backing: int) -> bytes:
    # 0x482380 is the beginning of the encrypted VM page blob.
    start = (0x482380 - 0x400000) + backing * 0x100
    ciphertext = BIN[start:start + 0x100]

    x = (((vpn + 1) * 0x9e3779b1) ^ 0xa5f00d42) & 0xffffffff
    out = bytearray()

    for b in ciphertext:
        x = ((x << 13) ^ x) & 0xffffffff
        x ^= x >> 17
        x &= 0xffffffff
        x = ((x << 5) ^ x) & 0xffffffff
        out.append(b ^ ((x >> 8) & 0xff))

    return bytes(out)


def rol32(x: int, n: int) -> int:
    return ((x << n) | (x >> (32 - n))) & 0xffffffff


def transform(state: int, ch: int) -> int:
    state ^= ch
    state = rol32(state, 5)
    state = (state * 0x9e3779b1) & 0xffffffff
    state ^= state >> 13
    return state & 0xffffffff


constants = decrypt_page(0x20, 2)
expected = struct.unpack("<25I", constants[:25 * 4])

state = 0x1337c0de
flag = bytearray()

for target in expected:
    matches = [
        ch for ch in range(256)
        if transform(state, ch) == target
    ]

    if len(matches) != 1:
        raise RuntimeError(
            f"Expected exactly one byte for target {target:08x}, got {matches!r}"
        )

    ch = matches[0]
    flag.append(ch)
    state = target

print(flag.decode())
```

Running it gives:

```
OWASP_CTF{HHIIU77-OONP**}
```

## 11. Verification

The recovered flag can be checked directly against the supplied binary:

```
$ chmod +x chall
$ printf 'OWASP_CTF{HHIIU77-OONP**}\n' | ./chall
Enter flag: Access granted. Flag accepted.
```

The process exits with status `0`.

## Flag

```
OWASP_CTF{HHIIU77-OONP**}
```