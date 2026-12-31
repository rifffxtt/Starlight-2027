import { Heart, Sparkles } from 'lucide-react';
import { TRUE_PARTNER_NAME, TRUE_PLAYER_NAME } from '../game/notesAndWish';
import { PixelPortrait } from './PixelPortrait';

interface RifatRevealModalProps {
  onContinue: () => void;
}

export function RifatRevealModal({ onContinue }: RifatRevealModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-[#0d0818]/86">
      <div className="modal-pop w-full max-w-md max-h-[88dvh] overflow-y-auto bg-[#1f1336] text-[#fff5e4] p-5 sm:p-6 pixel-frame text-center flex flex-col items-center gap-4">
        <p className="font-pixel text-[10px] tracking-[0.22em] text-[#ffb3c8]">
          THE SHADOW CAGE SHATTERS
        </p>

        <div className="flex items-center justify-center gap-3">
          <div className="p-1 bg-[#ffd166] shadow-[0_0_24px_rgba(255,209,102,0.45)]">
            <PixelPortrait char="kaifa" alt={TRUE_PLAYER_NAME} className="w-20 h-20 sm:w-24 sm:h-24" />
          </div>
          <Heart className="w-6 h-6 fill-[#ff7aa2] text-[#ff7aa2] motion-twinkle shrink-0" />
          <div className="p-1 bg-[#ff7aa2] shadow-[0_0_28px_rgba(255,122,162,0.55)]">
            <PixelPortrait char="partner" alt={TRUE_PARTNER_NAME} className="w-20 h-20 sm:w-24 sm:h-24" />
          </div>
        </div>

        <h2 className="font-pixel text-lg sm:text-xl text-[#ffd166]">
          The Keeper Was {TRUE_PARTNER_NAME}!
        </h2>

        <p className="text-sm sm:text-[15px] leading-relaxed font-semibold text-[#ffe8bd]">
          As the Umbral Lord vanishes, the dark cloak slips away into golden sparks.
          <span className="text-[#ff9ec2]"> &ldquo;I&apos;m right here, {TRUE_PLAYER_NAME}. It was me all along — let&apos;s finish the final two realms together.&rdquo;</span>
        </p>

        <button
          type="button"
          onClick={onContinue}
          className="pixel-btn-primary inline-flex items-center gap-2 px-6 py-3 bg-[#ffd166] text-[#1a112b] font-pixel text-xs cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>Walk Together With {TRUE_PARTNER_NAME}</span>
        </button>
      </div>
    </div>
  );
}
