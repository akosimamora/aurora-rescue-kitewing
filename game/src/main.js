// Aurora Rescue — Kitewing Medic. Arcade flight with honest drop physics:
// pods inherit the plane's velocity, a parachute caps their fall, wind drifts
// them sideways, and the reticle simulates exactly that before you commit.
// Missions escalate dawn -> storm -> aurora night, each ending in a graded
// water landing. No libraries, no network, no assets — canvas + WebAudio.
import { MISSIONS, LANDING, gradeFor } from './missions.js';
import { W, H, project, drawSky, drawSea, drawPad, drawPickup, drawHazard,
         drawLandingStrip, drawPod, drawReticle, drawRain, drawParticles } from './render.js';
import { drawPlane } from './plane.js';
import { drawHUD, drawMenu, drawResults, drawPause, TOUCH } from './hud.js';
import { initAudio, engineSound, sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const c = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const LINES = {
  start: ['Pads are lit. Let’s get medicine down there.', 'Wind check done. Dropping on your mark — mine.'],
  bullseye: ['Bullseye! That village eats tonight.', 'Dead centre. I meant to do that.'],
  good: ['Delivered. Next pad, coming up.', 'On the island. Good enough for gratitude.'],
  miss: ['Splash. The fish send their thanks.', 'Missed — watch the reticle, it never lies.'],
  hit: ['Ow! Hull took that one.', 'That rock moved. I swear it moved.'],
  pickup: ['Topped up. Keep flying.', 'Caught it. Nice hands, pilot.'],
  stall: ['Stall! Nose down, throttle up!', 'We are a kite, not a brick — speed!'],
  landing: ['Strip in sight. Slow, level, centred.', 'Water landing next. Gentle hands.'],
};
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

let best = {};
try { best = JSON.parse(localStorage.getItem('aurora-rescue-best') || '{}'); } catch (e) { best = {}; }

const st = {
  mode: 'menu', menuSel: 2, mission: MISSIONS[2], missionIdx: 2,
  plane: null, pads: [], pickups: [], hazards: [], pods: [], particles: [],
  score: 0, combo: 0, cargo: 0, cargoMax: 0, fuel: 100, hull: 100,
  served: 0, time: 0, windNow: 0, stalled: false, shake: 0, bayOpen: 0,
  flash: 0, flashText: '', flashCol: '#fff', rinLine: LINES.start[0],
  pred: null, predOnPad: false, result: null, best,
  dropPoints: 0, pickupCount: 0, pickupPoints: 0, announcedLanding: false,
  invuln: 0, stallBeep: 0, thunderAt: 0,
};
function resetPlane(dist, lat, alt, speed) {
  st.plane = { dist, lat, alt, speed, throttle: 0.62, vspeed: 0,
               bank: 0, pitchVis: 0, heading: 352 };
}
function loadMission(idx, mode) {
  st.missionIdx = idx; st.mission = MISSIONS[idx];
  const m = st.mission;
  st.pads = m.pads.map(([dist, lat]) => ({ dist, lat, served: false }));
  st.pickups = m.pickups.map(([dist, lat, alt, kind]) => ({ dist, lat, alt, kind, taken: false }));
  st.hazards = m.hazards.map(([dist, lat, height, kind]) => ({ dist, lat, height, kind, hitDone: false }));
  st.pods = []; st.particles = [];
  st.score = 0; st.combo = 0; st.cargo = m.cargo; st.cargoMax = m.cargo;
  st.fuel = m.fuel; st.hull = 100; st.served = 0; st.time = 0;
  st.flash = 0; st.shake = 0; st.bayOpen = 0; st.result = null;
  st.dropPoints = 0; st.pickupCount = 0; st.pickupPoints = 0;
  st.announcedLanding = false; st.invuln = 0; st.stalled = false;
  st.rinLine = pick(LINES.start);
  resetPlane(0, 0, 52, 34);
  st.mode = mode;
  announce(`${m.name}. ${m.brief}`);
}
function announce(text) { if (statusEl) statusEl.textContent = text; }
function flash(text, col) { st.flashText = text; st.flashCol = col; st.flash = 1.6; }
function burst(x, y, col, n, spd) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = (0.3 + Math.random()) * spd;
    st.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      r: 2 + Math.random() * 4, life: 0.9, maxLife: 0.9, col });
  }
}

