# Causeway of Lanterns — turn-based tactics on a drowning road

[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/gregorionainggolan8-tech/makefun-best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/gregorionainggolan8-tech/makefun-best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A complete turn-based tactics game in plain canvas JavaScript: no build
step, no network, no assets — every keeper, wraith and wave is drawn in code
and every sound (including the bell) is synthesized with WebAudio.

**Theme research.** Three ideas were weighed: (1) lighthouse keepers holding
a flooded causeway against drowned wraiths while the tide itself redraws the
map, (2) clockwork gardeners pruning rogue topiary in a greenhouse, and
(3) ash-caravan guards escorting a water cart through a canyon. Idea 1 won:
the rising tide makes terrain a clock the player must plan around, which is
exactly what turn-based tactics rewards — positioning that expires.

Five lantern-keepers — Warden, Harpooner, Tidecaller, Mender and Lantern
Runner — cross three drowned maps (the Broken Causeway, the Sunken Chapel,
the Bell Tower Steps) against husks, brine spitters, tide wraiths, reef
brutes and the Mother of the Bell. Turn order runs by speed in the queue at
top right; each activation grants 2 actions (move / attack / skill in any
order). Blue tiles show movement cost, red tiles weapon range, and hovering
a foe previews hit %, damage and every modifier — cover, high ground,
wading, flanking — so a miss always explains itself. Skills shove-and-stun,
reel foes in, splash a riptide, kindle allies back to health, and slip away
after a strike. Every 3 rounds the tide rises and low ground floods to deep
water; lantern shrines mend whoever holds them. Wounds carry between
battles, mended a little on the way. Defeat every drowned thing on each map
to reach the end.

## Play

```sh
node serve.ts          # then open http://localhost:8080
```

Controls: click a blue tile to move · click a foe in range to strike ·
1/2/3 move/attack/skill · WASD/arrows + Enter cursor · Space end turn ·
H help · M mute · R restart.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library. Screenshot scenes
live behind `?shot=cover|skill|bell|victory` (see `shots.json`).
