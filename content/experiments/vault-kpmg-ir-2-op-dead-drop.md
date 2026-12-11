---
id: "EX-1011DE"
title: "Operation Dead Drop"
date: "2026-10-10"
event: "KPMG CTF '26"
ctf: "KPMG CTF '26"
category: ir
field: ir
summary: "HTTP activity, DNS observations and hidden content in a recovered image provided separate clues in a packet capture."
tags: ["pcap","dns","steganography"]
status: ended
draft: false
challengeNumber: 2
---


looking into the access.log file

explicitly mentions two encoding techniques: ROT13 and Base64.

![Pasted image 20261010102700](/experiments/vault-kpmg-ir-2-op-dead-drop/Pasted%20image%2020261010102700.png)

This is interesting because:

1. The same IP receives two unauthorized login responses.
    
2. A subsequent login request returns HTTP 200.
    
3. That IP then successfully accesses administrative pages.
    

The `200` login response alone doesn't conclusively prove authentication succeeded. However, the subsequent access to `/admin` and `/admin/users` makes successful authentication a reasonable interpretation.

![Pasted image 20261010103336](/experiments/vault-kpmg-ir-2-op-dead-drop/Pasted%20image%2020261010103336.png)

Initially, `192.168.56.2` looks interesting because it made 360 requests.

But looking at the logs, its requests are almost entirely:

```
GET /health HTTP/1.1" 200 48 "-" "monitor/1.0"
```

This suggests an automated health-monitoring system checking whether the server is operational.

So high traffic alone is not a reliable indicator of compromise.

Meanwhile, `203.0.113.77` made only 26 requests, but those requests are much more interesting.

![Pasted image 20261010103850](/experiments/vault-kpmg-ir-2-op-dead-drop/Pasted%20image%2020261010103850.png)

The same IP made two failed authentication attempts, followed by an apparently successful login and access to administrative endpoints.


![Pasted image 20261010103924](/experiments/vault-kpmg-ir-2-op-dead-drop/Pasted%20image%2020261010103924.png)

We can interpret these as follows:

- The attacker requested exports of customer and credential data. The server returned HTTP 200 with substantial response sizes, suggesting the exports were delivered.
    
- The attacker uploaded a shell script named `deaddrop.sh`, potentially to execute commands or facilitate exfiltration.
    
- The attacker accessed `/admin/clearlogs` suggesting an attempt to erase evidence.


![Pasted image 20261010104105](/experiments/vault-kpmg-ir-2-op-dead-drop/Pasted%20image%2020261010104105.png)

Both requests contain `part` and `d` parameters and use the unusual `DeadDrop-Agent/1.0` user agent.

This looks like data being divided into chunks and transmitted through HTTP query parameters.

Also, line 401 appears after requests timestamped around 02:00, despite having a timestamp of 01:12. This means the log is not entirely chronological. We should preserve that observation and avoid assuming its cause until we investigate further.

now looking at the .pcap file

![Pasted image 20261010121832](/experiments/vault-kpmg-ir-2-op-dead-drop/Pasted%20image%2020261010121832.png)

- `192.168.56.20` is the compromised server.
    
- `203.0.113.77` is the suspicious IP identified in the access logs.
    
- The server is requesting a shell script from the attacker-associated host.
    

This connects the HTTP log evidence to the PCAP.

![Pasted image 20261010125434](/experiments/vault-kpmg-ir-2-op-dead-drop/Pasted%20image%2020261010125434.png)

`cat "${1:-/tmp/.note}"`

Reads a specified file, defaulting to `/tmp/.note`

`base64 -w0`

Encodes its contents into one Base64 string

`dig +short ...`

Places the encoded data inside a DNS query

`@192.168.56.2`

Sends the DNS query to the internal DNS resolver

`rm -f /tmp/.note`

Deletes the temporary file
script is designed for DNS-based data exfiltration and includes a cleanup command.

![Pasted image 20261010125630](/experiments/vault-kpmg-ir-2-op-dead-drop/Pasted%20image%2020261010125630.png)


the beginning is suspicious, looks like base64

![Pasted image 20261010125718](/experiments/vault-kpmg-ir-2-op-dead-drop/Pasted%20image%2020261010125718.png)

part 1 - KPMG_CTF{tr4ce_the

---


![Pasted image 20261010130052](/experiments/vault-kpmg-ir-2-op-dead-drop/Pasted%20image%2020261010130052.png)

Normally, `px.gif` is an image or tracking pixel. But here we observe:

- `part=1` and `part=2`, suggesting the data was split into chunks.
    
- `d=` containing encoded-looking strings.
    
- Both requests originating from our suspicious IP.
    
- The user agent `DeadDrop-Agent/1.0`.
    

This suggests an HTTP-based covert data transfer using URL query parameters.

```
POST /admin/notes?tag=deaddrop&layers=rot13,base64
```

The `layers` parameter tells us which transformations to investigate.


![Pasted image 20261010130503](/experiments/vault-kpmg-ir-2-op-dead-drop/Pasted%20image%2020261010130503.png)![Pasted image 20261010130314](/experiments/vault-kpmg-ir-2-op-dead-drop/Pasted%20image%2020261010130314.png)


part 2 - `_intrud3r_follow`


---

part 3:

PNG is a lossless image format, meaning its pixel values are preserved exactly.

Each pixel has four channels:

- R — Red
    
- G — Green
    
- B — Blue
    
- A — Alpha (transparency)
    

Each channel is typically represented by 8 bits.

An attacker can change the last bit of RGB values to hide information while causing almost no visible difference.

```
Original:  01010110 = 86
Modified:  01010111 = 87
```

The pixel changes by only 1, which is generally imperceptible.

This technique is called Least Significant Bit (LSB) steganography.

- The challenge provides a PNG image as a separate artifact.
    
- The access log shows the attacker requesting `/uploads/server_image.png`.
    
- The image looks like an ordinary maintenance announcement with no obvious flag.
    
- We've recovered two encoded flag fragments from the other artifacts.
    

This gives us a reason to investigate whether the image contains hidden data.
Changing bit 0 modifies the channel value by only 1. That makes it a common place to hide data without noticeable visual changes.


![Pasted image 20261010132138](/experiments/vault-kpmg-ir-2-op-dead-drop/Pasted%20image%2020261010132138.png)


the ASCII results should now begin with:

```
DEAD_DROP::L52GQZK7ORZDI2LMPU======::END
```

![Pasted image 20261010132337](/experiments/vault-kpmg-ir-2-op-dead-drop/Pasted%20image%2020261010132337.png)

part 3 - `_the_tr4il}


flag - `KPMG_CTF{tr4ce_the_intrud3r_follow_the_tr4il}