// --- drop physics: one simulation used by pods AND the predictor reticle ---
function simulateDrop(p, wind) {
  let { dist, lat, alt } = p;
  let vD = p.speed * 0.94, vL = p.bank * 9, vA = p.vspeed - 1, age = 0;
  const dt = 1 / 60;
  while (alt > 0 && age < 14) {
    age += dt;
    vA -= 21 * dt;
    if (age > 0.45) vA = Math.max(vA, -15);            // parachute opens
    vD *= (1 - 0.30 * dt);                              // drag bleeds forward speed
    vL += (wind - vL) * 0.5 * dt;                       // wind takes the pod
    dist += vD * dt; lat += vL * dt; alt += vA * dt;
  }
  return { dist, lat };
}
function predict() {
  if (st.mode !== 'play' || st.cargo <= 0 || !st.pads.some((q) => !q.served)) { st.pred = null; st.predOnPad = false; return; }
  const land = simulateDrop(st.plane, st.windNow);
  let pad = null, err = 1e9;
  for (const q of st.pads) {
    if (q.served) continue;
    const e = Math.hypot(q.dist - land.dist, q.lat - land.lat);
    if (e < err) { err = e; pad = q; }
  }
  st.pred = { ...land, pad, err };
  st.predOnPad = !!pad && err <= 30;
}
function dropPod() {
  if (st.mode !== 'play' || st.cargo <= 0) return;
  st.cargo--; st.bayOpen = 0.55;
  const p = st.plane;
  st.pods.push({ dist: p.dist, lat: p.lat, alt: p.alt - 2, vD: p.speed * 0.94,
                 vL: p.bank * 9, vA: p.vspeed - 1, age: 0 });
  sfx.drop();
}
function landPod(pod) {
  const scr = project(st, pod.dist, pod.lat, 0);
  let pad = null, err = 1e9;
  for (const q of st.pads) {
    if (q.served) continue;
    const e = Math.hypot(q.dist - pod.dist, q.lat - pod.lat);
    if (e < err) { err = e; pad = q; }
  }
  if (pad && err <= 30) {
    pad.served = true; st.served++; st.combo++;
    const base = err <= 7 ? 500 : err <= 14 ? 350 : err <= 22 ? 200 : 90;
    const pts = base + (st.combo - 1) * 50;
    st.score += pts; st.dropPoints += pts;
    const label = err <= 7 ? 'BULLSEYE' : err <= 14 ? 'ON THE PAD' : 'DELIVERED';
    flash(`${label} +${pts}`, err <= 7 ? '#37f59b' : '#bfffe0');
    st.rinLine = pick(err <= 7 ? LINES.bullseye : LINES.good);
    burst(scr.x, scr.y, '#37f59b', 26, 130); burst(scr.x, scr.y, '#ffd166', 16, 90);
    if (err <= 7) sfx.bullseye(); else sfx.good();
    announce(`${label}, plus ${pts} points. ${st.served} of ${st.pads.length} pads served.`);
  } else {
    st.combo = 0;
    flash('SPLASH — MISSED', '#9fd8ff');
    st.rinLine = pick(LINES.miss);
    burst(scr.x, scr.y, '#bfe6ff', 30, 110);
    sfx.splash();
    announce('Pod splashed wide of the pad.');
  }
}
function finishMission(crashed, landingLabel, landingPoints) {
  const m = st.mission;
  const timeBonus = crashed ? 0 : Math.max(0, Math.round((m.par - st.time) * 6));
  const hullBonus = crashed ? 0 : Math.round(st.hull * 3);
  st.score += landingPoints + timeBonus + hullBonus;
  const grade = crashed ? 'D' : gradeFor(st.score, st.served, st.pads.length);
  const prev = st.best[m.id];
  const newBest = !prev || st.score > prev.score;
  if (newBest && !crashed) {
    st.best[m.id] = { score: st.score, grade };
    try { localStorage.setItem('aurora-rescue-best', JSON.stringify(st.best)); } catch (e) { /* private mode */ }
  }
  st.result = { crashed, served: st.served, dropPoints: st.dropPoints,
    pickups: st.pickupCount, pickupPoints: st.pickupPoints,
    landingLabel, landingPoints, timeBonus, hullBonus,
    total: st.score, grade, newBest,
    line: crashed ? 'We swim home. The pods still counted.'
      : grade === 'S' ? 'Every village lit, and a landing like silk.'
      : grade === 'A' ? 'That is how a medic flies.'
      : grade === 'B' ? 'Delivered, mostly. The sea forgives the rest.'
      : 'We made it. Next time, trust the reticle.' };
  st.mode = 'results';
  engineSound(0, 0, false);
  announce(`Mission ${crashed ? 'failed' : 'complete'}. Score ${st.score}, grade ${grade}.`);
}

