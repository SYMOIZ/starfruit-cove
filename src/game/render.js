// All art is drawn procedurally with canvas paths.

const TAU = Math.PI * 2;
const INK = '#4a2b3a';

function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
}

function outline(ctx, width = 2.5) {
  ctx.lineWidth = width;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function blob(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
}

function starPath(ctx, r, inner = 0.52) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 ? r * inner : r;
    ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
}

function seeded(n) {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

// ---------- Static island (cached to an offscreen canvas) ----------

function islandRect(w, h) {
  return { x: 22, y: 76, w: w - 44, h: h - 96, r: 90 };
}

export function paintBackground(ctx, w, h) {
  const sea = ctx.createLinearGradient(0, 0, 0, h);
  sea.addColorStop(0, '#2fc4d6');
  sea.addColorStop(1, '#1388bd');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, w, h);

  const i = islandRect(w, h);
  blob(ctx, i.x - 14, i.y - 10, i.w + 28, i.h + 30, i.r + 14);
  ctx.fillStyle = 'rgba(180,250,240,.45)';
  ctx.fill();
  blob(ctx, i.x, i.y + 10, i.w, i.h, i.r);
  ctx.fillStyle = '#d99a58';
  ctx.fill();
  blob(ctx, i.x, i.y, i.w, i.h, i.r);
  const sand = ctx.createLinearGradient(0, i.y, 0, i.y + i.h);
  sand.addColorStop(0, '#ffe7ac');
  sand.addColorStop(1, '#ffd58a');
  ctx.fillStyle = sand;
  ctx.fill();

  ctx.save();
  ctx.clip();
  // Meadow patches
  const patches = [
    [0.2, 0.3, 0.17, 0.14], [0.78, 0.72, 0.2, 0.15], [0.74, 0.24, 0.11, 0.09], [0.24, 0.8, 0.13, 0.09],
  ];
  patches.forEach(([px, py, rx, ry], n) => {
    for (const [off, color] of [[7, '#5fb55a'], [0, '#8fd46a']]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let k = 0; k <= 36; k++) {
        const a = (k / 36) * TAU;
        const wob = 1 + Math.sin(a * 5 + n * 2) * 0.09;
        ctx.lineTo(px * w + Math.cos(a) * rx * w * wob, py * h + off + Math.sin(a) * ry * h * wob);
      }
      ctx.fill();
    }
  });
  // Sand speckles, grass tufts, shells and flowers
  for (let n = 0; n < 420; n++) {
    ellipse(ctx, seeded(n) * w, seeded(n + 900) * h, 1.6, 1.2, 'rgba(178,112,54,.22)');
  }
  for (let n = 0; n < 34; n++) {
    const x = seeded(n + 40) * w;
    const y = seeded(n + 80) * h;
    ctx.strokeStyle = '#4fa552';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 6);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y - 9);
    ctx.moveTo(x, y);
    ctx.lineTo(x + 6, y - 6);
    ctx.stroke();
  }
  const petals = ['#ff7a9c', '#ffffff', '#b98cff', '#ff9d4d'];
  for (let n = 0; n < 22; n++) {
    const x = seeded(n + 200) * w;
    const y = seeded(n + 260) * h;
    for (let p = 0; p < 5; p++) {
      ellipse(ctx, x + Math.cos((p / 5) * TAU) * 4, y + Math.sin((p / 5) * TAU) * 4, 3.2, 3.2, petals[n % 4]);
    }
    ellipse(ctx, x, y, 2.4, 2.4, '#ffd23f');
  }
  for (let n = 0; n < 10; n++) {
    const x = seeded(n + 500) * w;
    const y = seeded(n + 560) * h;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(seeded(n + 600) * TAU);
    ctx.fillStyle = n % 2 ? '#ffc0b5' : '#fff4e0';
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.arc(0, 0, 8, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(160,90,70,.55)';
    ctx.lineWidth = 1;
    for (const k of [-5, 0, 5]) {
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.lineTo(k, -5);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

function paintWaves(ctx, w, h, t) {
  const i = islandRect(w, h);
  ctx.lineCap = 'round';
  for (let k = 0; k < 2; k++) {
    const phase = (t * 0.35 + k * 0.5) % 1;
    const g = 10 + phase * 22;
    blob(ctx, i.x - g, i.y - g * 0.7, i.w + g * 2, i.h + g * 1.7, i.r + g);
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - phase)})`;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,.35)';
  ctx.lineWidth = 3;
  for (let n = 0; n < 16; n++) {
    const x = ((seeded(n) * w + t * (8 + n % 5)) % (w + 40)) - 20;
    const y = n % 2 ? 14 + seeded(n + 3) * 46 : h - 6 - seeded(n + 3) * 8;
    ctx.beginPath();
    ctx.arc(x, y, 8, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
}

// ---------- Scenery ----------

function drawShadow(ctx, x, y, rx, ry = rx * 0.4) {
  ellipse(ctx, x, y, rx, ry, 'rgba(110,60,40,.22)');
}

function drawPalm(ctx, o, t, player) {
  drawShadow(ctx, o.x + 8, o.y + 10, 40, 16);
  const sway = Math.sin(t * 1.4 + o.seed) * 0.05;
  const topX = o.x + 10 + sway * 70;
  const topY = o.y - 76;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(o.x, o.y + 4);
  ctx.quadraticCurveTo(o.x - 6, o.y - 40, topX, topY);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 19;
  ctx.stroke();
  ctx.strokeStyle = '#b5713f';
  ctx.lineWidth = 14;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,220,170,.5)';
  ctx.lineWidth = 12;
  ctx.setLineDash([2, 11]);
  ctx.stroke();
  ctx.setLineDash([]);
  ellipse(ctx, o.x, o.y + 4, 17, 8, '#8fd46a');

  // Fade the canopy when the player walks behind it.
  const behind = player && player.y < o.y && Math.hypot(player.x - topX, player.y - topY) < 66;
  ctx.save();
  if (behind) ctx.globalAlpha = 0.42;
  ctx.translate(topX, topY);
  ctx.rotate(sway);
  [-3.0, -2.3, -0.85, -0.15, 0.55, 2.6].forEach((a, n) => {
    ctx.save();
    ctx.rotate(a + Math.sin(t * 2 + o.seed + n) * 0.04);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(28, -26, 62, 4);
    ctx.quadraticCurveTo(30, 0, 0, 8);
    ctx.fillStyle = n % 2 ? '#35b46a' : '#51cc72';
    ctx.fill();
    outline(ctx, 2);
    ctx.restore();
  });
  for (const [cx, cy] of [[-7, 7], [7, 9], [1, 0]]) {
    ellipse(ctx, cx, cy, 8, 8, '#9a5a30');
    outline(ctx, 2);
  }
  ctx.restore();
}

function drawRock(ctx, o) {
  drawShadow(ctx, o.x + 5, o.y + o.r * 0.7, o.r * 1.15);
  const r = o.r;
  ctx.beginPath();
  ctx.moveTo(o.x - r, o.y + r * 0.6);
  ctx.quadraticCurveTo(o.x - r * 1.05, o.y - r * 0.6, o.x - r * 0.3, o.y - r);
  ctx.quadraticCurveTo(o.x + r * 0.5, o.y - r * 1.15, o.x + r * 0.95, o.y - r * 0.2);
  ctx.quadraticCurveTo(o.x + r * 1.15, o.y + r * 0.7, o.x + r * 0.6, o.y + r * 0.8);
  ctx.closePath();
  const g = ctx.createLinearGradient(o.x, o.y - r, o.x, o.y + r);
  g.addColorStop(0, '#c4c1e0');
  g.addColorStop(1, '#8581ad');
  ctx.fillStyle = g;
  ctx.fill();
  outline(ctx);
  ellipse(ctx, o.x - r * 0.25, o.y - r * 0.55, r * 0.32, r * 0.16, 'rgba(255,255,255,.55)', -0.4);
  ellipse(ctx, o.x + r * 0.3, o.y - r * 0.8, r * 0.4, r * 0.2, '#6cc063', 0.3);
}

function drawCastle(ctx, o, t) {
  drawShadow(ctx, o.x + 4, o.y + 22, 44);
  ctx.save();
  ctx.translate(o.x, o.y);
  const tower = (x, y, w, h) => {
    blob(ctx, x, y, w, h, 4);
    ctx.fillStyle = '#f2b866';
    ctx.fill();
    outline(ctx);
    for (let k = 0; k < 3; k++) {
      blob(ctx, x + k * (w / 3) + 1, y - 7, w / 3 - 3, 10, 2);
      ctx.fill();
      outline(ctx, 2);
    }
  };
  tower(-32, -10, 22, 36);
  tower(10, -10, 22, 36);
  tower(-15, -26, 30, 52);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(0, 14, 8, Math.PI, 0);
  ctx.rect(-8, 14, 16, 12);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -32);
  ctx.lineTo(0, -54);
  ctx.stroke();
  const flap = Math.sin(t * 5 + o.seed) * 3;
  ctx.beginPath();
  ctx.moveTo(1, -54);
  ctx.quadraticCurveTo(12, -54 + flap, 22, -48);
  ctx.lineTo(1, -42);
  ctx.fillStyle = '#ff5d7a';
  ctx.fill();
  ctx.restore();
}

function drawPool(ctx, o, t) {
  ellipse(ctx, o.x, o.y + 3, o.r + 7, o.r * 0.82 + 6, '#c98e58');
  ellipse(ctx, o.x, o.y, o.r + 5, o.r * 0.82 + 4, '#f6c98a');
  outline(ctx, 2);
  ellipse(ctx, o.x, o.y, o.r - 3, o.r * 0.7, '#35c6de');
  outline(ctx, 2);
  const p = (t * 0.6 + o.seed) % 1;
  ctx.beginPath();
  ctx.ellipse(o.x - 6, o.y + 2, 6 + p * 20, 3 + p * 11, 0, 0, TAU);
  ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - p)})`;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Little fish
  const fx = o.x + Math.sin(t + o.seed) * 16;
  const dir = Math.cos(t + o.seed) >= 0 ? 1 : -1;
  ellipse(ctx, fx, o.y + 6, 7, 4, '#ff9d4d');
  ctx.beginPath();
  ctx.moveTo(fx - 6 * dir, o.y + 6);
  ctx.lineTo(fx - 12 * dir, o.y + 2);
  ctx.lineTo(fx - 12 * dir, o.y + 10);
  ctx.fillStyle = '#ff9d4d';
  ctx.fill();
}

// ---------- Actors ----------

export function drawPip(ctx, p, t) {
  const speed = Math.hypot(p.vx, p.vy);
  const moving = speed > 30;
  const bob = moving ? Math.abs(Math.sin(p.walk * 1.6)) * 5 : Math.sin(t * 2.6) * 1.5;
  drawShadow(ctx, p.x, p.y + 17, 21 - bob * 0.6, 8);
  if (p.invulnerable > 0 && p.stun <= 0 && Math.floor(t * 12) % 2 === 0) return;

  ctx.save();
  ctx.translate(p.x, p.y - bob);
  const squash = moving ? Math.sin(p.walk * 3.2) * 0.05 : Math.sin(t * 2.6) * 0.02;
  ctx.scale((p.facing < 0 ? -1 : 1) * (1 + squash), 1 - squash);
  if (p.stun > 0) ctx.rotate(Math.sin(t * 30) * 0.18);

  // Tail
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, 8);
  ctx.quadraticCurveTo(-30, 12, -29, -4 + Math.sin(t * 6) * 4);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 13;
  ctx.stroke();
  ctx.strokeStyle = '#9b5b3c';
  ctx.lineWidth = 8.5;
  ctx.stroke();
  // Feet
  const stepOffset = moving ? Math.sin(p.walk * 1.6) * 5 : 0;
  for (const [fx, s] of [[-8, 1], [9, -1]]) {
    ellipse(ctx, fx + stepOffset * s, 17, 7.5, 5, '#7b442e');
    outline(ctx, 2);
  }
  // Body and belly
  ellipse(ctx, 0, 3, 16, 17, '#b06c46');
  outline(ctx);
  ellipse(ctx, 3, 7, 10, 11, '#ffe3bd');
  // Scarf
  blob(ctx, -14, -8, 29, 8, 4);
  ctx.fillStyle = '#ff5d7a';
  ctx.fill();
  outline(ctx, 2);
  ctx.beginPath();
  ctx.moveTo(-10, -2);
  ctx.lineTo(-22, 3 + Math.sin(t * 9) * (moving ? 3 : 1));
  ctx.lineTo(-13, 7);
  ctx.closePath();
  ctx.fill();
  outline(ctx, 2);
  // Ears and head
  for (const ex of [-13, 14]) {
    ellipse(ctx, ex, -29, 6, 6, '#b06c46');
    outline(ctx, 2);
    ellipse(ctx, ex, -29, 2.6, 2.6, '#ff9fae');
  }
  ellipse(ctx, 1, -20, 18, 15.5, '#b06c46');
  outline(ctx);
  ellipse(ctx, 5, -15, 12.5, 9.5, '#ffe3bd');
  // Face
  const blink = Math.sin(t * 1.7) > 0.985;
  for (const ex of [0, 12]) {
    if (p.stun > 0) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ex - 3, -24);
      ctx.lineTo(ex + 3, -18);
      ctx.moveTo(ex + 3, -24);
      ctx.lineTo(ex - 3, -18);
      ctx.stroke();
    } else {
      ellipse(ctx, ex, -21, 3, blink ? 0.6 : 3.8, INK);
      if (!blink) ellipse(ctx, ex + 1, -22.4, 1.1, 1.1, '#fff');
    }
  }
  ellipse(ctx, 7, -15.5, 3.4, 2.4, INK);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(4.5, -13, 3, 0.1, Math.PI - 0.5);
  ctx.arc(9.5, -13, 3, 0.5, Math.PI - 0.1);
  ctx.stroke();
  ellipse(ctx, -6, -14, 3.4, 2.2, 'rgba(255,100,130,.45)');
  ellipse(ctx, 17, -14, 3, 2.2, 'rgba(255,100,130,.45)');
  // Leaf cap
  ctx.save();
  ctx.translate(-1, -34);
  ctx.rotate(-0.25 + Math.sin(t * 3) * 0.06);
  ctx.beginPath();
  ctx.moveTo(-15, 2);
  ctx.quadraticCurveTo(-4, -17, 18, -6);
  ctx.quadraticCurveTo(4, 8, -15, 2);
  ctx.fillStyle = '#4fca6c';
  ctx.fill();
  outline(ctx, 2);
  ctx.beginPath();
  ctx.moveTo(-13, 1);
  ctx.quadraticCurveTo(0, -5, 14, -6);
  ctx.strokeStyle = '#2a8a4a';
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  if (p.stun > 0) {
    for (let k = 0; k < 3; k++) {
      const a = t * 8 + (k * TAU) / 3;
      ctx.save();
      ctx.translate(p.x + Math.cos(a) * 20, p.y - 48 + Math.sin(a) * 6);
      starPath(ctx, 6);
      ctx.fillStyle = '#ffe14a';
      ctx.fill();
      outline(ctx, 1.5);
      ctx.restore();
    }
  }
}

