// HUD, menu and results screens. Instruments are big and glanceable: speed and
// altitude tapes, compass strip, artificial horizon, cargo pips, route bar
// with pad markers, wind readout, and Rin reacting in the corner.
import { W, H, rr, project } from './render.js';
import { drawPortrait } from './plane.js';
import { MISSIONS } from './missions.js';

const INK = '#eaf6ff', DIM = 'rgba(190,220,245,0.75)', PANEL = 'rgba(6,22,40,0.62)';
function panel(c, x, y, w, h) {
  c.fillStyle = PANEL; rr(c, x, y, w, h, 14); c.fill();
  c.strokeStyle = 'rgba(140,210,255,0.4)'; c.lineWidth = 1.6; c.stroke();
}
function bar(c, x, y, w, h, frac, col, label, val) {
  c.fillStyle = 'rgba(255,255,255,0.14)'; rr(c, x, y, w, h, h / 2); c.fill();
  c.fillStyle = col; rr(c, x, y, Math.max(h, w * Math.max(0, Math.min(1, frac))), h, h / 2); c.fill();
  c.fillStyle = INK; c.font = '800 13px system-ui'; c.textAlign = 'left';
  c.fillText(label, x, y - 5);
  c.textAlign = 'right'; c.fillText(val, x + w, y - 5);
}
export function drawHUD(c, st, t) {
  const p = st.plane, m = st.mission;
  // compass strip
  panel(c, W / 2 - 230, 14, 460, 46);
  const heading = ((p.heading % 360) + 360) % 360;
  c.save(); rr(c, W / 2 - 222, 18, 444, 38, 10); c.clip();
  c.fillStyle = INK; c.font = '800 17px system-ui'; c.textAlign = 'center';
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let d = -70; d <= 70; d += 5) {
    const hd = Math.round((heading + d) / 5) * 5;
    const x = W / 2 + (hd - heading) * 3.1;
    const norm = ((hd % 360) + 360) % 360;
    if (names[norm]) c.fillText(names[norm], x, 42);
    else if (norm % 30 === 0) { c.font = '700 13px system-ui'; c.fillStyle = DIM;
      c.fillText(String(norm / 10), x, 42); c.font = '800 17px system-ui'; c.fillStyle = INK; }
    else { c.fillRect(x - 1, 44, 2, 8); }
  }
  // next pad bearing tick
  const pad = st.pads.find((q) => !q.served);
  if (pad) {
    const rel = Math.max(-66, Math.min(66, (pad.lat - p.lat) * 1.15));
    c.fillStyle = '#ff7a5c';
    c.beginPath(); c.moveTo(W / 2 + rel * 3.1, 20); c.lineTo(W / 2 + rel * 3.1 - 7, 9 + 5);
    c.lineTo(W / 2 + rel * 3.1 + 7, 14); c.closePath(); c.fill();
  }
  c.restore();
  c.fillStyle = '#ffd23e';
  c.beginPath(); c.moveTo(W / 2, 64); c.lineTo(W / 2 - 8, 52); c.lineTo(W / 2 + 8, 52);
  c.closePath(); c.fill();

  // left: airspeed + altitude tapes
  tape(c, 22, 120, 'SPEED', Math.round(p.speed * 3.6), 'km/h', p.speed * 3.6, 18, '#37c8f5');
  tape(c, 22, 300, 'ALT', Math.round(p.alt), 'm', p.alt, 10, '#37f59b');
  // vertical speed arrow
  c.fillStyle = p.vspeed > 1 ? '#37f59b' : (p.vspeed < -4 ? '#ff7a5c' : DIM);
  c.font = '900 20px system-ui'; c.textAlign = 'left';
  c.fillText(p.vspeed > 1 ? '▲' : (p.vspeed < -1 ? '▼' : '●'), 34, 492);
  c.font = '700 14px system-ui'; c.fillStyle = DIM;
  c.fillText(`${p.vspeed >= 0 ? '+' : ''}${p.vspeed.toFixed(1)} m/s`, 60, 492);

  // right: throttle / fuel / hull + wind
  panel(c, W - 252, 104, 230, 196);
  bar(c, W - 232, 146, 190, 14, p.throttle, '#ffd23e', 'THROTTLE', `${Math.round(p.throttle * 100)}%`);
  bar(c, W - 232, 196, 190, 14, st.fuel / 100, st.fuel < 22 ? '#ff5a4e' : '#ffb02e',
    'FUEL', `${Math.max(0, Math.round(st.fuel))}%`);
  bar(c, W - 232, 246, 190, 14, st.hull / 100, st.hull < 32 ? '#ff5a4e' : '#37f59b',
    'HULL', `${Math.max(0, Math.round(st.hull))}%`);
  c.fillStyle = INK; c.font = '800 15px system-ui'; c.textAlign = 'left';
  const wind = st.windNow;
  c.fillText(`WIND ${wind >= 0 ? '→' : '←'} ${Math.abs(wind).toFixed(1)} m/s`, W - 232, 288);

  // top-left: score, combo, cargo pips, pads served
  panel(c, 22, 14, 300, 92);
  c.fillStyle = DIM; c.font = '800 13px system-ui'; c.textAlign = 'left';
  c.fillText('SCORE', 40, 38);
  c.fillStyle = INK; c.font = '900 34px system-ui';
  c.fillText(st.score.toLocaleString('en-US'), 40, 72);
  if (st.combo > 1) { c.fillStyle = '#ffd23e'; c.font = '900 19px system-ui';
    c.fillText(`COMBO ×${st.combo}`, 196, 70); }
  c.font = '800 14px system-ui'; c.fillStyle = INK;
  c.fillText(`PADS ${st.served}/${st.pads.length}`, 196, 40);
  for (let i = 0; i < st.cargoMax; i++) {
    const x = 40 + i * 23, y = 86;
    c.fillStyle = i < st.cargo ? '#f4f7fa' : 'rgba(255,255,255,0.16)';
    rr(c, x, y, 21, 15, 3); c.fill();
    if (i < st.cargo) { c.fillStyle = '#e2493b';
      c.fillRect(x + 8.4, y + 2.5, 4.2, 10); c.fillRect(x + 5.5, y + 5.4, 10, 4.2); }
  }
  c.fillStyle = DIM; c.font = '700 11.5px system-ui'; c.textAlign = 'right';
  c.fillText('SPACE = drop', 308, 98); c.textAlign = 'left';

  // objective banner + distance
  const target = pad || null;
  c.textAlign = 'center';
  if (target) {
    const d = Math.max(0, Math.round(target.dist - p.dist));
    c.fillStyle = PANEL; rr(c, W / 2 - 210, 74, 420, 40, 20); c.fill();
    c.fillStyle = '#ffb59d'; c.font = '900 19px system-ui';
    c.fillText(`✚ SUPPLY PAD ${d} m ${target.lat > p.lat + 6 ? '→' : (target.lat < p.lat - 6 ? '←' : '· centred')}`,
      W / 2, 101);
  } else if (p.dist < m.length - 650) {
    c.fillStyle = PANEL; rr(c, W / 2 - 230, 74, 460, 40, 20); c.fill();
    c.fillStyle = '#9dffd2'; c.font = '900 19px system-ui';
    c.fillText(`ALL PADS SERVED — LAND AHEAD ${Math.max(0, Math.round(m.length - 650 - p.dist))} m`, W / 2, 101);
  } else {
    c.fillStyle = PANEL; rr(c, W / 2 - 250, 74, 500, 40, 20); c.fill();
    c.fillStyle = '#9dffd2'; c.font = '900 19px system-ui';
    c.fillText('LANDING STRIP — SLOW, LEVEL, CENTRED', W / 2, 101);
  }

  // route progress bar with pad + hazard markers
  const rx = 300, rw = W - 600, ry = H - 34;
  panel(c, rx - 16, ry - 26, rw + 32, 52);
  c.fillStyle = 'rgba(255,255,255,0.16)'; rr(c, rx, ry, rw, 9, 5); c.fill();
  c.fillStyle = '#37c8f5'; rr(c, rx, ry, rw * Math.min(1, p.dist / m.length), 9, 5); c.fill();
  for (const q of st.pads) {
    const x = rx + rw * (q.dist / m.length);
    c.fillStyle = q.served ? '#37f59b' : '#ff7a5c';
    c.beginPath(); c.arc(x, ry + 4.5, 6.5, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.fillRect(x - 1.4, ry + 1, 2.8, 7); c.fillRect(x - 3.5, ry + 3.1, 7, 2.8);
  }
  for (const hz of st.hazards) {
    const x = rx + rw * (hz.dist / m.length);
    c.fillStyle = '#ffd23e'; c.font = '900 13px system-ui'; c.textAlign = 'center';
    c.fillText('▲', x, ry - 6);
  }
  const lx = rx + rw * ((m.length - 325) / m.length);
  c.fillStyle = '#9dffd2'; c.font = '900 14px system-ui'; c.textAlign = 'center';
  c.fillText('🛬', lx, ry - 6);
  // plane marker
  const px = rx + rw * Math.min(1, p.dist / m.length);
  c.fillStyle = '#ffffff'; c.font = '900 19px system-ui';
  c.fillText('✈', px, ry + 5);
  c.fillStyle = DIM; c.font = '700 12px system-ui'; c.textAlign = 'left';
  c.fillText(m.short, rx, ry - 12);
  c.textAlign = 'right';
  c.fillText(`${st.time.toFixed(0)}s / par ${m.par}s`, rx + rw, ry - 12);

  // artificial horizon mini
  const hx = W - 140, hy = 392;
  panel(c, hx - 58, hy - 58, 116, 116);
  c.save(); c.beginPath(); c.arc(hx, hy, 50, 0, 7); c.clip();
  c.translate(hx, hy); c.rotate(-p.bank * 0.7);
  c.fillStyle = '#2e7fc2'; c.fillRect(-70, -70 + p.pitchVis * 26, 140, 70);
  c.fillStyle = '#0d5e74'; c.fillRect(-70, p.pitchVis * 26, 140, 70);
  c.fillStyle = '#fff'; c.fillRect(-70, p.pitchVis * 26 - 1.5, 140, 3);
  c.restore();
  c.strokeStyle = '#ffd23e'; c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(hx - 34, hy); c.lineTo(hx - 12, hy); c.lineTo(hx, hy + 8);
  c.lineTo(hx + 12, hy); c.lineTo(hx + 34, hy); c.stroke(); c.lineCap = 'butt';
  c.fillStyle = DIM; c.font = '700 11px system-ui'; c.textAlign = 'center';
  c.fillText('HORIZON', hx, hy + 72);

  // Rin reacting, bottom-left, with a speech line
  const mood = st.hull < 34 || st.stalled ? 'worried' : (st.combo >= 3 || st.flash > 0 ? 'happy' : 'calm');
  panel(c, 18, H - 158, 252, 140);
  drawPortrait(c, 76, H - 96, 0.92, mood);
  c.fillStyle = INK; c.font = '900 15px system-ui'; c.textAlign = 'left';
  c.fillText('RIN · MEDIC', 132, H - 122);
  c.fillStyle = DIM; c.font = '600 14.5px system-ui';
  wrapText(c, st.rinLine, 132, H - 98, 128, 19);

  // warnings
  if (st.stalled) banner(c, '⚠ STALL — nose down, add throttle!', '#ff5a4e', t);
  else if (st.fuel <= 0) banner(c, '⚠ FUEL EMPTY — glide to the strip!', '#ff5a4e', t);
  else if (p.alt < 14 && p.dist < m.length - 700 && st.mode === 'play')
    banner(c, '⚠ TOO LOW — climb!', '#ffb02e', t);
  // centre flash message (BULLSEYE +500 etc.)
  if (st.flash > 0) {
    c.globalAlpha = Math.min(1, st.flash * 2);
    c.fillStyle = st.flashCol; c.font = '900 46px system-ui'; c.textAlign = 'center';
    c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 10;
    c.fillText(st.flashText, W / 2, H * 0.34);
    c.shadowBlur = 0; c.globalAlpha = 1;
  }
  // touch controls hint buttons (also clickable with mouse)
  drawTouch(c, st);
}
function tape(c, x, y, label, val, unit, raw, step, col) {
  panel(c, x, y, 118, 158);
  c.fillStyle = DIM; c.font = '800 12px system-ui'; c.textAlign = 'left';
  c.fillText(label, x + 12, y + 22);
  c.save(); rr(c, x + 6, y + 30, 106, 92, 8); c.clip();
  c.font = '700 14px system-ui'; c.textAlign = 'right';
  const base = Math.round(raw / step) * step;
  for (let d = -3; d <= 3; d++) {
    const v = base + d * step, yy = y + 76 - (v - raw) * (34 / step);
    c.fillStyle = d === 0 ? INK : DIM;
    c.fillText(String(Math.max(0, v)), x + 78, yy + 5);
    c.fillRect(x + 84, yy - 1, d === 0 ? 20 : 12, 2);
  }
  c.restore();
  c.fillStyle = col; rr(c, x + 8, y + 60, 102, 32, 8); c.fill();
  c.fillStyle = '#06222e'; c.font = '900 24px system-ui'; c.textAlign = 'center';
  c.fillText(String(val), x + 52, y + 84);
  c.font = '800 12px system-ui'; c.fillText(unit, x + 94, y + 84);
}
function banner(c, text, col, t) {
  if ((t * 2.4) % 1 > 0.72) return;
  c.fillStyle = 'rgba(40,8,6,0.72)'; rr(c, W / 2 - 300, 128, 600, 44, 22); c.fill();
  c.strokeStyle = col; c.lineWidth = 2; c.stroke();
  c.fillStyle = col; c.font = '900 22px system-ui'; c.textAlign = 'center';
  c.fillText(text, W / 2, 157);
}
export function wrapText(c, text, x, y, maxW, lh) {
  const words = text.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (c.measureText(line + w).width > maxW && line) { c.fillText(line, x, yy); line = ''; yy += lh; }
    line += w + ' ';
  }
  if (line) c.fillText(line, x, yy);
  return yy;
}
export const TOUCH = {
  drop: { x: W - 176, y: H - 168, r: 62, label: 'DROP', sub: 'SPACE' },
  boost: { x: W - 316, y: H - 128, r: 44, label: 'BOOST', sub: 'SHIFT' },
  brake: { x: W - 316, y: H - 228, r: 44, label: 'BRAKE', sub: 'B' },
};
function drawTouch(c, st) {
  for (const [key, b] of Object.entries(TOUCH)) {
    const active = key === 'drop' ? st.predOnPad : false;
    c.fillStyle = active ? 'rgba(55,245,155,0.85)' : 'rgba(6,22,40,0.55)';
    c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill();
    c.strokeStyle = active ? '#d8ffe9' : 'rgba(140,210,255,0.55)'; c.lineWidth = 2.4; c.stroke();
    c.fillStyle = active ? '#06351f' : INK; c.textAlign = 'center';
    c.font = `900 ${b.r > 50 ? 24 : 17}px system-ui`;
    c.fillText(b.label, b.x, b.y + 2);
    c.font = '700 12px system-ui'; c.fillStyle = active ? '#0a5c36' : DIM;
    c.fillText(b.sub, b.x, b.y + 22);
  }
  c.fillStyle = DIM; c.font = '600 13px system-ui'; c.textAlign = 'right';
  c.fillText('drag steer · P pause · M mute', W - 22, H - 14);
}