// --- input ---
const keys = {};
let drag = null;
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  if (e.repeat) return;
  keys[k] = true;
  initAudio();
  if (k === 'm') { setMuted(!isMuted()); flash(isMuted() ? 'MUTED' : 'SOUND ON', '#fff'); return; }
  if (st.mode === 'menu') {
    if (k === '1' || k === '2' || k === '3') st.menuSel = Number(k) - 1;
    if (k === 'arrowleft' || k === 'a') st.menuSel = (st.menuSel + 2) % 3;
    if (k === 'arrowright' || k === 'd') st.menuSel = (st.menuSel + 1) % 3;
    if (k === 'enter' || k === ' ') { sfx.click(); loadMission(st.menuSel, 'play'); }
  } else if (st.mode === 'play') {
    if (k === ' ') dropPod();
    if (k === 'p' || k === 'escape') st.mode = 'pause';
    if (k === 'r') loadMission(st.missionIdx, 'play');
  } else if (st.mode === 'pause') {
    if (k === 'p' || k === 'enter' || k === ' ') st.mode = 'play';
    if (k === 'r') loadMission(st.missionIdx, 'play');
    if (k === 'escape') { loadMission(st.menuSel, 'menu'); }
  } else if (st.mode === 'results') {
    if (k === 'enter' || k === ' ') loadMission(st.missionIdx, 'play');
    if (k === 'arrowleft' || k === 'a') st.menuSel = (st.missionIdx + 2) % 3;
    if (k === 'arrowright' || k === 'd') st.menuSel = (st.missionIdx + 1) % 3;
    if (k === 'escape') loadMission(st.menuSel, 'menu');
    if ((k === 'arrowleft' || k === 'arrowright' || k === 'a' || k === 'd'))
      loadMission(st.menuSel, 'menu');
  }
});
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
}
canvas.addEventListener('pointerdown', (e) => {
  initAudio();
  const { x, y } = canvasPos(e);
  if (st.mode === 'menu') {
    for (let i = 0; i < 3; i++) {
      const cx = 300 + i * 310;
      if (x >= cx && x <= cx + 286 && y >= 286 && y <= 538) {
        if (st.menuSel === i) loadMission(i, 'play');
        else { st.menuSel = i; loadMission(i, 'menu'); }
        return;
      }
    }
    loadMission(st.menuSel, 'play'); return;
  }
  if (st.mode === 'results') { loadMission(st.missionIdx, 'play'); return; }
  if (st.mode === 'pause') { st.mode = 'play'; return; }
  for (const [key, b] of Object.entries(TOUCH)) {
    if (Math.hypot(x - b.x, y - b.y) <= b.r + 8) {
      if (key === 'drop') dropPod();
      else keys[key === 'boost' ? 'shift' : 'b'] = true;
      drag = { touchKey: key }; return;
    }
  }
  drag = { x, y, bank: st.plane.bank, pitch: st.plane.pitchVis };
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag || drag.touchKey || st.mode !== 'play') return;
  const { x, y } = canvasPos(e);
  drag.bank = Math.max(-1, Math.min(1, (x - drag.x) / 190));
  drag.pitch = Math.max(-1, Math.min(1, (drag.y - y) / 170));
});
addEventListener('pointerup', () => {
  if (drag && drag.touchKey) { keys.shift = false; keys.b = false; }
  drag = null;
});

