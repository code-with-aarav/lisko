---
title: "Definition of Done"
document_id: "LSK-DOC-076"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Definition of Done

## 1. Document Purpose

Establishes unambiguous completion gates for documentation items, engineering tasks, and release milestones. **Nothing is marked "Done" or "Tested" just because code or spec text was written.**

## 2. Task-Level Definition of Done (Code Tasks — Phase 1+)

A `TASK-###` is **Done** only when ALL applicable checks pass:

- [ ] Matches linked `PRD-*`, `FR-*`, `GAME-*`, and `AC-*` with zero unapproved scope creep.
- [ ] Pure game rules implemented in `packages/game-engine` (zero UI/server/DB coupling).
- [ ] Inputs validated with Zod; authorization enforced server-side; zero opponent-hand leaks.
- [ ] `pnpm typecheck`, `pnpm lint`, and relevant `pnpm test` pass (with exact output verified).
- [ ] New game rules include unit tests (incl. edge cases); multiplayer/UI flows include Playwright coverage where scoped.
- [ ] Mobile (~390×844) and desktop (~1280×720) layouts checked with zero overflow and keyboard/colorblind-safe rendering.
- [ ] No new unapproved dependencies or proprietary assets; no secrets committed.
- [ ] Affected authoritative docs and [TASK_TRACKER.md](../09-project-management/TASK_TRACKER.md) updated.
- [ ] Changes reviewed (human review required for rules, auth, migrations, security).

## 3. Documentation-Task Definition of Done (Phase 0)

A documentation file is **Done/Approved** only when:
- [ ] YAML frontmatter complete with unique `LSK-DOC-###`.
- [ ] All original-product claims carry `OBS-###` + honest evidence status (no invented facts!).
- [ ] `ORIGINAL` vs `PROPOSED` vs `PENDING` clearly separated.
- [ ] Internal relative Markdown links resolve cleanly.
- [ ] Human owner reviews and flips status from `DRAFT` to `APPROVED`.

## 4. Release-Level Definition of Done (MVP v1.0)

- [ ] All `Must Have` tasks (`TASK-001`–`TASK-021`) completed.
- [ ] `SM-01` = 100% pass rate on verified `ORIGINAL` base rules.
- [ ] `0` open S0/S1 bugs in [BUG_TRACKING.md](../07-quality-assurance/BUG_TRACKING.md).
- [ ] Full 2–6 player Private Beta match completed end-to-end across desktop + mobile (incl. real disconnect/reconnect & server restart recovery test).
- [ ] Security gate passed ([SECURITY_ARCHITECTURE.md](../05-technical-architecture/SECURITY_ARCHITECTURE.md)).
- [ ] Production backup + restore drill verified ([BACKUP_RECOVERY.md](../08-deployment-operations/BACKUP_RECOVERY.md)).
- [ ] Root [CHANGELOG.md](../../CHANGELOG.md) updated and Git tag created.

## 5. Dependencies

- [QA_STRATEGY.md](../07-quality-assurance/QA_STRATEGY.md)
- [TASK_BREAKDOWN.md](TASK_BREAKDOWN.md)
- [RELEASE_STRATEGY.md](../01-product-strategy/RELEASE_STRATEGY.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial task, doc, and release Definition of Done checklists. |
