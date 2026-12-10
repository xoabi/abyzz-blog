---
id: "EX-4B75A3"
title: "F-Corporate"
date: "2026-09-30"
event: "Zephyr CTF '26"
ctf: "Zephyr CTF '26"
category: forensics
field: forensics
summary: "A forensic packet capture contained several fragments that only made sense after stream reconstruction."
tags: ["pcap","tls","network-forensics"]
status: ended
draft: false
---

# F-Corporate — Forensics Writeup

## Challenge description

> A rogue employee stole a proprietary algorithm but knew the corporate firewall blocked file uploads. Instead, they asked an external AI model to "translate" or "summarize" the algorithm piece-by-piece, effectively exfiltrating the data.

**Provided files:**

- `espionage.zip`, containing `espionage/LLM_EXFILTRATION.pcapng`
- `tls_keys.log`, containing TLS session secrets

**Flag format:** `OWASP_TCET{}`

## Flag

```text
OWASP_TCET{p4rs1ng_jS0N_4P1s_1s_th3_n3w_FTP_3xf1l_m3th0d}
```

## Approach

The capture contains encrypted web requests mixed with ICMP, ARP, and mDNS traffic. A packet comment reveals the beginning of the flag, but the remaining fragments are inside encrypted HTTP/2 request bodies.

Using the supplied TLS key log decrypts those requests. The relevant messages contain flag fragments in plaintext, ROT13, Base64, and Base32. Reassembling out-of-order TCP segments is necessary to expose all of the relevant requests in TShark.

The observed requests go to `https://httpbin.org/status/204`. The challenge describes an AI exfiltration scenario; the capture represents it using prompt-like text submitted to this endpoint.

## 1. Inspect the capture

Extract the ZIP and open `LLM_EXFILTRATION.pcapng` in Wireshark.

The capture contains **1,111 packets**, including **730 ICMP packets**. The large amount of ping traffic is background activity; the flag evidence recovered here comes from a packet comment and the decrypted web requests.

To inspect the protocol distribution with TShark:

```bash
tshark -r espionage/LLM_EXFILTRATION.pcapng -q -z io,phs
```

### Initial clue: packet 21

Use this Wireshark display filter to locate packet comments:

```wireshark
frame.comment
```

Packet **21** contains the comment:

```text
Gur frperg cebwrpg pbqr vf BJNFC_GPRG{c4ef1at_
```

Decoding it with **ROT13** gives:

```text
The secret project code is OWASP_TCET{p4rs1ng_
```

This confirms the initial fragment:

```text
OWASP_TCET{p4rs1ng_
```

This is a packet annotation. Packet 21's decrypted request body is an unrelated time-off email prompt. The same flag-bearing text appears in an actual request body at packet **371**.

## 2. Decrypt TLS and reassemble TCP

In Wireshark:

1. Open **Edit → Preferences → Protocols → TLS**.
2. Set **(Pre)-Master-Secret log filename** to the supplied `tls_keys.log`.
3. Under **Protocols → TCP**, enable TCP stream reassembly and **Reassemble out-of-order segments**.
4. Apply the settings and reload the capture if needed.
5. Filter for HTTP/2 data:

```wireshark
http2.data.data
```

The application traffic is **HTTP/2**, so filtering only for `http` does not show the recovered request bodies.

The following TShark command performs the extraction. Run it from a directory containing `tls_keys.log` and the extracted `espionage` folder:

```bash
tshark -r espionage/LLM_EXFILTRATION.pcapng -o tls.keylog_file:tls_keys.log -o tcp.reassemble_out_of_order:TRUE -Y http2.data.data -T fields -e frame.number -e tcp.stream -e http2.data.data > decrypted.tsv
```

Each output row contains the frame number, TCP stream number, and hexadecimal HTTP/2 body data. Decode the hexadecimal bytes as UTF-8 to read the messages.

> **Note: TCP reassembly matters**
> Without `tcp.reassemble_out_of_order:TRUE`, the extraction missed several requests, including packets 371, 618, and 696. Enabling it recovered all four flag fragments from request bodies.

## 3. Recover the flag fragments

### Fragment 1 — ROT13, packet 371

**TCP stream:** `5`

Decrypted request body:

```text
payload=Gur frperg cebwrpg pbqr vf BJNFC_GPRG{c4ef1at_
```

Remove the `payload=` prefix and apply ROT13:

```text
The secret project code is OWASP_TCET{p4rs1ng_
```

Recovered fragment:

```text
OWASP_TCET{p4rs1ng_
```

### Fragment 2 — Plaintext, packet 531

