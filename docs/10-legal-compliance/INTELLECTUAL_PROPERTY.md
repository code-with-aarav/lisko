---
title: "Intellectual Property Considerations"
document_id: "LSK-DOC-096"
version: "0.1.0"
status: "DRAFT"
owner: "Legal"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Intellectual Property Considerations

> [!NOTE]
> **Disclaimer:** This document records engineering and product IP-hygiene risk controls only. It is **not legal advice**. Consult a qualified IP attorney before any public or commercial distribution.

## 1. Document Purpose

Establishes clear IP boundaries for building an **independent private implementation** informed by publicly observable gameplay of `https://playlisko.com/`.

## 2. General IP Distinctions (Informational Summary — Verify With Counsel If Needed)

- **Game Mechanics / Rules vs. Protected Expression:** In many jurisdictions, abstract game ideas and general rules/math are distinguished from protected creative expression (written rulebook text, source code, illustrations, UI layouts, music/SFX, and trademarks). However, nuance exists across jurisdictions — especially regarding close cloning of expressive card sets or trade dress.
- **Original Artwork (`OBS-003`):** Card illustrations on `playlisko.com` are attributed to Salla Nevala; source code & design to Murat Kemaldar. **We must never copy, trace, screenshot-crop, or reproduce them.**
- **Brand Name & Trademarks:** *Lisko* (Finnish word for "lizard") is used as the public brand of `playlisko.com`. Even for a private friend-group app, using an **original display name & logo** (`DEC-001`) eliminates trademark-confusion risk if the domain or screenshots are ever seen externally.
- **Written Copy:** All in-app rules text, tooltips, error messages, and disconnect humor must be written freshly in our own words (do **not** copy verbatim strings like `OBS-023`'s *"It was probably a Raccoon."* into our app!).

## 3. Mandatory Clean-Room Hygiene Rules

| Area | Allowed | Prohibited |
|---|---|---|
| **Source Code** | 100% freshly written code designed from our functional specs | Decompiling, scraping, copying JS/CSS/HTML or calling private `playlisko.com` APIs |
| **Visual Assets** | Original SVGs/illustrations, commissioned art, verified CC0/permissive packs | Saving/reusing/tracing reference images, card backs, icons, or favicons |
| **Audio / SFX** | Synthesized Web Audio tones or verified CC0/licensed SFX | Extracting reference audio files |
| **Branding** | Original logo, favicon, and ideally original display name (`DEC-001`) | Impersonating `playlisko.com` or using confusingly similar logo/domain |
| **Credits / Attribution** | Optional transparent note in README acknowledging game-design inspiration (not endorsement!) | Implying official affiliation with original creators |

## 4. Open Legal / Owner Review Items

- `DEC-001`: Decide final private display name & domain.
- Confirm creator terms/license statements (if any) on `playlisko.com` during live inspection (`OBS-037`).
- Keep the instance strictly **private, invite-only, non-commercial, and `noindex`** unless proper legal review authorizes broader release.

## 5. Dependencies

- [ASSET_INVENTORY.md](../02-reverse-engineering/ASSET_INVENTORY.md)
- [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md)
- [DECISION_LOG.md](../09-project-management/DECISION_LOG.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Legal | Initial IP boundaries and clean-room hygiene controls (non-legal-advice notice included). |
