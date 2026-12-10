---
id: "EX-BB7C3D"
title: "The EvilCorp Mining Protocol"
date: "2026-09-30"
event: "Zephyr CTF '26"
ctf: "Zephyr CTF '26"
category: forensics
field: forensics
summary: "Repository event history helped identify a commit that was absent from the active branch."
tags: ["git","version-history","forensics"]
status: ended
draft: false
---

# The EvilCorp Mining Protocol

## Challenge

**Category:** Forensics  
**Repository:** [harshwt/evilcorp-infras](https://github.com/harshwt/evilcorp-infras)  
**Flag format:** `OWASP_TCET{}`

EvilCorp's production systems were slowing down because someone was secretly mining cryptocurrency on company infrastructure. A whistleblower recovered the infrastructure repository, but the incriminating history was overwritten by a force-push. The task was to recover the hidden deployment script and extract the flag.

## Initial investigation

Clone the public repository and inspect its available history:

```bash
git clone https://github.com/harshwt/evilcorp-infras.git
cd evilcorp-infras
git log --all --oneline --stat
git branch -a
git fsck --full --no-reflogs
```

The current `master` branch contained ten commits. Its latest commit was:

```text
4b8bbd5e05ce3d8fb477e69cca89fe381a38199d
chore: remove archived logs, update gitignore
```

The current audit report described a worker node whose CPU usage exceeded its baseline by 340%, attributing it to a misconfigured cron job and claiming that affected artifacts had been purged.

A previous commit still contained the deleted access log:

```bash
git show e340a05:logs/access.log
```

One entry recorded a suspicious deployment:

```text
2026-04-03T18:34:10Z 192.168.1.105 POST /admin/deploy?service=cache-worker 200 1205ms
```

These were useful clues, but neither contained the flag. `git fsck` also found no dangling objects in the fresh clone. The missing commit had to be identified using information outside the current branch history.

## Recovering the missing commit hash

Open the repository's [GitHub activity page](https://github.com/harshwt/evilcorp-infras/activity).

The page's HTML included a JSON script element with `data-target="react-app.embeddedData"`. Its `payload.activityList.items` recorded both a force-push and a deleted tag:

| Event | Ref | Before | After |
| --- | --- | --- | --- |
| Force-push | `refs/heads/master` | `87043e732a84893b3e7d8a334f442f1c029bcc28` | `4b8bbd5e05ce3d8fb477e69cca89fe381a38199d` |
| Tag deletion | `refs/tags/sys-cache-v1` | `4e47379fe0c8d04cd0815eed0b97e85d62c86e7e` | `null` |

The force-push was recorded at `2026-09-28T21:40:54Z`. The tag deletion was recorded at `2026-09-28T21:09:13Z`.

The deleted tag was the decisive clue: its `before` field preserved the hash of the hidden mining commit.

> **Tip: Inspect the activity page source**
> Search the HTML for `sys-cache-v1`, `force_push`, or `react-app.embeddedData`. The hash can remain in the activity record even though the tag itself no longer exists.

## Fetching and inspecting the recovered objects

Fetch both hashes discovered in the activity record:

```bash
git fetch origin 87043e732a84893b3e7d8a334f442f1c029bcc28 4e47379fe0c8d04cd0815eed0b97e85d62c86e7e
```

GitHub successfully returned both objects during the investigation.

Inspect the old branch tip:

```bash
git log 87043e732a84893b3e7d8a334f442f1c029bcc28 --oneline --stat
```

That commit contained only `README.md` and `AUDIT_REPORT.txt`. The flag was in the commit referenced by the deleted tag:

```bash
git show 4e47379fe0c8d04cd0815eed0b97e85d62c86e7e
```

Its commit message was:

```text
feat: deploy automated neural-mining protocol
```

It added a single file, `mining-protocol.sh`. Read the file directly without running it:

```bash
git show 4e47379fe0c8d04cd0815eed0b97e85d62c86e7e:mining-protocol.sh
```

Recovered contents:

```bash
#!/bin/bash
# EVILCORP // NEURAL-LINK MINER // V1.0
# FLAG: OWASP_TCET{3v1lc0rp_pr0f1t_ab0v3_p30pl3}
# CEO_WALLET: 0x71C7656EC7ab88b098defB751B7401B5f6d8976F

echo "Initiating neural-link cycle harvest..."
# CPU_LIMIT=85%
# STATUS: HIDDEN
```

## Verification

The flag appeared explicitly on **line 3** of the recovered script. The same contents were independently confirmed in the [GitHub commit diff](https://github.com/harshwt/evilcorp-infras/commit/4e47379fe0c8d04cd0815eed0b97e85d62c86e7e).

The following command returned no branches containing the mining commit:

```bash
git branch -a --contains 4e47379fe0c8d04cd0815eed0b97e85d62c86e7e
```

This confirmed that the commit was outside the fetched branch history. Its hash was recovered from the deleted-tag activity record, rather than from the current `master` branch.

> **Success: Recovered flag**
> `OWASP_TCET{3v1lc0rp_pr0f1t_ab0v3_p30pl3}`

## Takeaway

A fresh clone does not necessarily include commits made unreachable by a force-push or tag deletion. Public hosting activity can preserve the missing object hashes, allowing those objects to be retrieved while the server still retains them.