function drawCrab(ctx, c, t) {
  const step = Math.sin(t * 14 + c.y);
  drawShadow(ctx, c.x, c.y + 13, 22, 7);
  ctx.save();
  ctx.translate(c.x, c.y - Math.abs(step) * 2);
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.moveTo(side * 11, 2 + k * 3);
      ctx.lineTo(side * (22 + k), 8 + k * 4 + step * side * (k % 2 ? 2 : -2));
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(side * 21, -11);
    ctx.rotate(side * (0.3 + step * 0.15));
    ctx.beginPath();
    ctx.arc(0, 0, 8, -1.1, -2.0 + TAU);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fillStyle = '#ff6b4a';
    ctx.fill();
    outline(ctx, 2);
    ctx.restore();
  }
  ellipse(ctx, 0, 1, 17, 12.5, '#ff6b4a');
  outline(ctx);
  ellipse(ctx, -5, -4, 6, 3, 'rgba(255,255,255,.35)', -0.3);
  for (const ex of [-6, 6]) {
    ellipse(ctx, ex, -13, 5, 5.5, '#fff');
    outline(ctx, 2);
    ellipse(ctx, ex + Math.sign(c.vx) * 1.5, -12, 2.2, 2.2, INK);
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-10, -20);
  ctx.lineTo(-3, -18);
  ctx.moveTo(10, -20);
  ctx.lineTo(3, -18);
  ctx.moveTo(-4, 6);
  ctx.quadraticCurveTo(0, 3, 4, 6);
  ctx.stroke();
  ctx.restore();
}

