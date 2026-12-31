import { Lock, X } from 'lucide-react';
import { QUEST_NOTES } from '../game/notesAndWish';
import { QuestNote } from '../game/types';

interface KeepsakeDrawerProps {
  unlockedIds: string[];
  revealed: boolean;
  onSelectNote: (note: QuestNote) => void;
  onClose: () => void;
}

export function KeepsakeDrawer({ unlockedIds, revealed, onSelectNote, onClose }: KeepsakeDrawerProps) {
  const unlockedSet = new Set(unlockedIds);
  const foundRegular = unlockedIds.filter((id) => id !== 'qnote-13-secret').length;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-[#0d0818]/80">
      <div className="modal-pop w-full max-w-lg max-h-[88dvh] flex flex-col bg-[#1a112c] text-[#fff5e4] pixel-frame">
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b-2 border-[#fff5e4]/15">
          <div>
            <h2 className="font-pixel text-sm sm:text-base text-[#ffd166]">
              {revealed ? 'Rifat’s Love Letters' : 'Collected Letters'}
            </h2>
            <p className="text-xs font-semibold text-[#ffe8bd]/80 mt-0.5 tabular-nums">
              {foundRegular} of 12 letters found
              {unlockedSet.has('qnote-13-secret') ? ' · Secret 13th unlocked' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close letters"
            className="inline-flex items-center justify-center w-9 h-9 border-2 border-[#fff5e4]/25 hover:border-[#ffd166] text-[#fff5e4] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-4 sm:p-5 flex flex-col gap-2.5">
          {QUEST_NOTES.map((note) => {
            const isUnlocked = unlockedSet.has(note.id);
            const title = revealed ? note.revealedTitle : note.mysteryTitle;
            return (
              <button
                key={note.id}
                type="button"
                disabled={!isUnlocked}
                onClick={() => isUnlocked && onSelectNote(note)}
                className={`w-full text-left p-3.5 border-2 transition-colors ${
                  isUnlocked
                    ? 'bg-[#2a1b42] border-[#d8b4ff]/55 hover:border-[#ffd166] cursor-pointer'
                    : 'bg-[#150d24] border-[#fff5e4]/12 cursor-default opacity-80'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-pixel text-[9px] text-[#ffd166]/90">
                      {note.realmName}
                    </p>
                    <p className={`mt-1 font-bold text-sm ${isUnlocked ? 'text-[#fff5e4]' : 'text-[#fff5e4]/55'}`}>
                      {isUnlocked ? title : 'Unfound Letter'}
                    </p>
                    <p className="mt-1 text-xs text-[#ffe8bd]/75 leading-relaxed">
                      {isUnlocked ? 'Tap to read again.' : note.hint}
                    </p>
                  </div>
                  {!isUnlocked && <Lock className="w-4 h-4 text-[#fff5e4]/40 shrink-0 mt-1" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