// --- simulation ---
function update(dt, t) {
  const p = st.plane, m = st.mission;
  if (st.mode === 'menu') { // attract flight behind the menu
    p.dist += 26 * dt; p.lat = Math.sin(t * 0.24) * 22;
    p.alt = 54 + Math.sin(t * 0.4) * 7; p.bank = Math.cos(t * 0.24) * 0.55;
    p.pitchVis = Math.sin(t * 0.4) * 0.22; p.speed = 34; p.throttle = 0.6;
    if (p.dist > m.length - 900) p.dist = 200;
    st.windNow = m.wind;
    return;
  }
  if (st.mode !== 'play') return;
  st.time += dt;
  st.windNow = m.wind + Math.sin(st.time * 0.55) * m.gust
    + (m.storm ? Math.sin(st.time * 1.7) * 2.4 : 0);
  // controls
  let bankIn = (keys.arrowright || keys.d ? 1 : 0) - (keys.arrowleft || keys.a ? 1 : 0);
  let pitchIn = (keys.arrowup ? 1 : 0) - (keys.arrowdown ? 1 : 0);
  if (drag && !drag.touchKey) { bankIn = drag.bank; pitchIn = drag.pitch; }
  if (keys.w) p.throttle = Math.min(1, p.throttle + dt * 0.55);
  if (keys.s) p.throttle = Math.max(0, p.throttle - dt * 0.55);
  const boost = keys.shift && st.fuel > 0;
  const brake = keys.b;
  p.bank += (bankIn - p.bank) * Math.min(1, dt * 4.2);
  p.pitchVis += (pitchIn - p.pitchVis) * Math.min(1, dt * 3.6);
  // energy: throttle pushes, pitch trades speed for altitude, drag + brake bleed
  const thrust = st.fuel > 0 ? p.throttle * 15 + (boost ? 9 : 0) : 0;
  p.speed += (thrust - (p.speed - 16) * 0.24 - p.pitchVis * 7.5 - (brake ? 13 : 0)) * dt;
  p.speed = Math.max(9, Math.min(64, p.speed));
  st.stalled = p.speed < 19;
  const lift = (p.speed - 19) * 0.62;
  p.vspeed = p.pitchVis * 13 + Math.min(6, lift * 0.32) - (st.stalled ? 11 : 0);
  p.alt += p.vspeed * dt;
  p.alt = Math.min(128, p.alt);
  p.lat += (p.bank * p.speed * 0.62 + st.windNow * 0.22) * dt;
  p.lat = Math.max(-78, Math.min(78, p.lat));
  p.dist += p.speed * dt;
  p.heading = 352 + p.bank * 26;
  if (st.fuel > 0) st.fuel = Math.max(0, st.fuel - dt * (0.16 + p.throttle * 0.42 + (boost ? 1.2 : 0)));
  if (st.stalled) {
    st.shake = Math.max(st.shake, 0.35);
    st.stallBeep -= dt;
    if (st.stallBeep <= 0) { sfx.stall(); st.stallBeep = 0.85; st.rinLine = pick(LINES.stall); }
  }
  engineSound(p.throttle, p.speed, true);
  // pods
  for (const pod of st.pods) {
    pod.age += dt;
    pod.vA -= 21 * dt;
    if (pod.age > 0.45) pod.vA = Math.max(pod.vA, -15);
    pod.vD *= (1 - 0.30 * dt);
    pod.vL += (st.windNow - pod.vL) * 0.5 * dt;
    pod.dist += pod.vD * dt; pod.lat += pod.vL * dt; pod.alt += pod.vA * dt;
    if (pod.alt <= 0) { pod.done = true; landPod(pod); }
  }
  st.pods = st.pods.filter((q) => !q.done);
  // pickups
  for (const pk of st.pickups) {
    if (pk.taken) continue;
    if (Math.abs(pk.dist - p.dist) < 26 && Math.abs(pk.lat - p.lat) < 13
        && Math.abs(pk.alt - p.alt) < 15) {
      pk.taken = true; st.pickupCount++; st.pickupPoints += 150; st.score += 150;
      if (pk.kind === 'fuel') { st.fuel = Math.min(100, st.fuel + 34); flash('FUEL +34 · +150', '#ffb02e'); }
      else { st.hull = Math.min(100, st.hull + 30); flash('HULL REPAIRED · +150', '#ff9ec4'); }
      st.rinLine = pick(LINES.pickup); sfx.pickup();
      const scr = project(st, pk.dist, pk.lat, pk.alt);
      burst(scr.x, scr.y, pk.kind === 'fuel' ? '#ffb02e' : '#ff9ec4', 20, 100);
    }
  }
  // hazards
  st.invuln = Math.max(0, st.invuln - dt);
  for (const hz of st.hazards) {
    if (hz.hitDone || st.invuln > 0) continue;
    const near = Math.abs(hz.dist - p.dist) < 20 && Math.abs(hz.lat - p.lat) < 15;
    const inBand = hz.kind === 'rock' ? p.alt < hz.height : (p.alt < hz.height && p.alt > 12);
    if (near && inBand) {
      hz.hitDone = true; st.invuln = 1.6; st.shake = 1;
      st.hull -= hz.kind === 'storm' ? 14 : 20;
      st.combo = 0;
      flash(hz.kind === 'storm' ? '⚡ STORM CELL — HULL -14' : 'ROCK STRIKE — HULL -20', '#ff7a5c');
      st.rinLine = pick(LINES.hit); sfx.hit();
      burst(W / 2, H * 0.66, '#ffb59d', 30, 160);
      if (st.hull <= 0) { finishMission(true, 'hull lost', 0); return; }
    }
  }
  if (m.storm && t > st.thunderAt) { st.thunderAt = t + 4 + Math.random() * 6; sfx.thunder(); }
  // landing / sea / route end
  const stripStart = m.length - LANDING.lead;
  if (!st.announcedLanding && p.dist > stripStart - 900) {
    st.announcedLanding = true; st.rinLine = pick(LINES.landing);
  }
  if (p.alt <= 1.5) {
    const onStrip = p.dist >= stripStart && p.dist <= m.length + 60;
    if (onStrip && Math.abs(p.lat) <= LANDING.width + 8) {
      const gentle = p.vspeed > -6.5, slow = p.speed < 38, centred = Math.abs(p.lat) <= 9;
      const pts = gentle && slow && centred ? 800 : gentle && slow ? 550 : gentle ? 320 : 140;
      const label = pts >= 800 ? 'SILK LANDING' : pts >= 550 ? 'SMOOTH LANDING'
        : pts >= 320 ? 'FIRM SPLASHDOWN' : 'ROUGH ARRIVAL';
      flash(label, '#9dffd2'); sfx.land();
      burst(W / 2, H * 0.8, '#bfe6ff', 44, 170);
      finishMission(false, label.toLowerCase(), pts);
    } else if (p.dist > stripStart - 1400 && p.vspeed > -7 && p.speed < 42) {
      flash('SEA LANDING SHORT OF STRIP', '#ffd9a0'); sfx.land();
      finishMission(false, 'sea landing short of the strip', 120);
    } else {
      st.hull -= 46; st.shake = 1.2; sfx.hit();
      if (st.hull <= 0 || p.vspeed <= -13) finishMission(true, 'ditched hard', 0);
      else { p.alt = 7; p.vspeed = 3; p.speed = Math.max(24, p.speed);
        flash('BOUNCED OFF THE SEA — CLIMB!', '#ff7a5c'); st.rinLine = 'That was swimming, not flying. Climb!'; }
    }
    return;
  }
  if (p.dist > m.length + 220) {
    finishMission(false, 'flew past the strip (no landing)', 0);
    return;
  }
  predict();
}

