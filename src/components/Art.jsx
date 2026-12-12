import { useEffect, useRef } from 'react';
import { drawPip, drawStar } from '../game/render.js';

export function Icon({ name }) {
  const paths = {
    sound: <path d="M4 9v6h4l5 4V5L8 9H4zm12-1a5 5 0 0 1 0 8M18.5 5a9 9 0 0 1 0 14" />,
    mute: <path d="M4 9v6h4l5 4V5L8 9H4zm12 0 6 6m0-6-6 6" />,
    pause: <path d="M8 5v14M16 5v14" />,
    play: <path d="M7 4l13 8-13 8z" fill="currentColor" />,
    restart: <path d="M4 12a8 8 0 1 0 2.5-5.8M5 3v5h5" />,
    home: <path d="M3 11l9-8 9 8M6 9v11h12V9" />,
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

export function Starfruit({ filled = true }) {
  return (
    <svg className={`starfruit${filled ? '' : ' empty'}`} viewBox="0 0 40 40" aria-hidden="true">
      <path d="M20 3l5 11.200 12 1.300-9 8.200 2.600 12-10.600-6.200-10.600 6.200 2.600-12-9-8.200 12-1.300z" />
    </svg>
  );
}

/** Animated close-up of Pip, using the same art as the game. */
export function PipPortrait() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    let frame = 0;
    const loop = (now) => {
      const t = now / 1000;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(3, 0, 0, 3, 0, 0);
      drawStar(ctx, { x: 26, y: 40, r: 11, kind: 'star', age: 1, life: Infinity }, t);
      drawStar(ctx, { x: 118, y: 24, r: 8, kind: 'star', age: 1, life: Infinity }, t + 1);
      drawPip(ctx, { x: 74, y: 58, vx: 0, vy: 0, walk: 0, facing: 1, stun: 0, invulnerable: 0 }, t);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);
  return <canvas ref={ref} className="portrait" width="432" height="246" role="img" aria-label="Pip the otter waving a leaf cap among starfruit" />;
}
