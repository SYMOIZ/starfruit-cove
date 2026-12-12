import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createGame, step, worldSizeFor, rankFor, ROUND_SECONDS, STARS_ON_FIELD, PLAYER_RADIUS,
} from '../src/game/engine.js';
import { keyVector } from '../src/game/input.js';

const idle = { x: 0, y: 0 };
const run = (game, input, seconds) => {
  const events = [];
  for (let i = 0; i < Math.round(seconds * 60); i++) events.push(...step(game, input, 1 / 60));
  return events;
};
const bare = () => {
  const g = createGame({ seed: 3 });
  g.obstacles = [];
  g.hazards = [];
  g.stars = [];
  g.coconutTimer = g.crabTimer = g.goldTimer = 999;
  return g;
};

test('arrows and WASD map to the same directions', () => {
  for (const [a, b] of [['ArrowUp', 'KeyW'], ['ArrowDown', 'KeyS'], ['ArrowLeft', 'KeyA'], ['ArrowRight', 'KeyD']]) {
    assert.deepEqual(keyVector([a]), keyVector([b]));
  }
  assert.deepEqual(keyVector(['KeyD', 'ArrowRight', 'KeyW']), { x: 1, y: -1 });
  assert.deepEqual(keyVector(['KeyA', 'KeyD']), { x: 0, y: 0 });
});

test('diagonal movement is not faster than straight movement', () => {
  const a = bare();
  const b = bare();
  const sa = { ...a.player };
  const sb = { ...b.player };
  run(a, { x: 1, y: 0 }, 0.4);
  run(b, { x: 1, y: 1 }, 0.4);
  const da = Math.hypot(a.player.x - sa.x, a.player.y - sa.y);
  const db = Math.hypot(b.player.x - sb.x, b.player.y - sb.y);
  assert.ok(Math.abs(da - db) < 1);
});

test('player cannot leave the island', () => {
  for (const input of [{ x: -1, y: -1 }, { x: 1, y: 1 }]) {
    const g = bare();
    run(g, input, 8);
    assert.ok(g.player.x >= g.bounds.left && g.player.x <= g.bounds.right);
    assert.ok(g.player.y >= g.bounds.top && g.player.y <= g.bounds.bottom);
  }
});

test('obstacles are solid', () => {
  const g = bare();
  g.obstacles = [{ type: 'rock', x: g.player.x + 100, y: g.player.y, r: 30 }];
  run(g, { x: 1, y: 0 }, 2);
  const gap = Math.hypot(g.player.x - g.obstacles[0].x, g.player.y - g.obstacles[0].y);
  assert.ok(gap >= 30 + PLAYER_RADIUS - 0.01);
  assert.ok(g.player.x < g.obstacles[0].x);
});

test('collecting stars scores with a capped combo and respawns', () => {
  const g = bare();
  const put = () => g.stars.push({ x: g.player.x, y: g.player.y, r: 15, kind: 'star', age: 0, life: Infinity });
  const points = [];
  for (let i = 0; i < 4; i++) {
    put();
    points.push(step(g, idle, 1 / 60).find((e) => e.type === 'star').points);
    g.stars = [];
  }
  assert.deepEqual(points, [10, 20, 30, 30]);
  assert.equal(g.score, 90);
  assert.equal(g.collected, 4);
  run(g, idle, 3);
  assert.equal(g.combo, 0);
  put();
  step(g, idle, 1 / 60);
  assert.equal(g.stars.length, 1, 'a collected star is replaced');
});

test('hazards knock back, cost points once, and never make the score negative', () => {
  const g = bare();
  g.score = 30;
  const crab = () => ({ type: 'crab', x: g.player.x + 5, y: g.player.y, r: 17, vx: 0, vy: 0, age: 0 });
  g.hazards = [crab()];
  const events = step(g, idle, 1 / 60);
  assert.equal(events.filter((e) => e.type === 'hit').length, 1);
  assert.equal(g.score, 10);
  g.hazards = [crab()];
  step(g, idle, 1 / 60);
  assert.equal(g.score, 10, 'invulnerable right after a hit');
  g.player.invulnerable = 0;
  g.hazards = [crab()];
  step(g, idle, 1 / 60);
  assert.equal(g.score, 0);
});

test('round lasts 60 seconds, ticks down the last ten, then freezes', () => {
  const g = createGame({ seed: 11 });
  const events = run(g, idle, ROUND_SECONDS - 1);
  assert.equal(g.over, false);
  assert.ok(Math.abs(g.timeLeft - 1) < 0.01, `one second left, got ${g.timeLeft}`);
  events.push(...run(g, idle, 2));
  assert.equal(g.over, true);
  assert.equal(g.timeLeft, 0);
  assert.equal(events.filter((e) => e.type === 'end').length, 1);
  assert.equal(events.filter((e) => e.type === 'tick').length, 10);
  const x = g.player.x;
  assert.deepEqual(step(g, { x: 1, y: 0 }, 0.05), []);
  assert.equal(g.player.x, x);
});

test('restarting gives a fresh game', () => {
  const g = createGame({ seed: 5 });
  assert.equal(g.score, 0);
  assert.equal(g.timeLeft, ROUND_SECONDS);
  assert.equal(g.stars.length, STARS_ON_FIELD);
});

test('generated levels are fair on every screen shape', () => {
  for (const aspect of [0.45, 0.62, 1, 1.6, 2.4]) {
    const { w, h } = worldSizeFor(aspect);
    for (let seed = 1; seed <= 200; seed++) {
      const g = createGame({ w, h, seed });
      assert.ok(g.obstacles.length >= 6, `seed ${seed} at ${w}x${h} placed ${g.obstacles.length}`);
      for (const s of g.stars) {
        for (const o of g.obstacles) assert.ok(Math.hypot(s.x - o.x, s.y - o.y) >= o.r + 20);
      }
    }
  }
});

test('rank thresholds', () => {
  assert.deepEqual([0, 150, 450, 900].map((s) => rankFor(s).stars), [0, 1, 2, 3]);
});
