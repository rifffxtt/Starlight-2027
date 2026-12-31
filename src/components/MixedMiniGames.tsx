import { Flame, Grid2x2, Lock, Music2, Sparkles, Star } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { RetroAudioEngine } from '../game/audio';
import { MiniGameKind } from '../game/types';

interface MixedMiniGameModalProps {
  kind: MiniGameKind;
  audio: RetroAudioEngine | null;
  onComplete: (bonusScore: number) => void;
  onClose: () => void;
}

export function MixedMiniGameModal({ kind, audio, onComplete, onClose }: MixedMiniGameModalProps) {
  if (kind === 'chime') return <ChimeMiniGame audio={audio} onComplete={onComplete} onClose={onClose} />;
  if (kind === 'stars') return <StarCatchMiniGame audio={audio} onComplete={onComplete} onClose={onClose} />;
  if (kind === 'lock') return <RunicLockMiniGame audio={audio} onComplete={onComplete} onClose={onClose} />;
  if (kind === 'match') return <MemoryMatchMiniGame audio={audio} onComplete={onComplete} onClose={onClose} />;
  return <LanternReleaseMiniGame audio={audio} onComplete={onComplete} onClose={onClose} />;
}

// ==================== 1. STARLIGHT CHIME (4-Round Harder Memory Sequence) ====================
const CHIME_PADS = [
  { label: 'ROSE', color: '#ff7aa2', glow: 'shadow-[0_0_24px_rgba(255,122,162,0.85)]', freq: 523.25 },
  { label: 'GOLD', color: '#ffd166', glow: 'shadow-[0_0_24px_rgba(255,209,102,0.85)]', freq: 659.25 },
  { label: 'VIOLET', color: '#c09bff', glow: 'shadow-[0_0_24px_rgba(192,155,255,0.85)]', freq: 783.99 },
  { label: 'SKY', color: '#8be9fd', glow: 'shadow-[0_0_24px_rgba(139,233,253,0.85)]', freq: 987.77 },
];

const CHIME_ROUNDS = [
  [0, 2, 1],
  [1, 3, 0, 2],
  [2, 0, 3, 1, 2],
  [3, 1, 0, 3, 2, 1],
];

function ChimeMiniGame({ audio, onComplete, onClose }: { audio: RetroAudioEngine | null; onComplete: (b: number) => void; onClose: () => void }) {
  const [roundIdx, setRoundIdx] = useState(0);
  const [playingSeq, setPlayingSeq] = useState(true);
  const [activePad, setActivePad] = useState<number | null>(null);
  const [inputStep, setInputStep] = useState(0);
  const [status, setStatus] = useState('Watch the melody...');
  const [mistakes, setMistakes] = useState(0);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  const playRoundSequence = useCallback(
    (rIdx: number) => {
      clearTimers();
      setPlayingSeq(true);
      setInputStep(0);
      setStatus(`Round ${rIdx + 1} of ${CHIME_ROUNDS.length} — Watch closely`);
      const seq = CHIME_ROUNDS[rIdx];
      seq.forEach((pad, idx) => {
        const t1 = window.setTimeout(() => {
          setActivePad(pad);
          audio?.sfxLantern(CHIME_PADS[pad].freq);
        }, 380 + idx * 460);
        const t2 = window.setTimeout(() => setActivePad(null), 380 + idx * 460 + 280);
        timersRef.current.push(t1, t2);
      });
      const done = window.setTimeout(() => {
        setPlayingSeq(false);
        setStatus('Your turn — tap the chimes!');
      }, 380 + seq.length * 460 + 180);
      timersRef.current.push(done);
    },
    [audio]
  );

  useEffect(() => {
    playRoundSequence(roundIdx);
    return clearTimers;
  }, [roundIdx, playRoundSequence]);

  const handleTap = (padIdx: number) => {
    if (playingSeq) return;
    audio?.unlock();
    audio?.sfxLantern(CHIME_PADS[padIdx].freq);
    setActivePad(padIdx);
    window.setTimeout(() => setActivePad((prev) => (prev === padIdx ? null : prev)), 170);

    const seq = CHIME_ROUNDS[roundIdx];
    if (padIdx === seq[inputStep]) {
      const nextStep = inputStep + 1;
      if (nextStep >= seq.length) {
        if (roundIdx + 1 >= CHIME_ROUNDS.length) {
          audio?.sfxQuestComplete();
          setStatus('Melody mastered!');
          window.setTimeout(() => onComplete(Math.max(300, 620 - mistakes * 55)), 420);
        } else {
          setStatus('Perfect! Next melody...');
          timersRef.current.push(window.setTimeout(() => setRoundIdx((r) => r + 1), 620));
        }
      } else {
        setInputStep(nextStep);
      }
    } else {
      audio?.sfxBoing();
      setMistakes((m) => m + 1);
      setStatus('Wrong chime — watch again!');
      timersRef.current.push(window.setTimeout(() => playRoundSequence(roundIdx), 640));
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0b0716]/84">
      <div className="modal-pop w-full max-w-md max-h-[88dvh] overflow-y-auto bg-[#1a112c] text-[#fff5e4] p-4 sm:p-6 pixel-frame text-center">
        <div className="flex items-center justify-center gap-2 text-[#ffd166] mb-1">
          <Music2 className="w-4 h-4" />
          <span className="font-pixel text-[10px]">STARLIGHT CHIME</span>
        </div>
        <h2 className="font-pixel text-base sm:text-lg text-[#fff5e4]">Repeat the Melody</h2>
        <p className="mt-1.5 text-xs sm:text-sm font-bold text-[#ffe8bd]/90">{status}</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          {CHIME_PADS.map((pad, idx) => {
            const lit = activePad === idx;
            return (
              <button
                key={pad.label}
                type="button"
                disabled={playingSeq}
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleTap(idx);
                }}
                style={{
                  backgroundColor: lit ? pad.color : '#261840',
                  borderColor: pad.color,
                  color: lit ? '#1a112b' : pad.color,
                }}
                className={`h-24 sm:h-28 border-4 font-pixel text-xs transition-all cursor-pointer active:scale-95 touch-none ${
                  lit ? `${pad.glow} scale-105` : ''
                }`}
              >
                {pad.label}
              </button>
            );
          })}
        </div>
        <button type="button" onClick={onClose} className="mt-4 text-xs font-bold text-[#ffe8bd]/65 hover:text-[#ffd166] cursor-pointer">
          Step Back
        </button>
      </div>
    </div>
  );
}

