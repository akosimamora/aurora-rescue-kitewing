// All drawing for Aurora Rescue. Pseudo-3D chase view: the world is projected
// from (distance ahead, lateral offset, altitude) so pads, rocks, storm cells
// and the landing strip all share one honest projection with the drop reticle.
export const W = 1280, H = 720;
export function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export function project(st, dist, lat, alt) {
  const dz = dist - st.plane.dist;
  const f = 190, scale = f / (f + Math.max(-60, dz));
  const horizon = H * 0.40 - st.plane.pitchVis * 46 + (st.plane.alt - 46) * 0.55;
  const camAlt = 14 + st.plane.alt * 0.62;
  return {
    x: W / 2 + (lat - st.plane.lat) * scale * 10.5 - st.plane.bank * scale * 26,
    y: horizon + (camAlt - alt) * scale * 5.4,
    scale, dz, horizon,
  };
}
function rr(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r); c.closePath();
}
export { rr };

export function drawSky(c, st, t) {
  const m = st.mission;
  const g = c.createLinearGradient(0, 0, 0, H * 0.62);
  g.addColorStop(0, m.sky[0]); g.addColorStop(0.55, m.sky[1]); g.addColorStop(1, m.sky[2]);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // stars (night + a few at dawn)
  const rnd = seeded(77);
  c.fillStyle = '#ffffff';
  for (let i = 0; i < 150; i++) {
    const x = rnd() * W, y = rnd() * H * 0.42, r = rnd() * 1.7 + 0.4;
    c.globalAlpha = (0.15 + 0.85 * m.night) * (0.45 + 0.55 * Math.abs(Math.sin(t * 0.7 + i)));
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
  // sun / moon with halo
  const sx = W * m.sunPos[0], sy = H * m.sunPos[1];
  const halo = c.createRadialGradient(sx, sy, 4, sx, sy, 190);
  halo.addColorStop(0, m.night ? 'rgba(220,235,255,0.55)' : 'rgba(255,240,190,0.85)');
  halo.addColorStop(1, 'rgba(255,240,190,0)');
  c.fillStyle = halo; c.fillRect(sx - 200, sy - 200, 400, 400);
  c.fillStyle = m.sun; c.beginPath(); c.arc(sx, sy, m.night ? 30 : 42, 0, 7); c.fill();
  if (m.night) { c.fillStyle = 'rgba(160,180,210,0.5)';
    for (const [dx, dy, r] of [[-9,-6,7],[11,8,5],[4,-14,4]]) {
      c.beginPath(); c.arc(sx + dx, sy + dy, r, 0, 7); c.fill(); } }
  if (m.aurora) drawAurora(c, t);
  drawMountains(c, st);
  drawClouds(c, st, t);
}
function drawAurora(c, t) {
  for (let band = 0; band < 3; band++) {
    c.beginPath();
    for (let x = -40; x <= W + 40; x += 32) {
      const y = 58 + band * 44 + Math.sin(x * 0.004 + t * 0.35 + band * 1.7) * 34
        + Math.sin(x * 0.011 - t * 0.2) * 12;
      x === -40 ? c.moveTo(x, y) : c.lineTo(x, y);
    }
    for (let x = W + 40; x >= -40; x -= 32) {
      const y = 150 + band * 44 + Math.sin(x * 0.004 + t * 0.35 + band * 1.7) * 34;
      c.lineTo(x, y);
    }
    c.closePath();
    const g = c.createLinearGradient(0, 30 + band * 44, 0, 210 + band * 44);
    const cols =  [['rgba(80,255,190,0.46)','rgba(80,255,190,0)'],
                  ['rgba(90,200,255,0.26)','rgba(90,200,255,0)'],
                  ['rgba(190,120,255,0.20)','rgba(190,120,255,0)']][band];
    g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]);
    c.fillStyle = g; c.fill();
  }
}
function drawMountains(c, st) {
  const m = st.mission, horizon = H * 0.40 + (st.plane.alt - 46) * 0.55;
  for (const [par, col, amp, base] of [
    [0.012, m.night ? '#16294d' : 'rgba(70,100,140,0.55)', 86, 6],
    [0.03, m.night ? '#0d1d38' : 'rgba(44,74,104,0.75)', 58, 2]]) {
    const off = (st.plane.dist * par) % 640, rnd = seeded(par * 100000 | 0);
    const peaks = Array.from({ length: 9 }, () => 0.35 + rnd() * 0.65);
    c.fillStyle = col; c.beginPath(); c.moveTo(-40, horizon + base);
    for (let i = 0; i <= 8; i++) {
      const x = i * 170 - off;
      c.lineTo(x + 85, horizon + base - peaks[i % 9] * amp);
      c.lineTo(x + 170, horizon + base);
    }
    c.lineTo(W + 40, horizon + base); c.closePath(); c.fill();
    if (m.night) { c.fillStyle = 'rgba(230,242,255,0.8)';
      for (let i = 0; i <= 8; i++) { const x = i * 170 - off + 85, y = horizon + base - peaks[i % 9] * amp;
        c.beginPath(); c.moveTo(x - 13, y + 15); c.lineTo(x, y); c.lineTo(x + 13, y + 15);
        c.lineTo(x + 4, y + 9); c.lineTo(x - 4, y + 12); c.closePath(); c.fill(); } }
  }
}
function cloudPuff(c, x, y, s, col, alpha) {
  c.globalAlpha = alpha; c.fillStyle = col;
  for (const [dx, dy, r] of [[0,0,1],[-0.8,0.18,0.68],[0.85,0.15,0.72],[0.3,-0.32,0.62],[-0.35,-0.25,0.55]]) {
    c.beginPath(); c.ellipse(x + dx * s, y + dy * s * 0.55, r * s, r * s * 0.52, 0, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
}
function drawClouds(c, st, t) {
  const m = st.mission;
  const col = m.storm ? '#2c3947' : (m.night ? '#1b2c52' : '#ffffff');
  for (let i = 0; i < 14; i++) {
    const seg = Math.floor(st.plane.dist / 420) + i;
    const rnd = seeded(seg * 131 + 7);
    const dz = (seg * 420 + rnd() * 300) - st.plane.dist;
    if (dz < -100 || dz > 5200) continue;
    const p = project(st, st.plane.dist + dz, (rnd() - 0.5) * 460, 105 + rnd() * 55);
    const s = 150 * p.scale + 14;
    cloudPuff(c, p.x + Math.sin(t * 0.1 + i) * 6, Math.min(p.y, H * 0.34), s, col,
      m.storm ? 0.92 : 0.75);
    if (m.storm) cloudPuff(c, p.x + s * 0.4, Math.min(p.y, H * 0.34) + s * 0.28, s * 0.8, '#1d2833', 0.9);
  }
}

export function drawSea(c, st, t) {
  const m = st.mission;
  const horizon = H * 0.40 - st.plane.pitchVis * 46 + (st.plane.alt - 46) * 0.55;
  const g = c.createLinearGradient(0, horizon, 0, H);
  g.addColorStop(0, m.sea[0]); g.addColorStop(1, m.sea[1]);
  c.fillStyle = g; c.fillRect(0, horizon, W, H - horizon);
  // sun/moon glitter path
  const sx = W * m.sunPos[0];
  for (let i = 0; i < 46; i++) {
    const yy = horizon + 8 + (i / 46) ** 1.7 * (H - horizon - 14);
    const wdt = 14 + i * 3.4, wob = Math.sin(t * 2.2 + i * 1.7) * (4 + i * 0.35);
    c.fillStyle = m.night ? 'rgba(190,220,255,0.20)' : 'rgba(255,230,170,0.28)';
    if (m.storm) c.fillStyle = 'rgba(200,215,220,0.10)';
    c.fillRect(sx - wdt / 2 + wob, yy, wdt, 2.4);
  }
  // moving wave bands give speed
  c.strokeStyle = m.night ? 'rgba(140,200,240,0.16)' : 'rgba(255,255,255,0.20)';
  c.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const d = Math.floor(st.plane.dist / 90) * 90 + i * 90;
    const p = project(st, d, st.plane.lat, 0);
    if (p.dz < 0 || p.y > H + 30) continue;
    c.globalAlpha = Math.min(0.8, p.scale * 1.6);
    c.beginPath();
    for (let x = -20; x <= W + 20; x += 64)
      c.lineTo(x, p.y + Math.sin(x * 0.02 + d * 0.05 + t * 1.6) * 2.2 * p.scale);
    c.stroke();
  }
  c.globalAlpha = 1;
  drawIslands(c, st, t);
}
function drawIslands(c, st, t) {
  const m = st.mission;
  for (let i = 0; i < 16; i++) {
    const seg = Math.floor(st.plane.dist / 380) + i;
    const rnd = seeded(seg * 977 + 31);
    const dist = seg * 380 + rnd() * 260;
    const side = rnd() > 0.5 ? 1 : -1;
    const lat = side * (85 + rnd() * 130);
    const p = project(st, dist, lat, 0);
    if (p.dz < -40 || p.dz > 4800) continue;
    const w = 340 * p.scale + 8, h = 52 * p.scale + 2;
    // sand rim, green dome, trees, tiny lit houses
    c.fillStyle = m.night ? '#3d4a55' : '#e8cf9a';
    c.beginPath(); c.ellipse(p.x, p.y, w, h * 0.42, 0, 0, 7); c.fill();
    c.fillStyle = m.storm ? '#24443a' : (m.night ? '#123528' : '#2e7d4f');
    c.beginPath(); c.ellipse(p.x, p.y - h * 0.22, w * 0.82, h * 0.62, 0, Math.PI, 0); c.fill();
    const tr = seeded(seg * 57 + 3);
    for (let k = 0; k < 7; k++) {
      const tx = p.x + (tr() - 0.5) * w * 1.25, ty = p.y - h * (0.3 + tr() * 0.55);
      const ts = (16 + tr() * 15) * p.scale + 1.5;
      c.strokeStyle = '#5a3d22'; c.lineWidth = Math.max(1, 2.4 * p.scale);
      c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx + ts * 0.14, ty - ts); c.stroke();
      c.fillStyle = m.night ? '#17503a' : '#35a05e';
      for (let f = 0; f < 5; f++) {
        const a = -0.4 - f * 0.55;
        c.beginPath(); c.ellipse(tx + ts * 0.14 + Math.cos(a) * ts * 0.42,
          ty - ts + Math.sin(a) * ts * 0.3, ts * 0.46, ts * 0.13, a, 0, 7); c.fill();
      }
    }
    for (let k = 0; k < 3; k++) {
      const hx = p.x + (tr() - 0.5) * w * 0.9, hy = p.y - h * 0.18;
      const hs = 13 * p.scale + 1;
      c.fillStyle = m.night ? '#22344d' : '#f2e4c8'; c.fillRect(hx - hs / 2, hy - hs * 0.7, hs, hs * 0.7);
      c.fillStyle = '#b5523c'; c.beginPath();
      c.moveTo(hx - hs * 0.62, hy - hs * 0.7); c.lineTo(hx, hy - hs * 1.25);
      c.lineTo(hx + hs * 0.62, hy - hs * 0.7); c.closePath(); c.fill();
      if (m.night || m.storm) { c.fillStyle = '#ffd977';
        c.fillRect(hx - hs * 0.14, hy - hs * 0.48, hs * 0.28, hs * 0.3); }
    }
  }
}

