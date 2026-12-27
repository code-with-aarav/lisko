# Your own sound clips

Lisko makes its own sounds, music and spoken lines, so this folder ships without clips.

To play a real clip at a moment in the game, drop an `.mp3` here named after the moment. Nothing else to edit:

| File | Plays when |
|---|---|
| `start.mp3` | the first cards are dealt |
| `exact.mp3` | you hit your guess exactly |
| `miss.mp3` | you miss your guess |
| `win.mp3` | a pile is won (plays only sometimes) |
| `void.mp3` | a pile is cancelled |
| `victory.mp3` | you win the game |
| `defeat.mp3` | you lose the game |
| `last.mp3` | you finish last |
| `slow.mp3` | you sit on your turn for 20 seconds |
| `risk.mp3` | someone uses Risk it! |
| `kicked.mp3` | the host removes you |
| `dragon.mp3`, `komodo.mp3`, `t_rex.mp3`, `ambush.mp3`, `hedgehog.mp3`, `blizzard.mp3`, `golden_egg.mp3`, `chaos.mp3` | that card or twist is played |

A moment without a file falls back to the spoken line. To use a different file name, list it in `sounds.json`, for example `{ "miss": "oh-no.mp3" }`.

Keep clips under 5 seconds, and only add audio you have the right to use: this repository is public.