// ==================== 2. FALLING STARS (10 Stars + Faster Sparks, No Timer!) ====================
interface DropItem { id: number; x: number; y: number; vy: number; kind: 'star' | 'heart' | 'spark'; }

function StarCatchMiniGame({ audio, onComplete, onClose }: { audio: RetroAudioEngine | null; onComplete: (b: number) => void; onClose: () => void }) {
  const TARGET = 10;
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const catcherXRef = useRef(50);
  const dropsRef = useRef<DropItem[]>([]);
  const caughtRef = useRef(0);
  const bonusRef = useRef(460);
  const nextIdRef = useRef(1);
  const doneRef = useRef(false);

  const [catcherX, setCatcherX] = useState(50);
  const [drops, setDrops] = useState<DropItem[]>([]);
  const [caught, setCaught] = useState(0);
  const [hint, setHint] = useState(`Slide to catch ${TARGET} stars & dodge sparks!`);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let spawn = 0.2;

    const tick = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - last) / 1000));
      last = ts;
      spawn -= dt;
      if (spawn <= 0 && !doneRef.current) {
        spawn = 0.56 + Math.random() * 0.28;
        const roll = Math.random();
        const kind: DropItem['kind'] = roll < 0.28 ? 'spark' : roll < 0.48 ? 'heart' : 'star';
        dropsRef.current.push({
          id: nextIdRef.current++,
          x: 10 + Math.random() * 80,
          y: -6,
          vy: kind === 'spark' ? 54 : 44 + Math.random() * 16,
          kind,
        });
      }

      const cx = catcherXRef.current;
      const kept: DropItem[] = [];
      for (const d of dropsRef.current) {
        d.y += d.vy * dt;
        if (d.y >= 78 && d.y <= 93 && Math.abs(d.x - cx) <= 13 && !doneRef.current) {
          if (d.kind === 'spark') {
            audio?.sfxBoing();
            caughtRef.current = Math.max(0, caughtRef.current - 1);
            setCaught(caughtRef.current);
            bonusRef.current = Math.max(250, bonusRef.current - 40);
            setHint('Ouch! Mist spark knocked 1 star away.');
          } else {
            audio?.sfxSparkle();
            bonusRef.current += d.kind === 'heart' ? 45 : 30;
            caughtRef.current += 1;
            setCaught(caughtRef.current);
            if (caughtRef.current >= TARGET) {
              doneRef.current = true;
              audio?.sfxQuestComplete();
              setHint('Star jar filled!');
              window.setTimeout(() => onComplete(bonusRef.current), 420);
            }
          }
          continue;
        }
        if (d.y < 108) kept.push(d);
      }
      dropsRef.current = kept;
      setDrops([...kept]);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [audio, onComplete]);

  const moveCatcher = (clientX: number) => {
    const rect = arenaRef.current?.getBoundingClientRect();
    if (!rect) return;
    const pct = Math.max(10, Math.min(90, ((clientX - rect.left) / rect.width) * 100));
    catcherXRef.current = pct;
    setCatcherX(pct);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0b0716]/84">
      <div className="modal-pop w-full max-w-md max-h-[88dvh] overflow-y-auto bg-[#1a112c] text-[#fff5e4] p-3.5 sm:p-5 pixel-frame text-center">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5 text-[#ffd166]">
            <Star className="w-4 h-4 fill-[#ffd166]" />
            <span className="font-pixel text-[10px]">FALLING STARS</span>
          </div>
          <span className="font-pixel text-xs text-[#8be9fd] tabular-nums">{caught}/{TARGET}</span>
        </div>
        <p className="text-xs font-bold text-[#ffe8bd]/90 mb-3">{hint}</p>
        <div
          ref={arenaRef}
          onPointerDown={(e) => {
            audio?.unlock();
            moveCatcher(e.clientX);
          }}
          onPointerMove={(e) => {
            if (e.buttons > 0 || e.pointerType === 'mouse' || e.pointerType === 'touch') moveCatcher(e.clientX);
          }}
          className="relative w-full h-72 sm:h-80 overflow-hidden touch-none cursor-pointer bg-gradient-to-b from-[#0b1930] via-[#1c3254] to-[#2e5270] border-2 border-[#8be9fd]/50"
        >
          {drops.map((d) => (
            <div key={d.id} style={{ left: `${d.x}%`, top: `${d.y}%` }} className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none">
              {d.kind === 'star' ? (
                <Star className="w-7 h-7 fill-[#ffd166] text-[#fff3c4] drop-shadow-[0_0_8px_#ffd166]" />
              ) : d.kind === 'heart' ? (
                <span className="text-2xl text-[#ff7aa2] drop-shadow-[0_0_8px_#ff7aa2]">♥</span>
              ) : (
                <span className="inline-block w-5 h-5 rounded-full bg-[#a864ff] border-2 border-[#f3d9ff] shadow-[0_0_10px_#a864ff]" />
              )}
            </div>
          ))}
          <div style={{ left: `${catcherX}%` }} className="absolute bottom-4 -translate-x-1/2 w-20 h-6 bg-[#ffd166] border-2 border-[#1a112b] shadow-[0_0_18px_rgba(255,209,102,0.75)] flex items-center justify-center pointer-events-none">
            <Sparkles className="w-4 h-4 text-[#1a112b]" />
          </div>
        </div>
        <button type="button" onClick={onClose} className="mt-3 text-xs font-bold text-[#ffe8bd]/65 hover:text-[#ffd166] cursor-pointer">
          Step Back
        </button>
      </div>
    </div>
  );
}

