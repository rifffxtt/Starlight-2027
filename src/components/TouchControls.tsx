import { ArrowUp, Crosshair, Sparkles, Wind } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface TouchControlsProps {
  highlightInteract: boolean;
  ambushActive: boolean;
  onMoveAxis: (axis: number) => void;
  onJump: () => void;
  onAttack: () => void;
  onDash: () => void;
  onInteract: () => void;
}

const MAX_RADIUS = 42;

export function TouchControls({
  highlightInteract,
  ambushActive,
  onMoveAxis,
  onJump,
  onAttack,
  onDash,
  onInteract,
}: TouchControlsProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });
  const [showControls, setShowControls] = useState(true);

  useEffect(() => {
    const updateVisibility = () => {
      const coarse = window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
      const narrow = window.innerWidth <= 920;
      setShowControls(coarse || narrow);
    };
    updateVisibility();
    window.addEventListener('resize', updateVisibility);
    return () => window.removeEventListener('resize', updateVisibility);
  }, []);

  const updateStick = (clientX: number, clientY: number) => {
    const rect = baseRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, MAX_RADIUS);
    const angle = Math.atan2(dy, dx);
    const nx = dist > 0 ? Math.cos(angle) * clamped : 0;
    const ny = dist > 0 ? Math.sin(angle) * clamped : 0;

    setKnob({ x: nx, y: ny, active: true });
    onMoveAxis(nx / MAX_RADIUS);
  };

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerIdRef.current = e.pointerId;
    updateStick(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    updateStick(e.clientX, e.clientY);
  };

  const handleStickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0, active: false });
    onMoveAxis(0);
  };

  if (!showControls) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-25 flex items-end justify-between px-3.5 sm:px-6 pb-[max(14px,env(safe-area-inset-bottom))] pt-2 pointer-events-none select-none">
      {/* Left Thumb: Smooth Analog Virtual Joystick */}
      <div
        ref={baseRef}
        role="application"
        aria-label="Movement joystick"
        onPointerDown={handleStickDown}
        onPointerMove={handleStickMove}
        onPointerUp={handleStickUp}
        onPointerCancel={handleStickUp}
        className={`pointer-events-auto touch-none relative w-[128px] h-[128px] rounded-full flex items-center justify-center transition-shadow backdrop-blur-[2px] ${
          knob.active
            ? 'bg-[#1a1030]/62 border-2 border-[#ffd166]/90 shadow-[0_0_26px_rgba(255,209,102,0.45)]'
            : 'bg-[#140d26]/42 border-2 border-[#fff5e4]/35 shadow-[0_8px_24px_rgba(0,0,0,0.32)]'
        }`}
      >
        {/* Inner guide ring */}
        <div className="w-[82px] h-[82px] rounded-full border border-[#fff5e4]/22 pointer-events-none" />

        {/* Subtle left/right chevron hints */}
        <span className="absolute left-2.5 font-pixel text-[12px] text-[#fff5e4]/55 pointer-events-none">‹</span>
        <span className="absolute right-2.5 font-pixel text-[12px] text-[#fff5e4]/55 pointer-events-none">›</span>

        {/* Draggable Thumbstick Knob */}
        <div
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
          className={`absolute w-[52px] h-[52px] rounded-full flex items-center justify-center pointer-events-none border-2 transition-colors ${
            knob.active
              ? 'bg-[#ffd166] border-[#fff8e7] shadow-[0_0_20px_rgba(255,209,102,0.85)]'
              : 'bg-[#2b1c48]/82 border-[#ffd166]/78 shadow-[0_4px_12px_rgba(0,0,0,0.42)]'
          }`}
        >
          <div
            className={`w-5 h-5 rounded-full ${
              knob.active ? 'bg-[#1a112b]/28' : 'bg-[#ffd166]/52'
            }`}
          />
        </div>
      </div>

      {/* Right Thumb: Ergonomic Action Arc (Attack, Dash, Use, Jump) */}
      <div className="pointer-events-auto grid grid-cols-2 gap-2.5 items-end justify-items-center">
        {/* Top-left: DASH */}
        <button
          type="button"
          aria-label="Dash"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onDash();
          }}
          className="touch-none w-[50px] h-[50px] rounded-full bg-[#24163d]/85 border-2 border-[#8be9fd]/65 text-[#8be9fd] flex flex-col items-center justify-center gap-0.5 shadow-[0_4px_12px_rgba(0,0,0,0.45)] active:scale-90 transition-transform"
        >
          <Wind className="w-4 h-4" />
          <span className="font-pixel text-[7px] leading-none">DASH</span>
        </button>

        {/* Top-right: USE (highlights golden when near a shrine, riddle, mirror, gate, or boss!) */}
        <button
          type="button"
          aria-label="Interact"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onInteract();
          }}
          className={`touch-none w-[54px] h-[54px] rounded-full border-2 flex flex-col items-center justify-center gap-0.5 shadow-[0_4px_14px_rgba(0,0,0,0.45)] active:scale-90 transition-transform ${
            highlightInteract
              ? 'bg-[#ffd166] border-[#fff8e7] text-[#1a112b] shadow-[0_0_20px_rgba(255,209,102,0.8)] animate-pulse'
              : 'bg-[#2a1942]/80 border-[#e2b8ff]/50 text-[#e2b8ff]/90'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span className="font-pixel text-[7px] leading-none">USE</span>
        </button>

        {/* Bottom-left: RANGED ATTACK (Fire golden lantern bolt from afar!) */}
        <button
          type="button"
          aria-label="Attack from range"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onAttack();
          }}
          className={`touch-none w-[66px] h-[66px] rounded-full border-2 flex flex-col items-center justify-center gap-0.5 shadow-[0_5px_0_#160b26,0_8px_18px_rgba(0,0,0,0.42)] active:translate-y-0.5 active:shadow-[0_2px_0_#160b26] transition-transform ${
            ambushActive
              ? 'bg-[#ff5f96] border-[#fff8e7] text-[#1a112b] shadow-[0_0_22px_rgba(255,95,150,0.85)] animate-pulse'
              : 'bg-[#ff7aa2]/88 border-[#1a112b] text-[#1a112b]'
          }`}
        >
          <Crosshair className="w-5 h-5 stroke-[2.6]" />
          <span className="font-pixel text-[8px] leading-none">ATK</span>
        </button>

        {/* Bottom-right: JUMP */}
        <button
          type="button"
          aria-label="Jump"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onJump();
          }}
          className="touch-none w-[72px] h-[72px] rounded-full bg-[#ffd166]/92 border-2 border-[#1a112b] text-[#1a112b] flex flex-col items-center justify-center gap-0.5 shadow-[0_5px_0_#160b26,0_8px_18px_rgba(0,0,0,0.42)] active:translate-y-0.5 active:shadow-[0_2px_0_#160b26] transition-transform"
        >
          <ArrowUp className="w-6 h-6 stroke-[2.8]" />
          <span className="font-pixel text-[8px] leading-none">JUMP</span>
        </button>
      </div>
    </div>
  );
}
