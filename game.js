(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const W = 960;
  const H = 540;
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // HUD elements
  const hudChart = document.getElementById("hudChart");
  const hudHull = document.getElementById("hudHull");
  const hudDecl = document.getElementById("hudDecl");
  const hudChord = document.getElementById("hudChord");
  const hudTime = document.getElementById("hudTime");
  const batAEl = document.getElementById("batA");
  const batBEl = document.getElementById("batB");
  const muteBtn = document.getElementById("muteBtn");
  const retryBarBtn = document.getElementById("retryBarBtn");
  const pointerReadout = document.getElementById("pointerReadout");

  // Overlays
  const startOverlay = document.getElementById("startOverlay");
  const endOverlay = document.getElementById("endOverlay");
  const startBtn = document.getElementById("startBtn");
  const nextBtn = document.getElementById("nextBtn");
  const restartBtn = document.getElementById("restartBtn");
  const endCrest = document.getElementById("endCrest");
  const endTitle = document.getElementById("endTitle");
  const endMessage = document.getElementById("endMessage");
  const endStats = document.getElementById("endStats");

  // Harmonic tone palette (I = Gold, II = Teal, III = Coral)
  const TONES = [
    { id: 0, label: "I", name: "Sol", color: "#f2c14e", freq: 392.0 },
    { id: 1, label: "II", name: "Si", color: "#52d1c4", freq: 493.88 },
    { id: 2, label: "III", name: "Re", color: "#e87a64", freq: 587.33 }
  ];

  function getActiveRules() {
    const chart = CHARTS[state.chartIndex];
    if (chart && chart.limits) return chart.limits;
    return {
      chordWindow: 5.5,
      dashDrainPerSec: 48,
      stormDrainOnHit: 22,
      warningDur: 1.4,
      activeDur: 3.2,
      recoveryDur: 2.2
    };
  }

  // Handcrafted sea charts (960 x 540 logical space)
  const CHARTS = [
    {
      name: "Azimuth Sound",
      start: { x: 115, y: 270 },
      goal: { x: 855, y: 270, r: 30 },
      gate: { x: 720, y: 80, w: 22, h: 380, chord: [0, 1, 2] },
      buoys: [
        { x: 265, y: 150, tone: 0 },
        { x: 425, y: 390, tone: 1 },
        { x: 575, y: 160, tone: 2 }
      ],
      cells: [
        { x: 350, y: 270 },
        { x: 595, y: 375 }
      ],
      storms: [],
      isStarter: true,
      declBase: 0
    },
    {
      name: "Declination Shoals",
      start: { x: 110, y: 410 },
      goal: { x: 855, y: 155, r: 30 },
      gate: { x: 715, y: 65, w: 22, h: 410, chord: [1, 0, 2, 1] },
      buoys: [
        { x: 245, y: 160, tone: 1 },
        { x: 390, y: 390, tone: 0 },
        { x: 535, y: 150, tone: 2 },
        { x: 595, y: 400, tone: 1 }
      ],
      cells: [
        { x: 320, y: 260 },
        { x: 500, y: 280 },
        { x: 645, y: 215 }
      ],
      storms: [
        { cx: 345, cy: 275, len: 205, width: 44, speed: 0.35, angle: 1.1, shiftRate: 0.22 },
        { cx: 565, cy: 290, len: 220, width: 46, speed: -0.32, angle: -0.4, shiftRate: -0.18 }
      ],
      declBase: 19,
      limits: {
        chordWindow: 4.6,
        dashDrainPerSec: 56,
        stormDrainOnHit: 28,
        warningDur: 1.5,
        activeDur: 3.0,
        recoveryDur: 2.4
      }
    },
    {
      name: "Maelstrom Meridian",
      start: { x: 105, y: 270 },
      goal: { x: 860, y: 270, r: 30 },
      gate: { x: 735, y: 65, w: 22, h: 410, chord: [2, 0, 1, 2] },
      buoys: [
        { x: 255, y: 130, tone: 2 },
        { x: 405, y: 415, tone: 0 },
        { x: 545, y: 135, tone: 1 },
        { x: 625, y: 395, tone: 2 }
      ],
      cells: [
        { x: 315, y: 270 },
        { x: 485, y: 270 },
        { x: 650, y: 270 }
      ],
      storms: [
        { cx: 335, cy: 205, len: 195, width: 42, speed: 0.45, angle: 0.3, shiftRate: 0.28 },
        { cx: 495, cy: 345, len: 205, width: 42, speed: -0.48, angle: 1.2, shiftRate: -0.25 },
        { cx: 615, cy: 225, len: 190, width: 40, speed: 0.4, angle: -0.9, shiftRate: 0.3 }
      ],
      declBase: 31
    }
  ];

  // Game state
  const state = {
    mode: "title", // title | playing | victory | gameover
    chartIndex: 0,
    elapsed: 0,
    declination: 0,
    declTarget: 0,
    declTimer: 0,
    muted: false,
    shake: 0,
    chimesRung: 0,
    firstHintDismissed: false,
    chordWindow: 5.5,
    chordTimer: 0,
    activePitchSet: [],
    dashActive: false,
    invuln: 0,
    player: {
      x: 140,
      y: 340,
      vx: 0,
      vy: 0,
      angle: 0,
      r: 16,
      tone: 0,
      hull: 3,
      batA: 100,
      batB: 100,
      dashLocked: false
    },
    gate: {
      x: 740,
      y: 120,
      w: 22,
      h: 440,
      chord: [0, 1, 2],
      progress: 0,
      open: false,
      openAnim: 0
    },
    goal: { x: 880, y: 340, r: 34 },
    buoys: [],
    cells: [],
    storms: [],
    rings: [],
    particles: [],
    toast: { text: "", timer: 0 }
  };

  // Input state
  const keys = new Set();
  const pointer = { x: W / 2, y: H / 2 };

  // Web Audio synthesizer (lazy init on user gesture)
  let audioCtx = null;
  function ensureAudio() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  }

  function playBell(freq, duration = 0.55, volume = 0.14) {
    if (state.muted || !audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const overtone = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = "sine";
    overtone.frequency.setValueAtTime(freq * 2.01, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    overtone.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration + 0.02);
    overtone.stop(now + duration + 0.02);
  }

  function playChordFanfare() {
    if (state.muted || !audioCtx) return;
    TONES.forEach((t, idx) => {
      setTimeout(() => playBell(t.freq, 0.75, 0.12), idx * 90);
    });
  }

  function playWarningCue() {
    if (state.muted || !audioCtx) return;
    const now = audioCtx.currentTime;
    [330, 293.66].forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.11);
      gain.gain.setValueAtTime(0.0001, now + i * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.09, now + i * 0.11 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.11 + 0.12);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + i * 0.11);
      osc.stop(now + i * 0.11 + 0.14);
    });
  }

  function playStormHit() {
    if (state.muted || !audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.25);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  function showToast(text, duration = 1.6) {
    state.toast.text = text;
    state.toast.timer = duration;
  }

  function spawnParticles(x, y, color, count = 14, speed = 130) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (0.35 + Math.random() * 0.85) * speed;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 0.45 + Math.random() * 0.4,
        maxLife: 0.85,
        r: 2 + Math.random() * 3,
        color
      });
    }
  }

  function loadChart(index) {
    const chart = CHARTS[index];
    state.chartIndex = index;
    state.player.x = chart.start.x;
    state.player.y = chart.start.y;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.angle = 0;
    state.player.batA = 100;
    state.player.batB = 100;
    state.player.dashLocked = false;
    state.invuln = 0.8;

    state.goal = {
      ...chart.goal,
      shape: "star",
      state: "idle",
      reset: { x: chart.goal.x, y: chart.goal.y, r: chart.goal.r, state: "idle" }
    };
    state.gate = {
      ...chart.gate,
      shape: "rect",
      chord: [...chart.gate.chord],
      progress: 0,
      open: false,
      openAnim: 0,
      state: "idle",
      reset: { x: chart.gate.x, y: chart.gate.y, w: chart.gate.w, h: chart.gate.h, progress: 0, open: false, openAnim: 0, state: "idle" }
    };
    state.buoys = chart.buoys.map((b, idx) => ({
      id: `buoy-${idx + 1}`,
      x: b.x,
      y: b.y,
      shape: "circle",
      tone: b.tone,
      r: 22,
      active: false,
      state: "idle", // idle | selected | completed
      pulse: idx * 0.7,
      flash: 0,
      flashType: "", // success | invalid
      reset: { x: b.x, y: b.y, active: false, state: "idle" }
    }));
    state.cells = chart.cells.map((c, idx) => ({
      id: `cell-${idx + 1}`,
      x: c.x,
      y: c.y,
      shape: "diamond",
      r: 13,
      taken: false,
      respawn: 0,
      state: "idle", // idle | selected | completed
      reset: { x: c.x, y: c.y, taken: false, respawn: 0, state: "idle" }
    }));
    const rules = getActiveRules();
    state.storms = chart.storms.map((s, idx) => ({
      ...s,
      phase: 0,
      baseAngle: s.angle,
      cycleState: "warning", // warning -> active -> recovery
      cycleTimer: idx * 0.4,
      warningDur: rules.warningDur,
      activeDur: rules.activeDur,
      recoveryDur: rules.recoveryDur
    }));

    state.declination = chart.declBase;
    state.declTarget = chart.declBase;
    state.declTimer = 4.5;
    state.chordWindow = getActiveRules().chordWindow;
    state.chordTimer = 0;
    state.activePitchSet = [];
    state.rings = [];
    state.particles = [];
    showToast(`CHART ${index + 1}: ${chart.name.toUpperCase()}`, 2.0);
    updateHUD();
  }

  function startGame() {
    ensureAudio();
    state.mode = "playing";
    state.elapsed = 0;
    state.chimesRung = 0;
    state.firstHintDismissed = false;
    state.player.hull = 3;
    state.player.tone = 0;
    startOverlay.classList.remove("visible");
    endOverlay.classList.remove("visible");
    loadChart(0);
    playChordFanfare();
  }

  function finishChartClear() {
    if (state.mode !== "playing") return; // Ensure only one result appears
    state.mode = "chartclear";
    clearHeldInput();
    state.rings = [];
    state.particles = [];
    state.chordTimer = 0;
    endCrest.textContent = "✦";
    endTitle.textContent = state.chartIndex === 0 ? "TUTORIAL COMPLETE" : `CHART ${state.chartIndex + 1} COMPLETE`;
    endMessage.textContent = `Calm route mastered. Ready for ${CHARTS[state.chartIndex + 1].name} — active shifting declination storms ahead.`;
    endStats.textContent = `TIME: ${state.elapsed.toFixed(1)}s  •  CHIMES: ${state.chimesRung}  •  NEXT: CHART ${state.chartIndex + 2}/${CHARTS.length}`;
    if (nextBtn) nextBtn.style.display = "inline-block";
    restartBtn.textContent = "REPLAY CHART";
    endOverlay.classList.add("visible");
  }

  function finishGame(victory, reason) {
    if (state.mode !== "playing") return; // Ensure only one result appears
    state.mode = victory ? "victory" : "gameover";
    clearHeldInput();
    if (nextBtn) nextBtn.style.display = "none";
    restartBtn.textContent = "SAIL AGAIN";
    endCrest.textContent = victory ? "✦" : "⚠";
    endTitle.textContent = victory ? "VOYAGE COMPLETE" : "RIG DISABLED";
    endMessage.textContent = victory
      ? "Every mandatory acoustic gate aligned with hull intact. Your carillon guided the fleet safely through the declination storms."
      : reason || "The declination storm overwhelmed your hull. Recalibrate the azimuth needle and try again.";
    endStats.textContent = `TIME: ${state.elapsed.toFixed(1)}s  •  CHIMES: ${state.chimesRung}  •  CHARTS: ${victory ? CHARTS.length : state.chartIndex + 1}/${CHARTS.length}`;
    endOverlay.classList.add("visible");
  }

  function ringCarillon() {
    if (state.mode !== "playing") return;
    ensureAudio();
    const p = state.player;
    const toneObj = TONES[p.tone];
    state.chimesRung += 1;

    playBell(toneObj.freq, 0.55, 0.16);
    state.rings.push({
      x: p.x,
      y: p.y,
      r: 14,
      maxR: 135,
      color: toneObj.color,
      alpha: 0.95
    });

    // Check nearby resonator buoys
    const neededTone = !state.gate.open ? state.gate.chord[state.gate.progress] : null;
    let hitAny = false;
    for (const b of state.buoys) {
      const dist = Math.hypot(b.x - p.x, b.y - p.y);
      if (dist <= 135) {
        if (b.active) continue; // Ignore already-struck bell in the current chord window
        if (b.tone === p.tone && neededTone === b.tone && !state.gate.open) {
          hitAny = true;
          b.active = true;
          b.flash = 1.0;
          b.flashType = "success";
          state.firstHintDismissed = true;
          if (!state.activePitchSet.includes(b.tone)) {
            state.activePitchSet.push(b.tone);
          }
          state.chordTimer = state.chordWindow;
          state.gate.progress = state.activePitchSet.length;
          spawnParticles(b.x, b.y, TONES[b.tone].color, 18, 160);
          playBell(TONES[b.tone].freq * 1.25, 0.65, 0.15);

          // Compare active pitch set with the gate engraving
          const engravingMatched =
            state.activePitchSet.length >= state.gate.chord.length &&
            state.gate.chord.every((toneId, idx) => state.activePitchSet[idx] === toneId);

          if (engravingMatched) {
            state.gate.open = true;
            state.chordTimer = 0;
            showToast("ACOUSTIC GATE UNLOCKED", 2.0);
            playChordFanfare();
            spawnParticles(state.gate.x + state.gate.w / 2, H / 2, "#f2cf7e", 34, 210);
          } else {
            const nextT = TONES[state.gate.chord[state.gate.progress]];
            showToast(`NEXT TONE: ${nextT.label} (${nextT.name})`, 1.4);
          }
        } else if (b.tone !== p.tone && dist <= 115) {
          // Distinct invalid cue on mismatched tone
          b.flash = 1.0;
          b.flashType = "invalid";
          showToast(`BUOY IS TONE ${TONES[b.tone].label} — PRESS Q OR ${b.tone + 1}`, 1.2);
        }
      }
    }
    if (!hitAny && !state.gate.open) {
      spawnParticles(p.x, p.y, toneObj.color, 6, 80);
    }
    updateHUD();
  }

  function updateHUD() {
    hudChart.textContent = `${state.chartIndex + 1} / ${CHARTS.length}`;
    hudDecl.textContent = `${Math.round(state.declination)}°`;
    hudChord.textContent = `${state.gate.progress} / ${state.gate.chord.length}`;
    if (hudTime) hudTime.textContent = `${state.elapsed.toFixed(1)}s`;

    const pips = hudHull.querySelectorAll(".pip");
    pips.forEach((pip, i) => {
      pip.classList.toggle("active", i < state.player.hull);
    });

    batAEl.style.width = `${Math.max(0, Math.min(100, state.player.batA))}%`;
    batBEl.style.width = `${Math.max(0, Math.min(100, state.player.batB))}%`;
    batAEl.classList.toggle("low", state.player.batA < 25);
    batBEl.classList.toggle("low", state.player.batB < 25);
  }

  // Collision helper: point to rotated storm segment
  function distToStorm(px, py, storm) {
    const cos = Math.cos(storm.angle);
    const sin = Math.sin(storm.angle);
    const half = storm.len * 0.5;
    const dx = px - storm.cx;
    const dy = py - storm.cy;
    const localX = dx * cos + dy * sin;
    const localY = -dx * sin + dy * cos;
    const clampedX = Math.max(-half, Math.min(half, localX));
    return Math.hypot(localX - clampedX, localY);
  }

  function update(dt) {
    if (state.mode !== "playing") return;

    state.elapsed += dt;
    if (state.invuln > 0) state.invuln = Math.max(0, state.invuln - dt);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 18);
    if (state.toast.timer > 0) state.toast.timer = Math.max(0, state.toast.timer - dt);

    // Chord window countdown inside update(): reset incomplete chord if timer expires
    if (!state.gate.open && state.chordTimer > 0) {
      state.chordTimer = Math.max(0, state.chordTimer - dt);
      if (state.chordTimer === 0 && state.activePitchSet.length > 0) {
        state.activePitchSet = [];
        state.gate.progress = 0;
        for (const b of state.buoys) {
          b.active = false;
          b.state = "idle";
        }
        showToast("CHORD WINDOW FADED — STRIKE AGAIN", 1.5);
      }
    }

    // Shifting magnetic declination (stays calm on starter chart)
    const chart = CHARTS[state.chartIndex];
    if (chart.isStarter) {
      state.declination = 0;
      state.declTarget = 0;
    } else {
      state.declTimer -= dt;
      if (state.declTimer <= 0) {
        state.declTimer = 4.2 + Math.random() * 2.2;
        state.declTarget = (Math.random() * 2 - 1) * 42;
        showToast("DECLINATION SHIFTING", 1.3);
      }
      state.declination += (state.declTarget - state.declination) * Math.min(1, dt * 1.4);
    }

    // Movement vector
    let ix = 0;
    let iy = 0;
    if (keys.has("KeyW") || keys.has("ArrowUp")) iy -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) iy += 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) ix -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) ix += 1;
    const mag = Math.hypot(ix, iy);
    if (mag > 0) {
      ix /= mag;
      iy /= mag;
    }

    // Dual battery gauge & high-speed dash
    const wantsDash = (keys.has("ShiftLeft") || keys.has("ShiftRight") || keys.has("Space")) && mag > 0;
    const totalBat = state.player.batA + state.player.batB;
    if (state.player.dashLocked && totalBat >= 45) {
      state.player.dashLocked = false;
    }
    state.dashActive = wantsDash && !state.player.dashLocked && totalBat > 0.5;

    if (state.dashActive) {
      let drain = getActiveRules().dashDrainPerSec * dt;
      if (state.player.batA > 0) {
        const take = Math.min(state.player.batA, drain);
        state.player.batA -= take;
        drain -= take;
      }
      if (drain > 0 && state.player.batB > 0) {
        state.player.batB = Math.max(0, state.player.batB - drain);
      }
      if (state.player.batA + state.player.batB <= 0.1) {
        state.player.dashLocked = true;
        playWarningCue();
        showToast("BATTERY DEPLETED", 1.2);
      }
      if (Math.random() < 0.65) {
        spawnParticles(state.player.x, state.player.y, "#52d1c4", 1, 55);
      }
    } else {
      // Passive recharge: Cell B refills first, then Cell A
      const recharge = 16 * dt;
      if (state.player.batB < 100) {
        state.player.batB = Math.min(100, state.player.batB + recharge);
      } else if (state.player.batA < 100) {
        state.player.batA = Math.min(100, state.player.batA + recharge);
      }
    }

    const baseSpeed = state.dashActive ? 410 : 215;
    state.player.vx += (ix * baseSpeed - state.player.vx) * Math.min(1, dt * 10);
    state.player.vy += (iy * baseSpeed - state.player.vy) * Math.min(1, dt * 10);
    state.player.x += state.player.vx * dt;
    state.player.y += state.player.vy * dt;

    // Keep within sea chart bounds
    const pad = 28;
    state.player.x = Math.max(pad, Math.min(W - pad, state.player.x));
    state.player.y = Math.max(66, Math.min(H - pad, state.player.y));

    // Gate collision when closed
    if (!state.gate.open) {
      const gx = state.gate.x;
      const gy = state.gate.y;
      const gw = state.gate.w;
      const gh = state.gate.h;
      const pr = state.player.r;
      if (
        state.player.x + pr > gx &&
        state.player.x - pr < gx + gw &&
        state.player.y + pr > gy &&
        state.player.y - pr < gy + gh
      ) {
        if (state.player.x < gx + gw / 2) {
          state.player.x = gx - pr;
        } else {
          state.player.x = gx + gw + pr;
        }
        state.player.vx *= -0.25;
      }
    } else {
      state.gate.openAnim = Math.min(1, state.gate.openAnim + dt * 2.2);
    }

    // Rotate azimuth needle toward movement or pointer
    if (mag > 0.1) {
      state.player.angle = Math.atan2(state.player.vy, state.player.vx);
    } else {
      state.player.angle = Math.atan2(pointer.y - state.player.y, pointer.x - state.player.x);
    }

    // Collect battery cells
    for (const c of state.cells) {
      if (c.taken) {
        c.respawn -= dt;
        if (c.respawn <= 0) c.taken = false;
        continue;
      }
      if (Math.hypot(c.x - state.player.x, c.y - state.player.y) < c.r + state.player.r + 4) {
        c.taken = true;
        c.respawn = 9.0;
        state.player.batA = Math.min(100, state.player.batA + 55);
        state.player.batB = Math.min(100, state.player.batB + 55);
        state.player.dashLocked = false;
        playBell(659.25, 0.28, 0.1);
        spawnParticles(c.x, c.y, "#52d1c4", 12, 110);
      }
    }

    // Update shifting declination storms (warning -> active -> recovery cycle)
    for (const s of state.storms) {
      s.phase += dt * s.speed;
      s.cycleTimer += dt;

      if (s.cycleState === "warning" && s.cycleTimer >= s.warningDur) {
        s.cycleState = "active";
        s.cycleTimer = 0;
      } else if (s.cycleState === "active" && s.cycleTimer >= s.activeDur) {
        s.cycleState = "recovery";
        s.cycleTimer = 0;
      } else if (s.cycleState === "recovery" && s.cycleTimer >= s.recoveryDur) {
        s.cycleState = "warning";
        s.cycleTimer = 0;
        playWarningCue();
      }

      const angleFactor = s.cycleState === "active" ? 1.0 : s.cycleState === "warning" ? 0.35 : 0.15;
      s.angle += dt * (s.shiftRate + state.declination * 0.008) * angleFactor;

      if (s.cycleState !== "active") continue;
      const d = distToStorm(state.player.x, state.player.y, s);
      if (d < s.width * 0.5 + state.player.r * 0.65 && state.invuln <= 0) {
        state.player.hull -= 1;
        state.invuln = 1.15;
        state.shake = 10;
        state.player.batA = Math.max(0, state.player.batA - getActiveRules().stormDrainOnHit);
        playStormHit();
        spawnParticles(state.player.x, state.player.y, "#d94f4f", 20, 175);
        // Push outward
        const pushA = Math.atan2(state.player.y - s.cy, state.player.x - s.cx);
        state.player.vx = Math.cos(pushA) * 260;
        state.player.vy = Math.sin(pushA) * 260;
        if (state.player.hull <= 0) {
          updateHUD();
          finishGame(false, "Failure: Shifting declination storm depleted your hull integrity.");
          return;
        }
      }
    }

    // Buoy subtle pulse & state machine (idle | selected | completed)
    const nextTone = !state.gate.open ? state.gate.chord[state.gate.progress] : null;
    for (const b of state.buoys) {
      if (!prefersReducedMotion) b.pulse += dt * 3.0;
      if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 2.5);
      if (b.active) {
        b.state = "completed";
      } else if (nextTone === b.tone || Math.hypot(b.x - state.player.x, b.y - state.player.y) <= 135) {
        b.state = "selected";
      } else {
        b.state = "idle";
      }
    }
    state.gate.state = state.gate.open ? "completed" : state.gate.progress > 0 ? "selected" : "idle";
    state.goal.state = state.gate.open ? "selected" : "idle";

    // Final victory check: require every mandatory condition
    const chordMatched =
      state.activePitchSet.length === state.gate.chord.length &&
      state.gate.chord.every((toneId, idx) => state.activePitchSet[idx] === toneId);
    const atBeacon =
      Math.hypot(state.goal.x - state.player.x, state.goal.y - state.player.y) < state.goal.r + state.player.r;

    if (state.gate.open && chordMatched && state.player.hull > 0 && atBeacon) {
      if (state.chartIndex + 1 < CHARTS.length) {
        playChordFanfare();
        finishChartClear();
        return;
      } else {
        playChordFanfare();
        finishGame(true);
        return;
      }
    }

    // Expanding acoustic rings
    for (let i = state.rings.length - 1; i >= 0; i--) {
      const r = state.rings[i];
      r.r += 260 * dt;
      r.alpha = 1 - r.r / r.maxR;
      if (r.r >= r.maxR) state.rings.splice(i, 1);
    }

    // Particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    updateHUD();
  }

  function drawSeaChart() {
    // Low-contrast calm cartographer sea background so usable objects pop
    const g = ctx.createRadialGradient(W * 0.48, H * 0.5, 60, W * 0.5, H * 0.5, 620);
    g.addColorStop(0, "#102c35");
    g.addColorStop(0.65, "#0b2028");
    g.addColorStop(1, "#07141a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Subtle bathymetric island silhouettes in low contrast
    ctx.save();
    ctx.fillStyle = "rgba(18, 52, 62, 0.35)";
    ctx.strokeStyle = "rgba(212, 168, 83, 0.06)";
    ctx.lineWidth = 1.5;
    [
      { x: 170, y: 120, rx: 95, ry: 48, rot: -0.25 },
      { x: 820, y: 425, rx: 110, ry: 54, rot: 0.2 },
      { x: 470, y: 95, rx: 75, ry: 32, rot: 0.1 }
    ].forEach((isl) => {
      ctx.beginPath();
      ctx.ellipse(isl.x, isl.y, isl.rx, isl.ry, isl.rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Subtle lat/long grid
    ctx.strokeStyle = "rgba(212, 168, 83, 0.055)";
    ctx.lineWidth = 1;
    for (let x = 80; x < W; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 80; y < H; y += 80) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Central compass rose rhumb lines (muted)
    ctx.translate(W * 0.5, H * 0.5);
    ctx.strokeStyle = "rgba(212, 168, 83, 0.07)";
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 540, Math.sin(a) * 540);
      ctx.stroke();
    }
    [95, 185, 280].forEach((rad) => {
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawStorms() {
    for (const s of state.storms) {
      ctx.save();
      ctx.translate(s.cx, s.cy);
      ctx.rotate(s.angle);

      const half = s.len * 0.5;
      const isWarning = s.cycleState === "warning";
      const isRecovery = s.cycleState === "recovery";

      // Band glow reflects warning / active / recovery state
      const grad = ctx.createLinearGradient(0, -s.width * 0.65, 0, s.width * 0.65);
      grad.addColorStop(0, "rgba(217, 79, 79, 0)");
      grad.addColorStop(
        0.5,
        isWarning
          ? "rgba(242, 193, 78, 0.24)"
          : isRecovery
          ? "rgba(82, 209, 196, 0.10)"
          : "rgba(217, 79, 79, 0.45)"
      );
      grad.addColorStop(1, "rgba(217, 79, 79, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(-half, -s.width * 0.65, s.len, s.width * 1.3);

      // Dashed magnetic declination core
      ctx.strokeStyle = isWarning
        ? "rgba(242, 193, 78, 0.85)"
        : isRecovery
        ? "rgba(82, 209, 196, 0.35)"
        : "rgba(255, 130, 110, 0.9)";
      ctx.lineWidth = isWarning ? 2 : isRecovery ? 1.5 : 3;
      ctx.setLineDash(isWarning ? [6, 8] : [12, 8]);
      ctx.lineDashOffset = -s.phase * (isRecovery ? 10 : 35);
      ctx.beginPath();
      ctx.moveTo(-half, 0);
      ctx.lineTo(half, 0);
      ctx.stroke();
      ctx.setLineDash([]);

      // End anchors
      ctx.fillStyle = isWarning ? "#f2c14e" : isRecovery ? "rgba(82, 209, 196, 0.45)" : "#f28b78";
      ctx.beginPath();
      ctx.arc(-half, 0, 5, 0, Math.PI * 2);
      ctx.arc(half, 0, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  function drawGate() {
    const gt = state.gate;
    const gap = gt.openAnim * (gt.h * 0.46);
    const halfH = gt.h * 0.5;
    const midY = gt.y + halfH;

    ctx.save();
    ctx.fillStyle = gt.open ? "rgba(82, 209, 196, 0.28)" : "rgba(212, 168, 83, 0.28)";
    ctx.strokeStyle = gt.open ? "#52d1c4" : "#f2cf7e";
    ctx.lineWidth = 2;

    // Upper gate leaf
    ctx.fillRect(gt.x, gt.y, gt.w, Math.max(0, halfH - gap));
    ctx.strokeRect(gt.x, gt.y, gt.w, Math.max(0, halfH - gap));

    // Lower gate leaf
    const lowerY = midY + gap;
    ctx.fillRect(gt.x, lowerY, gt.w, Math.max(0, gt.y + gt.h - lowerY));
    ctx.strokeRect(gt.x, lowerY, gt.w, Math.max(0, gt.y + gt.h - lowerY));

    // Chord slot pips drawn along the gate
    const slotSpacing = 38;
    const startY = midY - ((gt.chord.length - 1) * slotSpacing) / 2;
    gt.chord.forEach((toneId, idx) => {
      const sy = startY + idx * slotSpacing;
      const lit = idx < gt.progress || gt.open;
      ctx.beginPath();
      ctx.arc(gt.x + gt.w / 2, sy, 12, 0, Math.PI * 2);
      ctx.fillStyle = lit ? TONES[toneId].color : "rgba(8, 24, 30, 0.9)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = TONES[toneId].color;
      ctx.stroke();

      ctx.fillStyle = lit ? "#0b1b20" : TONES[toneId].color;
      ctx.font = "bold 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(TONES[toneId].label, gt.x + gt.w / 2, sy + 0.5);
    });
    ctx.restore();
  }

  function drawGoal() {
    const g = state.goal;
    const unlocked = state.gate.open;
    const pulse = 1 + Math.sin(state.elapsed * 4) * 0.08;
    ctx.save();
    ctx.translate(g.x, g.y);

    ctx.beginPath();
    ctx.arc(0, 0, g.r * pulse, 0, Math.PI * 2);
    ctx.fillStyle = unlocked ? "rgba(242, 207, 126, 0.25)" : "rgba(212, 168, 83, 0.08)";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = unlocked ? "#f2cf7e" : "rgba(212, 168, 83, 0.45)";
    ctx.stroke();

    // Compass star beacon
    ctx.fillStyle = unlocked ? "#f2cf7e" : "rgba(212, 168, 83, 0.5)";
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? 15 : 6;
      const a = (i * Math.PI) / 4 + state.elapsed * (unlocked ? 0.9 : 0.2);
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawBuoysAndCells() {
    const nextTone = !state.gate.open ? state.gate.chord[state.gate.progress] : null;
    for (const b of state.buoys) {
      const t = TONES[b.tone];
      const visualState = b.active ? "completed" : b.state === "selected" || nextTone === b.tone ? "selected" : "idle";
      ctx.save();
      const jitterX =
        !prefersReducedMotion && b.flash > 0 && b.flashType === "invalid"
          ? Math.sin(b.flash * 38) * 4 * b.flash
          : 0;
      ctx.translate(b.x + jitterX, b.y);

      if (b.flash > 0) {
        ctx.beginPath();
        ctx.arc(0, 0, b.r + (prefersReducedMotion ? 5 : 4 + (1 - b.flash) * 14), 0, Math.PI * 2);
        ctx.strokeStyle = b.flashType === "success" ? "#f5ebd1" : "#d94f4f";
        ctx.globalAlpha = b.flash;
        ctx.lineWidth = b.flashType === "success" ? 3 : 3.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      if (visualState === "selected") {
        // Selected state: bright pulsing halo ring
        ctx.beginPath();
        ctx.arc(0, 0, b.r + 9 + Math.sin(b.pulse) * 4, 0, Math.PI * 2);
        ctx.strokeStyle = t.color;
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (visualState === "completed") {
        // Completed state: crisp double brass halo
        ctx.beginPath();
        ctx.arc(0, 0, b.r + 6, 0, Math.PI * 2);
        ctx.strokeStyle = "#f5ebd1";
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.beginPath();
      ctx.arc(0, 0, visualState === "selected" ? b.r + 2 : b.r, 0, Math.PI * 2);
      ctx.fillStyle =
        visualState === "completed"
          ? t.color
          : visualState === "selected"
          ? "rgba(22, 52, 62, 0.96)"
          : "rgba(10, 28, 35, 0.78)";
      ctx.fill();
      ctx.lineWidth = visualState === "selected" ? 3 : 2;
      ctx.strokeStyle = visualState === "idle" ? "rgba(212, 168, 83, 0.45)" : t.color;
      ctx.stroke();

      ctx.fillStyle = visualState === "completed" ? "#0b1b20" : t.color;
      ctx.font = "bold 13px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(visualState === "completed" ? "✓" : t.label, 0, 0.5);

      // Short diegetic hint on the first interaction; disappears after success
      if (nextTone === b.tone && !state.firstHintDismissed && state.chartIndex === 0 && state.gate.progress === 0) {
        const bob = Math.sin(b.pulse * 1.3) * 3;
        const hx = 0;
        const hy = -b.r - 28 + bob;
        ctx.fillStyle = "rgba(9, 25, 31, 0.92)";
        ctx.strokeStyle = t.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(hx - 62, hy - 12, 124, 24, 999);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#f5ebd1";
        ctx.font = "700 11px Segoe UI, sans-serif";
        ctx.fillText("Press E or Click", hx, hy + 0.5);
      }
      ctx.restore();
    }

    // Battery Dynamo Cells
    for (const c of state.cells) {
      if (c.taken) continue;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = "rgba(82, 209, 196, 0.2)";
      ctx.strokeStyle = "#52d1c4";
      ctx.lineWidth = 2;
      ctx.fillRect(-9, -9, 18, 18);
      ctx.strokeRect(-9, -9, 18, 18);
      ctx.fillStyle = "#f2cf7e";
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
    }
  }

  function drawPlayer() {
    const p = state.player;
    const t = TONES[p.tone];
    ctx.save();
    ctx.translate(p.x, p.y);
    if (state.invuln > 0 && Math.floor(state.invuln * 14) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    // Active tone aura ring
    ctx.beginPath();
    ctx.arc(0, 0, p.r + 7, 0, Math.PI * 2);
    ctx.strokeStyle = t.color;
    ctx.lineWidth = state.dashActive ? 3 : 1.5;
    ctx.globalAlpha *= 0.8;
    ctx.stroke();
    ctx.globalAlpha = state.invuln > 0 && Math.floor(state.invuln * 14) % 2 === 0 ? 0.45 : 1;

    ctx.rotate(p.angle);

    // Azimuth needle carillon rig
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(-14, -12);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-14, 12);
    ctx.closePath();
    ctx.fillStyle = "#f5ebd1";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#d4a853";
    ctx.stroke();

    // Inner brass carillon bell core
    ctx.beginPath();
    ctx.arc(-1, 0, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = t.color;
    ctx.fill();

    ctx.restore();
  }

  function drawToneDock() {
    // Compact bottom-center harmonic tone selector
    const dockW = 240;
    const dockH = 38;
    const dx = (W - dockW) / 2;
    const dy = H - dockH - 14;

    ctx.save();
    ctx.fillStyle = "rgba(8, 24, 30, 0.82)";
    ctx.strokeStyle = "rgba(212, 168, 83, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(dx, dy, dockW, dockH, 999);
    ctx.fill();
    ctx.stroke();

    TONES.forEach((t, idx) => {
      const cx = dx + 45 + idx * 75;
      const cy = dy + dockH / 2;
      const selected = state.player.tone === idx;

      ctx.beginPath();
      ctx.arc(cx, cy, selected ? 13 : 10, 0, Math.PI * 2);
      ctx.fillStyle = selected ? t.color : "rgba(255,255,255,0.06)";
      ctx.fill();
      ctx.strokeStyle = t.color;
      ctx.lineWidth = selected ? 2.5 : 1.5;
      ctx.stroke();

      ctx.fillStyle = selected ? "#0b1b20" : t.color;
      ctx.font = "bold 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(t.label, cx, cy + 0.5);
    });

    // Chord window bar above tone dock while active
    if (!state.gate.open && state.chordTimer > 0) {
      const ratio = Math.max(0, Math.min(1, state.chordTimer / state.chordWindow));
      const bw = 180;
      const bx = (W - bw) / 2;
      const by = dy - 10;
      ctx.fillStyle = "rgba(8, 24, 30, 0.85)";
      ctx.fillRect(bx, by, bw, 4);
      ctx.fillStyle = ratio > 0.3 ? "#f2cf7e" : "#e87a64";
      ctx.fillRect(bx, by, bw * ratio, 4);
    }

    ctx.restore();
  }

  function render() {
    ctx.save();
    if (state.shake > 0 && !prefersReducedMotion) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }

    drawSeaChart();
    drawStorms();
    drawGate();
    drawGoal();
    drawBuoysAndCells();

    // Expanding acoustic rings
    for (const r of state.rings) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = Math.max(0, r.alpha);
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    drawPlayer();

    // Particles
    for (const pt of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawToneDock();

    // Floating status toast
    if (state.toast.timer > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, state.toast.timer);
      ctx.font = "700 13px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#f2cf7e";
      ctx.fillText(state.toast.text, W / 2, 74);
      ctx.restore();
    }

    ctx.restore();
  }

  // Shared action handlers so keyboard & pointer produce identical effects
  function actionRingCarillon() {
    ringCarillon();
  }

  function actionCycleTone() {
    if (state.mode !== "playing") return;
    ensureAudio();
    state.player.tone = (state.player.tone + 1) % TONES.length;
    playBell(TONES[state.player.tone].freq, 0.2, 0.08);
  }

  function actionSelectTone(index) {
    if (index < 0 || index >= TONES.length) return;
    ensureAudio();
    state.player.tone = index;
    playBell(TONES[index].freq, 0.2, 0.08);
  }

  // Hit-test bottom-center tone dock circles in logical 960x540 space
  function getToneDockHit(px, py) {
    const dockW = 240;
    const dockH = 38;
    const dx = (W - dockW) / 2;
    const dy = H - dockH - 14;
    for (let idx = 0; idx < TONES.length; idx++) {
      const cx = dx + 45 + idx * 75;
      const cy = dy + dockH / 2;
      if (Math.hypot(px - cx, py - cy) <= 18) return idx;
    }
    return -1;
  }

  // Event listeners
  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    keys.add(e.code);
    if (e.repeat) return; // One press = one action
    if (e.code === "KeyE" || e.code === "Enter") {
      actionRingCarillon();
    } else if (e.code === "KeyQ") {
      actionCycleTone();
    } else if (e.code === "Digit1") {
      actionSelectTone(0);
    } else if (e.code === "Digit2") {
      actionSelectTone(1);
    } else if (e.code === "Digit3") {
      actionSelectTone(2);
    } else if (e.code === "KeyR") {
      ensureAudio();
      if (state.mode === "playing") {
        loadChart(state.chartIndex);
      } else {
        startGame();
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  // Clear held input whenever window loses focus or tab is hidden
  function clearHeldInput() {
    keys.clear();
    state.dashActive = false;
  }
  window.addEventListener("blur", clearHeldInput);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearHeldInput();
  });

  // Map client pointer coordinates into logical 960 x 540 canvas space
  function mapClientToCanvas(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? W / rect.width : 1;
    const scaleY = rect.height > 0 ? H / rect.height : 1;
    return {
      x: Math.max(0, Math.min(W, (clientX - rect.left) * scaleX)),
      y: Math.max(0, Math.min(H, (clientY - rect.top) * scaleY))
    };
  }

  canvas.addEventListener("mousemove", (e) => {
    const pt = mapClientToCanvas(e.clientX, e.clientY);
    pointer.x = pt.x;
    pointer.y = pt.y;
    if (pointerReadout) {
      pointerReadout.textContent = `XY: ${Math.round(pt.x)}, ${Math.round(pt.y)}`;
    }
  });

  canvas.addEventListener("mousedown", (e) => {
    const pt = mapClientToCanvas(e.clientX, e.clientY);
    pointer.x = pt.x;
    pointer.y = pt.y;
    if (pointerReadout) {
      pointerReadout.textContent = `XY: ${Math.round(pt.x)}, ${Math.round(pt.y)}`;
    }
    if (state.mode !== "playing") return;
    if (e.button === 0) {
      const dockTone = getToneDockHit(pt.x, pt.y);
      if (dockTone !== -1) actionSelectTone(dockTone);
      else actionRingCarillon();
    } else if (e.button === 2) {
      actionCycleTone();
    }
  });

  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  startBtn.addEventListener("click", startGame);
  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      ensureAudio();
      endOverlay.classList.remove("visible");
      nextBtn.style.display = "none";
      restartBtn.textContent = "SAIL AGAIN";
      clearHeldInput();
      state.mode = "playing";
      loadChart(state.chartIndex + 1);
      playChordFanfare();
    });
  }
  restartBtn.addEventListener("click", () => {
    if (state.mode === "chartclear") {
      ensureAudio();
      endOverlay.classList.remove("visible");
      if (nextBtn) nextBtn.style.display = "none";
      restartBtn.textContent = "SAIL AGAIN";
      clearHeldInput();
      state.mode = "playing";
      loadChart(state.chartIndex);
    } else {
      startGame();
    }
  });
  if (retryBarBtn) {
    retryBarBtn.addEventListener("click", () => {
      ensureAudio();
      if (state.mode === "playing") {
        loadChart(state.chartIndex);
      } else {
        startGame();
      }
    });
  }

  muteBtn.addEventListener("click", () => {
    state.muted = !state.muted;
    muteBtn.textContent = state.muted ? "🔇" : "🔊";
  });

  // Single requestAnimationFrame loop
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Initial chart preview behind start overlay
  loadChart(0);
  requestAnimationFrame(loop);
})();
