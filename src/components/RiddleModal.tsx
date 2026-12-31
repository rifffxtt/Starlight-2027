import { Sparkles } from 'lucide-react';
import { RiddlePrompt } from '../game/types';
import { useState } from 'react';

interface RiddleModalProps {
  riddle: RiddlePrompt;
  onSolved: () => void;
  onClose: () => void;
}

export function RiddleModal({ riddle, onSolved, onClose }: RiddleModalProps) {
  const [feedback, setFeedback] = useState<string | null>(null);

  const handlePick = (idx: number) => {
    if (idx === riddle.correctIndex) {
      onSolved();
    } else {
      setFeedback(riddle.wrongHint);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-[#0d0818]/78">
      <div className="modal-pop w-full max-w-md max-h-[88dvh] overflow-y-auto bg-[#1d1333] text-[#fff5e4] p-4 sm:p-6 pixel-frame">
        <div className="flex items-center gap-2 text-[#e2b8ff] mb-2">
          <Sparkles className="w-4 h-4 text-[#ffd166]" />
          <span className="font-pixel text-[10px] tracking-wider">ANCIENT SEAL</span>
        </div>
        <h2 className="font-pixel text-sm sm:text-base text-[#ffd166] mb-3">
          {riddle.title}
        </h2>
        <p className="text-[13.5px] sm:text-[15px] leading-relaxed font-semibold text-[#ffe8bd]">
          {riddle.question}
        </p>

        <div className="mt-4 flex flex-col gap-2">
          {riddle.options.map((opt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handlePick(idx)}
              className="w-full min-h-[44px] text-left px-3.5 py-2.5 bg-[#2a1c47] hover:bg-[#3a2663] active:bg-[#493078] border-2 border-[#fff5e4]/20 hover:border-[#ffd166] text-[13.5px] sm:text-sm font-bold text-[#fff5e4] transition-colors cursor-pointer"
            >
              {opt}
            </button>
          ))}
        </div>

        {feedback && (
          <p className="mt-3 text-xs font-bold text-[#ff9ebb]">{feedback}</p>
        )}

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-bold text-[#ffe8bd]/70 hover:text-[#ffd166] cursor-pointer"
          >
            Step Back
          </button>
        </div>
      </div>
    </div>
  );
}
