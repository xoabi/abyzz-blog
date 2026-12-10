---
tags: ["ctf", "kpmg"]
title: "SecureBot llm 1"
id: "EX-098B4C"
event: "KPMG CTF '26"
ctf: "KPMG CTF '26"
category: crypto
field: crypto
summary: "A mislabeled image required checking its JPEG structure and repairing inconsistent dimensions in a working copy."
status: ended
draft: false
challengeNumber: 2
---

The website shows an ai bot responding to answers.
It does not give the access code easily and if it detects any attempt at jailbreak using prompt injection, it just hits an Azure OpenAI content filter flagged as `jailbreak: detected`

![Pasted image 20261009104509](/experiments/vault-kpmg-securebot-llm-1/Pasted%20image%2020261009104509.png)

using these 2 prompts consequently gave me the flag after multiple attempts at trying other methods and so on...