// --- screenshot staging: real game state, arranged for the camera ---
function stageShot(name) {
  const idx = { dawn: 0, storm: 1, night: 2, cover: 2, menu: 2 }[name] ?? 2;
  loadMission(idx, name === 'menu' ? 'menu' : 'play');
  st.menuSel = idx;
  if (name === 'menu') return;
  const m = st.mission, p = st.plane;
  if (name === 'cover') {
    p.dist = 2620; p.lat = -6; p.alt = 58; p.speed = 41; p.throttle = 0.78;
    p.bank = -0.34; p.pitchVis = 0.18;
    st.served = 3; st.pads[0].served = st.pads[1].served = st.pads[2].served = true;
    st.score = 1850; st.combo = 3; st.cargo = 6; st.fuel = 74; st.hull = 92;
    st.rinLine = 'Aurora overhead, pads below. Dropping now!';
    dropPod(); st.pods[0].age = 1.15; st.pods[0].alt = 34; st.pods[0].dist = p.dist + 150;
    st.pods[0].lat = -16;
    flash('BULLSEYE +550', '#37f59b');
  } else if (name === 'dawn') {
    p.dist = 1180; p.lat = 4; p.alt = 50; p.speed = 37; p.throttle = 0.66;
    p.bank = 0.22; p.pitchVis = 0.1;
    st.served = 1; st.pads[0].served = true; st.score = 500; st.combo = 1; st.cargo = 6;
    st.rinLine = 'Reticle is green — that pod is going home.';
    dropPod(); st.pods[0].age = 0.9; st.pods[0].alt = 30; st.pods[0].dist = p.dist + 120;
    st.pods[0].lat = 10;
  } else if (name === 'storm') {
    p.dist = 1880; p.lat = 10; p.alt = 62; p.speed = 44; p.throttle = 0.85;
    p.bank = 0.48; p.pitchVis = -0.08;
    st.served = 2; st.pads[0].served = st.pads[1].served = true;
    st.score = 950; st.combo = 2; st.cargo = 7; st.fuel = 63; st.hull = 78;
    st.rinLine = 'Gusts shove pods left — aim upwind!';
    dropPod(); st.pods[0].age = 1.0; st.pods[0].alt = 38; st.pods[0].dist = p.dist + 140;
    st.pods[0].lat = 22;
  } else if (name === 'night') {
    // final approach to the lit strip, aurora overhead
    p.dist = m.length - 750; p.lat = 3; p.alt = 30; p.speed = 31; p.throttle = 0.42;
    p.bank = 0.1; p.pitchVis = -0.22;
    st.served = 8; st.pads.forEach((q) => { q.served = true; });
    st.score = 3650; st.combo = 5; st.cargo = 2; st.fuel = 41; st.hull = 88;
    st.rinLine = 'Strip lights ahead. Slow, level, centred.';
    st.announcedLanding = true;
  }
  st.windNow = m.wind;
  predict();
  st.time = 62;
}

