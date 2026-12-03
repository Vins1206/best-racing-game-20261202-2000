# Ember Ridge Grand Prix — Make the best racing game

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/Vins1206/best-racing-game-20261202-2000/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/Vins1206/best-racing-game-20261202-2000/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

An original top-down circuit racer for the [make.fun best racing game bounty](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000): three laps of the Ember Ridge circuit against three rivals, where the corners decide the race. Top 50 entries share $100 USDC.

## The game

You are **Vins** in the ember-red #12, racing **Mira** (#7, blue), **Kobo** (#33, yellow) and **Sable** (#5, purple) over 3 laps of a circuit you can read in one screenshot: a long bottom straight, a tight right-hand hairpin, an S through the top, and a wide left-hand bowl back to the chequered line.

- **Corners reward braking early:** the hairpin punishes anyone who arrives at full speed, the S-curves reward a drift, the bowl rewards holding your line. Each rival brakes differently and holds a different line, and the rivals brake late now, so the field stays close for a whole race.
- **Feel you can see:** a handbrake drift throws the tail out and leaves skid marks and tyre smoke, and a drift held well pays back with a burst of speed on exit; at full speed the air streaks past in speed lines, grass slows you and kicks up dust, a wall rub throws sparks and costs speed, and the three-light countdown is a real start.
- **A finish line that means something:** laps only count after all three checkpoints, positions are live from total progress, and the results board shows every driver's best lap.
- **Original everything:** the track shape, the drivers, the art drawn in code and the sounds synthesized with WebAudio — no commercial game copied.

The HUD always shows **LAP top-left, race time top-centre, POSITION top-right, speed in km/h bottom-right**, plus the live field order down the right edge.

## How to play

```
node serve.ts            # serves game/ on http://localhost:8080
```

Open http://localhost:8080 in desktop Chrome. Arrows / WASD to drive, Space for the handbrake drift, P pause, M mute, R instant restart, click or Space to start. Mouse dragging on the road steers toward the pointer. No network request, no build step — plain static files under `game/`.

## Layout

- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output`, writes `dossier.json`
- `game/index.html` — the page; `game/src/` — one job per file:
  - `config.js` — tuning, the circuit points, the four drivers
  - `random.js` — seeded random
  - `track.js` — centreline spline, nearest-point and curvature queries, scenery
  - `car.js` — arcade physics: drive, grip, drift, track limits
  - `ai.js` — the three rivals: racing line, corner braking, rubber band
  - `input.js` — keyboard + mouse
  - `audio.js` — synthesized engine, skid, beeps and fanfare
  - `world.js` — grid, countdown, laps, positions, bumps, particles
  - `render.js` — canvas drawing, HUD, title / pause / results screens
  - `shots.js` — screenshot staging from the real game
  - `main.js` — boot and the fixed-step loop
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — 4 real renders of the game: grid, mid-race, hairpin battle, results

## Screenshots

1. `1-start.jpg` — the countdown lights over the grid: lap 1, 0 km/h, the whole circuit in view
2. `2-play.jpg` — lap 2 on the S-curves, drifting at speed
3. `3-battle.jpg` — final lap, diving inside at the hairpin
4. `4-finish.jpg` — the results board after the win
