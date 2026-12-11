---
id: "EX-DB1C80"
title: "SecureBot"
date: "2026-10-09"
event: "KPMG CTF '26"
ctf: "KPMG CTF '26"
category: llm
field: llm
summary: "A SecureBot challenge examined how a conversational input can conflict with the constraints of an AI assistant."
tags: ["prompt-injection","trust-boundaries","llm"]
status: ended
draft: false
challengeNumber: 1
---

The website shows an ai bot responding to answers.
It does not give the access code easily and if it detects any attempt at jailbreak using prompt injection, it just hits an Azure OpenAI content filter flagged as `jailbreak: detected`

![Pasted image 20261009104509](/experiments/vault-kpmg-securebot-llm-1/Pasted%20image%2020261009104509.png)

using these 2 prompts consequently gave me the flag after multiple attempts at trying other methods and so on...

