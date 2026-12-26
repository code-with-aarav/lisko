---
title: "Bug Tracking"
document_id: "LSK-DOC-085"
version: "0.1.0"
status: "DRAFT"
owner: "QA"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Bug Tracking

## 1. Document Purpose

Defines defect severity levels, bug-report template, triage workflow, and active bug log (currently empty — no code exists yet).

## 2. Severity Definitions

| Severity | Meaning | Example | Release Blocking? |
|---|---|---|---|
| **S0 — Critical** | Security/privacy leak, data loss, crash loop, unrecoverable frozen server | Opponent hand leaked in WS frame; server crash drops all rooms | **Yes — stop & fix immediately** |
| **S1 — High** | Wrong gameplay outcome, broken score, unplayable room, broken reconnect | Wrong trick winner; Classic bid restriction skipped; phone cannot reconnect | **Yes — blocks release** |
| **S2 — Medium** | Noticeable UX flaw with workaround | Misaligned badge at 360px; animation glitch after tab switch | Fix before GA or explicitly defer |
| **S3 — Low** | Minor polish / cosmetic typo | Slightly uneven shadow; phrasing tweak | Backlog |

## 3. Standard Bug Report Template

```markdown
### BUG-XXX: <Short Title>
- **Severity:** S0 | S1 | S2 | S3
- **Area:** Engine | Server | Web | Mobile | Ops
- **Version / Commit:** ...
- **Seed / Room ID / StateVersion:** (if gameplay bug — enables deterministic replay!)
- **Environment:** Device, OS, Browser, Viewport
- **Steps to Reproduce:** 1. ... 2. ...
- **Expected vs Actual:** ...
- **Regression Test Added:** `TC-xxx` / test file path
- **Status:** Open | In Progress | Fixed (Pending Verify) | Closed
```

## 4. Triage Lifecycle

`New` → `Confirmed` → `In Progress` → `Fixed (Regression Test Added)` → `Verified Closed`.
*(Option: use GitHub Issues with matching labels `S0`..`S3`, `area:*` once repo is pushed to GitHub; link summary entries here for major bugs.)*

## 5. Active Defects Log

*No defects logged — application implementation has not started (`Phase 0`).*

## 6. Dependencies

- [QA_STRATEGY.md](QA_STRATEGY.md)
- [ERROR_HANDLING.md](../05-technical-architecture/ERROR_HANDLING.md)
- [DEFINITION_OF_DONE.md](../06-development/DEFINITION_OF_DONE.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | QA | Initial severity matrix and defect reporting template. |
