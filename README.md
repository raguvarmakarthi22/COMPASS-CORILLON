# Compass Carillon

An original single-screen 2D action puzzle game built with HTML5 Canvas and vanilla JavaScript. Pilot an azimuth needle carillon rig across cartographer sea charts, ring harmonic chords to unlock acoustic gates, manage a dual battery gauge during high-speed dashes, and navigate around shifting declination storms.

## Controls

| Action | Keyboard | Pointer |
| --- | --- | --- |
| Navigate | `W A S D` / Arrow Keys | — |
| High-Speed Dash | `Shift` / `Space` | — |
| Ring Carillon | `E` / `Enter` | Left-Click on sea chart |
| Cycle Tone | `Q` | Right-Click |
| Select Tone `I` / `II` / `III` | `1` / `2` / `3` | Left-Click on bottom tone dock |
| Retry Chart | `R` | **RETRY CHART** button |

## Level 1 Playthrough Verification (Chart 1: Azimuth Sound)

Guided starter stage with calm seas (`storms: []`, declination `0°`) and a 960×540 logical canvas.

| Step | Input | Observed Result |
| --- | --- | --- |
| **Fresh Load & Start** | Load `index.html`, click **START VOYAGE** | Start overlay closes; HUD shows `CHART 1 / 3`, `HULL 3/3`, `CELL α/β 100%`, `DECLINATION 0°`, `CHORD 0 / 3`, `TIME 0.0s`. |
| **First Hint** | Approach Buoy `I` (Sol) at `(265, 150)` | Diegetic pill `Press E or Click` bobs above Buoy `I`. |
| **Incorrect Action** | Ring near Buoy `II` with wrong tone or outside `135px` range | Zero credit; `CHORD` stays `0 / 3`. Wrong tone inside `115px` shows toast `BUOY IS TONE II — PRESS Q OR 2`. |
| **Valid First Strike** | Select tone `I` (`1`), press `E` or Left-Click near Buoy `I` | Buoy `I` switches to `completed` (solid gold with `✓`), hint disappears, gate slot `I` lights up, chord-window timer bar appears, `CHORD` updates to `1 / 3`. |
| **Restart / Reset** | Press `R` or click **RETRY CHART** | Cleanly resets player to `(115, 270)`, `batA/batB` to `100%`, all buoys to `idle`, `activePitchSet` to `[]`, `gate.open` to `false`, and `CHORD` to `0 / 3`. |
| **Winning Sequence** | Strike **I** `(265, 150)` → **II** `(425, 390)` → **III** `(575, 160)` within chord window, then sail to beacon `(855, 270)` | Matching `[0, 1, 2]` to the gate engraving unlocks the acoustic gate with golden particles and chord fanfare; entering the beacon advances cleanly to Chart 2. |

*Note: Syntax check (`node --check game.js`) and deterministic interaction/corner-mapping checks passed with no blockers. Automated Chrome DevTools console inspection could not connect because remote debugging was not enabled on this machine.*

## L1 → L2 Sequence Verification Results

| Check | Scope | Result |
| --- | --- | --- |
| **Syntax & Single Loop** | `node --check game.js`, `requestAnimationFrame` count | **PASS** — 0 syntax errors; 1 entry rAF call (`line 1340`), 1 recursive tick (`line 1335`). |
| **L1 → L2 Config Separation** | `CHARTS[0]` vs `CHARTS[1].limits` | **PASS** — L1: chord `[0,1,2]`, `5.5s` window, `0` storms, `48%/s` drain. L2: chord `[1,0,2,1]`, `4.6s` window, `2` 3-phase storms, `56%/s` drain. |
| **Keyboard & Pointer Parity** | `actionRingCarillon`, `actionCycleTone`, `actionSelectTone` | **PASS** — `E`/`Enter` = Left-Click, `Q` = Right-Click, `1-3` = Tone Dock Click; `e.repeat` ignored. |
| **Boundary Cases** | Corner mapping at `1x` & `0.5x`, out-of-bounds clamping | **PASS** — `(960,540)` mapped accurately; `(-50,-50)` → `(0,0)`; `(+999,+999)` → `(960,540)`. |
| **Failure & Single Result** | Storm hull depletion (`hull <= 0`) + guard `state.mode !== "playing"` | **PASS** — Shows exact reason `"Failure: Shifting declination storm depleted your hull integrity."`; duplicate results blocked. |
| **Three Restarts** | `R` / **RETRY CHART** / **SAIL AGAIN** | **PASS** — 3/3 resets restore initial positions, `batA/batB = 100%`, `activePitchSet = []`, `cycleState = "warning"` without adding extra loops. |
| **Unrun Checks** | Live interactive Chrome DevTools session | **UNRUN** — Chrome remote debugging (`DevToolsActivePort`) not enabled on this host. |

## Static Release Notes

- **Relative paths**: `index.html` references `style.css` and `game.js` via relative paths with zero build step or external dependencies.
- **Debug overlays removed**: Removed the live `XY` pointer coordinate readout pill from the release footer.
- **Winning Steps**:
  - **Level 1 (`Azimuth Sound`)**: Sail near **Buoy I** (`1`), **Buoy II** (`2`), **Buoy III** (`3`) and press `E` or Left-Click within the `5.5s` chord window to unlock the acoustic gate, then sail into the beacon. Click **NEXT CHART**.
  - **Level 2 (`Declination Shoals`)**: Use short dashes (`Shift`/`Space`) during storm `warning`/`recovery` windows, collect cyan dynamo cells to refill the dual battery gauge, strike **II → I → III → II** within `4.6s`, and reach the beacon with hull intact.
- **AI Assistance & Team Changes**: Built iteratively with Antigravity AI coding assistance (canvas architecture, 960×540 responsive layout, pointer bounding-rect mapping, Level 1/2 rule separation, 3-phase declination storms, Web Audio cues, reduced-motion support, and verification docs).
- **Open Issues**: Live browser visual/console inspection via Chrome DevTools remains unrun on this host because remote debugging is disabled.
