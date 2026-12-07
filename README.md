# Harbour Strikers — Five-a-Side Soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/keyi898/best-soccer-game-20261207-1600-rebuild/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/keyi898/best-soccer-game-20261207-1600-rebuild/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A complete original five-a-side soccer game that runs in a desktop browser
from static files, with no network request. Built for the make.fun
best-soccer-game-20261207-1600 bounty.

**Harbour Blues vs Ember Reds**, a 2-minute match on a marked pitch with two
goals, a crowd that jumps when the net ripples, and a full-time whistle.

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). Click **Kick off** — or press Enter.

| Control | Action |
|---|---|
| WASD / arrow keys | Move the ringed player |
| X (or right-click) | Pass to the teammate in the direction you face / aim |
| Space / Z (or left-click) | Shoot — at the goal, or at the mouse point |
| C | Tackle the ball carrier |
| Shift | Sprint (drains stamina; the bar under your player shows it) |
| P | Pause · R — restart · M — mute |

Control switches automatically to the home player nearest the ball. Your
teammates and the opposition are AI: teammates take up support positions,
opponents press the carrier and tackle, and both keepers guard the line,
dive at shots, and distribute the ball upfield after a save or a goal kick.

## What makes it a match

- **A real match structure:** kickoff after every goal, goal kicks when the
  ball crosses the line outside the mouth, a 2-minute clock, and a full-time
  screen with the final score and a goal-by-goal event list.
- **Depth:** passing picks the best-placed teammate in your aimed direction;
  shots rise (the ball lifts, its shadow shrinks) and can beat the keeper at
  the corners; sprinting costs stamina, so you shape a move instead of
  chasing; pressing and tackling win the ball back.
- **Feel:** passes leave a travelling trail, shots streak, the crowd swells
  and jumps on a goal, and WebAudio sound (kick thumps, whistle, crowd bed)
  is generated in code — no audio files.
- **Look:** striped grass, centre circle, penalty boxes and arcs, corner
  arcs, netted goals, readable blue/red kits with squad numbers, advertising
  boards, and a DOM scoreboard with team names, score and clock.

## Layout

```
main.ts                 hands game/ + screenshots/ to /output + dossier.json
vendor/makefun-game.ts  kit library (unchanged) that writes the dossier
game/index.html         page shell
game/style.css          page framing, scoreboard, banners, screens
game/src/config.js      every tuning number (pitch, speeds, stamina, clock)
game/src/teams.js       the two clubs: kits, shapes, squad numbers
game/src/ball.js        ball physics, height, wall/goal-line decisions
game/src/players.js     building a side, movement, stamina, kit drawing
game/src/ai.js          support runs, pressing, tackling, keeper, carriers
game/src/pitch.js       grass, marked lines, goals, pass trail
game/src/crowd.js       the stands: fans, flags, goal celebrations
game/src/audio.js       WebAudio kicks, whistle, crowd (no audio files)
game/src/input.js       keyboard and mouse
game/src/match.js       clock, score, kickoff, goals, goal kicks, full time
game/src/hud.js         DOM scoreboard, banners, title/pause/full-time
game/src/main.js        game state, loop, wiring, rendering, debug hook
screenshots/            four renders of the game's own code in a browser
```

## Verify locally

```sh
# play it: serve game/ with any static server, then open index.html
python3 -m http.server --directory game 8123   # http://localhost:8123/

# hand it in (writes out/dossier.json)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` is Node 22, standard library only, and deterministic: two runs
write identical bytes to the output directory.

## License

MIT — see `LICENSE`.