export function drawPad(c, st, pad, t) {
  const p = project(st, pad.dist, pad.lat, 0);
  if (p.dz < -160 || p.dz > 2600) return;
  const m = st.mission;
  // island base under the pad
  const w = 250 * p.scale + 6, h = 40 * p.scale + 2;
  c.fillStyle = m.night ? '#46525e' : '#ecd29c';
  c.beginPath(); c.ellipse(p.x, p.y, w, h * 0.5, 0, 0, 7); c.fill();
  c.fillStyle = m.storm ? '#28503f' : (m.night ? '#17402e' : '#35945c');
  c.beginPath(); c.ellipse(p.x, p.y - h * 0.16, w * 0.8, h * 0.58, 0, Math.PI, 0); c.fill();
  // target rings (flattened by perspective)
  const rings = pad.served ? ['#2fae6e', '#eafff2', '#2fae6e'] : ['#ff5a4e', '#fff6ea', '#ff5a4e'];
  [30, 20, 11].forEach((r, i) => {
    c.fillStyle = rings[i];
    c.beginPath(); c.ellipse(p.x, p.y - h * 0.2, r * p.scale * 10.5 * 0.62, r * p.scale * 2.5, 0, 0, 7); c.fill();
  });
  // beacon pillar + flag so the objective reads from far away
  if (!pad.served) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.4 + pad.dist);
    const bg = c.createLinearGradient(0, p.y - 340 * p.scale, 0, p.y);
    bg.addColorStop(0, 'rgba(255,120,90,0)');
    bg.addColorStop(1, `rgba(255,120,90,${0.20 + pulse * 0.16})`);
    c.fillStyle = bg;
    const bw = 26 * p.scale + 2;
    c.fillRect(p.x - bw / 2, p.y - 340 * p.scale - 10, bw, 340 * p.scale + 10);
  }
  const fh = 74 * p.scale + 3;
  c.strokeStyle = '#e8eef4'; c.lineWidth = Math.max(1.2, 3 * p.scale);
  c.beginPath(); c.moveTo(p.x + w * 0.42, p.y - h * 0.2); c.lineTo(p.x + w * 0.42, p.y - h * 0.2 - fh); c.stroke();
  c.fillStyle = pad.served ? '#2fae6e' : '#ff5a4e';
  c.beginPath(); c.moveTo(p.x + w * 0.42, p.y - h * 0.2 - fh);
  c.lineTo(p.x + w * 0.42 + fh * 0.62, p.y - h * 0.2 - fh * 0.82);
  c.lineTo(p.x + w * 0.42, p.y - h * 0.2 - fh * 0.62); c.closePath(); c.fill();
  // white cross = medicine, readable at a glance
  const cs = 9 * p.scale + 1;
  c.fillStyle = '#ffffff';
  c.fillRect(p.x - cs * 0.32, p.y - h * 0.2 - cs, cs * 0.64, cs * 2);
  c.fillRect(p.x - cs, p.y - h * 0.2 - cs * 0.32, cs * 2, cs * 0.64);
}
export function drawPickup(c, st, pk, t) {
  if (pk.taken) return;
  const p = project(st, pk.dist, pk.lat, pk.alt + Math.sin(t * 2.4 + pk.dist) * 2.4);
  if (p.dz < -80 || p.dz > 2200) return;
  const s = 30 * p.scale + 3, bob = Math.sin(t * 3 + pk.dist) * 3 * p.scale;
  const col = pk.kind === 'fuel' ? '#ffb02e' : '#ff6b9d';
  const halo = c.createRadialGradient(p.x, p.y + bob, 2, p.x, p.y + bob, s * 2.2);
  halo.addColorStop(0, col + 'aa'); halo.addColorStop(1, col + '00');
  c.fillStyle = halo; c.fillRect(p.x - s * 2.2, p.y + bob - s * 2.2, s * 4.4, s * 4.4);
  c.save(); c.translate(p.x, p.y + bob); c.rotate(Math.sin(t * 1.8 + pk.dist) * 0.16);
  c.fillStyle = '#fff8ee'; rr(c, -s * 0.62, -s * 0.5, s * 1.24, s, s * 0.22); c.fill();
  c.strokeStyle = col; c.lineWidth = Math.max(1.5, s * 0.1); c.stroke();
  c.fillStyle = col;
  if (pk.kind === 'fuel') { // droplet
    c.beginPath(); c.moveTo(0, -s * 0.34);
    c.bezierCurveTo(s * 0.3, -s * 0.02, s * 0.26, s * 0.3, 0, s * 0.32);
    c.bezierCurveTo(-s * 0.26, s * 0.3, -s * 0.3, -s * 0.02, 0, -s * 0.34); c.fill();
  } else { // medkit cross
    c.fillRect(-s * 0.11, -s * 0.32, s * 0.22, s * 0.64);
    c.fillRect(-s * 0.32, -s * 0.11, s * 0.64, s * 0.22);
  }
  c.restore();
}
export function drawHazard(c, st, hz, t) {
  const p = project(st, hz.dist, hz.lat, 0);
  if (p.dz < -120 || p.dz > 2600) return;
  if (hz.kind === 'rock') {
    const w = 120 * p.scale + 4, h = hz.height * p.scale * 5.4;
    c.fillStyle = 'rgba(255,255,255,0.35)';
    c.beginPath(); c.ellipse(p.x, p.y, w * 0.85, h * 0.07 + 2, 0, 0, 7); c.fill();
    const g = c.createLinearGradient(p.x - w / 2, 0, p.x + w / 2, 0);
    g.addColorStop(0, '#3c4654'); g.addColorStop(0.5, '#77828f'); g.addColorStop(1, '#2c333e');
    c.fillStyle = g; c.beginPath();
    c.moveTo(p.x - w / 2, p.y); c.lineTo(p.x - w * 0.18, p.y - h * 0.72);
    c.lineTo(p.x + w * 0.05, p.y - h); c.lineTo(p.x + w * 0.3, p.y - h * 0.55);
    c.lineTo(p.x + w / 2, p.y); c.closePath(); c.fill();
    c.fillStyle = 'rgba(240,248,255,0.85)';
    c.beginPath(); c.moveTo(p.x - w * 0.08, p.y - h * 0.86); c.lineTo(p.x + w * 0.05, p.y - h);
    c.lineTo(p.x + w * 0.17, p.y - h * 0.8); c.lineTo(p.x + w * 0.02, p.y - h * 0.74);
    c.closePath(); c.fill();
  } else { // storm cell: dark column, swirling rings, lightning core
    const top = project(st, hz.dist, hz.lat, hz.height);
    const w = 300 * p.scale + 8;
    const g = c.createLinearGradient(0, top.y, 0, p.y);
    g.addColorStop(0, 'rgba(38,50,66,0.92)'); g.addColorStop(1, 'rgba(38,50,66,0.25)');
    c.fillStyle = g;
    c.beginPath(); c.ellipse(p.x, (top.y + p.y) / 2, w / 2, Math.abs(p.y - top.y) / 2 + w * 0.18, 0, 0, 7); c.fill();
    cloudPuff(c, p.x, top.y, w * 0.52, '#232f3d', 0.96);
    cloudPuff(c, p.x - w * 0.3, top.y + w * 0.16, w * 0.4, '#2e3d4e', 0.95);
    c.strokeStyle = 'rgba(180,220,255,0.5)'; c.lineWidth = Math.max(1, 3 * p.scale);
    for (let i = 0; i < 3; i++) {
      const yy = top.y + (p.y - top.y) * (0.3 + i * 0.24);
      c.beginPath(); c.ellipse(p.x, yy, w * (0.3 + i * 0.07), w * 0.07, 0, t * 2 + i, t * 2 + i + 4.2); c.stroke();
    }
    if (Math.sin(t * 7 + hz.dist) > 0.86) { // lightning flicker inside the cell
      c.strokeStyle = '#ffe98a'; c.lineWidth = Math.max(1.4, 4 * p.scale);
      c.beginPath(); let lx = p.x, ly = top.y + 10; c.moveTo(lx, ly);
      for (let i = 0; i < 5; i++) { lx += (i % 2 ? -1 : 1) * w * 0.09; ly += (p.y - top.y) / 5; c.lineTo(lx, ly); }
      c.stroke();
    }
    // warning chevrons
    c.fillStyle = '#ffd23e'; c.font = `900 ${Math.max(11, 30 * p.scale)}px system-ui`;
    c.textAlign = 'center'; c.fillText('⚠', p.x, top.y - w * 0.34);
  }
}
export function drawLandingStrip(c, st, t) {
  const m = st.mission, start = m.length - 650, end = m.length;
  const a = project(st, start, -16, 0), b = project(st, end, -16, 0);
  const a2 = project(st, start, 16, 0), b2 = project(st, end, 16, 0);
  if (b.dz < -200 || a.dz > 3200) return;
  c.fillStyle = 'rgba(10,40,70,0.55)';
  c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(a2.x, a2.y); c.lineTo(b2.x, b2.y); c.lineTo(b.x, b.y);
  c.closePath(); c.fill();
  // edge lights marching toward the far end + centreline dashes
  for (let d = start; d <= end; d += 65) {
    for (const lat of [-16, 16]) {
      const p = project(st, d, lat, 0);
      if (p.dz < -60) continue;
      const blink = 0.55 + 0.45 * Math.sin(t * 5 - d * 0.05);
      c.fillStyle = `rgba(120,255,190,${blink})`;
      c.beginPath(); c.arc(p.x, p.y, Math.max(1.6, 7 * p.scale), 0, 7); c.fill();
    }
    const pc = project(st, d + 30, 0, 0);
    if (pc.dz > -60) { c.fillStyle = 'rgba(255,255,255,0.75)';
      c.fillRect(pc.x - 3 * pc.scale, pc.y - 2, Math.max(2, 6 * pc.scale), Math.max(1.5, 5 * pc.scale)); }
  }
  const gate = project(st, start, 0, 26);
  if (gate.dz > 0 && gate.dz < 2600) {
    c.fillStyle = '#bfffe0'; c.font = `900 ${Math.max(13, 44 * gate.scale)}px system-ui`;
    c.textAlign = 'center';
    c.shadowColor = '#19d68a'; c.shadowBlur = 16;
    c.fillText('▼ LAND HERE ▼', gate.x, gate.y);
    c.shadowBlur = 0;
  }
}
export function drawPod(c, st, pod, t) {
  const p = project(st, pod.dist, pod.lat, pod.alt);
  if (p.dz < -80) return;
  const s = 34 * p.scale + 3;
  // shadow on the water: the honest landing marker
  const sh = project(st, pod.dist, pod.lat, 0);
  c.fillStyle = 'rgba(0,20,40,0.35)';
  c.beginPath(); c.ellipse(sh.x, sh.y, s * 0.8, s * 0.24, 0, 0, 7); c.fill();
  if (pod.age > 0.45) { // parachute canopy
    c.fillStyle = '#ff8a3d';
    c.beginPath(); c.ellipse(p.x, p.y - s * 1.05, s * 1.05, s * 0.52, 0, Math.PI, 0); c.fill();
    c.fillStyle = '#fff3e2';
    c.beginPath(); c.ellipse(p.x, p.y - s * 1.05, s * 0.5, s * 0.52, 0, Math.PI, 0); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = Math.max(1, s * 0.05);
    for (const dx of [-0.95, -0.4, 0.4, 0.95]) {
      c.beginPath(); c.moveTo(p.x + dx * s, p.y - s * 1.02); c.lineTo(p.x, p.y - s * 0.2); c.stroke();
    }
  }
  c.fillStyle = '#f4f7fa'; rr(c, p.x - s * 0.42, p.y - s * 0.28, s * 0.84, s * 0.72, s * 0.14); c.fill();
  c.strokeStyle = '#d8433a'; c.lineWidth = Math.max(1.2, s * 0.07); c.stroke();
  c.fillStyle = '#d8433a';
  c.fillRect(p.x - s * 0.09, p.y - s * 0.16, s * 0.18, s * 0.48);
  c.fillRect(p.x - s * 0.24, p.y - s * 0.01, s * 0.48, s * 0.18);
}
export function drawReticle(c, st, pred, t) {
  if (!pred) return;
  const p = project(st, pred.dist, pred.lat, 0);
  if (p.dz < 0 || p.dz > 2400) return;
  const onPad = pred.pad && pred.err <= 30;
  const col = onPad ? '#37f59b' : '#ffd23e';
  const r = Math.max(12, 30 * p.scale * 6.5), pulse = 1 + Math.sin(t * 6) * 0.07;
  c.strokeStyle = col; c.lineWidth = 3; c.shadowColor = col; c.shadowBlur = 12;
  c.beginPath(); c.ellipse(p.x, p.y, r * pulse, r * 0.36 * pulse, 0, 0, 7); c.stroke();
  c.beginPath(); c.ellipse(p.x, p.y, r * 0.45, r * 0.16, 0, 0, 7); c.stroke();
  for (const [dx, dy] of [[-1,0],[1,0],[0,-1],[0,1]]) {
    c.beginPath();
    c.moveTo(p.x + dx * r * 1.18, p.y + dy * r * 0.44);
    c.lineTo(p.x + dx * r * 1.5, p.y + dy * r * 0.56); c.stroke();
  }
  c.shadowBlur = 0;
  // dotted fall path from the plane to the reticle
  c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 2; c.setLineDash([2, 9]);
  c.beginPath(); c.moveTo(W / 2, H * 0.70);
  c.quadraticCurveTo((W / 2 + p.x) / 2, Math.min(H * 0.70, p.y) - 40, p.x, p.y);
  c.stroke(); c.setLineDash([]);
  c.fillStyle = col; c.font = '800 15px system-ui'; c.textAlign = 'center';
  c.fillText(onPad ? 'DROP! ▼' : 'predicted splash', p.x, p.y - r * 0.5 - 8);
}
export function drawRain(c, st, t) {
  if (!st.mission.storm) return;
  c.strokeStyle = 'rgba(190,220,240,0.4)'; c.lineWidth = 1.6;
  c.beginPath();
  const rnd = seeded(4242);
  for (let i = 0; i < 130; i++) {
    const x = (rnd() * (W + 300) + t * 260) % (W + 300) - 150;
    const y = (rnd() * H + t * 880) % H;
    c.moveTo(x, y); c.lineTo(x - 9, y + 26);
  }
  c.stroke();
}
export function drawParticles(c, st) {
  for (const pt of st.particles) {
    c.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    c.fillStyle = pt.col;
    c.beginPath(); c.arc(pt.x, pt.y, pt.r, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
}
