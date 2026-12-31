import { Flame, ShieldAlert } from 'lucide-react';
import { DialogueMessage } from '../game/types';
import { PixelPortrait } from './PixelPortrait';

interface DialogueBubbleProps {
  message: DialogueMessage;
  onDismiss: () => void;
}

export function DialogueBubble({ message, onDismiss }: DialogueBubbleProps) {
  const showPortrait = message.speaker === 'kaifa' || message.speaker === 'partner';
  const isVillain = message.speaker === 'villain';

  return (
    <div className="fixed inset-x-0 bottom-[168px] md:bottom-5 z-22 flex justify-center px-3 sm:px-6 pointer-events-none">
      <button
        type="button"
        onClick={onDismiss}
        className="modal-pop pointer-events-auto w-full max-w-lg flex items-center gap-2.5 sm:gap-3 text-left bg-[#17102a]/92 px-3 py-2 sm:px-3.5 sm:py-2.5 pixel-frame cursor-pointer"
      >
        {showPortrait ? (
          <div className={`p-0.5 shrink-0 ${message.speaker === 'partner' ? 'bg-[#ff7aa2]' : 'bg-[#ffd166]'}`}>
            <PixelPortrait
              char={message.speaker === 'partner' ? 'partner' : 'kaifa'}
              alt={message.speakerName}
              className="w-12 h-12"
            />
          </div>
        ) : isVillain ? (
          <div className="w-11 h-11 bg-[#26113b] border-2 border-[#c09bff] flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5 text-[#ff7aa2]" />
          </div>
        ) : (
          <div className="w-11 h-11 bg-[#2b1d47] border-2 border-[#ffd166]/65 flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5 text-[#ffd166]" />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <p className="font-pixel text-[10px] text-[#ffd166] mb-0.5">
            {message.speakerName}
          </p>
          <p className="text-xs sm:text-sm font-bold text-[#fff5e4] leading-snug">
            {message.text}
          </p>
        </div>
      </button>
    </div>
  );
}