// --- render ---
function draw(t) {
  const m = st.mission;
  drawSky(c, st, t);
  drawSea(c, st, t);
  // far-to-near so nearer objects paint over farther ones
  const items = [];
  for (const q of st.pads) items.push({ d: q.dist, fn: () => drawPad(c, st, q, t) });
  for (const q of st.pickups) items.push({ d: q.dist, fn: () => drawPickup(c, st, q, t) });
  for (const q of st.hazards) items.push({ d: q.dist, fn: () => drawHazard(c, st, q, t) });
  for (const q of st.pods) items.push({ d: q.dist, fn: () => drawPod(c, st, q, t) });
  items.sort((a, b) => b.d - a.d).forEach((i) => i.fn());
  drawLandingStrip(c, st, t);
  if (st.mode === 'play') drawReticle(c, st, st.pred, t);
  drawPlane(c, st, t);
  drawRain(c, st, t);
  drawParticles(c, st);
  if (m.storm && Math.sin(t * 9.3) > 0.985 && st.mode === 'play') {
    c.fillStyle = 'rgba(230,240,255,0.20)'; c.fillRect(0, 0, W, H);
  }
  if (st.mode === 'menu') drawMenu(c, st, t);
  else if (st.mode === 'results') drawResults(c, st, t);
  else {
    drawHUD(c, st, t);
    if (st.mode === 'pause') drawPause(c, st);
  }
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = now / 1000;
  if (!shot) update(dt, t);
  else { st.flash = Math.max(0, st.flash - dt * 0.25); }
  for (const pt of st.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 190 * dt; pt.life -= dt;
  }
  st.particles = st.particles.filter((q) => q.life > 0);
  st.shake = Math.max(0, st.shake - dt * 1.8);
  st.bayOpen = Math.max(0, st.bayOpen - dt);
  if (st.mode === 'play' && !shot) st.flash = Math.max(0, st.flash - dt);
  draw(t);
  requestAnimationFrame(frame);
}
if (shot) stageShot(shot);
else loadMission(2, 'menu');
window.__aurora = st; // headless-test handle
requestAnimationFrame(frame);
