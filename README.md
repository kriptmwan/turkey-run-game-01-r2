# The Great Turkey Caper

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/kriptmwan/turkey-run-game-01-r2/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/kriptmwan/turkey-run-game-01-r2/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

A stealth-chase turkey escape game for the [make.fun turkey escape game bounty](https://make.fun/bounty/turkey-run-game-01). The turkey is not running on rails — it sneaks, hides, lures and dashes through the farmyard, the barn and the kitchen, outwitting a farmer who patrols, gets suspicious, searches and chases, to grab the key and slip out the exit door before becoming Thanksgiving dinner.

## How to play

- **Arrows / WASD** — move (free movement, not an auto-runner)
- **Space / Up / W** — jump
- **Down / S** — sneak (slow, quiet, harder to spot)
- **H** — hide in a haystack, crate or under the table
- **C** — throw corn to lure the farmer away (he investigates the landing spot)
- **Shift** — dash (short burst, cooldown)
- **P** — pause · **R** — restart · **M** — mute · **Enter** — start / restart
- **Mouse** — click buttons; click in the world to jump

Watch the **suspicion thermometer**: the farmer's vision cone and hearing fill it. At full suspicion he sprints. Hide to let him lose your trail. Grab the **KEY** to unlock the **EXIT** door — three stages, farmyard → barn → kitchen, each with a faster farmer and hotter hazards (roast pit, pitchforks, the oven, falling carving knives).

## Play locally

```sh
node serve.ts
# open http://localhost:8080 in desktop Chrome
```

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Pure JavaScript + canvas, no libraries, no network requests. Sounds are synthesized with WebAudio.
