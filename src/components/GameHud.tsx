import { BookOpen, CheckCircle2, Circle, Heart, Home, Volume2, VolumeX } from 'lucide-react';
import { HudSnapshot } from '../game/types';
import { FullscreenButton } from './FullscreenButton';

interface GameHudProps {
  hud: HudSnapshot;
  onOpenNotes: () => void;
  onToggleMute: () => void;
  onGoHome: () => void;
}

export function GameHud({ hud, onOpenNotes, onToggleMute, onGoHome }: GameHudProps) {
  const regularFound = hud.notesFound.filter((id) => id !== 'qnote-13-secret').length;

  return (
    <div className="fixed inset-x-0 top-0 z-20 px-2 sm:px-4 pt-[max(8px,env(safe-area-inset-top))] flex items-start justify-between gap-1.5 sm:gap-2 pointer-events-none">
      {/* Left: Compact Active Quest Card (zero timers) */}
      <div className="bg-[#150e28]/88 backdrop-blur-[2px] px-2 py-1.5 sm:px-3.5 sm:py-2.5 border-2 border-[#ffd166]/45 shadow-lg max-w-[58vw] sm:max-w-[330px]">
        <div className="flex items-center gap-1.5">
          <span className="font-pixel text-[8px] sm:text-[10px] text-[#d8b4ff] truncate">
            {hud.levelIndex + 1}/{hud.totalLevels} · {hud.realmName}
          </span>
        </div>

        <p className="mt-0.5 text-[10.5px] sm:text-xs font-extrabold text-[#ffd166] leading-tight truncate">
          {hud.questTitle}
        </p>

        <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5">
          {hud.questSteps.map((step, i) => (
            <span
              key={i}
              className={`inline-flex items-center gap-0.5 text-[9.5px] sm:text-[11px] font-bold ${
                step.done ? 'text-[#8be9fd] line-through opacity-85' : 'text-[#fff5e4]/92'
              }`}
            >
              {step.done ? (
                <CheckCircle2 className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#8be9fd] shrink-0" />
              ) : (
                <Circle className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#ffd166] shrink-0" />
              )}
              <span>{step.label}</span>
            </span>
          ))}
        </div>

        {hud.orderHint && (
          <p className="mt-0.5 text-[9px] sm:text-[10px] font-bold text-[#ffb3c8]">
            {hud.orderHint}
          </p>
        )}

        {hud.ambushActive ? (
          <p className="mt-0.5 text-[9.5px] sm:text-[10px] font-extrabold text-[#ff7aa2] tracking-wide">
            Strike the Umbral Lord!
          </p>
        ) : (
          hud.companionActive &&
          hud.companionStatus && (
            <p className="mt-0.5 text-[9px] sm:text-[10px] font-bold text-[#8be9fd]/95 truncate">
              {hud.levelIndex >= 8 ? 'Rifat' : 'Keeper'}: {hud.companionStatus}
            </p>
          )
        )}
      </div>

      {/* Right: Hearts + Score (+ Letters button ONLY once dropped notes appear from Realm 6!) */}
      <div className="flex flex-col items-end gap-1 sm:gap-1.5 pointer-events-auto shrink-0">
        <div className="flex items-center gap-1 sm:gap-1.5">
          {(hud.levelIndex >= 5 || regularFound > 0) && (
            <button
              type="button"
              onClick={onOpenNotes}
              aria-label="Open letters"
              className="inline-flex items-center gap-1 px-2 h-8 sm:h-9 bg-[#150e28]/90 text-[#fff5e4] pixel-btn-ghost font-pixel text-[8px] sm:text-[10px] cursor-pointer"
            >
              <BookOpen className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#d8b4ff]" />
              <span className="tabular-nums">{regularFound}/{hud.totalRegularNotes}</span>
            </button>
          )}

          <FullscreenButton size="sm" />

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={hud.muted ? 'Unmute music' : 'Mute music'}
            className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 bg-[#150e28]/90 text-[#fff5e4] pixel-btn-ghost cursor-pointer"
          >
            {hud.muted ? <VolumeX className="w-3.5 h-3.5 text-[#ff9ebb]" /> : <Volume2 className="w-3.5 h-3.5 text-[#ffd166]" />}
          </button>

          <button
            type="button"
            onClick={onGoHome}
            aria-label="Back to title"
            className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 bg-[#150e28]/90 text-[#fff5e4] pixel-btn-ghost cursor-pointer"
          >
            <Home className="w-3.5 h-3.5 text-[#ffe8bd]" />
          </button>
        </div>

        {/* Always-visible hearts + score row on both mobile & desktop (NO timer!) */}
        <div className="flex items-center gap-1">
          <div className="flex items-center gap-1 bg-[#150e28]/90 px-1.5 py-0.5 sm:px-2 sm:py-1 border border-[#ffd166]/35">
            <span className="font-pixel text-[8.5px] sm:text-[10px] text-[#ffd166] tabular-nums">
              {hud.score}
            </span>
            {hud.combo > 1 && (
              <span className="font-pixel text-[7.5px] sm:text-[8px] text-[#ff9ec2]">
                x{hud.combo}
              </span>
            )}
          </div>
          <div className="flex items-center gap-0.5 sm:gap-1 bg-[#150e28]/88 px-1.5 py-0.5 sm:px-2 sm:py-1 border border-[#fff5e4]/20">
            {Array.from({ length: hud.maxHearts }, (_, i) => (
              <Heart
                key={i}
                className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${
                  i < hud.hearts ? 'fill-[#ff7aa2] text-[#ff7aa2]' : 'text-[#fff5e4]/22'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