function drawCoconut(ctx, c) {
  drawShadow(ctx, c.x, c.y + 15, 17, 6);
  ctx.save();
  ctx.translate(c.x, c.y - Math.abs(Math.sin(c.x * 0.035)) * 9);
  ctx.rotate(c.x / 17);
  ellipse(ctx, 0, 0, 16, 16, '#8a4f2d');
  outline(ctx);
  ctx.strokeStyle = 'rgba(255,210,160,.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0.4, 2.2);
  ctx.stroke();
  for (const [x, y] of [[-4, -5], [5, -4], [1, 3]]) ellipse(ctx, x, y, 2.3, 2.3, INK);
  ctx.restore();
}

function drawWarning(ctx, c, w, t) {
  const x = c.vx > 0 ? 34 : w - 34;
  const s = 1 + Math.sin(t * 16) * 0.14;
  ctx.save();
  ctx.setLineDash([10, 12]);
  ctx.lineDashOffset = -t * 60 * Math.sign(c.vx);
  ctx.strokeStyle = 'rgba(255,80,90,.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(20, c.y);
  ctx.lineTo(w - 20, c.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.translate(x, c.y);
  ctx.scale(s, s);
  ellipse(ctx, 0, 0, 17, 17, '#ff4f63');
  outline(ctx);
  ctx.fillStyle = '#fff';
  blob(ctx, -3, -10, 6, 13, 3);
  ctx.fill();
  ellipse(ctx, 0, 9, 3.2, 3.2, '#fff');
  ctx.restore();
}

export function drawStar(ctx, s, t) {
  const gold = s.kind === 'gold';
  const pop = Math.min(1, s.age * 4);
  const y = s.y + Math.sin(t * 3 + s.x) * 4;
  drawShadow(ctx, s.x, s.y + 18, s.r * 0.8, 4.5);
  if (gold && s.life - s.age < 2 && Math.floor(t * 10) % 2 === 0) return;
  ctx.save();
  ctx.translate(s.x, y - 3);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, s.r * 2.2);
  glow.addColorStop(0, gold ? 'rgba(255,255,210,.95)' : 'rgba(255,250,170,.75)');
  glow.addColorStop(1, 'rgba(255,240,120,0)');
  ellipse(ctx, 0, 0, s.r * 2.2, s.r * 2.2, glow);
  ctx.scale(pop, pop);
  ctx.rotate(Math.sin(t * 2 + s.y) * 0.22);
  ctx.lineJoin = 'round';
  starPath(ctx, s.r + 3, 0.58);
  ctx.fillStyle = gold ? '#ff9f1c' : '#ffd93d';
  ctx.fill();
  outline(ctx);
  starPath(ctx, s.r * 0.55, 0.6);
  ctx.fillStyle = gold ? '#fff06a' : '#fff3a0';
  ctx.fill();
  ctx.restore();
  if (gold) {
    for (let k = 0; k < 4; k++) {
      const a = t * 3 + (k * TAU) / 4;
      ctx.save();
      ctx.translate(s.x + Math.cos(a) * (s.r + 14), y + Math.sin(a) * (s.r + 9));
      starPath(ctx, 4, 0.35);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.restore();
    }
  }
}

