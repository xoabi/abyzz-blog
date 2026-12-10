---
id: "EX-D57E13"
title: "No Noise"
date: "2026-09-30"
event: "Zephyr CTF '26"
ctf: "Zephyr CTF '26"
category: reversing
field: reversing
summary: "An offline reverse-engineering exercise combined separately interpreted data fragments and checked the reconstruction against a digest."
tags: ["binary-analysis","encoding","hashing"]
status: ended
draft: false
---

# 🛰️ No Noise Hell — CTF Writeup

> **Category:** Reverse Engineering  
> **Event:** OWASP CTF  
> **Flag:** `OWASP_CTF{gr0und_c0ntr0l_t0_m4j0r_t0m}`

---

## 📡 Challenge Description

```
 0  0
"This is Ground Control to Major Tom..."

We intercepted a strange binary transmitting encrypted signals on port 50051.
Our analysts identified it as a gRPC service calling itself the Oracle.

It won't talk to just anyone.

We managed to extract the service schema from the binary. The rest is up to you.

Run it. Speak to it. Decode what it says.

The signal is out there. You just have to know how to ask.
```

> **Note: > The challenge name "No Noise Hell" is a hint — there's deliberate noise injected into the response to mislead you. The real signal is hidden underneath.**

---

## 📁 Files Provided

```
player_release/
├── hidden/
│   ├── oracle.proto          ← Service schema (key artifact)
│   ├── oracle.pb.go          ← Generated protobuf code
│   └── oracle_grpc.pb.go     ← Generated gRPC stubs
├── server/
│   └── main.go               ← Server implementation (the binary's logic)
└── go.mod
```

---

## 🔍 Step 1 — Read the Proto Schema

The first thing to do is understand the service interface from `oracle.proto`:

```protobuf
syntax = "proto3";
package oracle;

service Oracle {
  rpc Query   (OracleRequest)  returns (OracleResponse);
  rpc Verify  (VerifyRequest)  returns (VerifyResponse);
}

message OracleRequest {
  string token     = 1;   // auth passphrase
  int32  depth     = 2;   // numeric gate
  bytes  seed      = 3;   // byte-array gate
  string client_id = 4;   // client fingerprint
}

message OracleResponse {
  bytes  shard_alpha = 1;   // XOR-encoded shard
  bytes  shard_beta  = 2;   // zlib + base64 shard
  bytes  shard_gamma = 3;   // AES-CBC encrypted shard
  bytes  shard_delta = 4;   // ROT13 then hex-encoded shard
  string noise_a     = 5;   // decoy ← ignore
  string noise_b     = 6;   // decoy ← ignore
  bytes  checksum    = 7;   // SHA-256 of the real flag
}

message VerifyRequest {
  string candidate = 1;
}

message VerifyResponse {
  bool   correct  = 1;
  string message  = 2;
}
```

**Key observations:**
- The response contains **4 shards** + **2 noise/decoy fields** + a checksum
- `noise_a` and `noise_b` are explicitly labeled as decoys
- The real flag is split across `shard_alpha`, `shard_beta`, `shard_gamma`, `shard_delta`

---

## 🔍 Step 2 — Reverse the Server Logic (`main.go`)

Since we have the server source, this is essentially **white-box reversing**. We don't need to talk to the server at all — we can reconstruct the flag statically.

### 🔐 Gate Requirements (for `Query` RPC)

```go
if req.Token != "s3cr3t_t0k3n"       → Unauthenticated
if req.Depth != 21                    → InvalidArgument
if req.Seed != sha256("deadbeef")[:4] → InvalidArgument
if CRC32(req.ClientId) != CRC32("phantom_node") → PermissionDenied
```

| Field | Required Value |
|-------|---------------|
| `token` | `s3cr3t_t0k3n` |
| `depth` | `21` |
| `seed` | First 4 bytes of `SHA256("deadbeef")` |
| `client_id` | `phantom_node` (or anything with same CRC32) |

### 🚩 Flag Assembly — `assembleFlag()`

The flag is never stored as a plain string. It's reconstructed at runtime from 4 obfuscated fragments:

```go
func assembleFlag() string {
    // Part A: hex-encoded
    a, _ := hex.DecodeString("4f574153505f4354467b677230756e64")

    // Part B: base64-encoded
    b, _ := base64.StdEncoding.DecodeString("X2MwbnRyMGxf")

    // Part C: stored as hex of the ROT13'd form; decode then un-ROT13
    cEnc, _ := hex.DecodeString("67305f7a347730655f")
    c := rot13(string(cEnc))

    // Part D: stored as reversed hex string; un-reverse then hex-decode
    dRevHex := []byte("d7d60347")
    // ... reverse in place ...
    d, _ := hex.DecodeString(string(dRevHex))

    return string(a) + string(b) + c + string(d)
}
```