export function drawMenu(c, st, t) {
  // title block
  c.textAlign = 'center';
  c.fillStyle = 'rgba(4,16,34,0.45)'; rr(c, W / 2 - 470, 42, 940, 196, 26); c.fill();
  c.strokeStyle = 'rgba(120,255,200,0.45)'; c.lineWidth = 2; c.stroke();
  const g = c.createLinearGradient(0, 60, 0, 150);
  g.addColorStop(0, '#bfffe0'); g.addColorStop(0.55, '#5ee8c8'); g.addColorStop(1, '#37c8f5');
  c.fillStyle = g; c.font = '900 84px system-ui';
  c.shadowColor = 'rgba(40,220,180,0.6)'; c.shadowBlur = 26;
  c.fillText('AURORA RESCUE', W / 2, 140);
  c.shadowBlur = 0;
  c.fillStyle = '#ffd9a0'; c.font = '900 30px system-ui';
  c.fillText('— KITEWING MEDIC —', W / 2, 186);
  c.fillStyle = INK; c.font = '600 19px system-ui';
  c.fillText('Fly Rin’s medic seaplane. Drop supply pods on the glowing pads. Land on the water.', W / 2, 220);
  drawPortrait(c, 150, 352, 1.55, 'happy');
  c.fillStyle = INK; c.font = '900 20px system-ui'; c.textAlign = 'center';
  c.fillText('RIN', 150, 500);
  c.fillStyle = DIM; c.font = '600 15px system-ui';
  c.fillText('pilot · medic ·', 150, 522); c.fillText('terrible at waiting', 150, 542);
  // mission cards
  MISSIONS.forEach((m, i) => {
    const x = 300 + i * 310, y = 286, w = 286, h = 252;
    const sel = st.menuSel === i;
    c.fillStyle = sel ? 'rgba(10,44,66,0.92)' : 'rgba(6,22,40,0.78)';
    rr(c, x, y, w, h, 20); c.fill();
    c.strokeStyle = sel ? '#37f59b' : 'rgba(140,210,255,0.4)';
    c.lineWidth = sel ? 3.4 : 1.8; c.stroke();
    // mini sky strip per mission
    const sg = c.createLinearGradient(0, y + 14, 0, y + 96);
    sg.addColorStop(0, m.sky[0]); sg.addColorStop(1, m.sky[2]);
    c.fillStyle = sg; rr(c, x + 14, y + 14, w - 28, 82, 12); c.fill();
    c.fillStyle = m.sun; c.beginPath();
    c.arc(x + 14 + (w - 28) * m.sunPos[0], y + 14 + 82 * m.sunPos[1] * 1.6, 15, 0, 7); c.fill();
    if (m.aurora) { c.strokeStyle = 'rgba(90,255,190,0.85)'; c.lineWidth = 7;
      c.beginPath(); c.moveTo(x + 22, y + 44);
      c.quadraticCurveTo(x + w / 2, y + 12, x + w - 22, y + 50); c.stroke(); }
    if (m.storm) { c.fillStyle = '#22303f';
      c.beginPath(); c.ellipse(x + w / 2, y + 40, 86, 26, 0, 0, 7); c.fill();
      c.strokeStyle = '#ffe98a'; c.lineWidth = 3.4;
      c.beginPath(); c.moveTo(x + w / 2, y + 58); c.lineTo(x + w / 2 - 12, y + 80);
      c.lineTo(x + w / 2 + 4, y + 80); c.lineTo(x + w / 2 - 8, y + 96); c.stroke(); }
    c.fillStyle = m.sea[0]; rr(c, x + 14, y + 76, w - 28, 20, 8); c.fill();
    c.fillStyle = INK; c.font = '900 21px system-ui'; c.textAlign = 'left';
    c.fillText(m.name, x + 18, y + 128);
    c.fillStyle = DIM; c.font = '600 15.5px system-ui';
    wrapText(c, m.brief, x + 18, y + 154, w - 36, 21);
    c.fillStyle = '#ffd9a0'; c.font = '800 15px system-ui';
    c.fillText(`${m.pads.length} pads · ${m.cargo} pods · wind ${m.wind >= 0 ? '→' : '←'}${Math.abs(m.wind)}`, x + 18, y + h - 40);
    const best = st.best[m.id];
    c.fillStyle = best ? '#37f59b' : DIM; c.font = '800 15px system-ui';
    c.fillText(best ? `BEST ${best.score.toLocaleString('en-US')} · grade ${best.grade}` : 'not flown yet — press 1/2/3 or click', x + 18, y + h - 16);
    if (sel) { c.fillStyle = '#37f59b'; c.font = '900 17px system-ui'; c.textAlign = 'center';
      c.fillText('▶ ENTER TO FLY', x + w / 2, y + h + 30); }
  });
  c.fillStyle = 'rgba(4,16,34,0.6)'; rr(c, W / 2 - 560, H - 118, 1120, 92, 18); c.fill();
  c.fillStyle = INK; c.font = '700 18px system-ui'; c.textAlign = 'center';
  c.fillText('←→ / A D bank    ↑↓ pitch    W / S throttle    SPACE drop pod    SHIFT boost    B brake    P pause    M mute    drag mouse/touch to steer', W / 2, H - 78);
  c.fillStyle = DIM; c.font = '600 16.5px system-ui';
  c.fillText('The dotted line + reticle predict where your pod will splash. Green reticle = on the pad. Slow flight stalls; gusts push pods sideways.', W / 2, H - 46);
}
export function drawResults(c, st, t) {
  const r = st.result;
  c.fillStyle = 'rgba(4,14,30,0.58)'; c.fillRect(0, 0, W, H);
  panel(c, W / 2 - 380, 66, 760, 576);
  drawPortrait(c, W / 2 - 268, 228, 1.02, r.grade === 'S' || r.grade === 'A' ? 'happy' : (r.crashed ? 'worried' : 'calm'));
  c.textAlign = 'left'; c.fillStyle = DIM; c.font = '800 15px system-ui';
  c.fillText(st.mission.short, W / 2 - 150, 122);
  c.fillStyle = INK; c.font = '900 44px system-ui';
  c.fillText(r.crashed ? 'DOWN IN THE SEA' : 'MISSION COMPLETE', W / 2 - 150, 168);
  c.fillStyle = '#ffd166'; c.font = 'italic 600 19px system-ui';
  wrapText(c, `“${r.line}” — Rin`, W / 2 - 150, 202, 470, 25);
  const rows = [
    ['Supply pads served', `${r.served} / ${st.pads.length}`],
    ['Drop points', r.dropPoints.toLocaleString('en-US')],
    ['Pickups collected', `${r.pickups}  (+${r.pickupPoints})`],
    ['Landing', `${r.landingLabel}  (+${r.landingPoints})`],
    ['Time bonus', `+${r.timeBonus}`],
    ['Hull bonus', `+${r.hullBonus}`],
  ];
  let y = 322;
  c.font = '700 20px system-ui';
  for (const [k, v] of rows) {
    c.fillStyle = DIM; c.textAlign = 'left'; c.fillText(k, W / 2 - 330, y);
    c.fillStyle = INK; c.textAlign = 'right'; c.fillText(v, W / 2 + 130, y);
    y += 33;
  }
  c.strokeStyle = 'rgba(140,210,255,0.4)'; c.beginPath();
  c.moveTo(W / 2 - 330, y - 22); c.lineTo(W / 2 + 330, y - 22); c.stroke();
  c.fillStyle = DIM; c.font = '800 16px system-ui'; c.textAlign = 'left';
  c.fillText('TOTAL', W / 2 - 330, y + 16);
  c.fillStyle = INK; c.font = '900 46px system-ui';
  c.fillText(r.total.toLocaleString('en-US'), W / 2 - 330, y + 64);
  if (r.newBest) { c.fillStyle = '#37f59b'; c.font = '900 19px system-ui';
    c.fillText('★ NEW BEST ★', W / 2 - 60, y + 60); }
  // grade stamp
  c.save(); c.translate(W / 2 + 248, 408); c.rotate(-0.14);
  c.strokeStyle = r.grade === 'S' ? '#ffd23e' : '#37f59b'; c.lineWidth = 5;
  c.beginPath(); c.arc(0, 0, 74, 0, 7); c.stroke();
  c.fillStyle = r.grade === 'S' ? '#ffd23e' : '#37f59b';
  c.font = '900 92px system-ui'; c.textAlign = 'center';
  c.fillText(r.grade, 0, 34);
  c.font = '800 15px system-ui'; c.fillText('GRADE', 0, 58);
  c.restore();
  c.fillStyle = INK; c.font = '800 19px system-ui'; c.textAlign = 'center';
  c.fillText('ENTER / click — fly again      ←→ choose mission      ESC — menu', W / 2, 622);
}
export function drawPause(c, st) {
  c.fillStyle = 'rgba(4,14,30,0.55)'; c.fillRect(0, 0, W, H);
  panel(c, W / 2 - 300, H / 2 - 150, 600, 300);
  c.fillStyle = INK; c.font = '900 52px system-ui'; c.textAlign = 'center';
  c.fillText('PAUSED', W / 2, H / 2 - 62);
  c.font = '600 19px system-ui'; c.fillStyle = DIM;
  c.fillText('P / ENTER — resume · R — restart mission · ESC — menu · M — mute', W / 2, H / 2 - 12);
  c.fillText('←→ bank · ↑↓ pitch · W/S throttle · SPACE drop · SHIFT boost · B brake', W / 2, H / 2 + 28);
  c.fillText('Green reticle = pod lands on the pad. Watch wind, fuel and stall.', W / 2, H / 2 + 64);
  drawPortrait(c, W / 2, H / 2 + 118, 0.72, 'calm');
}
