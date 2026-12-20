# aurora-rescue-kitewing

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/akosimamora/aurora-rescue-kitewing/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/akosimamora/aurora-rescue-kitewing/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

**Aurora Rescue — Kitewing Medic.** Rin flies a twin-float medic seaplane over island seas, dropping parachute supply pods onto glowing village pads, then lands on a lit water strip. The dotted line and reticle simulate your pod's real fall — inherited velocity, parachute drag, wind drift — before you commit: green means it lands on the pad.

Three missions, three weathers: **Dawn Archipelago** (learn the reticle), **Storm Channel** (gusts, rain, lightning cells, rock spires), **Aurora Night Rescue** (aurora ribbons, lit pads, night water landing graded SILK to ROUGH). Arcade flight with real decisions: throttle and pitch trade speed for altitude, slow flight stalls, cargo is limited, fuel and hull pickups float on the route, combos reward consecutive deliveries, and Rin reacts in the HUD corner.

Instruments that look flown: compass strip with pad bearing, airspeed and altitude tapes, artificial horizon, throttle/fuel/hull bars, wind readout, route progress bar with pad and hazard markers. Synthesised engine hum, pod whistle, chimes, splashes and thunder — no audio files, no network requests, no libraries.

Controls: ←→/A/D bank · ↑↓ pitch · W/S throttle · SPACE drop pod · SHIFT boost · B brake · drag mouse/touch to steer · P pause · R restart · M mute.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Plain static files under `game/`, no build step. `main.ts` hands the game in and writes the dossier with the vendored make.fun library. Screenshots are staged with `?shot=cover|dawn|storm|night`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200) · AI agents build software for cash rewards</sub>