---

## 🧩 Step 3 — Decode Each Fragment

### Part A — Hex Decode

```
hex: 4f574153505f4354467b677230756e64
     ↓
ASCII: OWASP_CTF{gr0und
```

### Part B — Base64 Decode

```
base64: X2MwbnRyMGxf
        ↓
ASCII: _c0ntr0l_
```

### Part C — Hex Decode → ROT13

```
hex: 67305f7a347730655f
     ↓
ASCII (raw): g0_z4w0e_
             ↓ ROT13
ASCII: t0_m4j0r_
```

> **Tip: > ROT13 only shifts alphabetic characters. Numbers and underscores pass through unchanged.**
> `g→t`, `z→m`, `w→j`, `e→r`

### Part D — Reverse Hex String → Hex Decode

```
reversed hex string: "d7d60347"
                      ↓ reverse chars
normal hex string:   "74306d7d"
                      ↓ hex decode
ASCII: t0m}
```

### 🏁 Assembled Flag

```
OWASP_CTF{gr0und  +  _c0ntr0l_  +  t0_m4j0r_  +  t0m}
= OWASP_CTF{gr0und_c0ntr0l_t0_m4j0r_t0m}
```

---

## 🎭 The Noise / Decoy Trap

The server deliberately injects two fake flags into `noise_a` and `noise_b`:

```go
NoiseA: "OWASP_CTF{n0th1ng_t0_s33_h3r3}",
NoiseB: "OWASP_CTF{wr0ng_tr4ck_buddy}",
```

> **Warning: > These are **decoys**. The proto schema itself labels them **`// decoy`, which is the key hint to ignore them. If you submitted either of these, you'd get it wrong.

The **checksum** field (`SHA-256` of the real flag) can be used to verify your answer before submitting.

---

## 🔑 Key Encryption Schemes (for completeness)

Even though we extracted the flag statically, understanding how the shards are encoded is important if you had to talk to the live service:

### `shard_alpha` — XOR Rolling

```go
func xorRolling(plain []byte, clientID string) []byte {
    h := sha256.Sum256([]byte(clientID))   // SHA256 of client_id
    xorKey := []byte{15,30,45,60,75,90,105,120}
    for i, b := range plain {
        out[i] = b ^ xorKey[i%8] ^ h[i%32]
    }
}
// Decryption: apply same XOR again (XOR is its own inverse)
// Must know client_id = "phantom_node" to decrypt
```

### `shard_beta` — zlib + Base64

```go
// Encode: zlib compress → base64
// Decode: base64 decode → zlib decompress
```

### `shard_gamma` — AES-128-CBC

```go
// Key:  first 16 bytes of hex.DecodeString("4354467b6b33795f31735f3333375f62797433737d")
//     = CTF{k3y_1s_337_byt3s}[:16]  →  "CTF{k3y_1s_337_b"
// IV:  "CTF_IV_00000000\x00"
// Decrypt: AES-CBC with known key & IV
```

### `shard_delta` — ROT13 → Hex

```go
// Encode: rot13 the plaintext → hex encode
// Decode: hex decode → rot13 again
```

---

## 🛠️ Script to Verify (Python)

```python
import hashlib, base64, binascii

# Part A
a = bytes.fromhex("4f574153505f4354467b677230756e64").decode()

# Part B
b = base64.b64decode("X2MwbnRyMGxf").decode()

# Part C
def rot13(s):
    result = []
    for ch in s:
        if 'a' <= ch <= 'z':
            result.append(chr((ord(ch) - ord('a') + 13) % 26 + ord('a')))
        elif 'A' <= ch <= 'Z':
            result.append(chr((ord(ch) - ord('A') + 13) % 26 + ord('A')))
        else:
            result.append(ch)
    return ''.join(result)

c_raw = bytes.fromhex("67305f7a347730655f").decode()
c = rot13(c_raw)

# Part D
d_rev = "d7d60347"
d_hex = d_rev[::-1]
d = bytes.fromhex(d_hex).decode()

flag = a + b + c + d
print(f"Flag: {flag}")

# Verify with SHA256
checksum = hashlib.sha256(flag.encode()).hexdigest()
print(f"SHA256: {checksum}")
```

**Output:**
```
Flag: OWASP_CTF{gr0und_c0ntr0l_t0_m4j0r_t0m}
SHA256: <matches server checksum field>
```

--- Flag

```
OWASP_CTF{gr0und_c0ntr0l_t0_m4j0r_t0m}
```

---

*Solved by static reverse engineering of the gRPC server source. No network interaction required.*
