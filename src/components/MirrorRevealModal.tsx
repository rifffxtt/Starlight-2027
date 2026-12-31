import { Sparkles } from 'lucide-react';
import { TRUE_PLAYER_NAME } from '../game/notesAndWish';
import { PixelPortrait } from './PixelPortrait';

interface MirrorRevealModalProps {
  onContinue: () => void;
}

export function MirrorRevealModal({ onContinue }: MirrorRevealModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-[#0d0818]/82">
      <div className="modal-pop w-full max-w-md max-h-[88dvh] overflow-y-auto bg-[#1f1336] text-[#fff5e4] p-5 sm:p-6 pixel-frame text-center flex flex-col items-center gap-4">
        <p className="font-pixel text-[10px] tracking-[0.22em] text-[#ffb3c8]">
          THE MIRROR REMEMBERS
        </p>

        <div className="p-1 bg-[#ffd166] shadow-[0_0_28px_rgba(255,209,102,0.5)]">
          <PixelPortrait char="kaifa" alt={TRUE_PLAYER_NAME} className="w-28 h-28 sm:w-32 sm:h-32" />
        </div>

        <h2 className="font-pixel text-lg sm:text-xl text-[#ffd166]">
          Wait... It Was You!
        </h2>

        <p className="text-sm sm:text-[15px] leading-relaxed font-semibold text-[#ffe8bd]">
          As the Traveler steps up to the glowing glass, the cloak falls away in golden dust.
          It was <span className="text-[#ffd166]">{TRUE_PLAYER_NAME}</span> all along — and right ahead, a cloaked Keeper steps out to walk beside you.
        </p>

        <button
          type="button"
          onClick={onContinue}
          className="pixel-btn-primary inline-flex items-center gap-2 px-6 py-3 bg-[#ffd166] text-[#1a112b] font-pixel text-xs cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>Continue as {TRUE_PLAYER_NAME}</span>
        </button>
      </div>
    </div>
  );
}
