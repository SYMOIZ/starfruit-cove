import { useEffect, useRef } from 'react';
import { createGame, step, worldSizeFor } from '../game/engine.js';
import { createEffects, drawScene, paintBackground } from '../game/render.js';
import { createInput } from '../game/input.js';

const randomSeed = () => Math.floor(Math.random() * 2 ** 31);

/**
 * Owns the canvas and the animation loop. `phase` is one of
 * menu | countdown | playing | paused | over; a new `round` builds a new island.
 */
export default function GameStage({ phase, round, audio, onHud, onEnd }) {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const knobRef = useRef(null);
  const live = useRef({});
  live.current.phase = phase;
  live.current.onHud = onHud;
  live.current.onEnd = onEnd;

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const background = document.createElement('canvas');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const L = live.current;

    const paint = () => {
      const { game, scale } = L;
      background.width = Math.round(game.w * scale);
      background.height = Math.round(game.h * scale);
      const bg = background.getContext('2d');
      bg.setTransform(scale, 0, 0, scale, 0, 0);
      paintBackground(bg, game.w, game.h);
    };

    const fit = () => {
      const { width, height } = stage.getBoundingClientRect();
      if (!width || !height) return;
      const { game } = L;
      const k = Math.min(width / game.w, height / game.h);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      L.scale = k * dpr;
      canvas.style.width = `${game.w * k}px`;
      canvas.style.height = `${game.h * k}px`;
      canvas.width = Math.round(game.w * L.scale);
      canvas.height = Math.round(game.h * L.scale);
      paint();
    };

    L.newGame = () => {
      const { width, height } = stage.getBoundingClientRect();
      L.game = createGame({ ...worldSizeFor(width / height), seed: randomSeed() });
      L.effects = createEffects(reduced);
      L.hud = '';
      L.ended = false;
      fit();
    };
    L.newGame();

    const input = createInput(stage, (stick) => {
      const el = knobRef.current;
      if (!stick || L.phase !== 'playing') {
        el.style.opacity = 0;
        return;
      }
      const box = stage.getBoundingClientRect();
      el.style.opacity = 1;
      el.style.transform = `translate(${stick.ox - box.left}px, ${stick.oy - box.top}px)`;
      el.firstChild.style.transform = `translate(${stick.x * 40}px, ${stick.y * 40}px)`;
    });
    L.input = input;

    const observer = new ResizeObserver(() => {
      // While on the menu, rebuild so the island matches the new screen shape.
      if (L.phase === 'menu') L.newGame();
      else fit();
    });
    observer.observe(stage);
    document.fonts?.load('26px "Lilita One"').catch(() => {});

    let last = performance.now();
    let clock = 0;
    let frame = 0;
    const loop = (now) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (L.phase !== 'paused') clock += dt;
      const { game, effects } = L;

      if (L.phase === 'playing') {
        for (const event of step(game, input.read(), dt)) {
          effects.handle(event);
          if (event.type === 'star') audio.play('star', event.combo);
          else audio.play(event.type);
        }
        const hud = {
          score: game.score,
          time: Math.ceil(game.timeLeft),
          stars: game.collected,
          combo: Math.min(3, game.combo),
        };
        const key = `${hud.score}|${hud.time}|${hud.stars}|${hud.combo}`;
        if (key !== L.hud) {
          L.hud = key;
          L.onHud(hud);
        }
        if (game.over && !L.ended) {
          L.ended = true;
          knobRef.current.style.opacity = 0;
          L.onEnd({ score: game.score, stars: game.collected, hits: game.hits, bestCombo: game.bestCombo });
        }
      }
      if (L.phase !== 'paused') effects.update(dt);

      const [sx, sy] = effects.offset();
      ctx.setTransform(L.scale, 0, 0, L.scale, sx * L.scale, sy * L.scale);
      drawScene(ctx, game, background, clock);
      effects.draw(ctx);
    };
    frame = requestAnimationFrame(loop);

    // Exposed for local debugging only; stripped from production builds.
    if (import.meta.env.DEV) window.__cove = L;

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      input.dispose();
    };
  }, [audio]);

  const firstRound = useRef(true);
  useEffect(() => {
    if (firstRound.current) {
      firstRound.current = false;
      return;
    }
    live.current.input.reset();
    live.current.newGame();
  }, [round]);

  return (
    <div className="stage" ref={stageRef}>
      <canvas ref={canvasRef} role="img" aria-label="Starfruit Cove island playfield" />
      <div className="joystick" ref={knobRef} aria-hidden="true">
        <span />
      </div>
    </div>
  );
}