// ---------- Frame composition ----------

const SCENERY = { palm: drawPalm, rock: drawRock, castle: drawCastle, pool: drawPool };

export function drawScene(ctx, state, background, t) {
  const { w, h, player } = state;
  ctx.drawImage(background, 0, 0, w, h);
  // The island is painted into the cache; waves live only in the sea around it.
  ctx.save();
  const i = islandRect(w, h);
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.roundRect(i.x, i.y, i.w, i.h + 10, i.r);
  ctx.clip('evenodd');
  paintWaves(ctx, w, h, t);
  ctx.restore();

  for (const o of state.obstacles) if (o.type === 'pool') drawPool(ctx, o, t);

  // Painter's order by ground position gives a sense of depth.
  const items = [];
  for (const o of state.obstacles) {
    if (o.type !== 'pool') items.push({ y: o.y, draw: () => SCENERY[o.type](ctx, o, t, player) });
  }
  for (const s of state.stars) items.push({ y: s.y, draw: () => drawStar(ctx, s, t) });
  for (const c of state.hazards) {
    if (c.type === 'crab') items.push({ y: c.y, draw: () => drawCrab(ctx, c, t) });
    else if (!(c.warn > 0)) items.push({ y: c.y, draw: () => drawCoconut(ctx, c) });
  }
  items.push({ y: player.y, draw: () => drawPip(ctx, player, t) });
  items.sort((a, b) => a.y - b.y);
  for (const item of items) item.draw();

  for (const c of state.hazards) if (c.warn > 0) drawWarning(ctx, c, w, t);
}

