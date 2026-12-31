import { BookOpen, Compass, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { FullscreenButton } from './FullscreenButton';

interface TitleScreenProps {
  notesCount: number;
  hasProgress: boolean;
  highestLevel: number;
  muted: boolean;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenNotes: () => void;
  onToggleMute: () => void;
}

export function TitleScreen({
  notesCount,
  hasProgress,
  highestLevel,
  muted,
  onStartNew,
  onContinue,
  onOpenNotes,
  onToggleMute,
}: TitleScreenProps) {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between items-center pointer-events-none px-4 pt-[max(18px,env(safe-area-inset-top))] pb-[max(18px,env(safe-area-inset-bottom))]">
      {/* Top sound control */}
      <div className="w-full max-w-4xl flex items-center justify-end gap-2 pointer-events-auto">
        <FullscreenButton />
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute music' : 'Mute music'}
          className="inline-flex items-center justify-center w-10 h-10 bg-[#140f29]/82 text-[#fff5e4] pixel-btn-ghost cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4 text-[#ff9ebb]" /> : <Volume2 className="w-4 h-4 text-[#ffd166]" />}
        </button>
      </div>

      {/* Pure mysterious fantasy title — ZERO names, ZERO portraits, ZERO spoilers */}
      <div className="flex flex-col items-center text-center -mt-4 sm:-mt-14 w-full max-w-md px-2">
        <p className="font-pixel text-[10px] sm:text-xs tracking-[0.22em] text-[#d8b4ff] drop-shadow-[0_2px_4px_rgba(12,8,24,0.9)]">
          A MIDNIGHT QUEST · 2027
        </p>
        <h1 className="mt-2 font-pixel text-[22px] sm:text-4xl md:text-[42px] leading-tight text-[#ffd166] drop-shadow-[0_4px_0_#130d24]">
          Lanterns of 2027
        </h1>
        <p className="mt-2 text-[13px] sm:text-base font-bold text-[#ffe8bd]/95 max-w-md drop-shadow-[0_2px_6px_rgba(12,8,24,0.95)]">
          Ten forgotten realms. Hidden riddles and trials. One secret waiting beyond the peak.
        </p>

        <div className="mt-5 flex flex-col sm:flex-row flex-wrap items-center justify-center gap-2.5 sm:gap-3 w-full pointer-events-auto">
          <button
            type="button"
            onClick={onStartNew}
            className="pixel-btn-primary w-full max-w-[240px] sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#ffd166] text-[#1a112b] font-pixel text-xs sm:text-sm cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            <span>{hasProgress ? 'New Quest' : 'Begin Quest'}</span>
          </button>

          {hasProgress && highestLevel > 0 && (
            <button
              type="button"
              onClick={onContinue}
              className="pixel-btn-ghost w-full max-w-[240px] sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#24183d]/90 text-[#fff5e4] font-pixel text-xs cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#ffd166]" />
              <span>Realm {highestLevel + 1}</span>
            </button>
          )}

          {notesCount > 0 && (
            <button
              type="button"
              onClick={onOpenNotes}
              className="pixel-btn-ghost w-full max-w-[240px] sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-3 bg-[#1d1330]/86 text-[#fff5e4] font-pixel text-[11px] cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-[#d8b4ff]" />
              <span>Letters ({notesCount})</span>
            </button>
          )}
        </div>
      </div>

      <p className="text-[11px] sm:text-xs font-semibold text-[#ffe8bd]/80 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] text-center px-2">
        <span className="lg:hidden">Joystick to move · Double-jump · ATK fires bolts · Use</span>
        <span className="hidden lg:inline">Arrows / A-D to move · Space to jump · J to attack · E to use · Shift to dash</span>
      </p>
    </div>
  );
}
