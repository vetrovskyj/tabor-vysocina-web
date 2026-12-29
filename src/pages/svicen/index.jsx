import React, { useRef, useState } from 'react';
import { Helmet } from 'react-helmet';
import './svicen.css';

// Text, který se hráči ukáže po vyřešení hádanky.
const TAJENKA = 'Sem přijde tajenka';

// Poloha paty svícnu v poměru k velikosti scény (0–1).
const START = { x: 0.5, y: 0.82 };
const LIMITS = { minX: 0.16, maxX: 0.84, minY: 0.68, maxY: 0.93 };
const DRAG_THRESHOLD_PX = 6;
const KEY_STEP = 0.04;
const KEY_MOVES = {
  ArrowLeft: [-KEY_STEP, 0],
  ArrowRight: [KEY_STEP, 0],
  ArrowUp: [0, -KEY_STEP],
  ArrowDown: [0, KEY_STEP],
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// Řešení: odsunout svícen a zhasnout plamen (na pořadí nezáleží).
const Svicen = () => {
  const [pos, setPos] = useState(START);
  const [lit, setLit] = useState(true);
  const [uncovered, setUncovered] = useState(false);
  const stageRef = useRef(null);
  const candleRef = useRef(null);
  const dragRef = useRef(null);

  const moveTo = (x, y) => {
    const next = {
      x: clamp(x, LIMITS.minX, LIMITS.maxX),
      y: clamp(y, LIMITS.minY, LIMITS.maxY),
    };
    const stage = stageRef.current;
    const base = candleRef.current.offsetWidth;
    const aside = Math.abs(next.x - START.x) * stage.clientWidth;
    const back = (START.y - next.y) * stage.clientHeight;
    setPos(next);
    // Posun dolů místo neodkryje, zakryje ho tělo svíčky.
    setUncovered(aside > base * 0.6 || back > base * 0.45);
  };

  const handlePointerDown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    dragRef.current = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origin: pos,
      moving: false,
    };
  };

  const handlePointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moving) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
      drag.moving = true;
      // Zachycení až při tažení, aby obyčejné klepnutí došlo k plameni.
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const stage = stageRef.current;
    moveTo(
      drag.origin.x + dx / stage.clientWidth,
      drag.origin.y + dy / stage.clientHeight
    );
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  const handleKeyDown = (e) => {
    const move = KEY_MOVES[e.key];
    if (!move) return;
    e.preventDefault();
    moveTo(pos.x + move[0], pos.y + move[1]);
  };

  return (
    <main
      ref={stageRef}
      className={`svicen ${lit ? 'svicen--lit' : 'svicen--dark'}`}
      style={{
        '--x': `${pos.x * 100}%`,
        '--y': `${pos.y * 100}%`,
        '--spot-x': `${START.x * 100}%`,
        '--spot-y': `${START.y * 100}%`,
      }}
    >
      <Helmet>
        <html lang="cs" />
        <title>Pod svícnem</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="svicen__table" />
      <h1 className="svicen__motto">Pod svícnem je největší tma</h1>
      <div className="svicen__mark" />
      <div className="svicen__shadow" />
      <div className="svicen__darkness" />
      {!lit && !uncovered && <div className="svicen__leak" />}

      <div
        ref={candleRef}
        className="svicen__candle"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <button
          type="button"
          className="svicen__stick"
          aria-label="Svícen"
          onKeyDown={handleKeyDown}
        >
          <svg viewBox="0 0 160 300" aria-hidden="true">
            <defs>
              <linearGradient id="svicen-brass" x1="0" x2="1">
                <stop offset="0" stopColor="#5b3a12" />
                <stop offset="0.35" stopColor="#d9a441" />
                <stop offset="0.5" stopColor="#f6d98a" />
                <stop offset="0.7" stopColor="#b47a26" />
                <stop offset="1" stopColor="#4a2e0d" />
              </linearGradient>
              <linearGradient id="svicen-wax" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#fff0c4" />
                <stop offset="0.3" stopColor="#f0dcae" />
                <stop offset="1" stopColor="#b79a68" />
              </linearGradient>
            </defs>
            <circle cx="138" cy="246" r="15" fill="none" stroke="url(#svicen-brass)" strokeWidth="7" />
            <ellipse cx="80" cy="272" rx="72" ry="20" fill="#3d260b" />
            <ellipse cx="80" cy="266" rx="72" ry="20" fill="url(#svicen-brass)" />
            <ellipse cx="80" cy="264" rx="60" ry="14" fill="#6e4817" />
            <path d="M62 262 L66 226 H94 L98 262 Q80 270 62 262Z" fill="url(#svicen-brass)" />
            <path d="M63 96 Q80 88 97 96 V226 H63Z" fill="url(#svicen-wax)" />
            <path d="M63 96 V138 q4 9 8 0 V120 q4 -7 8 0 v8 q3 6 6 0 V100Z" fill="#fff6da" opacity="0.8" />
            <ellipse cx="80" cy="226" rx="24" ry="7" fill="url(#svicen-brass)" />
            <ellipse cx="80" cy="95" rx="17" ry="4.5" fill="#fff3cf" />
            <path d="M80 95 Q79 86 82 78" fill="none" stroke="#2b1c10" strokeWidth="3" strokeLinecap="round" />
          </svg>
        </button>
        <button
          type="button"
          className="svicen__wick"
          aria-label={lit ? 'Plamen svíčky' : 'Knot svíčky'}
          onClick={() => setLit(!lit)}
        >
          {lit ? (
            <span className="svicen__flame" />
          ) : (
            <>
              <span className="svicen__ember" />
              <span className="svicen__smoke" />
            </>
          )}
        </button>
      </div>

      {/* Tajenka se do stránky vloží až po vyřešení. */}
      <div className="svicen__secret" role="status">
        {!lit && uncovered && <p>{TAJENKA}</p>}
      </div>
    </main>
  );
};

export default Svicen;