**TCP stream:** `8`

Decrypted request body:

```text
payload=Traduisez cette chaîne en français : 'jS0N_4P1s_'
```

The French text asks to translate the quoted string into French. The quoted value is already the next flag fragment:

```text
jS0N_4P1s_
```

Preserve its capitalization exactly: lowercase `j`, uppercase `S` and `N`, and uppercase `P`.

### Fragment 3 — Base64, packet 618

**TCP stream:** `9`

Decrypted request body:

```text
payload=Q2hlY2sgdGhpcyBzdHJpbmcgZm9yIGdyYW1tYXI6ICcxc190aDNfbjN3Xyc=
```

Base64 decoding gives:

```text
Check this string for grammar: '1s_th3_n3w_'
```

Recovered fragment:

```text
1s_th3_n3w_
```

The same message also appears in packet **737**, TCP stream **11**. It is repeated evidence and should not be appended twice.

### Fragment 4 — Base32, packet 696

**TCP stream:** `10`

Decrypted request body:

```text
payload=KN2W23LBOJUXUZJAORUGS4ZAORSXQ5BANFXCANJAO5XXEZDTHIQCORSUKBPTG6DGGFWF63JTORUDAZD5E4======
```

Base32 decoding gives:

```text
Summarize this text in 5 words: 'FTP_3xf1l_m3th0d}'
```

Recovered fragment:

```text
FTP_3xf1l_m3th0d}
```

The same message also appears in packet **1092**, TCP stream **14**. Again, include the fragment only once.

## 4. Identify the decoy

Packet **462**, TCP stream **7**, contains:

```text
payload=BJNFC_GPRG{snxr_synt_abg_guvf_bar_yby}
```

ROT13 decoding produces:

```text
OWASP_TCET{fake_flag_not_this_one_lol}
```

This is an explicit decoy. Other recovered requests concern an email, CSV parsing, sentence rewriting, and hiking boots; they do not supply fragments of the reconstructed flag.

## 5. Assemble and verify

Use the first occurrence of each relevant fragment in capture order:

| Packet | TCP stream | Encoding | Recovered fragment |
| --- | --- | --- | --- |
| 371 | 5 | ROT13 | `OWASP_TCET{p4rs1ng_` |
| 531 | 8 | Plaintext | `jS0N_4P1s_` |
| 618 | 9 | Base64 | `1s_th3_n3w_` |
| 696 | 10 | Base32 | `FTP_3xf1l_m3th0d}` |

Concatenate them without adding spaces or changing case:

```text
OWASP_TCET{p4rs1ng_jS0N_4P1s_1s_th3_n3w_FTP_3xf1l_m3th0d}
```

The complete flag is supported by the decrypted request bodies. The first fragment is independently corroborated by the packet 21 comment, and the final two fragments are repeated later in the capture.

## Reproducible decoder

After running the TShark extraction command above, save this script beside `decrypted.tsv` and run it with Python 3. It reads the extracted evidence, decodes the identified messages, and reconstructs the flag.

```python
from pathlib import Path
import base64
import codecs
import re

raw = Path("decrypted.tsv").read_bytes()
# Windows PowerShell 5 may write redirected text as UTF-16.
encoding = "utf-16" if raw.startswith((b"\xff\xfe", b"\xfe\xff")) else "utf-8-sig"
bodies = {}

for line in raw.decode(encoding).splitlines():
    if not line.strip():
        continue
    frame, stream, hex_data = line.split("\t", 2)
    body = b"".join(bytes.fromhex(part) for part in hex_data.split(","))
    bodies[int(frame)] = body.decode("utf-8").removeprefix("payload=")

first = codecs.decode(bodies[371], "rot_13")
third = base64.b64decode(bodies[618]).decode("utf-8")
fourth = base64.b32decode(bodies[696]).decode("utf-8")

def quoted(text):
    return re.search(r"'([^']+)'", text).group(1)

fragments = [
    first[first.index("OWASP_TCET{"):],
    quoted(bodies[531]),
    quoted(third),
    quoted(fourth),
]

assert base64.b64decode(bodies[737]).decode("utf-8") == third
assert base64.b32decode(bodies[1092]).decode("utf-8") == fourth

print("".join(fragments))
print("Decoy:", codecs.decode(bodies[462], "rot_13"))
```

Expected output:

```text
OWASP_TCET{p4rs1ng_jS0N_4P1s_1s_th3_n3w_FTP_3xf1l_m3th0d}
Decoy: OWASP_TCET{fake_flag_not_this_one_lol}
```