// ==================== 3. SKY LANTERNS RELEASE ====================
const WISH_TAGS = ['LIGHT', 'PEACE', 'HOPE', 'COURAGE', 'SPARK', 'DREAM'];

function LanternReleaseMiniGame({ audio, onComplete, onClose }: { audio: RetroAudioEngine | null; onComplete: (b: number) => void; onClose: () => void }) {
  const [lanterns, setLanterns] = useState(() =>
    WISH_TAGS.map((word, i) => ({
      id: i,
      x: 16 + (i % 3) * 34 + (i > 2 ? 4 : -4),
      y: i < 3 ? 34 : 68,
      word,
      lit: false,
      color: ['#ffb86c', '#ff8fb1', '#ffd97d', '#ffa987', '#c09bff', '#ffd166'][i],
    }))
  );
  const doneCount = lanterns.filter((l) => l.lit).length;

  const tapLantern = (id: number) => {
    audio?.unlock();
    setLanterns((prev) => {
      const target = prev.find((l) => l.id === id);
      if (!target || target.lit) return prev;
      audio?.sfxLanternFloat();
      const next = prev.map((l) => (l.id === id ? { ...l, lit: true } : l));
      if (next.every((l) => l.lit)) {
        audio?.sfxQuestComplete();
        window.setTimeout(() => onComplete(540), 620);
      }
      return next;
    });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0b0716]/84">
      <div className="modal-pop w-full max-w-md max-h-[88dvh] overflow-y-auto bg-[#1a112c] text-[#fff5e4] p-3.5 sm:p-5 pixel-frame text-center">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5 text-[#ffb86c]">
            <Flame className="w-4 h-4 fill-[#ffb86c]" />
            <span className="font-pixel text-[10px]">SKY LANTERNS</span>
          </div>
          <span className="font-pixel text-xs text-[#ffd166] tabular-nums">{doneCount}/{WISH_TAGS.length}</span>
        </div>
        <p className="text-xs font-bold text-[#ffe8bd]/90 mb-3">Tap each lantern to send it drifting into the clouds!</p>
        <div className="relative w-full h-72 sm:h-80 overflow-hidden bg-gradient-to-b from-[#161038] via-[#34205c] to-[#7a4576] border-2 border-[#ffb3c8]/45">
          {lanterns.map((l) => (
            <button
              key={l.id}
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                tapLantern(l.id);
              }}
              style={{ left: `${l.x}%`, top: `${l.lit ? l.y - 24 : l.y}%`, backgroundColor: l.lit ? '#fff5c4' : l.color }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 w-16 h-20 border-2 border-[#4d2638] flex flex-col items-center justify-center transition-all duration-700 cursor-pointer touch-none ${
                l.lit ? 'scale-105 opacity-90 shadow-[0_0_26px_rgba(255,224,130,0.95)]' : 'hover:scale-105 shadow-[0_0_12px_rgba(255,190,140,0.4)]'
              }`}
            >
              <span className="font-pixel text-[8px] text-[#2c1d38] leading-tight">{l.lit ? l.word : 'TAP'}</span>
            </button>
          ))}
        </div>
        <button type="button" onClick={onClose} className="mt-3 text-xs font-bold text-[#ffe8bd]/65 hover:text-[#ffd166] cursor-pointer">
          Step Back
        </button>
      </div>
    </div>
  );
}

// ==================== 4. RUNIC DIAL LOCK (Realm 7 Puzzle!) ====================
const LOCK_SYMBOLS = ['☾', '★', '◆', '✦'];
const LOCK_TARGET = [1, 3, 0]; // ★, ✦, ☾

function RunicLockMiniGame({ audio, onComplete, onClose }: { audio: RetroAudioEngine | null; onComplete: (b: number) => void; onClose: () => void }) {
  const [dials, setDials] = useState([0, 2, 2]);
  const [moves, setMoves] = useState(0);
  const [solved, setSolved] = useState(false);

  const rotateDial = (idx: number) => {
    if (solved) return;
    audio?.unlock();
    audio?.sfxLantern(460 + idx * 90);
    setMoves((m) => m + 1);
    setDials((prev) => {
      const next = [...prev];
      next[idx] = (next[idx] + 1) % LOCK_SYMBOLS.length;
      if (next.every((v, i) => v === LOCK_TARGET[i])) {
        setSolved(true);
        audio?.sfxQuestComplete();
        window.setTimeout(() => onComplete(Math.max(350, 650 - moves * 20)), 480);
      }
      return next;
    });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0b0716]/84">
      <div className="modal-pop w-full max-w-md max-h-[88dvh] overflow-y-auto bg-[#1a112c] text-[#fff5e4] p-4 sm:p-6 pixel-frame text-center">
        <div className="flex items-center justify-center gap-2 text-[#ffb86c] mb-1">
          <Lock className="w-4 h-4" />
          <span className="font-pixel text-[10px]">RUNIC SEAL LOCK</span>
        </div>
        <h2 className="font-pixel text-base sm:text-lg text-[#fff5e4]">Align the Symbols</h2>
        <p className="mt-1.5 text-xs font-bold text-[#ffe8bd]/90">
          Target sequence: <span className="text-[#ffd166] tracking-widest text-sm ml-1">★  ✦  ☾</span>
        </p>

        <div className="mt-5 flex items-center justify-center gap-3.5">
          {dials.map((val, idx) => {
            const matched = val === LOCK_TARGET[idx];
            return (
              <button
                key={idx}
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  rotateDial(idx);
                }}
                className={`w-22 h-24 sm:w-24 sm:h-28 border-4 font-pixel text-3xl flex items-center justify-center transition-all cursor-pointer active:scale-95 touch-none ${
                  matched
                    ? 'bg-[#ffd166] border-[#fff5e4] text-[#1a112b] shadow-[0_0_24px_rgba(255,209,102,0.75)]'
                    : 'bg-[#2a1945] border-[#c09bff] text-[#fff5e4]'
                }`}
              >
                {LOCK_SYMBOLS[val]}
              </button>
            );
          })}
        </div>

        <p className="mt-4 text-xs font-bold text-[#d8b4ff]">
          {solved ? 'Seal unlocked!' : 'Tap each dial to rotate it.'}
        </p>
        <button type="button" onClick={onClose} className="mt-3 text-xs font-bold text-[#ffe8bd]/65 hover:text-[#ffd166] cursor-pointer">
          Step Back
        </button>
      </div>
    </div>
  );
}

// ==================== 5. STARLIGHT MEMORY MATCH (Realm 9 Cozy Couple Puzzle!) ====================
const MATCH_PAIRS = ['♥', '★', '✿', '☾'];

function MemoryMatchMiniGame({ audio, onComplete, onClose }: { audio: RetroAudioEngine | null; onComplete: (b: number) => void; onClose: () => void }) {
  const [deck] = useState(() => {
    const raw = [...MATCH_PAIRS, ...MATCH_PAIRS];
    // Deterministic gentle shuffle
    const order = [2, 0, 3, 1, 1, 3, 0, 2];
    return order.map((idx, id) => ({ id, symbol: raw[idx] }));
  });
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [locked, setLocked] = useState(false);

  const tapCard = (id: number) => {
    if (locked || flipped.includes(id) || matched.includes(id)) return;
    audio?.unlock();
    audio?.sfxSparkle();
    const next = [...flipped, id];
    setFlipped(next);
    if (next.length === 2) {
      setLocked(true);
      const [a, b] = next;
      if (deck[a].symbol === deck[b].symbol) {
        const nm = [...matched, a, b];
        window.setTimeout(() => {
          setMatched(nm);
          setFlipped([]);
          setLocked(false);
          audio?.sfxLantern(659.25);
          if (nm.length === deck.length) {
            audio?.sfxQuestComplete();
            window.setTimeout(() => onComplete(600), 420);
          }
        }, 360);
      } else {
        window.setTimeout(() => {
          audio?.sfxBoing();
          setFlipped([]);
          setLocked(false);
        }, 620);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0b0716]/84">
      <div className="modal-pop w-full max-w-md max-h-[88dvh] overflow-y-auto bg-[#1a112c] text-[#fff5e4] p-4 sm:p-6 pixel-frame text-center">
        <div className="flex items-center justify-center gap-2 text-[#ff9ec2] mb-1">
          <Grid2x2 className="w-4 h-4" />
          <span className="font-pixel text-[10px]">BLOSSOM PAIRS</span>
        </div>
        <h2 className="font-pixel text-base sm:text-lg text-[#fff5e4]">Match All 4 Pairs</h2>
        <p className="mt-1.5 text-xs font-bold text-[#ffe8bd]/90">
          {matched.length / 2} of 4 matched
        </p>

        <div className="mt-4 grid grid-cols-4 gap-2.5">
          {deck.map((card) => {
            const open = flipped.includes(card.id) || matched.includes(card.id);
            const done = matched.includes(card.id);
            return (
              <button
                key={card.id}
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  tapCard(card.id);
                }}
                className={`h-20 sm:h-22 border-2 font-pixel text-2xl transition-all cursor-pointer active:scale-95 touch-none ${
                  done
                    ? 'bg-[#ffd166] border-[#fff5e4] text-[#1a112b]'
                    : open
                      ? 'bg-[#ff9ec2] border-[#fff5e4] text-[#1a112b]'
                      : 'bg-[#2a1945] border-[#c09bff]/70 text-[#d8b4ff]'
                }`}
              >
                {open ? card.symbol : '?'}
              </button>
            );
          })}
        </div>

        <button type="button" onClick={onClose} className="mt-4 text-xs font-bold text-[#ffe8bd]/65 hover:text-[#ffd166] cursor-pointer">
          Step Back
        </button>
      </div>
    </div>
  );
}
