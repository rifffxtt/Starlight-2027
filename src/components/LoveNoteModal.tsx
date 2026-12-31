import { Feather, Heart } from 'lucide-react';
import { TRUE_PARTNER_NAME } from '../game/notesAndWish';
import { QuestNote } from '../game/types';
import { PixelPortrait } from './PixelPortrait';

interface LoveNoteModalProps {
  note: QuestNote;
  revealed: boolean;
  onClose: () => void;
}

export function LoveNoteModal({ note, revealed, onClose }: LoveNoteModalProps) {
  const title = revealed ? note.revealedTitle : note.mysteryTitle;
  const sig = revealed ? note.revealedSignature : note.mysterySignature;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-[#0d0818]/78">
      <div className="modal-pop w-full max-w-md max-h-[88dvh] overflow-y-auto bg-[#fff5e4] text-[#2c1d38] p-4 sm:p-6 pixel-frame relative">
        <div className="flex items-start gap-3.5 pb-4 border-b-2 border-[#e3cba4]">
          {revealed ? (
            <div className="p-1 bg-[#2c1d38] shrink-0">
              <PixelPortrait char="partner" alt={TRUE_PARTNER_NAME} className="w-14 h-14" />
            </div>
          ) : (
            <div className="w-14 h-14 bg-[#2c1d38] border-2 border-[#b8976b] flex items-center justify-center shrink-0">
              <Feather className="w-6 h-6 text-[#ffd166]" />
            </div>
          )}

          <div className="flex-1 min-w-0">
            <p className="font-pixel text-[10px] text-[#9b4260] mb-1">
              {note.secretBonus ? 'Secret 13th Letter' : note.realmName}
            </p>
            <h2 className="font-pixel text-sm sm:text-base text-[#2c1d38] leading-snug text-balance">
              {title}
            </h2>
          </div>
        </div>

        <p className="mt-4 text-[15px] sm:text-base leading-relaxed font-semibold text-[#3d294d]">
          {note.body}
        </p>

        <div className="mt-5 flex items-center justify-between gap-3 pt-3 border-t-2 border-[#e3cba4]">
          <div className="flex items-center gap-1.5 text-sm font-bold text-[#8e3352]">
            {revealed && <Heart className="w-4 h-4 fill-[#e04f75] text-[#e04f75] shrink-0" />}
            <span>{sig}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="pixel-btn-primary px-4 py-2 bg-[#ffd166] text-[#1d122e] font-pixel text-xs cursor-pointer whitespace-nowrap shrink-0"
          >
            Keep Letter
          </button>
        </div>
      </div>
    </div>
  );
}
