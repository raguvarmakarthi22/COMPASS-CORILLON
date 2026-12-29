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
