---
title: "Card Catalog"
document_id: "LSK-DOC-025"
version: "0.5.0"
status: "DRAFT"
owner: "Research"
created: "2026-12-25"
last_updated: "2026-12-26"
---

# Card Catalog

> **Authoritative Source:** Single source of truth for **all known original card definitions**, counts, effects, and verification statuses. Implementation-ready rule specifications live in [CARD_RULES_SPECIFICATION.md](../04-functional-requirements/CARD_RULES_SPECIFICATION.md).

## 1. Document Purpose

Catalogs the 60-card base deck and all **18** optional special animal cards identified in public `playlisko.com` sources (`OBS-006`, `OBS-014`). Visual appearance fields are intentionally marked *Pending live inspection* (`OBS-027`).

## 2. Base Deck (60 Cards — `OBS-006`, `PARTIALLY VERIFIED`)

| Card ID | Original Name | Count | Visual Appearance | Category | Ability / Role | Trigger | Restrictions | Key Interactions | Status | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| **CARD-BASE-R** | Red Lizard (1–13) | 13 | Pending live inspection (Red suit) | Numbered Lizard | Standard card, values 1–13. | Played on turn | Must follow led suit if holding it | Beats lower card of led suit; loses to Trump & Dragon | PARTIALLY VERIFIED | `OBS-006`, `OBS-007` |
| **CARD-BASE-B** | Blue Lizard (1–13) | 13 | Pending live inspection (Blue suit) | Numbered Lizard | Standard card, values 1–13. | Played on turn | Must follow led suit if holding it | Beats lower card of led suit; loses to Trump & Dragon | PARTIALLY VERIFIED | `OBS-006`, `OBS-007` |
| **CARD-BASE-G** | Green Lizard (1–13) | 13 | Pending live inspection (Green suit) | Numbered Lizard | Standard card, values 1–13. | Played on turn | Must follow led suit if holding it | Beats lower card of led suit; loses to Trump & Dragon | PARTIALLY VERIFIED | `OBS-006`, `OBS-007` |
| **CARD-BASE-Y** | Yellow Lizard (1–13) | 13 | Pending live inspection (Yellow suit) | Numbered Lizard | Standard card, values 1–13. | Played on turn | Must follow led suit if holding it | Beats lower card of led suit; loses to Trump & Dragon | PARTIALLY VERIFIED | `OBS-006`, `OBS-007` |
| **CARD-BASE-D** | Dragon | 4 | Pending live inspection | Base Special (High) | Wins the trick; first Dragon played beats subsequent Dragons & trump. | Played on turn | Playable anytime (ignores following suit) | Beaten by Komodo Dragon, ignored by Salamander, flipped by Lizard Wizard | PARTIALLY VERIFIED | `OBS-006`–`OBS-008` |
| **CARD-BASE-S** | Snake | 4 | Pending live inspection | Base Special (Low) | Loses to Lizards, trump, and Dragons. If *all* cards in pile are Snakes, first Snake wins. | Played on turn | Playable anytime (ignores following suit) | Flipped to Dragon by Lizard Wizard | PARTIALLY VERIFIED | `OBS-006`–`OBS-008` |

*Total Base Deck:* `4 × 13 + 4 + 4 = 60 cards`.

## 3. Optional Special Animal Cards (18 Indexed — `OBS-014`, `PARTIALLY VERIFIED`)

> [!IMPORTANT]
> **Owner-locked inventory counts ([card_inventory_updated_ranges.xlsx](../../card_inventory_updated_ranges.xlsx), verified directly 2026-12-26):** Total **102 cards** max (**52** fixed colored Lizards + **4** fixed Dragons + **4** fixed Snakes = **60** base deck always `ON`, plus **18** optional special card types / **0–42** copies `OFF` by default).
> Present-state counts govern (`Hedgehog = 2`, `Crocodile = 2`). Effect summaries below reflect the current *"The Rules of Lisko (Handbook)"* text and owner-locked rulings (`DEC-012`, `DEC-015`).

