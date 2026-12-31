import { useCallback, useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { DialogueBubble } from './components/DialogueBubble';
import { FinaleOverlay } from './components/FinaleOverlay';
import { GameHud } from './components/GameHud';
import { KeepsakeDrawer } from './components/KeepsakeDrawer';
import { LoveNoteModal } from './components/LoveNoteModal';
import { MirrorRevealModal } from './components/MirrorRevealModal';
import { MixedMiniGameModal } from './components/MixedMiniGames';
import { PrologueModal } from './components/PrologueModal';
import { RiddleModal } from './components/RiddleModal';
import { RifatRevealModal } from './components/RifatRevealModal';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls } from './components/TouchControls';
import { RetroAudioEngine } from './game/audio';
import { QUEST_LEVELS } from './game/levels';
import { computeRank, loadSaveData, QUEST_NOTES, RIDDLES, writeSaveData } from './game/notesAndWish';
import { QuestEngine } from './game/questEngine';
import { GameScreen, HudSnapshot, MiniGameKind, QuestNote, RiddlePrompt, SaveData } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  levelIndex: 0,
  totalLevels: QUEST_LEVELS.length,
  realmName: QUEST_LEVELS[0].realmName,
  questTitle: QUEST_LEVELS[0].questTitle,
  questSteps: [],
  notesFound: [],
  totalRegularNotes: 12,
  hearts: 3,
  maxHearts: 3,
  score: 0,
  combo: 1,
  rank: 'C',
  bossHitsLeft: 3,
  muted: false,
  kaifaRevealed: false,
  rifatRevealed: false,
  companionActive: false,
  ambushActive: false,
  companionStatus: null,
  nearPrompt: null,
  dialogue: null,
  flashMessage: null,
  orderHint: null,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<RetroAudioEngine | null>(null);
  const engineRef = useRef<QuestEngine | null>(null);

  const [saveData, setSaveData] = useState<SaveData>(() => loadSaveData());
  const [screen, setScreen] = useState<GameScreen>('TITLE');
  const [hud, setHud] = useState<HudSnapshot>(() => {
    const s = loadSaveData();
    return {
      ...INITIAL_HUD,
      notesFound: s.unlockedNotes,
      kaifaRevealed: s.kaifaRevealed,
      rifatRevealed: s.rifatRevealed,
    };
  });

  const [activeNote, setActiveNote] = useState<QuestNote | null>(null);
  const [activeRiddle, setActiveRiddle] = useState<RiddlePrompt | null>(null);
  const [activeMiniGame, setActiveMiniGame] = useState<MiniGameKind | null>(null);
  const [returnScreen, setReturnScreen] = useState<GameScreen>('PLAYING');
  const [clearLevelIdx, setClearLevelIdx] = useState(0);
  const [keepsakeOpen, setKeepsakeOpen] = useState(false);

  const persistSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSaveData((prev) => {
      const next = updater(prev);
      writeSaveData(next);
      return next;
    });
  }, []);

  const unlockNoteById = useCallback(
    (noteId: string) => {
      const note = QUEST_NOTES.find((n) => n.id === noteId);
      if (!note) return;

      persistSave((prev) => {
        const set = new Set(prev.unlockedNotes);
        set.add(noteId);
        const regularCount = QUEST_NOTES.filter((n) => !n.secretBonus && set.has(n.id)).length;
        if (regularCount === 12) set.add('qnote-13-secret');
        return { ...prev, unlockedNotes: Array.from(set) };
      });

      setActiveNote(note);
      setReturnScreen('PLAYING');
      setScreen('NOTE_OPEN');
      engineRef.current?.setScreen('NOTE_OPEN');
    },
    [persistSave]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const audio = new RetroAudioEngine();
    audioRef.current = audio;
    const initial = loadSaveData();

    const engine = new QuestEngine(
      canvas,
      audio,
      {
        onHudUpdate: (snapshot) => setHud(snapshot),
        onNoteFound: (noteId) => unlockNoteById(noteId),
        onRiddleOpen: (riddleId) => {
          const r = RIDDLES[riddleId];
          if (r) {
            setActiveRiddle(r);
            setScreen('RIDDLE_OPEN');
          }
        },
        onMiniGameOpen: (kind) => {
          setActiveMiniGame(kind);
          setScreen('MINIGAME_OPEN');
        },
        onKaifaReveal: () => {
          persistSave((prev) => ({ ...prev, kaifaRevealed: true }));
          setScreen('REVEAL_MOMENT');
          engineRef.current?.setScreen('REVEAL_MOMENT');
        },
        onRifatReveal: () => {
          persistSave((prev) => ({ ...prev, kaifaRevealed: true, rifatRevealed: true }));
          setScreen('RIFAT_REVEAL');
          engineRef.current?.setScreen('RIFAT_REVEAL');
        },
        onLevelClear: (idx) => {
          setClearLevelIdx(idx);
          persistSave((prev) => ({
            ...prev,
            highestLevel: Math.max(prev.highestLevel, Math.min(QUEST_LEVELS.length - 1, idx + 1)),
          }));
          setScreen('LEVEL_CLEAR');
        },
        onFinaleStart: (finalScore, finalRank) => {
          persistSave((prev) => {
            const bestScore = Math.max(prev.bestScore, finalScore);
            return {
              ...prev,
              bestScore,
              bestRank: finalScore >= prev.bestScore ? finalRank : computeRank(bestScore),
              kaifaRevealed: true,
              rifatRevealed: true,
              hasCompleted: true,
            };
          });
          setScreen('FINALE');
        },
      },
      initial
    );

    engineRef.current = engine;
    engine.setScreen('TITLE');
    engine.startLoop();

    return () => {
      engine.dispose();
      engineRef.current = null;
      audio.dispose();
      audioRef.current = null;
    };
  }, [persistSave, unlockNoteById]);

  useEffect(() => {
    engineRef.current?.syncSaveState(saveData);
  }, [saveData]);

  const handleStartNew = useCallback(() => {
    audioRef.current?.unlock();
    setKeepsakeOpen(false);
    setActiveNote(null);
    setActiveRiddle(null);
    setActiveMiniGame(null);
    engineRef.current?.resetRunScore();
    persistSave((prev) => ({
      ...prev,
      kaifaRevealed: false,
      rifatRevealed: false,
    }));
    setScreen('PROLOGUE');
    engineRef.current?.setScreen('PROLOGUE');
  }, [persistSave]);

  const handleBeginAfterPrologue = useCallback(() => {
    audioRef.current?.unlock();
    setScreen('PLAYING');
    engineRef.current?.loadLevel(0);
  }, []);

  const handleContinue = useCallback(() => {
    audioRef.current?.unlock();
    setKeepsakeOpen(false);
    const target = Math.min(QUEST_LEVELS.length - 1, saveData.highestLevel);
    setScreen('PLAYING');
    engineRef.current?.loadLevel(target);
  }, [saveData.highestLevel]);

  const handleNextLevel = useCallback(() => {
    audioRef.current?.unlock();
    const next = Math.min(QUEST_LEVELS.length - 1, clearLevelIdx + 1);
    setScreen('PLAYING');
    engineRef.current?.loadLevel(next);
  }, [clearLevelIdx]);

  const handleGoHome = useCallback(() => {
    setKeepsakeOpen(false);
    setActiveNote(null);
    setActiveRiddle(null);
    setActiveMiniGame(null);
    setScreen('TITLE');
    engineRef.current?.setScreen('TITLE');
  }, []);

  const handleToggleMute = useCallback(() => {
    const muted = audioRef.current?.toggleMute() ?? false;
    setHud((prev) => ({ ...prev, muted }));
  }, []);

  const handleCloseNote = useCallback(() => {
    setActiveNote(null);
    setScreen(returnScreen);
    if (returnScreen === 'PLAYING') {
      engineRef.current?.setScreen('PLAYING');
    }
  }, [returnScreen]);

  const handleSelectSavedNote = useCallback(
    (note: QuestNote) => {
      setKeepsakeOpen(false);
      setReturnScreen(screen);
      setActiveNote(note);
      setScreen('NOTE_OPEN');
      if (screen === 'PLAYING') {
        engineRef.current?.setScreen('NOTE_OPEN');
      }
    },
    [screen]
  );

  const handleRiddleSolved = useCallback(() => {
    const reward = activeRiddle?.rewardNoteId;
    setActiveRiddle(null);
    engineRef.current?.markRiddleSolved(reward);
    if (!reward) setScreen('PLAYING');
  }, [activeRiddle]);

  const handleRiddleClose = useCallback(() => {
    setActiveRiddle(null);
    setScreen('PLAYING');
    engineRef.current?.setScreen('PLAYING');
  }, []);

  const handleMiniGameComplete = useCallback((bonusScore: number) => {
    setActiveMiniGame(null);
    setScreen('PLAYING');
    engineRef.current?.markMiniGameSolved(bonusScore);
  }, []);

  const handleMiniGameClose = useCallback(() => {
    setActiveMiniGame(null);
    setScreen('PLAYING');
    engineRef.current?.setScreen('PLAYING');
  }, []);

  const handleMirrorContinue = useCallback(() => {
    setScreen('PLAYING');
    engineRef.current?.triggerMirrorRevealDone();
  }, []);

  const handleRifatRevealContinue = useCallback(() => {
    setClearLevelIdx(7);
    persistSave((prev) => ({
      ...prev,
      kaifaRevealed: true,
      rifatRevealed: true,
      highestLevel: Math.max(prev.highestLevel, 8),
    }));
    engineRef.current?.triggerRifatRevealDone();
  }, [persistSave]);

  const regularNotesFound = saveData.unlockedNotes.filter((id) => id !== 'qnote-13-secret').length;
  const hasSecret = saveData.unlockedNotes.includes('qnote-13-secret');
  const clearedLevel = QUEST_LEVELS[clearLevelIdx] ?? QUEST_LEVELS[0];

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#0e0a1d]">
      {/* Full-bleed responsive pixel canvas — ZERO letterboxing on phones or desktops */}
      <canvas
        ref={canvasRef}
        aria-label="Lanterns of 2027 quest canvas"
        className="pixel-canvas block w-full h-full touch-none"
      />

      {screen === 'TITLE' && (
        <TitleScreen
          notesCount={regularNotesFound}
          hasProgress={saveData.highestLevel > 0 || saveData.hasCompleted}
          highestLevel={saveData.highestLevel}
          muted={hud.muted}
          onStartNew={handleStartNew}
          onContinue={handleContinue}
          onOpenNotes={() => setKeepsakeOpen(true)}
          onToggleMute={handleToggleMute}
        />
      )}

      {screen === 'PROLOGUE' && <PrologueModal onStart={handleBeginAfterPrologue} />}

      {(screen === 'PLAYING' || screen === 'NOTE_OPEN' || screen === 'RIDDLE_OPEN' || screen === 'MINIGAME_OPEN' || screen === 'REVEAL_MOMENT' || screen === 'RIFAT_REVEAL' || screen === 'LEVEL_CLEAR') && (
        <GameHud
          hud={hud}
          onOpenNotes={() => setKeepsakeOpen(true)}
          onToggleMute={handleToggleMute}
          onGoHome={handleGoHome}
        />
      )}

      {/* Transient toast positioned cleanly below mobile HUD */}
      {screen === 'PLAYING' && hud.flashMessage && (
        <div className="fixed top-[98px] sm:top-5 inset-x-0 z-25 flex justify-center px-3 pointer-events-none">
          <div className="modal-pop bg-[#1b1130]/94 border-2 border-[#ffd166] px-3 py-1.5 font-pixel text-[9px] sm:text-xs text-[#ffd166] text-center shadow-lg max-w-[92vw]">
            {hud.flashMessage}
          </div>
        </div>
      )}

      {/* Contextual prompt positioned cleanly above mobile joystick & action buttons */}
      {screen === 'PLAYING' && hud.nearPrompt && (
        <div className="fixed bottom-[168px] md:bottom-10 inset-x-0 z-22 flex justify-center px-3 pointer-events-none">
          <button
            type="button"
            onClick={() => (hud.ambushActive ? engineRef.current?.triggerAttack() : engineRef.current?.triggerInteract())}
            className="pointer-events-auto bg-[#ffd166] text-[#1a112b] px-4 py-2 font-pixel text-[10px] sm:text-xs pixel-btn-primary cursor-pointer"
          >
            {hud.nearPrompt}
          </button>
        </div>
      )}

      {screen === 'PLAYING' && hud.dialogue && !hud.nearPrompt && (
        <DialogueBubble
          message={hud.dialogue}
          onDismiss={() => engineRef.current?.dismissDialogue()}
        />
      )}

      {screen === 'PLAYING' && (
        <TouchControls
          highlightInteract={Boolean(hud.nearPrompt) && !hud.ambushActive}
          ambushActive={hud.ambushActive}
          onMoveAxis={(axis) => engineRef.current?.setTouchAxis(axis)}
          onJump={() => engineRef.current?.triggerJump()}
          onAttack={() => engineRef.current?.triggerAttack()}
          onDash={() => engineRef.current?.triggerDash()}
          onInteract={() => engineRef.current?.triggerInteract()}
        />
      )}

      {screen === 'RIDDLE_OPEN' && activeRiddle && (
        <RiddleModal
          riddle={activeRiddle}
          onSolved={handleRiddleSolved}
          onClose={handleRiddleClose}
        />
      )}

      {screen === 'MINIGAME_OPEN' && activeMiniGame && (
        <MixedMiniGameModal
          kind={activeMiniGame}
          audio={audioRef.current}
          onComplete={handleMiniGameComplete}
          onClose={handleMiniGameClose}
        />
      )}

      {screen === 'REVEAL_MOMENT' && (
        <MirrorRevealModal onContinue={handleMirrorContinue} />
      )}

      {screen === 'RIFAT_REVEAL' && (
        <RifatRevealModal onContinue={handleRifatRevealContinue} />
      )}

      {screen === 'LEVEL_CLEAR' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0d0818]/68">
          <div className="modal-pop w-full max-w-md bg-[#1a112c]/95 p-6 text-center pixel-frame flex flex-col items-center gap-3.5">
            <Sparkles className="w-7 h-7 text-[#ffd166]" />
            <p className="font-pixel text-[10px] text-[#d8b4ff]">
              {clearedLevel.subtitle} COMPLETE
            </p>
            <h2 className="font-pixel text-base sm:text-lg text-[#ffd166]">
              {clearedLevel.clearTitle}
            </h2>
            <p className="text-sm font-semibold text-[#ffe8bd] leading-relaxed">
              {clearedLevel.clearBody}
            </p>
            <button
              type="button"
              onClick={handleNextLevel}
              className="mt-1 pixel-btn-primary px-6 py-3 bg-[#ffd166] text-[#1a112b] font-pixel text-xs cursor-pointer"
            >
              Enter Realm {clearLevelIdx + 2}
            </button>
          </div>
        </div>
      )}

      {screen === 'FINALE' && (
        <FinaleOverlay
          notesCount={regularNotesFound}
          hasSecret={hasSecret}
          score={hud.score}
          rank={hud.rank}
          bestScore={saveData.bestScore}
          bestRank={saveData.bestRank}
          onLaunchFirework={() => engineRef.current?.triggerSkyFirework()}
          onFlowerRain={() => engineRef.current?.triggerFlowerBurst()}
          onOpenNotes={() => setKeepsakeOpen(true)}
          onReplay={handleStartNew}
        />
      )}

      {activeNote && (
        <LoveNoteModal
          note={activeNote}
          revealed={saveData.rifatRevealed}
          onClose={handleCloseNote}
        />
      )}

      {keepsakeOpen && (
        <KeepsakeDrawer
          unlockedIds={saveData.unlockedNotes}
          revealed={saveData.rifatRevealed}
          onSelectNote={handleSelectSavedNote}
          onClose={() => setKeepsakeOpen(false)}
        />
      )}
    </div>
  );
}
