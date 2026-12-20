// The Kitewing: a twin-float medic seaplane drawn big in the chase view, with
// pilot Rin visible in the open cockpit — scarf streaming, hair in the wind.
// Original character and aircraft, drawn with canvas paths only.
import { W, H, rr } from './render.js';

export function drawPlane(c, st, t) {
  const p = st.plane;
  const bob = Math.sin(t * 2.1) * 4 + (st.shake > 0 ? (Math.random() - 0.5) * st.shake * 22 : 0);
  const x = W / 2 + (st.shake > 0 ? (Math.random() - 0.5) * st.shake * 16 : 0);
  const y = H * 0.705 + bob - p.pitchVis * 26;
  const s = 1.06;
  c.save(); c.translate(x, y); c.rotate(p.bank * 0.42); c.scale(s, s);
  // soft shadow far below on the water
  c.restore();
  const shY = Math.min(H - 26, y + 120 + p.alt * 1.15);
  c.fillStyle = 'rgba(0,18,36,0.30)';
  c.beginPath(); c.ellipse(x - p.bank * 60, shY, 190 - Math.min(70, p.alt), 20, 0, 0, 7); c.fill();
  c.save(); c.translate(x, y); c.rotate(p.bank * 0.42); c.scale(s, s);

  const hull = '#f6f9fc', trim = '#e2493b', teal = '#12808a', dark = '#22303f';
  // tail fin + horizontal stabiliser (behind fuselage)
  c.fillStyle = trim;
  c.beginPath(); c.moveTo(-16, -38); c.quadraticCurveTo(-4, -104, 26, -112);
  c.quadraticCurveTo(40, -72, 34, -36); c.closePath(); c.fill();
  c.fillStyle = '#ffffff'; c.font = '900 30px system-ui'; c.textAlign = 'center';
  c.fillText('+', 9, -62);
  c.fillStyle = teal;
  c.beginPath(); c.ellipse(0, -30, 104, 15, 0, 0, 7); c.fill();
  c.fillStyle = trim;
  c.beginPath(); c.ellipse(-96, -30, 20, 13, 0, 0, 7); c.fill();
  c.beginPath(); c.ellipse(96, -30, 20, 13, 0, 0, 7); c.fill();

  // main wing (high wing, slight dihedral, red tips, nav lights)
  const wing = c.createLinearGradient(-260, 0, 260, 0);
  wing.addColorStop(0, '#dfe9f2'); wing.addColorStop(0.5, '#ffffff'); wing.addColorStop(1, '#d5e2ee');
  c.fillStyle = wing;
  c.beginPath();
  c.moveTo(-262, -58); c.quadraticCurveTo(-130, -78, 0, -74);
  c.quadraticCurveTo(130, -78, 262, -58); c.quadraticCurveTo(266, -38, 248, -34);
  c.quadraticCurveTo(120, -50, 0, -48); c.quadraticCurveTo(-120, -50, -248, -34);
  c.quadraticCurveTo(-266, -38, -262, -58); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(60,90,120,0.35)'; c.lineWidth = 2; c.stroke();
  c.fillStyle = trim;
  c.beginPath(); c.ellipse(-250, -47, 22, 11, -0.12, 0, 7); c.fill();
  c.beginPath(); c.ellipse(250, -47, 22, 11, 0.12, 0, 7); c.fill();
  // aileron lines + wing struts
  c.strokeStyle = 'rgba(60,90,120,0.4)'; c.lineWidth = 2;
  for (const sx of [-1, 1]) {
    c.beginPath(); c.moveTo(sx * 150, -66); c.lineTo(sx * 150, -44); c.stroke();
    c.beginPath(); c.moveTo(sx * 205, -62); c.lineTo(sx * 205, -42); c.stroke();
    c.strokeStyle = dark; c.lineWidth = 5;
    c.beginPath(); c.moveTo(sx * 34, 6); c.lineTo(sx * 128, -52); c.stroke();
    c.strokeStyle = 'rgba(60,90,120,0.4)'; c.lineWidth = 2;
  }
  // blinking nav lights: red left, green right
  const blink = (t % 1.1) < 0.62;
  c.fillStyle = blink ? '#ff3b30' : '#7a1d18';
  c.beginPath(); c.arc(-268, -48, 6, 0, 7); c.fill();
  c.fillStyle = blink ? '#2fe673' : '#14663a';
  c.beginPath(); c.arc(268, -48, 6, 0, 7); c.fill();

  // fuselage (seen from behind-above): rounded body tapering to the tail
  const body = c.createLinearGradient(-58, 0, 58, 0);
  body.addColorStop(0, '#cfdde9'); body.addColorStop(0.42, hull); body.addColorStop(1, '#b9cbdd');
  c.fillStyle = body;
  c.beginPath();
  c.moveTo(-40, -52);
  c.bezierCurveTo(-62, -6, -56, 44, -30, 66);
  c.quadraticCurveTo(0, 80, 30, 66);
  c.bezierCurveTo(56, 44, 62, -6, 40, -52);
  c.quadraticCurveTo(0, -66, -40, -52); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(60,90,120,0.4)'; c.lineWidth = 2; c.stroke();
  // medic stripe + cross on the hull
  c.fillStyle = trim; c.fillRect(-52, 26, 104, 13);
  c.fillStyle = '#ffffff';
  c.fillRect(-5, 28.5, 10, 8); // stripe break behind cross
  c.fillStyle = trim;
  c.fillRect(-3.4, 15, 6.8, 20); c.fillRect(-10, 21.6, 20, 6.8);
  // cargo bay doors under the belly (open flash right after a drop)
  c.fillStyle = st.bayOpen > 0 ? '#101c28' : '#9fb4c6';
  rr(c, -26, 58, 52, 17, 6); c.fill();
  if (st.cargo > 0 && st.bayOpen <= 0) {
    c.fillStyle = '#f4f7fa'; rr(c, -13, 60, 26, 13, 3); c.fill();
    c.fillStyle = trim; c.fillRect(-2.4, 61.5, 4.8, 10); c.fillRect(-7, 64.1, 14, 4.8);
  }
  // twin floats + struts
  for (const sx of [-1, 1]) {
    c.strokeStyle = dark; c.lineWidth = 6;
    c.beginPath(); c.moveTo(sx * 30, 52); c.lineTo(sx * 86, 96); c.stroke();
    c.beginPath(); c.moveTo(sx * 44, 30); c.lineTo(sx * 92, 92); c.stroke();
    const fg = c.createLinearGradient(sx * 60, 0, sx * 118, 0);
    fg.addColorStop(0, '#e8f0f7'); fg.addColorStop(1, '#a9bfd2');
    c.fillStyle = fg;
    c.beginPath();
    c.moveTo(sx * 58, 108); c.quadraticCurveTo(sx * 62, 84, sx * 88, 82);
    c.quadraticCurveTo(sx * 116, 84, sx * 118, 102);
    c.quadraticCurveTo(sx * 116, 120, sx * 88, 122);
    c.quadraticCurveTo(sx * 60, 122, sx * 58, 108); c.closePath(); c.fill();
    c.fillStyle = teal; c.fillRect(sx > 0 ? 62 : -114, 104, 52, 7);
  }
  // spray when skimming low
  if (p.alt < 9 && st.mode === 'play') {
    c.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * Math.PI, r = 60 + Math.random() * 130;
      c.beginPath();
      c.arc(Math.cos(a) * r, 118 + Math.random() * 26, 2 + Math.random() * 4.5, 0, 7); c.fill();
    }
  }
  drawPilot(c, st, t);
  c.restore();
  // speed lines at high throttle
  if (p.speed > 46 && st.mode === 'play') {
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2.4;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + t * 0.6;
      const r0 = 330 + (i % 3) * 60, len = (p.speed - 44) * 4.4;
      c.beginPath();
      c.moveTo(W / 2 + Math.cos(a) * r0, H * 0.55 + Math.sin(a) * r0 * 0.62);
      c.lineTo(W / 2 + Math.cos(a) * (r0 + len), H * 0.55 + Math.sin(a) * (r0 + len) * 0.62);
      c.stroke();
    }
  }
}

