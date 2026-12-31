export type GameScreen =
  | 'TITLE'
  | 'PROLOGUE'
  | 'PLAYING'
  | 'NOTE_OPEN'
  | 'RIDDLE_OPEN'
  | 'MINIGAME_OPEN'
  | 'REVEAL_MOMENT'
  | 'RIFAT_REVEAL'
  | 'LEVEL_CLEAR'
  | 'FINALE';

export type MiniGameKind = 'chime' | 'stars' | 'lanterns' | 'lock' | 'match';

export type CompanionMode = 'none' | 'cloaked' | 'abducted' | 'rifat';

export type CharacterId = 'kaifa' | 'partner';

export type MusicTrack = 'title' | 'stage1' | 'stage2' | 'stage3' | 'finale';

export interface QuestNote {
  id: string;
  levelIndex: number; // 5..9, or 10 for bonus secret note
  realmName: string;
  mysteryTitle: string;
  revealedTitle: string;
  mysterySignature: string;
  revealedSignature: string;
  body: string;
  hint: string;
  secretBonus?: boolean;
}

export interface DialogueMessage {
  speaker: 'traveler' | 'keeper' | 'kaifa' | 'partner' | 'villain' | 'shrine';
  speakerName: string;
  text: string;
}

export interface RiddlePrompt {
  id: string;
  title: string;
  question: string;
  options: string[];
  correctIndex: number;
  successLine: string;
  wrongHint: string;
  rewardNoteId?: string;
}

export interface LevelPlatform {
  x: number;
  y: number;
  w: number;
  h: number;
  kind?: 'solid' | 'ledge' | 'bounce' | 'moving' | 'gate';
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
  movePhase?: number;
  gateTag?: string;
}

export interface LevelHazard {
  id: number | string;
  x: number;
  y: number;
  rangeX: number;
  rangeY: number;
  speed: number;
  phase: number;
  radius: number;
  kind: 'wisp' | 'ember' | 'mist';
}

export interface LevelCollectible {
  id: string;
  x: number;
  y: number;
  kind: 'key' | 'shard' | 'seal' | 'compass' | 'blossom' | 'note' | 'heart';
  noteId?: string;
  label?: string;
}

export interface LevelInteractable {
  id: string;
  x: number;
  y: number;
  kind:
    | 'shrine'
    | 'lantern_order'
    | 'switch'
    | 'riddle'
    | 'minigame'
    | 'checkpoint'
    | 'mirror_reveal'
    | 'villain_boss'
    | 'exit_gate'
    | 'keeper';
  color?: string;
  orderIndex?: number;
  bonus?: boolean;
  label?: string;
  gateTag?: string;
  riddleId?: string;
  miniGameKind?: MiniGameKind;
  dialogueOnActivate?: string;
}

export interface QuestLevelConfig {
  index: number;
  realmName: string;
  subtitle: string;
  music: MusicTrack;
  width: number;
  height: number;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  groundColor: string;
  groundTop: string;
  accentColor: string;
  questTitle: string;
  questGoalLabel: string;
  spawnX: number;
  spawnY: number;
  requiredKeys: number;
  requiredShrines: number;
  requiredOrderCount: number;
  orderHintText?: string;
  requiredSwitches: number;
  requireRiddle?: boolean;
  requireMirror?: boolean;
  requireBoss?: boolean;
  requireMiniGame?: MiniGameKind;
  companionMode: CompanionMode;
  companionLines?: string[];
  hasAmbush?: boolean;
  abductionTriggerX?: number;
  introLine: string;
  keeperWhisper?: string;
  whisperTriggerRatio?: number;
  clearTitle: string;
  clearBody: string;
  platforms: LevelPlatform[];
  hazards: LevelHazard[];
  collectibles: LevelCollectible[];
  interactables: LevelInteractable[];
}

export interface HudSnapshot {
  levelIndex: number;
  totalLevels: number;
  realmName: string;
  questTitle: string;
  questSteps: { label: string; done: boolean }[];
  notesFound: string[];
  totalRegularNotes: number;
  hearts: number;
  maxHearts: number;
  score: number;
  combo: number;
  rank: 'S' | 'A' | 'B' | 'C';
  bossHitsLeft: number;
  ambushActive: boolean;
  muted: boolean;
  kaifaRevealed: boolean;
  rifatRevealed: boolean;
  companionActive: boolean;
  companionStatus: string | null;
  nearPrompt: string | null;
  dialogue: DialogueMessage | null;
  flashMessage: string | null;
  orderHint: string | null;
}

export interface SaveData {
  unlockedNotes: string[];
  highestLevel: number;
  bestScore: number;
  bestRank: 'S' | 'A' | 'B' | 'C';
  kaifaRevealed: boolean;
  rifatRevealed: boolean;
  hasCompleted: boolean;
}
