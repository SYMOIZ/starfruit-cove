// Pure game simulation. No DOM access, so it runs under `node --test`.

export const ROUND_SECONDS = 60;
export const PLAYER_RADIUS = 19;
export const PLAYER_SPEED = 275;
export const STARS_ON_FIELD = 5;
export const COMBO_WINDOW = 2.6;
export const HIT_PENALTY = 20;

const STUN_TIME = 0.45;
const INVULNERABLE_TIME = 1.6;

export function worldSizeFor(aspect) {
  // Keep a roughly constant play area while matching the screen's shape.
  const a = Math.min(1.75, Math.max(0.5, aspect || 1.6));
  const area = 560000;
  const w = Math.round(Math.sqrt(area * a));
  return { w, h: Math.round(area / w) };
}

export function mulberry32(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

export function boundsFor(w, h) {
  return { left: 58, right: w - 58, top: 118, bottom: h - 56 };
}

function placeObstacles(rng, w, h, bounds) {
  const specs = [
    ['palm', 20], ['palm', 20], ['palm', 20],
    ['rock', 29], ['rock', 24], ['rock', 33],
    ['castle', 32], ['pool', 40],
  ];
  const obstacles = [];
  const spawn = { x: w / 2, y: (bounds.top + bounds.bottom) / 2 };
  for (const [type, r] of specs) {
    for (let attempt = 0; attempt < 300; attempt++) {
      // The margin keeps a player-sized gap between obstacles and the shore.
      const m = r + PLAYER_RADIUS * 2 + 8;
      const x = bounds.left + m + rng() * Math.max(1, bounds.right - bounds.left - m * 2);
      const y = bounds.top + m + rng() * Math.max(1, bounds.bottom - bounds.top - m * 2);
      if (dist(x, y, spawn.x, spawn.y) < r + 100) continue;
      if (obstacles.some((o) => dist(x, y, o.x, o.y) < o.r + r + PLAYER_RADIUS * 2 + 26)) continue;
      obstacles.push({ type, x, y, r, seed: rng() * 1000 });
      break;
    }
  }
  return obstacles;
}

function randomFreeSpot(state, clearance) {
  const { bounds, rng, obstacles, player, stars } = state;
  let spot = { x: bounds.left + 30, y: bounds.top + 30 };
  for (let attempt = 0; attempt < 200; attempt++) {
    const x = bounds.left + 12 + rng() * (bounds.right - bounds.left - 24);
    const y = bounds.top + 12 + rng() * (bounds.bottom - bounds.top - 24);
    spot = { x, y };
    if (obstacles.some((o) => dist(x, y, o.x, o.y) < o.r + clearance)) continue;
    if (dist(x, y, player.x, player.y) < 120) continue;
    if (stars.some((s) => dist(x, y, s.x, s.y) < 80)) continue;
    break;
  }
  return spot;
}

function spawnStar(state, kind) {
  const spot = randomFreeSpot(state, 28);
  state.stars.push({
    ...spot,
    kind,
    r: kind === 'gold' ? 19 : 15,
    age: 0,
    life: kind === 'gold' ? 6.5 : Infinity,
  });
}

function spawnCrab(state) {
  const { bounds, rng } = state;
  const fromLeft = rng() < 0.5;
  let y = 0;
  for (let attempt = 0; attempt < 60; attempt++) {
    y = bounds.top + 30 + rng() * (bounds.bottom - bounds.top - 60);
    if (state.hazards.every((c) => c.type !== 'crab' || Math.abs(c.y - y) > 90)) break;
  }
  state.hazards.push({
    type: 'crab',
    x: fromLeft ? bounds.left : bounds.right,
    y,
    r: 17,
    vx: (fromLeft ? 1 : -1) * (70 + rng() * 55),
    vy: 0,
    age: 0,
  });
}

function spawnCoconut(state) {
  const { rng, w, bounds, player } = state;
  const fromLeft = rng() < 0.5;
  // Aim near where the player is now, with some scatter.
  const y = clamp(player.y + (rng() - 0.5) * 160, bounds.top + 10, bounds.bottom - 10);
  const speed = 215 + Math.min(state.elapsed, 60) * 2.2;
  state.hazards.push({
    type: 'coconut',
    x: fromLeft ? -30 : w + 30,
    y,
    r: 16,
    vx: (fromLeft ? 1 : -1) * speed,
    vy: 0,
    warn: 1.0,
    age: 0,
  });
}

export function createGame({ w = 960, h = 584, seed = 1 } = {}) {
  const rng = mulberry32(seed);
  const bounds = boundsFor(w, h);
  const state = {
    w,
    h,
    bounds,
    rng,
    elapsed: 0,
    timeLeft: ROUND_SECONDS,
    over: false,
    score: 0,
    collected: 0,
    hits: 0,
    combo: 0,
    bestCombo: 0,
    comboTimer: 0,
    goldTimer: 9,
    coconutTimer: 7,
    crabTimer: 18,
    player: {
      x: w / 2,
      y: (bounds.top + bounds.bottom) / 2,
      vx: 0,
      vy: 0,
      r: PLAYER_RADIUS,
      facing: 1,
      walk: 0,
      stun: 0,
      invulnerable: 0,
    },
    obstacles: [],
    stars: [],
    hazards: [],
  };
  state.obstacles = placeObstacles(rng, w, h, bounds);
  for (let i = 0; i < STARS_ON_FIELD; i++) spawnStar(state, 'star');
  // Opening stars are already "popped in", so they show behind the menu.
  for (const s of state.stars) s.age = 1;
  spawnCrab(state);
  spawnCrab(state);
  return state;
}

export function resolveObstacles(player, obstacles, bounds) {
  for (let pass = 0; pass < 2; pass++) {
    for (const o of obstacles) {
      const dx = player.x - o.x;
      const dy = player.y - o.y;
      const d = Math.hypot(dx, dy) || 0.0001;
      const min = o.r + player.r;
      if (d >= min) continue;
      const nx = dx / d;
      const ny = dy / d;
      player.x = o.x + nx * min;
      player.y = o.y + ny * min;
      const into = player.vx * nx + player.vy * ny;
      if (into < 0) {
        player.vx -= into * nx;
        player.vy -= into * ny;
      }
    }
    player.x = clamp(player.x, bounds.left, bounds.right);
    player.y = clamp(player.y, bounds.top, bounds.bottom);
  }
}

function movePlayer(state, input, dt) {
  const p = state.player;
  let ix = input.x || 0;
  let iy = input.y || 0;
  const len = Math.hypot(ix, iy);
  if (len > 1) {
    ix /= len;
    iy /= len;
  }
  if (p.stun > 0) {
    // Knockback slides out while controls are ignored.
    const drag = Math.exp(-5 * dt);
    p.vx *= drag;
    p.vy *= drag;
  } else {
    const k = 1 - Math.exp(-16 * dt);
    p.vx += (ix * PLAYER_SPEED - p.vx) * k;
    p.vy += (iy * PLAYER_SPEED - p.vy) * k;
    if (Math.abs(ix) > 0.15) p.facing = Math.sign(ix);
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  resolveObstacles(p, state.obstacles, state.bounds);
  p.walk += Math.hypot(p.vx, p.vy) * dt * 0.06;
  p.stun = Math.max(0, p.stun - dt);
  p.invulnerable = Math.max(0, p.invulnerable - dt);
}

function moveHazards(state, dt) {
  const { bounds, obstacles, w } = state;
  for (const h of state.hazards) {
    h.age += dt;
    if (h.type === 'coconut') {
      if (h.warn > 0) h.warn -= dt;
      else h.x += h.vx * dt;
      continue;
    }
    h.x += h.vx * dt;
    if (h.x <= bounds.left) h.vx = Math.abs(h.vx);
    if (h.x >= bounds.right) h.vx = -Math.abs(h.vx);
    for (const o of obstacles) {
      // Crabs turn around when they bump into scenery.
      if (dist(h.x, h.y, o.x, o.y) < o.r + h.r && (o.x - h.x) * h.vx > 0) h.vx = -h.vx;
    }
  }
  state.hazards = state.hazards.filter(
    (h) => h.type !== 'coconut' || (h.vx > 0 ? h.x < w + 60 : h.x > -60),
  );
}

function checkHazards(state, events) {
  const p = state.player;
  if (p.invulnerable > 0) return;
  for (const h of state.hazards) {
    if (h.warn > 0) continue;
    const d = dist(p.x, p.y, h.x, h.y);
    if (d >= p.r + h.r - 4) continue;
    const nx = d > 0.001 ? (p.x - h.x) / d : 1;
    const ny = d > 0.001 ? (p.y - h.y) / d : 0;
    p.vx = nx * 380;
    p.vy = ny * 380;
    p.stun = STUN_TIME;
    p.invulnerable = INVULNERABLE_TIME;
    const lost = Math.min(state.score, HIT_PENALTY);
    state.score -= lost;
    state.hits += 1;
    state.combo = 0;
    state.comboTimer = 0;
    events.push({ type: 'hit', x: p.x, y: p.y, lost });
    return;
  }
}

function collectStars(state, events) {
  const p = state.player;
  const kept = [];
  let replacements = 0;
  for (const s of state.stars) {
    if (dist(p.x, p.y, s.x, s.y) < p.r + s.r) {
      state.combo = state.comboTimer > 0 ? state.combo + 1 : 1;
      state.comboTimer = COMBO_WINDOW;
      state.bestCombo = Math.max(state.bestCombo, state.combo);
      const multiplier = Math.min(3, state.combo);
      const points = (s.kind === 'gold' ? 50 : 10) * multiplier;
      state.score += points;
      state.collected += 1;
      events.push({ type: s.kind, x: s.x, y: s.y, points, multiplier, combo: state.combo });
      if (s.kind === 'star') replacements += 1;
    } else if (s.age < s.life) {
      kept.push(s);
    }
  }
  state.stars = kept;
  for (let i = 0; i < replacements; i++) spawnStar(state, 'star');
}

/** Advance the simulation. Returns the events produced during this step. */
export function step(state, input, dt) {
  const events = [];
  if (state.over) return events;
  let remaining = Math.min(Math.max(dt, 0), 0.1);

  while (remaining > 1e-6 && !state.over) {
    const h = Math.min(remaining, 1 / 120);
    remaining -= h;

    const before = state.timeLeft;
    state.timeLeft = Math.max(0, before - h);
    state.elapsed += h;
    const second = Math.ceil(state.timeLeft);
    if (second < Math.ceil(before) && second > 0 && second <= 10) events.push({ type: 'tick', second });

    if (state.comboTimer > 0) {
      state.comboTimer -= h;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    movePlayer(state, input, h);
    moveHazards(state, h);
    for (const s of state.stars) s.age += h;
    collectStars(state, events);
    checkHazards(state, events);

    state.goldTimer -= h;
    if (state.goldTimer <= 0) {
      spawnStar(state, 'gold');
      state.goldTimer = 11 + state.rng() * 4;
      events.push({ type: 'goldSpawn' });
    }
    state.coconutTimer -= h;
    if (state.coconutTimer <= 0) {
      spawnCoconut(state);
      state.coconutTimer = Math.max(2.2, 5.5 - state.elapsed * 0.06) + state.rng();
      events.push({ type: 'warn' });
    }
    state.crabTimer -= h;
    if (state.crabTimer <= 0) {
      spawnCrab(state);
      state.crabTimer = 20;
    }

    if (state.timeLeft <= 0) {
      state.over = true;
      events.push({ type: 'end' });
    }
  }
  return events;
}

export function rankFor(score) {
  if (score >= 900) return { stars: 3, title: 'Cove Legend' };
  if (score >= 450) return { stars: 2, title: 'Tide Runner' };
  if (score >= 150) return { stars: 1, title: 'Shell Scout' };
  return { stars: 0, title: 'Beach Rookie' };
}