function drawPilot(c, st, t) {
  // Rin, seen from behind in the open cockpit: teal hair, flight jacket,
  // cream scarf streaming in the slipstream, headset. Head turns with bank.
  const p = st.plane, sway = Math.sin(t * 3.1) * 2.4, turn = p.bank * 9;
  // scarf tails first (behind her)
  c.fillStyle = '#ffd166';
  for (const [off, ph] of [[-8, 0], [9, 1.6]]) {
    c.beginPath();
    c.moveTo(off, -34);
    c.quadraticCurveTo(off + Math.sin(t * 7 + ph) * 16 - p.bank * 26, 6,
      off + Math.sin(t * 7 + ph + 1) * 24 - p.bank * 44, 44 + Math.sin(t * 5 + ph) * 7);
    c.quadraticCurveTo(off + 13 + Math.sin(t * 7 + ph) * 12 - p.bank * 30, 8, off + 12, -32);
    c.closePath(); c.fill();
  }
  // jacket shoulders
  c.fillStyle = '#7a4a2b';
  c.beginPath(); c.ellipse(0, -18, 37, 27, 0, Math.PI, 0); c.fill();
  c.fillStyle = '#96603a';
  c.beginPath(); c.ellipse(0, -20, 30, 21, 0, Math.PI, 0); c.fill();
  c.fillStyle = '#ffd166'; c.fillRect(-30, -24, 60, 5); // jacket trim
  // arms to the stick
  c.strokeStyle = '#7a4a2b'; c.lineWidth = 13; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-30, -22); c.quadraticCurveTo(-44, 2, -26 + p.bank * 12, 14); c.stroke();
  c.beginPath(); c.moveTo(30, -22); c.quadraticCurveTo(44, 2, 26 + p.bank * 12, 14); c.stroke();
  c.lineCap = 'butt';
  // hair mass (back of head) with wind-blown strands
  const hg = c.createLinearGradient(0, -96, 0, -30);
  hg.addColorStop(0, '#1d9db4'); hg.addColorStop(1, '#0d5e74');
  c.fillStyle = hg;
  c.beginPath();
  c.moveTo(-27 + turn, -52);
  c.bezierCurveTo(-34 + turn, -88, -14 + turn, -102, 2 + turn, -100);
  c.bezierCurveTo(24 + turn, -98, 33 + turn, -80, 27 + turn, -50);
  c.quadraticCurveTo(20 + turn + sway, -30, 12 + turn, -44);
  c.quadraticCurveTo(4 + turn - sway, -28, -4 + turn, -44);
  c.quadraticCurveTo(-14 + turn + sway, -28, -20 + turn, -44);
  c.quadraticCurveTo(-26 + turn, -34, -27 + turn, -52);
  c.closePath(); c.fill();
  // hair shine + ahoge strand
  c.strokeStyle = 'rgba(190,245,255,0.75)'; c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.arc(2 + turn, -74, 19, Math.PI * 1.12, Math.PI * 1.62); c.stroke();
  c.strokeStyle = '#1d9db4'; c.lineWidth = 4.4;
  c.beginPath(); c.moveTo(4 + turn, -100);
  c.quadraticCurveTo(16 + turn + sway * 2, -118, 30 + turn + sway * 3, -110); c.stroke();
  c.lineCap = 'butt';
  // headset band + ear cups + mic boom
  c.strokeStyle = '#22303f'; c.lineWidth = 6;
  c.beginPath(); c.arc(turn, -66, 29, Math.PI * 1.02, Math.PI * 1.98); c.stroke();
  c.fillStyle = '#e2493b';
  rr(c, -36 + turn, -72, 13, 22, 5); c.fill();
  rr(c, 23 + turn, -72, 13, 22, 5); c.fill();
  c.strokeStyle = '#22303f'; c.lineWidth = 3.4;
  c.beginPath(); c.moveTo(29 + turn, -52); c.quadraticCurveTo(24 + turn, -38, 12 + turn, -36); c.stroke();
  // goggles pushed up on her forehead strap
  c.fillStyle = '#22303f'; c.fillRect(-24 + turn, -94, 50, 7);
  c.fillStyle = '#9fd8e8';
  rr(c, -21 + turn, -99, 19, 13, 5); c.fill();
  rr(c, 4 + turn, -99, 19, 13, 5); c.fill();
  c.strokeStyle = '#22303f'; c.lineWidth = 2.4;
  rr(c, -21 + turn, -99, 19, 13, 5); c.stroke();
  rr(c, 4 + turn, -99, 19, 13, 5); c.stroke();
  // scarf wrap at the neck
  c.fillStyle = '#ffcf5e';
  c.beginPath(); c.ellipse(0, -36, 24, 10, 0, 0, 7); c.fill();
  c.fillStyle = '#f0b93e';
  c.beginPath(); c.ellipse(0, -33, 24, 7, 0, 0, Math.PI); c.fill();
}