| Card ID | Original Name | Default Count (`card_inventory_updated_ranges.xlsx`) | Category (`xlsx`) | Role / Archetype | Handbook Effect Summary | Trigger | Key Restrictions / Known Details | Known Interactions | Status | Evidence / Added |
|---|---|---|---|---|---|---|---|---|---|---|
| **CARD-SP-01** | Hedgehog | `2` | Animal | Pile Disruptor | *"Cards played onto the pile after this card are destroyed, except they are numbered Lizards with a value of 5 or less."* | On play | Unverified: does Hedgehog itself win if all subsequent cards destroyed? Does it destroy a 2nd Hedgehog? | Destroys cards revealed from Anaconda; destroys subsequent Salamander (Stage 0 skips destroyed Salamander) | PARTIALLY VERIFIED | `OBS-014`, Handbook |
| **CARD-SP-02** | Crocodile | `2` | Animal | Hand Ambush | *"Secretly choose 1 of 3 cards from other players' hands. When it is played, it gets ambushed and becomes worthless."* | On play + hidden mark | Exact choice UI & whether target knows/sees mark unverified | Destroyed ambushed cards count toward Komodo Dragon (owner-locked); verify live if card ability is canceled | PARTIALLY VERIFIED | `OBS-014`, Handbook |
| **CARD-SP-03** | Iguana | `2` | Animal | Guess Modifier | *"Increases or decreases your current guess by 1."* | On play | Unverified: can guess drop below 0 or exceed tricks in round? | Directly alters scoring target (`SCORING_SPECIFICATION.md`) | PARTIALLY VERIFIED | `OBS-014`, Handbook |
| **CARD-SP-04** | Chameleon | `2` | Animal | Trump Modifier | *"Changes the trump color for this round."* | On play | Handbook notes Chameleon is Snake-tier (*"don't win. They have the same value as a snake."*). Unverified: can player pick "no trump" or same color? | Alters trick hierarchy immediately for current trick? Verify live! | PARTIALLY VERIFIED | `OBS-014`, Handbook |
| **CARD-SP-05** | Egg | `8` | Other | Randomizer | *"Plays a random card from the deck for you."* | On play | Unverified: fallback if deck is empty | **Owner-locked:** counts as a special card for Komodo Dragon even if it hatches a numbered Lizard | PARTIALLY VERIFIED | `OBS-014`, Handbook |
| **CARD-SP-06** | Golden Egg | `4` | Other | Randomizer (Special) | *"Plays a random special card from the deck for you."* | On play | Unverified: fallback if no special cards remain in deck | Can chain into another special; counts as special for Komodo Dragon | PARTIALLY VERIFIED | `OBS-014`, Handbook |
| **CARD-SP-07** | Raccoon | `4` | Animal | Trick Thief | *"Steals and plays another players card from the pile and replaces theirs with a Raccoon."* | On play | Unverified: behavior if played first (empty pile) or targeting hidden Anaconda card | **Owner-locked:** counts as a special card for Komodo Dragon even if stolen card is a numbered Lizard; can steal hatched Egg / Golden Egg | PARTIALLY VERIFIED | `OBS-014`, Handbook |
| **CARD-SP-08** | Copycat | `1` | Character | Duplicator | *"Choose 1 of 3 cards in your hand. Play a copy of it."* | On play | Unverified: behavior if hand has < 3 cards or only Copycat | **Owner-locked:** counts as a special card for Komodo Dragon even if copying a numbered Lizard; original stays in hand (verify) | PARTIALLY VERIFIED | `OBS-014`, Handbook |
| **CARD-SP-09** | Golden Retriever | `2` | Animal | Recursion | *"Rescue 1 of 3 cards that have been played before (in previous piles). Play a copy of it."* | On play | Unverified: behavior in Trick 1 (no previous piles) | **Owner-locked:** counts as a special card for Komodo Dragon even if copying a numbered Lizard | PARTIALLY VERIFIED | `OBS-014`, Handbook |
| **CARD-SP-10** | Unicorn | `3` | Animal | Wish / Discovery | *"Wish for 3 special cards, and play one of them. Those 3 don't even need to be enabled (because magic)."* | On play | Pool includes all 18 special cards (even disabled ones); verify self-wish prevention | Candy Mountain mode uses 10 Unicorns only (`OBS-015`); counts as special for Komodo | PARTIALLY VERIFIED | `OBS-014`, Handbook |
| **CARD-SP-11** | Lizard Wizard | `4` | Character | Global Transform | *"Turns Dragons into Snakes OR vice-versa for this round. Affects the pile and all player hands."* | On play | Unverified: choice timing & persistence across stacked Lizard Wizards | Updated so Lizard Wizards **no longer transform Komodo Dragons** into Snakes | PARTIALLY VERIFIED | `OBS-014`, Handbook |
| **CARD-SP-12** | T-Rex | `2` | Animal | High Power / Hand Reset | *"Wins against everything, except Dragons. Shuffle your terrified hand into the deck and re-draw that many cards."* | On play | Unverified: interaction if deck lacks cards to redraw full hand | Ignored by Salamander; loses to Dragon & Komodo Dragon | PARTIALLY VERIFIED | `OBS-014`, Handbook |
| **CARD-SP-13** | Komodo Dragon | `1` | Animal | Apex / Extra Piles | *"Wins against everything, even Dragons. If this wins, gain 1 pile for each card on the pile that isn't a numbered Lizard."* | On play | **Owner-locked rule (`CARD_RULES_SPECIFICATION.md`):** counts itself + all other non-numbered/special-origin cards + all destroyed cards (no double-counting) | No longer transformed by Lizard Wizard; **Anaconda tail removed on reveal before counting (owner-confirmed)**; ignored by Salamander; Go Big Or Go Home mode | PARTIALLY VERIFIED | `OBS-014`, Handbook |
| **CARD-SP-14** | Anaconda | `1` | Animal | Hidden Pile | *"Cards played onto the pile after this card are hidden, and are revealed at the end of the pile. Best for 3 or more players."* | On play | **Owner-confirmed:** tail leaves pile on reveal before Komodo counts | Revealed cards destroyed by Hedgehog; belly Lizard-Wizard visibility unverified | PARTIALLY VERIFIED | `OBS-014`, Handbook |
| **CARD-SP-15** | Squirrel | `1` | Animal | Play Constraint | *"Forces following players to play special cards, if they can."* | On play | Unverified: overrides following-suit? Which cards qualify as "special"? | Forces special card play on followers | PARTIALLY VERIFIED | `OBS-014`, Handbook |
| **CARD-SP-16** | Armadillo | `1` | Animal | Group Draw | *"Every player draws 2 cards (if there are enough cards in the deck)."* | On play | Exact draw order & parity fallback on low deck pending live check (`OBS-033`) | Major deck-exhaustion trigger (`OBS-033`) | PARTIALLY VERIFIED | `OBS-014`, Handbook |
| **CARD-SP-17** | Salamander | `1` | Animal | Nullify Trick | *"Neither player wins the pile (Dragon, T-Rex and Komodo Dragon are ignored)."* | On play | Unverified: who leads the next trick after a nullified pile? | **Owner-locked Stage 0:** active Salamander voids pile; destroyed Salamander is skipped | PARTIALLY VERIFIED | `OBS-014`, Handbook |
| **CARD-SP-18** | Blizzard | `1` | Other | Global Hand Shuffle | *"Shuffles all player hands into a pile. Every player then re-draws from that pile."* | On play | Mid-trick uneven hand-size parity unverified | Shuffles all players' hands together | PARTIALLY VERIFIED | `OBS-014`, Handbook |

