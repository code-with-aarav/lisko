---
title: "User Flow Analysis"
document_id: "LSK-DOC-023"
version: "0.2.0"
status: "DRAFT"
owner: "Research"
created: "2026-12-25"
last_updated: "2026-12-26"
---

# User Flow Analysis

## 1. Document Purpose

Maps observed/inferred reference navigation and session flows on `playlisko.com` as Mermaid diagrams, distinguishing indexed behaviors from unverified transitions.

## 2. High-Level Navigation & Entry Flow (`PARTIALLY VERIFIED` / `NOT ACCESSIBLE`)

```mermaid
flowchart TD
    Home["SCR-001: Homepage\n(Uninspected live)"] --> Play["Create / Join Room\n(OBS-018)"]
    Home --> Practice["Solo Practice vs AI\n5 rounds (OBS-016)"]
    Home --> Tutorial["SCR-003: Tutorial\n(OBS-017)"]
    Home --> Rules["SCR-002: Rules / Cards\n(OBS-004-OBS-014)"]
    Home --> Account["SCR-012: Account / Skins / Leaderboard\n(OBS-022)"]
    Play --> Config["SCR-005: Mode & Special Card Setup\n(OBS-015, OBS-028)"]
    Config --> Lobby["SCR-006: Lobby (No Ready Button)\n(OBS-018)"]
    Lobby --> Game["SCR-007: Active Match\n(Rounds 1..10)"]
    Game --> GameOver["SCR-011: Top-3 Results\n(OBS-019)"]
    GameOver -. "Pending verify" .-> Lobby
```

## 3. Core Match Loop Flow (`PARTIALLY VERIFIED`)

```mermaid
flowchart TD
    Start["Match Starts\n(2-6 players, OBS-002)"] --> Deal["Round n: Deal n cards\n(OBS-005)"]
    Deal --> Trump["Random Trump Color\n(DEC-003, OBS-009)"]
    Trump --> Guess["SCR-008: Prediction Phase\n(Classic restricts last guesser except R1, OBS-010)"]
    Guess --> Lead["Leader plays first card\n(Winner of prior trick, OBS-013)"]
    Lead --> Follow["Remaining players play 1 card\n(Must follow suit if able; D/S exempt, OBS-007)"]
    Follow --> Special{"Special Card\nAction Required?"}
    Special -- Yes --> Modal["SCR-009: Target/Choice Modal\n(OBS-014, details unverified)"]
    Modal --> Resolve["Resolve Pile\n(OBS-008 + pending matrix OBS-038)"]
    Special -- No --> Resolve
    Resolve --> NextTrick{"Cards left\nin hands?"}
    NextTrick -- Yes --> Lead
    NextTrick -- No --> Score["SCR-010: Score Round\n(+20+10×n or -10×diff, OBS-011)"]
    Score --> EndCheck{"Round == 10?\n(or Battle Royale survivor?)"}
    EndCheck -- No --> Deal
    EndCheck -- Yes --> Podium["SCR-011: Game Over\n(Top 3 scores, OBS-019)"]
```

## 4. Disconnect Flow (`PARTIALLY VERIFIED` / `NOT ACCESSIBLE`)

```mermaid
flowchart LR
    Active["Active Match"] --> Drop["Network Drop"]
    Drop --> Msg["SCR-013: 'Disconnected. Please refresh to reconnect.\nIt was probably a Raccoon.' (OBS-023)"]
    Msg -. "Unverified live" .-> Refresh["Player Refreshes Browser"]
    Refresh -. "Unverified live" .-> Rejoin["Unknown: Seat restored vs kicked (OBS-032)"]
```

## 5. Flows Requiring Live Multi-Player Verification

1. **Guest join via invite link:** Does joining bypass homepage directly into `SCR-006`? Does it prompt for nickname only?
2. **Mid-match late join / reconnect:** What happens after refreshing on desktop and mobile (`OBS-032`)?
3. **Host leaving lobby or active game:** Does host role transfer or close the room (`OBS-035`)?
4. **Rematch flow:** Does `SCR-011` return directly to `SCR-006` with prior settings retained?
5. **Mode-specific end states:** Battle Royale player elimination flow (spectate vs kicked — `OBS-015`).

## 6. Dependencies

- [SCREEN_INVENTORY.md](SCREEN_INVENTORY.md)
- [USER_JOURNEYS.md](../03-user-experience/USER_JOURNEYS.md)
- [GAME_STATE_SPECIFICATION.md](../04-functional-requirements/GAME_STATE_SPECIFICATION.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Research | Initial reference user-flow diagrams with unverified links dashed. |
| 0.2.0 | 2026-12-26 | Research | Removed Changelog node and updated Trump step to random trump per `DEC-015` / `DEC-003`. |
