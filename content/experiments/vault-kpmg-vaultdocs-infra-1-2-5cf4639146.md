---
id: "EX-5CF463"
title: "VaultDocs 1 and 2"
date: "2026-10-09"
event: "KPMG CTF '26"
ctf: "KPMG CTF '26"
category: infra
field: infra
summary: "Different validation across request paths exposed a file-access boundary and amplified host-level risk."
tags: ["file-inclusion","input-validation","least-privilege"]
status: ended
draft: false
---

## One operation, inconsistent checks

The notes describe a document service that applied different validation to different request methods. That left a gap in the same logical operation and made local file access possible outside the intended document set.

## Fix the shared boundary

Use one authorization and validation path for document lookups. Map external document IDs to a fixed set of resources and limit the service account’s filesystem permissions. Test every supported request method against the same allowed and denied cases.
