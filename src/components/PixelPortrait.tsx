import { useState } from 'react';
import { PORTRAIT_ASSETS } from '../game/notesAndWish';
import { CharacterId } from '../game/types';

interface PixelPortraitProps {
  char: CharacterId;
  alt: string;
  className?: string;
}

/**
 * Displays the cleanly cropped portrait PNG extracted directly from the user's attached sheets.
 */
export function PixelPortrait({ char, alt, className = 'w-16 h-16' }: PixelPortraitProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#4d2f6b] to-[#28183d] flex items-center justify-center border-2 border-[#ffd166] ${className}`}
        aria-label={alt}
      >
        <span className="font-pixel text-xs text-[#ffd166]">
          {char === 'kaifa' ? 'K' : 'H'}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#a888bd] shrink-0 ${className}`} title={alt}>
      <img
        src={PORTRAIT_ASSETS[char]}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        draggable={false}
        className="w-full h-full object-cover object-top pixel-art select-none pointer-events-none"
      />
    </div>
  );
}