*Totals (`card_inventory.xlsx`):* **52** fixed colored cards + **4** Dragons + **4** Snakes = **60** default base deck + **42** default special copies (**18** types) = **102** full deck.

## 4. Pending Placeholder for Unindexed Cards

Any additional card discovered during live inspection of `https://playlisko.com/` after July 2025 should be added as `CARD-SP-19+` with full evidence links.

## 5. Dependencies

- [GAME_RULEBOOK.md](GAME_RULEBOOK.md)
- [GAME_MECHANICS.md](GAME_MECHANICS.md)
- [CARD_RULES_SPECIFICATION.md](../04-functional-requirements/CARD_RULES_SPECIFICATION.md)
- [ASSET_INVENTORY.md](ASSET_INVENTORY.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Research | Initial catalog: 60 base cards + 17 indexed special cards with explicit pending gaps. |
| 0.2.0 | 2026-12-26 | Research | Added `CARD-SP-18` (Blizzard) plus removed "Blizzard Warning" note, updated `CARD-SP-11` / `CARD-SP-13` with Komodo Dragon wording and Lizard Wizard exclusion (confirmed via `playlisko.com` web search; kept `PARTIALLY VERIFIED` pending live check), and noted unverified Anaconda belly-transform detail. |
| 0.3.0 | 2026-12-26 | Research | Logged owner-locked default counts & categories from pasted `card_inventory.xlsx` readout (60 default base + 42 default specials across 18 types = 102 total); flagged Hedgehog/Crocodile `2` vs Jan 2022 changelog `1` discrepancy; cross-referenced owner-locked Komodo & Salamander rules. |
| 0.4.0 | 2026-12-26 | Research | Verified `card_inventory.xlsx` directly in repo root (`C26 = SUM(C2:C25) = 102`); removed past Hedgehog/Crocodile `1`-copy note (present setting `2` governs); updated all 18 effect summaries to verbatim owner-pasted Handbook text; logged owner rulings on Anaconda tail removal and Raccoon/Copycat/Egg special-card counting for Komodo Dragon. |
| 0.5.0 | 2026-12-26 | Research | Stripped remaining changelog dates and legacy notes per `DEC-015` (present-day live baseline only). |