// ---------- Effects ----------

export function createEffects(reducedMotion = false) {
  let particles = [];
  let texts = [];
  let shake = 0;

  const burst = (x, y, colors, count) => {
    for (let k = 0; k < count; k++) {
      const a = (k / count) * TAU + Math.random() * 0.4;
      const v = 60 + Math.random() * 160;
      particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
        life: 0.6 + Math.random() * 0.3, age: 0, r: 3 + Math.random() * 4,
        color: colors[k % colors.length],
      });
    }
  };

  return {
    handle(event) {
      if (event.type === 'star' || event.type === 'gold') {
        burst(event.x, event.y, ['#ffd93d', '#fff', '#ff9f1c'], event.type === 'gold' ? 26 : 12);
        texts.push({
          x: event.x, y: event.y - 18, age: 0,
          text: `+${event.points}${event.multiplier > 1 ? `  x${event.multiplier}` : ''}`,
          color: '#fff06a',
        });
      } else if (event.type === 'hit') {
        burst(event.x, event.y, ['#ff5d7a', '#fff', '#ff9d4d'], 16);
        texts.push({ x: event.x, y: event.y - 40, age: 0, text: event.lost ? `-${event.lost}` : 'Ouch!', color: '#ff8494' });
        if (!reducedMotion) shake = 0.35;
      }
    },
    update(dt) {
      for (const p of particles) {
        p.age += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 340 * dt;
      }
      particles = particles.filter((p) => p.age < p.life);
      for (const s of texts) {
        s.age += dt;
        s.y -= 46 * dt;
      }
      texts = texts.filter((s) => s.age < 1);
      shake = Math.max(0, shake - dt);
    },
    offset() {
      if (!shake) return [0, 0];
      return [(Math.random() - 0.5) * shake * 26, (Math.random() - 0.5) * shake * 26];
    },
    draw(ctx) {
      for (const p of particles) {
        ctx.save();
        ctx.globalAlpha = 1 - p.age / p.life;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.age * 8);
        starPath(ctx, p.r, 0.45);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.restore();
      }
      ctx.save();
      ctx.font = '26px "Lilita One", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      for (const s of texts) {
        ctx.globalAlpha = Math.min(1, (1 - s.age) * 2);
        ctx.lineWidth = 5;
        ctx.strokeStyle = INK;
        ctx.strokeText(s.text, s.x, s.y);
        ctx.fillStyle = s.color;
        ctx.fillText(s.text, s.x, s.y);
      }
      ctx.restore();
    },
  };
}
