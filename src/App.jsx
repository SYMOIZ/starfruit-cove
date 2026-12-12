import { useCallback, useEffect, useMemo, useState } from 'react';
import GameStage from './components/GameStage.jsx';
import { Icon, PipPortrait, Starfruit } from './components/Art.jsx';
import { createAudio } from './game/audio.js';
import { ROUND_SECONDS, rankFor } from './game/engine.js';

const FRESH_HUD = { score: 0, time: ROUND_SECONDS, stars: 0, combo: 0 };

const readStore = (key, fallback) => {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
};
const writeStore = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private mode: preferences just aren't kept */
  }
};

export default function App() {
  const audio = useMemo(createAudio, []);
  const [phase, setPhase] = useState('menu');
  const [round, setRound] = useState(0);
  const [count, setCount] = useState(3);
  const [hud, setHud] = useState(FRESH_HUD);
  const [result, setResult] = useState(null);
  const [best, setBest] = useState(() => Number(readStore('cove.best', 0)) || 0);
  const [muted, setMuted] = useState(() => readStore('cove.muted', '0') === '1');

  useEffect(() => {
    audio.setMuted(muted);
    writeStore('cove.muted', muted ? '1' : '0');
  }, [audio, muted]);

  const startRound = useCallback(() => {
    audio.unlock();
    audio.stopMusic();
    audio.play('click');
    setRound((r) => r + 1);
    setHud(FRESH_HUD);
    setResult(null);
    setCount(3);
    setPhase('countdown');
    document.activeElement?.blur?.();
  }, [audio]);

  const goHome = useCallback(() => {
    audio.stopMusic();
    audio.play('click');
    setRound((r) => r + 1);
    setHud(FRESH_HUD);
    setPhase('menu');
  }, [audio]);

  const pause = useCallback(() => {
    setPhase((p) => (p === 'playing' ? 'paused' : p));
  }, []);
  const resume = useCallback(() => {
    audio.play('click');
    setPhase((p) => (p === 'paused' ? 'playing' : p));
    document.activeElement?.blur?.();
  }, [audio]);

  // 3 · 2 · 1 · Go
  useEffect(() => {
    if (phase !== 'countdown') return undefined;
    audio.play(count > 0 ? 'count' : 'go');
    const id = setTimeout(() => {
      if (count > 0) setCount(count - 1);
      else setPhase('playing');
    }, count > 0 ? 700 : 450);
    return () => clearTimeout(id);
  }, [phase, count, audio]);

  useEffect(() => {
    if (phase === 'playing') audio.startMusic();
    else if (phase !== 'countdown') audio.stopMusic();
  }, [phase, audio]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'KeyM') setMuted((m) => !m);
      else if (e.code === 'KeyP' || e.code === 'Escape') {
        if (phase === 'playing') pause();
        else if (phase === 'paused') resume();
      } else if (e.code === 'KeyR' && (phase === 'playing' || phase === 'paused' || phase === 'over')) {
        startRound();
      } else if (e.code === 'Enter' && (phase === 'menu' || phase === 'over') && !e.target.closest?.('button, a')) {
        startRound();
      }
    };
    const onHide = () => document.hidden && pause();
    window.addEventListener('keydown', onKey);
    window.addEventListener('blur', pause);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('blur', pause);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [phase, pause, resume, startRound]);

  const handleEnd = useCallback(
    (summary) => {
      const record = summary.score > best;
      if (record) {
        setBest(summary.score);
        writeStore('cove.best', String(summary.score));
      }
      setResult({ ...summary, record });
      setPhase('over');
    },
    [best],
  );

  const inRound = phase === 'countdown' || phase === 'playing' || phase === 'paused';
  const rank = result && rankFor(result.score);

  return (
    <main className={`app phase-${phase}`}>
      <GameStage phase={phase} round={round} audio={audio} onHud={setHud} onEnd={handleEnd} />

      {inRound && (
        <header className="hud">
          <div className="chip score">
            <Starfruit />
            <div>
              <small>Score</small>
              <strong data-testid="score">{hud.score}</strong>
            </div>
            {hud.combo > 1 && <em key={hud.combo}>x{hud.combo}</em>}
          </div>
          <div className={`timer${hud.time <= 10 ? ' urgent' : ''}`} role="timer" aria-label={`${hud.time} seconds left`}>
            <svg viewBox="0 0 80 80" aria-hidden="true">
              <circle cx="40" cy="40" r="33" />
              <circle cx="40" cy="40" r="33" style={{ strokeDashoffset: 207.35 * (1 - hud.time / ROUND_SECONDS) }} />
            </svg>
            <strong data-testid="time">{hud.time}</strong>
          </div>
          <div className="actions">
            <button type="button" className="round" onClick={() => setMuted((m) => !m)} aria-label={muted ? 'Turn sound on' : 'Turn sound off'}>
              <Icon name={muted ? 'mute' : 'sound'} />
            </button>
            <button type="button" className="round" onClick={phase === 'paused' ? resume : pause} disabled={phase === 'countdown'} aria-label={phase === 'paused' ? 'Resume' : 'Pause'}>
              <Icon name={phase === 'paused' ? 'play' : 'pause'} />
            </button>
          </div>
        </header>
      )}

      {phase === 'countdown' && (
        <div className="countdown" aria-live="assertive">
          <span key={count}>{count > 0 ? count : 'Go!'}</span>
        </div>
      )}

      {phase === 'menu' && (
        <section className="overlay">
          <div className="card menu">
            <PipPortrait />
            <h1>
              <span>Starfruit</span> <span>Cove</span>
            </h1>
            <p className="tagline">Help Pip the otter gather fallen stars before the tide turns.</p>
            <ul className="rules">
              <li>
                <b>Collect</b> stars fast to build a x3 combo
              </li>
              <li>
                <b>Dodge</b> crabs and rolling coconuts
              </li>
              <li>
                <b>Grab</b> orange stars for a big bonus
              </li>
            </ul>
            <button type="button" className="btn primary" onClick={startRound}>
              <Icon name="play" /> Play
            </button>
            <p className="hint keys-hint">
              <kbd>WASD</kbd> or <kbd>Arrows</kbd> move · <kbd>P</kbd> pause · <kbd>M</kbd> sound
            </p>
            <p className="hint touch-hint">Drag anywhere to steer Pip.</p>
            <div className="menu-foot">
              <span>
                Best <b>{best}</b>
              </span>
              <button type="button" className="link" onClick={() => { audio.unlock(); setMuted((m) => !m); }} aria-pressed={!muted}>
                <Icon name={muted ? 'mute' : 'sound'} /> Sound {muted ? 'off' : 'on'}
              </button>
            </div>
          </div>
        </section>
      )}

      {phase === 'paused' && (
        <section className="overlay dim">
          <div className="card small" role="dialog" aria-label="Game paused">
            <h2>Tide break</h2>
            <p className="tagline">The clock is stopped.</p>
            <button type="button" className="btn primary" onClick={resume}>
              <Icon name="play" /> Resume
            </button>
            <button type="button" className="btn" onClick={startRound}>
              <Icon name="restart" /> Restart
            </button>
            <button type="button" className="btn" onClick={goHome}>
              <Icon name="home" /> Menu
            </button>
          </div>
        </section>
      )}

      {phase === 'over' && result && (
        <section className="overlay dim">
          <div className="card small results" role="dialog" aria-label="Game over">
            <h2>Time&rsquo;s up!</h2>
            <div className="medals" aria-label={`${rank.stars} of 3 stars`}>
              {[1, 2, 3].map((n) => (
                <Starfruit key={n} filled={rank.stars >= n} />
              ))}
            </div>
            <p className="rank">{rank.title}</p>
            <p className="final">
              <small>Final score</small>
              <strong data-testid="final-score">{result.score}</strong>
            </p>
            {result.record && <p className="record">New personal best!</p>}
            <dl>
              <div>
                <dt>Stars</dt>
                <dd>{result.stars}</dd>
              </div>
              <div>
                <dt>Best chain</dt>
                <dd>{result.bestCombo}</dd>
              </div>
              <div>
                <dt>Bumps</dt>
                <dd>{result.hits}</dd>
              </div>
              <div>
                <dt>Record</dt>
                <dd>{best}</dd>
              </div>
            </dl>
            <button type="button" className="btn primary" onClick={startRound}>
              <Icon name="restart" /> Play again
            </button>
            <button type="button" className="btn" onClick={goHome}>
              <Icon name="home" /> Menu
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
