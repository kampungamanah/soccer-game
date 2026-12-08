# Ember Cup — Arcade Soccer

![make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)
![rank](https://make.fun/badge/best-soccer-game-20261207-1600/kampungamanah/soccer-game/rank.svg)
![reward](https://make.fun/badge/best-soccer-game-20261207-1600/kampungamanah/soccer-game/reward.svg)

An original six-a-side arcade soccer game built for the make.fun
[bounty](https://make.fun/bounty/best-soccer-game-20261207-1600):
**Ember FC vs Tide United** on a floodlit pitch with a bouncing crowd,
advertising boards, two goals, a live scoreboard and a ninety-minute clock
that really ends — with golden-goal extra time if the scores are level.

## Play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and visit
http://localhost:8080). The game is fully offline: no network requests, no
external assets, all art drawn on canvas and all sound synthesised with
WebAudio (whistle, kicks, post, saves and a crowd that swells at goals).

## Controls

- **WASD / arrow keys** — move the highlighted Ember player
- **Shift** — sprint (drains the stamina bar)
- **J** — pass into space to a team-mate, or slide-tackle when defending
- **Hold Space / mouse, release to shoot** — charge power, aim with the mouse;
  a rising shot can beat the diving keeper or rattle the post
- **L** — switch player, **P** pause, **M** mute, **R** rematch
- **1 / 2 / 3** on the title screen — Rookie, Pro or Legend difficulty

## The match

Passes lead the receiver, forwards stretch the last line, the nearest two
defenders press, keepers track the ball, claim crosses and distribute, and
loose balls become throw-ins, corners and goal kicks. The full-time report
shows shots, passes, tackles won, saves and possession.

## Layout

- `game/` — the playable static game (`index.html` plus one-job modules in
  `game/src/`: config, input, audio, world, AI, actions, physics, rendering,
  screenshot scenes)
- `screenshots/` — four real renders of the game (match, attack, goal, full time)
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the output
  and writes `dossier.json` via `vendor/makefun-game.ts`
- `serve.ts` — tiny local static server for play-testing
- `shots.json` — the screenshot scenes (`?shot=match|attack|goal|end`)

MIT licensed. Built for the [bounty](https://make.fun/bounty/best-soccer-game-20261207-1600).