// Small front portrait for the menu / results / HUD corner: Rin smiling,
// expression changes with how the flight is going.
export function drawPortrait(c, x, y, s, mood) {
  c.save(); c.translate(x, y); c.scale(s, s);
  // shoulders / jacket
  c.fillStyle = '#7a4a2b';
  c.beginPath(); c.ellipse(0, 58, 52, 34, 0, Math.PI, 0); c.fill();
  c.fillStyle = '#f6f9fc'; c.beginPath(); c.ellipse(0, 52, 20, 22, 0, Math.PI, 0); c.fill();
  c.fillStyle = '#e2493b';
  c.fillRect(-3, 38, 6, 18); c.fillRect(-9, 44, 18, 6);
  // scarf
  c.fillStyle = '#ffd166';
  c.beginPath(); c.ellipse(0, 34, 30, 12, 0, 0, 7); c.fill();
  c.beginPath(); c.moveTo(16, 40); c.quadraticCurveTo(34, 66, 26, 92);
  c.quadraticCurveTo(14, 70, 8, 44); c.closePath(); c.fill();
  // face
  c.fillStyle = '#ffd9bd';
  c.beginPath(); c.ellipse(0, 0, 34, 39, 0, 0, 7); c.fill();
  // ears
  c.beginPath(); c.ellipse(-34, 4, 7, 10, 0, 0, 7); c.fill();
  c.beginPath(); c.ellipse(34, 4, 7, 10, 0, 0, 7); c.fill();
  // hair: fringe + side locks
  const hg = c.createLinearGradient(0, -48, 0, 30);
  hg.addColorStop(0, '#22b3c9'); hg.addColorStop(1, '#0e6b82');
  c.fillStyle = hg;
  c.beginPath();
  c.moveTo(-38, 6);
  c.bezierCurveTo(-42, -34, -20, -50, 0, -50);
  c.bezierCurveTo(24, -50, 42, -32, 38, 8);
  c.quadraticCurveTo(30, -16, 20, -20);
  c.quadraticCurveTo(14, -8, 6, -20);
  c.quadraticCurveTo(0, -10, -8, -21);
  c.quadraticCurveTo(-16, -9, -24, -19);
  c.quadraticCurveTo(-33, -14, -38, 6);
  c.closePath(); c.fill();
  for (const sx of [-1, 1]) {
    c.beginPath();
    c.moveTo(sx * 36, -6); c.quadraticCurveTo(sx * 46, 30, sx * 38, 58);
    c.quadraticCurveTo(sx * 30, 34, sx * 29, 2); c.closePath(); c.fill();
  }
  c.strokeStyle = '#22b3c9'; c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(4, -49); c.quadraticCurveTo(18, -66, 32, -58); c.stroke();
  c.lineCap = 'butt';
  // goggles on forehead
  c.fillStyle = '#22303f'; c.fillRect(-30, -38, 60, 7);
  c.fillStyle = '#a8e2f0';
  rr(c, -27, -44, 23, 16, 6); c.fill(); rr(c, 5, -44, 23, 16, 6); c.fill();
  c.strokeStyle = '#22303f'; c.lineWidth = 2.6;
  rr(c, -27, -44, 23, 16, 6); c.stroke(); rr(c, 5, -44, 23, 16, 6); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.75)';
  c.beginPath(); c.ellipse(-19, -39, 6, 3.4, -0.5, 0, 7); c.fill();
  c.beginPath(); c.ellipse(13, -39, 6, 3.4, -0.5, 0, 7); c.fill();
  // eyes
  const happy = mood === 'happy', worried = mood === 'worried';
  for (const sx of [-1, 1]) {
    if (happy) {
      c.strokeStyle = '#24303e'; c.lineWidth = 3.6; c.lineCap = 'round';
      c.beginPath(); c.arc(sx * 15, 6, 7.5, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
      c.lineCap = 'butt';
    } else {
      c.fillStyle = '#ffffff';
      c.beginPath(); c.ellipse(sx * 15, 4, 7.6, 9.4, 0, 0, 7); c.fill();
      c.fillStyle = '#0e7d94';
      c.beginPath(); c.ellipse(sx * 15, 5, 5.2, 7.6, 0, 0, 7); c.fill();
      c.fillStyle = '#10222e';
      c.beginPath(); c.ellipse(sx * 15, 5.6, 2.7, 4.4, 0, 0, 7); c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath(); c.arc(sx * 15 - 1.8, 2, 1.9, 0, 7); c.fill();
      c.beginPath(); c.arc(sx * 15 + 2, 8.6, 1.1, 0, 7); c.fill();
      c.strokeStyle = '#24303e'; c.lineWidth = 2.8; c.lineCap = 'round';
      c.beginPath(); c.arc(sx * 15, 3, 8.2, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
      c.lineCap = 'butt';
    }
    // brow
    c.strokeStyle = '#0d5e74'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath();
    if (worried) { c.moveTo(sx * 7, -10); c.lineTo(sx * 22, -14); }
    else { c.moveTo(sx * 7, -12); c.quadraticCurveTo(sx * 15, -15.5, sx * 23, -12); }
    c.stroke(); c.lineCap = 'butt';
  }
  // blush + nose + mouth
  c.fillStyle = 'rgba(255,140,140,0.5)';
  c.beginPath(); c.ellipse(-24, 15, 7.5, 4.2, 0, 0, 7); c.fill();
  c.beginPath(); c.ellipse(24, 15, 7.5, 4.2, 0, 0, 7); c.fill();
  c.strokeStyle = '#d99a72'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(1, 10); c.quadraticCurveTo(3.4, 14, 0.6, 16); c.stroke();
  c.strokeStyle = '#a04a3a'; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath();
  if (happy) { c.arc(0, 19, 9, Math.PI * 0.12, Math.PI * 0.88); }
  else if (worried) { c.moveTo(-6, 27); c.quadraticCurveTo(0, 23.4, 6, 27); }
  else { c.arc(0, 18, 7.5, Math.PI * 0.18, Math.PI * 0.82); }
  c.stroke(); c.lineCap = 'butt';
  if (happy) { c.fillStyle = '#8c3b30';
    c.beginPath(); c.ellipse(0, 24.6, 6.4, 4.4, 0, 0, Math.PI); c.fill();
    c.fillStyle = '#ff9d9d';
    c.beginPath(); c.ellipse(0, 27.4, 4.2, 2.2, 0, 0, Math.PI); c.fill(); }
  c.restore();
}
