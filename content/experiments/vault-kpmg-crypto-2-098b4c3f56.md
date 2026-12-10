---
id: "EX-098B4C"
title: "Crypto 2 · A mislabeled JPEG"
date: "2026-10-10"
event: "KPMG CTF '26"
ctf: "KPMG CTF '26"
category: crypto
field: crypto
summary: "A mislabeled image required checking its JPEG structure and repairing inconsistent dimensions in a working copy."
tags: ["file-formats","jpeg","steganography"]
status: ended
draft: false
challengeNumber: 2
---


ExifTool recognized PNG but warned:
`89 50 4E 47 0D 0A 1A 0A` is a PNG signature, but the following bytes are inconsistent with a valid PNG. The `49 46` bytes are part of a JPEG's `JFIF` identifier.

Finding: The JPEG header has been overwritten with a PNG signature.


![JPEG repair figure 1](/entries/vault-kpmg-crypto-2-098b4c3f56/e516cc8db533bbc8.webp "obsidian-image:890x992")

says its a png.
but the exiftool warns that its not png.

looking at the headers we find the start is png headers, but what follows is actually jfif (jpeg)

![JPEG repair figure 2](/entries/vault-kpmg-crypto-2-098b4c3f56/489bca839d681908.webp "obsidian-image:638x139")



We first recognize JPEG markers such as `FF DB`, `FF C0`, and `FF DA` in the hex dump. Then we look up the documented JPEG/JFIF header and compare it with the corrupted file to determine which bytes are missing.

![JPEG repair figure 3](/entries/vault-kpmg-crypto-2-098b4c3f56/aa3130b7739dc74e.webp "obsidian-image:1274x195")

` printf '\xFF\xD8\xFF\xE0\x00\x10\x4A\x46' | dd of=chall_copy bs=1 seek=0 conv=notrunc`

The file began with a valid PNG signature, but the following bytes didn't match the PNG structure. Inspecting the hex data revealed `49 46` (`IF`), which matched the remaining portion of a JPEG/JFIF header. I inferred that the first 8 bytes had been replaced with a PNG signature, so I restored the expected JPEG bytes using `dd`. This allowed the file to be recognized as a JPEG.

![JPEG repair figure 4](/entries/vault-kpmg-crypto-2-098b4c3f56/645b2675be1a39d7.webp "obsidian-image:1280x303")

`FF C0` is the JPEG Start of Frame marker. It contains the image dimensions.

- `02 26` = 550 pixels (height)
    
- `03 20` = 800 pixels (width)
    

The image reports a height of 550 pixels, but the text is cut off. Combined with the challenge hint "Expand your view", this suggests the height field may have been reduced.

`printf '\x03\xE8' | dd of=chall_copy.jpg bs=1 seek=163 conv=notrunc`

The height bytes start at offset `0xA3`, which is decimal 163.

![JPEG repair figure 5](/entries/vault-kpmg-crypto-2-098b4c3f56/df9f797f8e85962d.webp "obsidian-image:800x1000")

now from here, its a bit complicated because nothing is really there. recon and steg on the file did not produce any results.
but by looking carefully at the para and each word, found that each word is either 3, 5 or 7 characters long.

This is suspicious because the words appear deliberately chosen to have those lengths.

| Word length | Morse representation        |
| ----------- | --------------------------- |
| 3 letters   | Character separator (space) |
| 5 letters   | `.` (dot)                   |
| 7 letters   | `-` (dash)                  |

testing the starting few words:

Hackers sneak through and steal network secrets daily. Now
-.- .--. 

this much from morse gives `KP`

which means thats the trick, and the pattern is intentional.

-.- .--. -- --. ..--.- -.-. - ..-. -.--. ... ...-- ...-- -.- ..--.- .- -. -.. ..--.- ..-. .---- -. -.. ..--.- -- ...-- -.--.-

![JPEG repair figure 6](/entries/vault-kpmg-crypto-2-098b4c3f56/64c4b16b79cf69a5.webp "obsidian-image:1600x605")

it decodes to KPMG_CTF(S33K_AND_F1ND_M3)
but turns out the brackets must be changed from rounded to curved.

`KPMG_CTF{S33K_AND_F1ND_M3}`

