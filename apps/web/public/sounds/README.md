# Your own sound clips

Lisko makes all of its own sounds, music and voice lines, so this folder ships empty.

To play one of your own clips at a moment in the game, put the file here and name it in `sounds.json`:

```json
{
  "exact": "nailed-it.mp3",
  "miss": "oh-no.mp3",
  "victory": "winner.mp3"
}
```

Moments you can use: `exact`, `miss`, `victory`, `defeat`, `win`, `void`, `dragon`, `komodo`, `t_rex`, `ambush`, `blizzard`, `chaos`, `golden_egg`.

A clip replaces the spoken line for that moment. Keep clips short (under 5 seconds) and only add audio you have the right to use: this repository is public.
