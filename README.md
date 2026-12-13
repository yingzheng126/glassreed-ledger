# glassreed-ledger

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/yingzheng126/glassreed-ledger/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/yingzheng126/glassreed-ledger/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Glassreed Ledger** — a tide-clock fishing day on a glassy reed lake.
Every cast turns the clock from dawn to night; where your bobber lands
(shallows, reed beds, or the dark deep channel), the hour, the weather
and your bait decide what bites. Read the dip, strike on the flash,
then fight the fish: hold to reel, but let go when it surges or the
line snaps. Eighteen species fill the journal, every catch is counted
in the day ledger, and the tackle shop turns the creel into better
rods, bait, line, a pier lantern for the night bite, and a bigger
creel. Fill the day's order, close the ledger at 22:00, and fish a
harder tomorrow. Built for the make.fun
[best fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).

## Play

- Hold **Space** (or the cast button): the power meter sweeps with a
  dotted trajectory preview — release in the pale sweet band to land
  clean in the zone you aimed for
- Wait for the bobber to dip and the **!** to flash, then tap to hook;
  striking at nibble ripples spooks the fish
- Hold to reel; when the fish **surges**, release or line tension
  spikes into the red and snaps — surges tire the fish, so patience wins
- Dawn/dusk bite best; rain stirs the shallows, fog favours the deep,
  wind pushes casts long, and a lantern opens the night bite
- Keys: Space cast/hook/reel · J species journal + day ledger ·
  B tackle shop · H help · M mute · P pause · 1–4 switch bait · Esc close
- Progress auto-saves; 18 species with rarity, weight/length rolls and
  personal bests, daily orders, 4 rods, 4 baits, 3 lines, lantern and
  creel upgrades

All art is drawn in code on canvas and all sound is synthesised with
WebAudio; the game loads nothing from the network and plays offline
from `game/index.html`.

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Hand-in check (writes `out/dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Showcase states used for the screenshots: `game/index.html?scene=fight`
(also `cast`, `journal`, `shop`).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
