# Playing a seeded test run

From a checkout with dependencies installed, use the playtest CLI to reach a game state with the same fixed-step clock, controls, and snapshots used in the browser. It runs faster than real time. `--json` gives one compact record per response, and `npm run --silent` keeps those records free of the npm banner.

```sh
npm run --silent qa -- normal --until sprint --json
npm run --silent qa -- normal --seed 9 --until gallery --json
npm run --silent qa -- earth --think 8 --until result --json
npm run --silent qa -- earth --seed 517 --until quiz --interactive
npm run --silent qa -- earth --pilots 4 --route pressure --until stage:fast-math-burst --json
npm run --silent qa -- earth --route pressure --until stage:earth-board-meeting --json
npm run --silent qa -- earth --until stage:earth-exit --interactive
npm run --silent qa -- math --route pressure --until stage:maintenance-junction-pressure --json
npm run --silent qa -- race --pilots 2 --until room:5 --json
npm run --silent qa -- fast-math --until tiles --json
```

The default seed is 517. The CLI calls Level 2 `earth`. Use `--seed` and share the seed, mode, pilot count, and checkpoint when recording a repro. `--pilots` selects scripted human seats, with autopilots flying the rest of the crew. Use `--think SECONDS` to delay regular Math Tunnel answers when comparing survival and time. Use `room:N` to reach a room by its number. The CLI calls Level 1 `normal`. In the campaigns, rooms 4 and 6 are the Sprint and Gallery in seeded order. Room 7 is the seeded math miniboss. Standalone Gallery and Race advance one grade per room. Use `--route pressure` to take every right branch. Each campaign right branch affects its own room and the next encounter. In Math Challenges, the grade carries forward. Run `npm run --silent qa -- --help` for marker names and options.

## Check scoring in each mode

```sh
npm run --silent qa -- math --until result --json
npm run --silent qa -- gallery --until result --json
npm run --silent qa -- race --until result --json
npm run --silent qa -- normal --until result --json
```

`score.current` shows the active room’s base and live grades when planned, damage or first finish time, and weighted points. The Fast Math room reports its cleared targets. At debrief, `result.roomScores` lists those inputs for every room reached. Compare damage or race time at the same grade when tuning rules across the standalone and mixed contracts.

## Inspect a specific interaction

Start `npm run --silent qa -- math --interactive` to see the lobby and enter commands. Add `--until shot` to start at a question. The same commands work through stdin for an agent or script.

```sh
printf '%s\n' 'go shot' 'answer -999' 'events' 'go shot' 'answer correct' 'quit' |
  npm run --silent qa -- math --interactive --json
```

- `go NAME` advances the clock and scripts steering, comms, and correct answers up to that marker. Use `stage:ID` for an exact route or combat stage.
- `go` steers the scripted human pilots through bends. To check a neutral approach, use `go stage:junction`, send `{"type":"drive","x":0,"y":0}`, then enter `step 4` to cross the first mouth with the current heading.
- Use `go repair` to reach the approach to a repair gate, then `step 3` to fly through it. `events` includes the shared repair with each affected pilot’s restored shields and rebuild status. Check that the run clock moves forward and the rank stays the same.
- The leader starts with one Math Bomb in either campaign, Math Challenges or the standalone Gallery. Use `go bomb` to reach a live fight and send `{"type":"deploy-bomb"}`. Use `answer correct`, two wrong values, or `step 12.05` to exercise success, a miss, or a timeout. Use four scripted human seats to hold the first Math Tunnel wave open for a timeout.
- `step 0.5` advances the clock with the current controls and the normal in-game autopilots. To reproduce a timeout, launch with `--pilots 4`, enter `go shot`, then step just past `prompt.secondsLeft` in 0.05-second increments. The timer depends on the current math type, its rank and the pilot's practice. Send `send {"type":"weapon-rank","step":1}` to queue a stronger shot, or use `-1` to rearm below the open shot’s rank.
- `answer 9` submits a value through the normal answer command. Separate multiple answers or tile choices with spaces. In Number Nerd’s quiz, submit the position of a choice from 1 to 3. `answer correct` solves the displayed prompt.
- `send {"type":"set-paused","paused":true}` or `send {"type":"drive","x":0.5,"y":0}` sends a validated game command for the first seat. `status` shows the current cockpit, and `events` lists the last six events.
- For a WebSocket check, use `npm run --silent qa -- room --json`. It starts the real room listener on an ephemeral loopback port, joins two clients, verifies private prompts and shared points, then drops and resumes a seat. The process closes the room and its sockets on exit.

## Check the browser and release builds

Use `npm run dev` for rendered geometry, focus, and controls. Exercise the affected interaction solo and in an actual room when it depends on co-op. Verify narrow layouts in the affected language. The CLI covers simulation and transport, and the browser covers the canvas, layout, and physical input.

Run `npm run lint` and `npm test` for the maintained checks. Use `npm run build:package` and `npm pack ./dist-package --dry-run` for the installable game. Build Pages with `npm run build:pages -- --base /math-grunts/`. [Agent guide](../AGENTS.md) · [Test history](../EXPERIMENTS.md)
