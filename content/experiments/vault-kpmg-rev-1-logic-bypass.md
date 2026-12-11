---
id: "EX-68817C"
title: "Logic Bypass"
date: "2026-10-09"
event: "KPMG CTF '26"
ctf: "KPMG CTF '26"
category: reversing
field: reversing
summary: "A stripped ELF exercise compared the apparent authentication check with the program’s decision path."
tags: ["binary-analysis","elf","validation"]
status: ended
draft: false
challengeNumber: 1
---

**Category:** Reverse Engineering  
**Challenge:** Logic Bypass  

## recon

The challenge provided a linux ELF executable that prompted for an access key. Entering `hello` returned `[ACCESS DENIED]`, along with a hint that the decision was made locally.

I first inspected the binary:

```
file challenge
nm -C ./challenge
strings -a ./challenge
```

![Pasted image 20261009174844](/experiments/vault-kpmg-rev-1-logic-bypass/Pasted%20image%2020261009174844.png)

The binary was a 64-bit ELF and was not stripped. The symbols revealed functions such as `main`, `decode_flag`, and data labeled `ENC_FLAG` and `FLAG_KEY`.

This suggested that the flag was stored in encoded form and decoded only after successful authentication.

## analysis

I opened the binary in Radare2:

```
r2 -A ./challenge
```

Then inspected the functions and disassembled `main`:

```
afl
s main
pdf
```

![Pasted image 20261009174958](/experiments/vault-kpmg-rev-1-logic-bypass/Pasted%20image%2020261009174958.png)

![Pasted image 20261009175022](/experiments/vault-kpmg-rev-1-logic-bypass/Pasted%20image%2020261009175022.png)

![Pasted image 20261009175035](/experiments/vault-kpmg-rev-1-logic-bypass/Pasted%20image%2020261009175035.png)


The important instructions were:

```
0x401752  call sym.validate_password
0x401757  mov dword [var_4h], eax
0x40175a  cmp dword [var_4h], 0
0x40175e  jne 0x401785
```

The program calls `validate_password()` and checks its return value against zero. The `jne` instruction jumps to `0x401785` only when validation returns a nonzero value.

That address leads to `[ACCESS GRANTED]`, followed by `decode_flag()` and the flag-printing function.

Therefore, bypassing this conditional jump would allow us to reach the success path without knowing the correct password.

![Pasted image 20261009175125](/experiments/vault-kpmg-rev-1-logic-bypass/Pasted%20image%2020261009175125.png)

## exploitation

I made a copy of the executable to preserve the original:

```
cp challenge challenge_copy
r2 -w ./challenge_copy
```

Inside Radare2, I patched the conditional jump:

```
wx eb25 @ 0x40175e
pd 3 @ 0x40175a
```

This changed the instruction bytes from `75 25` (`jne`) to `eb 25` (`jmp`).

The jump became unconditional, forcing execution to the access-granted branch regardless of the validation result.

![Pasted image 20261009175204](/experiments/vault-kpmg-rev-1-logic-bypass/Pasted%20image%2020261009175204.png)

## flag

After exiting Radare2, I executed the patched binary:

```
./challenge_copy
```

I entered `hello` again, but this time the program returned `[ACCESS GRANTED]` and printed the decoded flag.


**Flag:**

```
KPMG_CTF{0SU1TZZWJvB68qokPPxheST-__XoZiUKHZW1NEeC5mw}
```

## Conclusion

The challenge was solved by patching a conditional jump in the executable using Radare2. Instead of reversing the password-validation algorithm, I modified the program's control flow to execute the success branch directly, which decoded and revealed the flag.