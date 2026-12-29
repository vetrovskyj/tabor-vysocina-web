import React, { useEffect, useRef, useState } from 'react';
import { Helmet } from 'react-helmet';
import './svicen.css';

// Text, který se hráči ukáže po vyřešení hádanky.
const TAJENKA = 'Sem přijde tajenka';

// Polohy jsou v poměru k velikosti scény (0–1), u svícnu jde o střed paty.
const CANDLE_START = { x: 0.5, y: 0.82 };
const CANDLE_LIMITS = { minX: 0.16, maxX: 0.84, minY: 0.68, maxY: 0.93 };
const WORD_LIMITS = { minX: 0.06, maxX: 0.94, minY: 0.04, maxY: 0.96 };
// Slovo puštěné nad stolem spadne na jeho desku.
const TABLE_TOP = 0.66;
const TABLE_LANDING = 0.72;
const DRAG_THRESHOLD_PX = 6;
const KEY_STEP = 0.04;
const KEY_MOVES = {
  ArrowLeft: [-KEY_STEP, 0],
  ArrowRight: [KEY_STEP, 0],
  ArrowUp: [0, -KEY_STEP],
  ArrowDown: [0, KEY_STEP],
};

const clampTo = (limits, { x, y }) => ({
  x: Math.min(limits.maxX, Math.max(limits.minX, x)),
  y: Math.min(limits.maxY, Math.max(limits.minY, y)),
});

// Tažení myší i prstem. Pohyb se sleduje na celém okně, aby rychlý tah malému
// slovu neutekl. Ukazatel se zachytí až po překročení prahu: klepnutí tak dojde
// k plameni, ale konec tažení se jako klepnutí nepočítá.
const useDrag = ({ getOrigin, onMove, onDrop }) => {
  const [press, setPress] = useState(null);
  const [dragging, setDragging] = useState(false);
  const callbacks = useRef(null);
  useEffect(() => {
    callbacks.current = { onMove, onDrop };
  });

  useEffect(() => {
    if (!press) return undefined;
    let moving = false;

    const handleMove = (e) => {
      if (e.pointerId !== press.id) return;
      const dx = e.clientX - press.startX;
      const dy = e.clientY - press.startY;
      if (!moving) {
        if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
        moving = true;
        setDragging(true);
        press.target.setPointerCapture(press.id);
      }
      callbacks.current.onMove({
        x: press.origin.x + dx / window.innerWidth,
        y: press.origin.y + dy / window.innerHeight,
      });
    };
    const handleEnd = (e) => {
      if (e.pointerId !== press.id) return;
      setPress(null);
      setDragging(false);
      if (moving) callbacks.current.onDrop();
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
    };
  }, [press]);

  const onPointerDown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    setPress({
      id: e.pointerId,
      target: e.currentTarget,
      startX: e.clientX,
      startY: e.clientY,
      origin: getOrigin(),
    });
  };

  return [dragging, onPointerDown];
};

// Řešení: sundat z nápisu slovo „tma“, dát ho pod svícen a zhasnout plamen.
// Na pořadí nezáleží, slovo jde vložit pod svícen, nebo svícen postavit na něj.
const Svicen = () => {
  const [candle, setCandle] = useState(CANDLE_START);
  const [word, setWord] = useState(null); // null = slovo je ještě v nápisu
  const [lit, setLit] = useState(true);
  const [solved, setSolved] = useState(false);
  const candleRef = useRef(null);
  const wordRef = useRef(null);

  const isUnder = (w, c) => {
    if (!w) return false;
    const base = candleRef.current.offsetWidth;
    return (
      Math.abs(w.x - c.x) * window.innerWidth < base * 0.5 &&
      Math.abs(w.y - c.y) * window.innerHeight < base * 0.3
    );
  };
  const under = isUnder(word, candle);

  const wordCenter = () => {
    const r = wordRef.current.getBoundingClientRect();
    return {
      x: (r.left + r.width / 2) / window.innerWidth,
      y: (r.top + r.height / 2) / window.innerHeight,
    };
  };
  const moveCandle = (p) => setCandle(clampTo(CANDLE_LIMITS, p));
  const moveWord = (p) => setWord(clampTo(WORD_LIMITS, p));

  const settleWord = () => {
    if (under) setWord(candle);
    else if (word && word.y < TABLE_TOP) setWord({ x: word.x, y: TABLE_LANDING });
  };

  const [candleDragging, startCandleDrag] = useDrag({
    getOrigin: () => candle,
    onMove: moveCandle,
    onDrop: settleWord,
  });
  const [wordDragging, startWordDrag] = useDrag({
    getOrigin: wordCenter,
    onMove: moveWord,
    onDrop: settleWord,
  });

  const handleKeys = (getPosition, move) => (e) => {
    const step = KEY_MOVES[e.key];
    if (!step) return;
    e.preventDefault();
    const { x, y } = getPosition();
    move({ x: x + step[0], y: y + step[1] });
  };

  const done = !lit && under && !candleDragging && !wordDragging;
  useEffect(() => {
    if (done) setSolved(true);
  }, [done]);

  const wordClass = [
    'svicen__word',
    word && 'svicen__word--taken',
    under && 'svicen__word--under',
    wordDragging && 'svicen__word--dragging',
  ].filter(Boolean).join(' ');

  const candleClass = [
    'svicen__candle',
    wordDragging && under && 'svicen__candle--lifted',
  ].filter(Boolean).join(' ');

  return (
    <main
      className={`svicen ${lit ? 'svicen--lit' : 'svicen--dark'}`}
      style={{ '--x': `${candle.x * 100}%`, '--y': `${candle.y * 100}%` }}
    >
      <Helmet>
        <html lang="cs" />
        <title>Pod svícnem</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="svicen__table" />
      <h1 className="svicen__motto">
        Pod svícnem je největší{' '}
        <span className="svicen__slot">
          {/* Drží v nápisu místo, když je slovo pryč. */}
          <span className="svicen__imprint" aria-hidden="true">tma</span>
          <button
            ref={wordRef}
            type="button"
            className={wordClass}
            style={word ? { left: `${word.x * 100}%`, top: `${word.y * 100}%` } : undefined}
            onKeyDown={handleKeys(wordCenter, moveWord)}
            onPointerDown={startWordDrag}
          >
            <span className="svicen__letters">tma</span>
          </button>
        </span>
      </h1>
      <div className={`svicen__shadow ${under ? 'svicen__shadow--fed' : ''}`} />
      <div className="svicen__darkness" />

      <div ref={candleRef} className={candleClass} onPointerDown={startCandleDrag}>
        <button
          type="button"
          className="svicen__stick"
          aria-label="Svícen"
          onKeyDown={handleKeys(() => candle, moveCandle)}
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

      {solved && (
        <div className="svicen__void" aria-hidden="true">
          <span>tma</span>
        </div>
      )}
      {/* Tajenka se do stránky vloží až po vyřešení. */}
      <div className="svicen__secret" role="status">
        {solved && <p>{TAJENKA}</p>}
      </div>
    </main>
  );
};

export default Svicen;
