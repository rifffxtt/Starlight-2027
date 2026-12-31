import { Compass } from 'lucide-react';
import { PROLOGUE_TEXT } from '../game/notesAndWish';

interface PrologueModalProps {
  onStart: () => void;
}

export function PrologueModal({ onStart }: PrologueModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0b0817]/76">
      <div className="modal-pop w-full max-w-lg max-h-[88dvh] overflow-y-auto bg-[#19112b]/95 p-5 sm:p-7 pixel-frame text-center flex flex-col items-center gap-4">
        <p className="font-pixel text-[10px] tracking-[0.22em] text-[#d8b4ff]">
          {PROLOGUE_TEXT.eyebrow}
        </p>
        <h2 className="font-pixel text-lg sm:text-xl text-[#ffd166]">
          {PROLOGUE_TEXT.title}
        </h2>
        <div className="space-y-2.5 text-sm sm:text-[15px] leading-relaxed font-semibold text-[#ffe8bd]/95 text-left">
          {PROLOGUE_TEXT.lines.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
        <button
          type="button"
          onClick={onStart}
          className="mt-2 pixel-btn-primary inline-flex items-center gap-2 px-6 py-3 bg-[#ffd166] text-[#1a112b] font-pixel text-xs cursor-pointer"
        >
          <Compass className="w-4 h-4" />
          <span>{PROLOGUE_TEXT.button}</span>
        </button>
      </div>
    </div>
  );
}
