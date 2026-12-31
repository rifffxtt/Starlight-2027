import { RetroAudioEngine } from './audio';
import { QUEST_LEVELS } from './levels';
import { computeRank, SPRITE_PATHS, TRUE_PARTNER_NAME, TRUE_PLAYER_NAME } from './notesAndWish';
import {
  CompanionMode,
  DialogueMessage,
  GameScreen,
  HudSnapshot,
  LevelInteractable,
  LevelPlatform,
  MiniGameKind,
  QuestLevelConfig,
  SaveData,
} from './types';

const GRAVITY = 1120;
const JUMP_VY = -520;
const BOUNCE_VY = -700;
const MOVE_SPEED = 252;
const DASH_SPEED = 430;
const PLAYER_W = 30;
const PLAYER_H = 66;
const SPRITE_DRAW_H = 82;
const MAX_HEARTS = 3;

type SpritePose = 'idle' | 'walk1' | 'walk2' | 'walk3' | 'pose' | 'action';

interface LoadedSprites {
  kaifa: Partial<Record<SpritePose, HTMLImageElement>>;
  partner: Partial<Record<SpritePose, HTMLImageElement>>;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
  kind: 'pixel' | 'heart';
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface FireworkRocket {
  x: number;
  y: number;
  vy: number;
  targetY: number;
  color: string;
  shape: 'circle' | 'heart';
}

interface Star {
  x: number; // normalized 0..1
  y: number; // normalized 0..1 of upper sky
  size: number;
  phase: number;
  speed: number;
  color: string;
}

interface FlowerPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  color: string;
}

interface ProjectileBolt {
  x: number;
  y: number;
  vx: number;
  vy: number;
  from: 'player' | 'bot' | 'villain';
  color: string;
  radius: number;
  life: number;
}

interface Firefly {
  x: number;
  y: number;
  phase: number;
  speed: number;
  size: number;
}

export interface QuestEngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onNoteFound: (noteId: string) => void;
  onRiddleOpen: (riddleId: string) => void;
  onMiniGameOpen: (kind: MiniGameKind) => void;
  onKaifaReveal: () => void;
  onRifatReveal: () => void;
  onLevelClear: (levelIndex: number) => void;
  onFinaleStart: (finalScore: number, finalRank: 'S' | 'A' | 'B' | 'C') => void;
}

const FW_COLORS = ['#ffd166', '#ff8fb1', '#b8f2e6', '#d8b4ff', '#fff0c4', '#ff9b71'];
const PETAL_COLORS = ['#ff9ec2', '#ff6fa5', '#ffd166', '#fff2da', '#e2b8ff', '#ffb3c8'];

export class QuestEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private audio: RetroAudioEngine;
  private callbacks: QuestEngineCallbacks;
  private resizeObserver: ResizeObserver | null = null;

  // Dynamic responsive logical viewport (height-driven on mobile so characters look BIG & crisp!)
  private viewW = 960;
  private viewH = 540;
  private dpr = 1;
  private isPortrait = false;
  private isTouch = false;

  private rafId: number | null = null;
  private lastTs = 0;
  private time = 0;
  private lastHudPush = 0;

  private sprites: LoadedSprites = { kaifa: {}, partner: {} };
  private stars: Star[] = [];

  private screen: GameScreen = 'TITLE';
  private levelIndex = 0;
  private level: QuestLevelConfig = QUEST_LEVELS[0];

  // Reveal flags
  private kaifaRevealed = false;
  private rifatRevealed = false;
  private notesFound = new Set<string>();

  // Camera
  private camX = 0;
  private camY = 0;

  // Player physics
  private px = 90;
  private py = 488;
  private vx = 0;
  private vy = 0;
  private facing: 1 | -1 = 1;
  private grounded = false;
  private doubleJumpReady = true;
  private coyoteTimer = 0;
  private jumpBuffer = 0;
  private walkAnim = 0;
  private actionTimer = 0;
  private invulnTimer = 0;
  private dashTimer = 0;
  private dashCooldown = 0;
  private ridingPlatform: LevelPlatform | null = null;
  private hearts = MAX_HEARTS;
  private checkpointX = 90;
  private checkpointY = 488;

  // Level state
  private collectedIds = new Set<string>();
  private activatedIds = new Set<string>();
  private keysCollected = 0;
  private shrinesLit = 0;
  private switchesPressed = 0;
  private orderProgress = 0;
  private riddleSolved = false;
  private mirrorDone = false;
  private miniGameDone = false;
  private keeperWhisperShown = false;
  private bossHitsLeft = 3;
  private bossDefeated = false;
  private score = 0;
  private combo = 1;
  private comboTimer = 0;
  private gateOpenAnim = new Map<string, number>();

  // Companion bot (Keeper in Realms 4b-6, Rifat in Realms 9-10)
  private companionMode: CompanionMode = 'none';
  private companionActive = false;
  private botX = 40;
  private botY = 488;
  private botVy = 0;
  private botFacing: 1 | -1 = 1;
  private botWalkAnim = 0;
  private botActionTimer = 0;
  private botTaskCooldown = 0;
  private botShotCooldown = 0;
  private botStatus: string | null = null;
  private botLineIdx = 0;
  private botLineTimer = 6.5;

  // Abduction / Ambush sequence (Realm 6 — Eclipse Bridge)
  private abductionState: 'idle' | 'fight' | 'capture' | 'lift' | 'done' = 'idle';
  private villainX = 0;
  private villainY = -120;
  private ambushHitsLeft = 5;
  private ambushOrbsCooldown = 1.6;
  private ambushCaptureTimer = 0;
  private villainHpFlash = 0;
  private shakeTimer = 0;

  // Active combat & stunned hazards
  private stunnedHazards = new Map<string, number>();
  private bolts: ProjectileBolt[] = [];
  private playerShotCooldown = 0;

  // Input
  private keys = new Set<string>();
  private touchAxis = 0;
  private nearInteractable: LevelInteractable | null = null;
  private dialogue: DialogueMessage | null = null;
  private dialogueTimer = 0;
  private flashMessage: string | null = null;
  private flashTimer = 0;

  // FX
  private particles: Particle[] = [];
  private petals: FlowerPetal[] = [];
  private fireflies: Firefly[] = [];
  private floatingTexts: FloatingText[] = [];
  private rockets: FireworkRocket[] = [];
  private fwTimer = 1.2;

  constructor(
    canvas: HTMLCanvasElement,
    audio: RetroAudioEngine,
    callbacks: QuestEngineCallbacks,
    save: SaveData
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('2D context unavailable');
    this.ctx = context;
    this.audio = audio;
    this.callbacks = callbacks;

    this.kaifaRevealed = save.kaifaRevealed;
    this.rifatRevealed = save.rifatRevealed;
    this.notesFound = new Set(save.unlockedNotes);
    this.isTouch = window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;

    this.initStars();
    this.initFireflies();
    this.handleResize();
    this.loadSprites();
    this.bindEvents();
    this.pushHud(true);
  }

  private initStars(): void {
    const colors = ['#fff8e7', '#ffe29a', '#ffd2e4', '#d8d2ff', '#c9f2ff'];
    this.stars = Array.from({ length: 92 }, (_, i) => ({
      x: ((i * 0.6180339) % 1),
      y: ((i * 0.37123) % 1),
      size: i % 10 === 0 ? 3 : i % 3 === 0 ? 2 : 1.5,
      phase: (i * 0.85) % (Math.PI * 2),
      speed: 1.2 + (i % 5) * 0.4,
      color: colors[i % colors.length],
    }));
  }

  private initFireflies(): void {
    this.fireflies = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 0.6180339) % 1,
      y: 0.25 + ((i * 0.413) % 0.6),
      phase: (i * 1.17) % (Math.PI * 2),
      speed: 0.6 + (i % 4) * 0.25,
      size: i % 3 === 0 ? 3 : 2,
    }));
  }

  private getCharDrawH(): number {
    return this.isPortrait ? 104 : 88;
  }

  private handleResize = (): void => {
    const w = Math.max(320, this.canvas.clientWidth || window.innerWidth);
    const h = Math.max(320, this.canvas.clientHeight || window.innerHeight);
    const aspect = w / h;
    this.isPortrait = aspect < 1.0;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);

    if (this.isPortrait) {
      // Base on height so sprites stay BIG (~15% of screen height) instead of microscopic on phones!
      this.viewH = 740;
      this.viewW = Math.max(310, Math.round(740 * aspect));
    } else if (aspect < 1.45) {
      // Tablets / near-square windows
      this.viewH = 540;
      this.viewW = Math.round(540 * aspect);
    } else {
      // Landscape phones (big crisp sprites!) & desktops
      this.viewH = h <= 520 ? 480 : 520;
      this.viewW = Math.max(700, Math.min(1120, Math.round(this.viewH * aspect)));
    }

    this.canvas.width = Math.round(this.viewW * this.dpr);
    this.canvas.height = Math.round(this.viewH * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  };

  private loadSprites(): void {
    (['kaifa', 'partner'] as const).forEach((charId) => {
      const paths = SPRITE_PATHS[charId];
      (Object.keys(paths) as SpritePose[]).forEach((pose) => {
        const img = new Image();
        img.src = paths[pose];
        img.onload = () => {
          this.sprites[charId][pose] = img;
        };
      });
    });
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.handleResize);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.canvas);
    }
  }

  public dispose(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.handleResize);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.resizeObserver?.disconnect();
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTs = performance.now();
    const tick = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public setScreen(screen: GameScreen): void {
    this.screen = screen;
    if (screen === 'TITLE') {
      this.audio.playMusic('title');
      this.dialogue = null;
      this.flashMessage = null;
    }
    this.pushHud(true);
  }

  public syncSaveState(save: SaveData): void {
    this.notesFound = new Set(save.unlockedNotes);
    this.kaifaRevealed = save.kaifaRevealed;
    this.rifatRevealed = save.rifatRevealed;
    this.pushHud(true);
  }

  public loadLevel(idx: number): void {
    this.audio.unlock();
    const safeIdx = Math.max(0, Math.min(QUEST_LEVELS.length - 1, idx));
    this.levelIndex = safeIdx;
    this.level = QUEST_LEVELS[safeIdx];
    this.screen = 'PLAYING';
    this.audio.playMusic(this.level.music);

    this.px = this.level.spawnX;
    this.py = this.level.spawnY;
    this.checkpointX = this.level.spawnX;
    this.checkpointY = this.level.spawnY;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.grounded = false;
    this.doubleJumpReady = true;
    this.coyoteTimer = 0;
    this.jumpBuffer = 0;
    this.invulnTimer = 0;
    this.dashTimer = 0;
    this.hearts = MAX_HEARTS;

    this.collectedIds.clear();
    this.activatedIds.clear();
    this.gateOpenAnim.clear();
    this.keysCollected = 0;
    this.shrinesLit = 0;
    this.switchesPressed = 0;
    this.orderProgress = 0;
    this.riddleSolved = false;
    this.mirrorDone = false;
    this.miniGameDone = false;
    this.keeperWhisperShown = false;
    this.bossHitsLeft = 3;
    this.bossDefeated = false;
    this.abductionState = 'idle';
    this.villainX = 0;
    this.villainY = -120;
    this.ambushHitsLeft = 5;
    this.ambushOrbsCooldown = 1.6;
    this.ambushCaptureTimer = 0;
    this.villainHpFlash = 0;
    this.shakeTimer = 0;
    this.stunnedHazards.clear();
    this.bolts = [];
    this.playerShotCooldown = 0;
    this.touchAxis = 0;

    // Companion Bot setup per realm!
    this.companionMode = this.level.companionMode;
    this.companionActive =
      this.companionMode === 'cloaked' ||
      this.companionMode === 'abducted' ||
      this.companionMode === 'rifat';
    this.botX = Math.max(28, this.level.spawnX - 48);
    this.botY = this.level.spawnY;
    this.botVy = 0;
    this.botFacing = 1;
    this.botWalkAnim = 0;
    this.botActionTimer = 0;
    this.botTaskCooldown = 0.4;
    this.botShotCooldown = 0.9;
    this.botStatus = this.companionActive ? 'With you' : null;
    this.botLineIdx = 0;
    this.botLineTimer = 5.5;

    // Realms 5+ always play as revealed Kaifa; Realms 9-10 always have Rifat revealed
    if (safeIdx >= 4) this.kaifaRevealed = true;
    if (safeIdx >= 8) this.rifatRevealed = true;

    this.nearInteractable = null;
    this.particles = [];
    this.floatingTexts = [];
    this.rockets = [];
    this.petals = [];

    this.camX = 0;
    this.camY = this.computeTargetCamY();

    this.showDialogue('shrine', this.level.realmName, this.level.introLine, 5.2);
    this.pushHud(true);
  }

  private computeTargetCamY(): number {
    // On portrait phones, place ground cleanly above the joystick & action buttons (~62% down viewport)!
    if (this.isPortrait) {
      return 492 - this.viewH * 0.62;
    }
    return Math.max(0, this.level.height - this.viewH);
  }

  public resetRunScore(): void {
    this.score = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.pushHud(true);
  }

  private addScore(base: number, x?: number, y?: number): void {
    const pts = Math.round(base * this.combo);
    this.score += pts;
    this.combo = Math.min(3, this.combo + 1);
    this.comboTimer = 5.5;
    if (x !== undefined && y !== undefined) {
      this.floatingTexts.push({
        x,
        y,
        text: this.combo > 2 ? `+${pts} x${this.combo - 1}` : `+${pts}`,
        color: '#ffe58f',
        life: 0,
        maxLife: 1.25,
      });
    }
  }

  public markMiniGameSolved(bonusScore: number): void {
    this.miniGameDone = true;
    const obj = this.level.interactables.find((it) => it.kind === 'minigame');
    if (obj) {
      this.activatedIds.add(obj.id);
      this.spawnBurst(obj.x, obj.y - 45, '#8be9fd', 24, 'pixel');
      this.spawnBurst(obj.x, obj.y - 45, '#ffd166', 10, 'heart');
      this.floatingTexts.push({
        x: obj.x,
        y: obj.y - 78,
        text: `+${bonusScore}`,
        color: '#8be9fd',
        life: 0,
        maxLife: 1.5,
      });
    }
    this.score += bonusScore;
    this.combo = Math.min(3, this.combo + 1);
    this.comboTimer = 6.0;
    this.audio.sfxQuestComplete();
    this.screen = 'PLAYING';
    this.checkExitGateOpen();
    this.pushHud(true);
  }

  public markRiddleSolved(rewardNoteId?: string): void {
    this.riddleSolved = true;
    const riddleObj = this.level.interactables.find((it) => it.kind === 'riddle');
    if (riddleObj) {
      this.activatedIds.add(riddleObj.id);
      this.spawnBurst(riddleObj.x, riddleObj.y - 45, '#ffd166', 22, 'pixel');
      this.addScore(350, riddleObj.x, riddleObj.y - 76);
    } else {
      this.addScore(350);
    }
    this.audio.sfxQuestComplete();
    this.screen = 'PLAYING';
    this.checkExitGateOpen();
    if (rewardNoteId && !this.notesFound.has(rewardNoteId)) {
      this.unlockNote(rewardNoteId);
    } else {
      this.pushHud(true);
    }
  }

  public triggerMirrorRevealDone(): void {
    this.mirrorDone = true;
    this.kaifaRevealed = true;
    this.addScore(400, this.px, this.py - 84);
    this.spawnBurst(this.px, this.py - 32, '#ffd166', 28, 'pixel');
    this.spawnBurst(this.px, this.py - 32, '#ff8fb1', 12, 'heart');
    // Cloaked Keeper steps in right after Kaifa's reveal!
    this.companionMode = 'cloaked';
    this.companionActive = true;
    this.botX = Math.min(this.level.width - 60, this.px + 68);
    this.botY = this.py;
    this.botVy = 0;
    this.botFacing = -1;
    this.botStatus = 'With you';
    this.checkExitGateOpen();
    this.screen = 'PLAYING';
    this.showDialogue(
      'keeper',
      'The Keeper',
      'You finally see yourself, Kaifa. Let’s cross the next realms together — I’ll watch your back.',
      6.2
    );
    this.pushHud(true);
  }

  public triggerRifatRevealDone(): void {
    this.rifatRevealed = true;
    this.bossDefeated = true;
    this.screen = 'LEVEL_CLEAR';
    this.callbacks.onLevelClear(this.levelIndex);
    this.pushHud(true);
  }

  public triggerFlowerBurst(): void {
    for (let i = 0; i < 42; i++) {
      this.petals.push({
        x: Math.random() * this.viewW,
        y: -15 - Math.random() * 140,
        vx: -28 + Math.random() * 56,
        vy: 58 + Math.random() * 75,
        size: 5 + Math.random() * 6,
        angle: Math.random() * Math.PI * 2,
        spin: -3.5 + Math.random() * 7,
        color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
      });
    }
    this.audio.sfxSparkle();
  }

  public triggerSkyFirework(): void {
    this.launchFirework(
      this.viewW * (0.2 + Math.random() * 0.6),
      this.viewH * (0.14 + Math.random() * 0.25),
      Math.random() < 0.45 ? 'heart' : 'circle'
    );
  }

  public setTouchDir(dir: -1 | 0 | 1): void {
    this.touchAxis = dir;
    this.keys.delete('TouchLeft');
    this.keys.delete('TouchRight');
    if (dir === -1) this.keys.add('TouchLeft');
    if (dir === 1) this.keys.add('TouchRight');
  }

  public setTouchAxis(axis: number): void {
    const clamped = Math.max(-1, Math.min(1, axis));
    this.touchAxis = Math.abs(clamped) < 0.1 ? 0 : clamped;
  }

  public triggerJump(): void {
    this.audio.unlock();
    this.jumpBuffer = 0.2;
  }

  public triggerDash(): void {
    this.audio.unlock();
    if (this.screen !== 'PLAYING' || this.dashCooldown > 0) return;
    this.dashTimer = 0.16;
    this.dashCooldown = 0.55;
    this.audio.sfxSparkle();
    this.spawnBurst(this.px, this.py - 30, this.level.accentColor, 10, 'pixel');
  }

  public triggerAttack(): void {
    this.audio.unlock();
    if (this.screen === 'FINALE') {
      this.triggerSkyFirework();
      this.triggerFlowerBurst();
      return;
    }
    if (this.screen !== 'PLAYING' || this.playerShotCooldown > 0) return;
    this.playerShotCooldown = 0.28;
    this.actionTimer = 0.28;

    let targetX = this.px + this.facing * 260;
    let targetY = this.py - 42;
    let hasAimTarget = false;

    // Smart ranged auto-aim so mobile players can strike clearly from afar!
    if (this.abductionState === 'fight') {
      const dist = Math.hypot(this.villainX - this.px, this.villainY - 46 - (this.py - 42));
      if (dist <= 560) {
        targetX = this.villainX;
        targetY = this.villainY - 46;
        hasAimTarget = true;
      }
    }

    if (!hasAimTarget && !this.bossDefeated && this.isExitUnlocked()) {
      const boss = this.level.interactables.find((it) => it.kind === 'villain_boss');
      if (boss) {
        const dist = Math.hypot(boss.x - this.px, boss.y - 48 - (this.py - 42));
        if (dist <= 540) {
          targetX = boss.x;
          targetY = boss.y - 48;
          hasAimTarget = true;
        }
      }
    }

    if (!hasAimTarget) {
      let bestDist = 480;
      for (const h of this.level.hazards) {
        if (this.stunnedHazards.has(`${h.id}`)) continue;
        const hx = h.x + Math.sin(this.time * h.speed + h.phase) * h.rangeX;
        const hy = h.y + Math.sin(this.time * h.speed + h.phase) * h.rangeY;
        const d = Math.hypot(hx - this.px, hy - (this.py - 42));
        if (d < bestDist) {
          bestDist = d;
          targetX = hx;
          targetY = hy;
          hasAimTarget = true;
        }
      }
    }

    const dx = targetX - this.px;
    const dy = targetY - (this.py - 42);
    const len = Math.max(1, Math.hypot(dx, dy));
    const speed = 530;
    this.facing = dx >= 0 ? 1 : -1;

    this.bolts.push({
      x: this.px + this.facing * 18,
      y: this.py - 42,
      vx: (dx / len) * speed,
      vy: hasAimTarget ? (dy / len) * speed : 0,
      from: 'player',
      color: '#ffd166',
      radius: 8.5,
      life: 1.5,
    });
    this.spawnBurst(this.px + this.facing * 18, this.py - 42, '#fff0b3', 8, 'pixel');
    this.audio.sfxSparkle();
  }

  private firePlayerAmbushBolt(): boolean {
    if (this.abductionState !== 'fight') return false;
    this.triggerAttack();
    return true;
  }

  public triggerInteract(): void {
    this.audio.unlock();
    if (this.screen === 'FINALE') {
      this.triggerSkyFirework();
      this.triggerFlowerBurst();
      return;
    }
    if (this.screen !== 'PLAYING') return;
    this.actionTimer = 0.28;
    if (this.abductionState === 'fight' && !this.nearInteractable) {
      this.triggerAttack();
      return;
    }
    if (this.nearInteractable) {
      this.interactWith(this.nearInteractable);
    } else {
      this.triggerDash();
    }
  }

  public dismissDialogue(): void {
    this.dialogue = null;
    this.pushHud(true);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const k = e.key.toLowerCase();
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) {
      e.preventDefault();
    }
    this.keys.add(k);

    if (this.screen === 'PLAYING') {
      this.audio.unlock();
      if (k === ' ' || k === 'w' || k === 'arrowup') {
        this.jumpBuffer = 0.13;
      } else if (k === 'e' || k === 'enter' || k === 'f') {
        this.triggerInteract();
      } else if (k === 'j' || k === 'x' || k === 'z') {
        this.triggerAttack();
      } else if (k === 'shift' && this.dashCooldown <= 0) {
        if (this.abductionState === 'fight') {
          this.triggerAttack();
        }
        this.triggerDash();
      }
    } else if (this.screen === 'FINALE' && (k === ' ' || k === 'enter')) {
      this.triggerSkyFirework();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.key.toLowerCase());
  };

  private onPointerDown = (e: PointerEvent): void => {
    this.audio.unlock();
    const rect = this.canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * this.viewW;
    const sy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * this.viewH;

    if (this.screen === 'FINALE') {
      this.launchFirework(
        Math.max(45, Math.min(this.viewW - 45, sx)),
        Math.max(48, Math.min(this.viewH * 0.5, sy)),
        Math.random() < 0.5 ? 'heart' : 'circle'
      );
      return;
    }

    if (this.screen !== 'PLAYING') return;

    if (this.abductionState === 'fight') {
      this.firePlayerAmbushBolt();
      return;
    }

    // Allow mobile/mouse players to tap right on an interactable near them!
    const wx = sx + this.camX;
    const wy = sy + this.camY;
    if (this.nearInteractable) {
      const n = this.nearInteractable;
      if (Math.hypot(wx - n.x, wy - (n.y - 42)) < 75) {
        this.interactWith(n);
      }
    }
  };

  private showDialogue(speaker: DialogueMessage['speaker'], speakerName: string, text: string, dur = 4.4): void {
    this.dialogue = { speaker, speakerName, text };
    this.dialogueTimer = dur;
    this.audio.sfxTalk(speaker === 'kaifa' ? 580 : speaker === 'partner' ? 420 : 490);
    this.pushHud(true);
  }

  private flash(msg: string, dur = 2.4): void {
    this.flashMessage = msg;
    this.flashTimer = dur;
    this.pushHud(true);
  }

  private unlockNote(noteId: string): void {
    if (this.notesFound.has(noteId)) return;
    this.notesFound.add(noteId);
    this.audio.sfxNoteFound();
    this.callbacks.onNoteFound(noteId);
  }

  private isExitUnlocked(): boolean {
    const L = this.level;
    if (this.keysCollected < L.requiredKeys) return false;
    if (this.shrinesLit < L.requiredShrines) return false;
    if (this.orderProgress < L.requiredOrderCount) return false;
    if (this.switchesPressed < L.requiredSwitches) return false;
    if (L.requireRiddle && !this.riddleSolved) return false;
    if (L.requireMirror && !this.mirrorDone) return false;
    if (L.requireMiniGame && !this.miniGameDone) return false;
    // Note: in Realm 8 (requireBoss), the gate opens BEFORE the boss so Kaifa can walk up & defeat him!
    return true;
  }

  private checkExitGateOpen(): void {
    if (this.isExitUnlocked()) {
      this.flash('Realm gate unsealed!', 2.8);
      this.audio.sfxLantern(659.25);
    }
  }

  private interactWith(it: LevelInteractable): void {
    if (it.kind === 'shrine') {
      if (this.activatedIds.has(it.id)) return;
      this.activatedIds.add(it.id);
      this.shrinesLit++;
      this.addScore(220, it.x, it.y - 74);
      this.audio.sfxLantern(440 + this.shrinesLit * 65);
      this.spawnBurst(it.x, it.y - 45, this.level.accentColor, 18, 'pixel');
      if (it.dialogueOnActivate) {
        this.showDialogue('shrine', it.label || 'Shrine', it.dialogueOnActivate, 3.4);
      }
      this.checkExitGateOpen();
      this.pushHud(true);
      return;
    }

    if (it.kind === 'lantern_order') {
      if (this.activatedIds.has(it.id)) return;
      if (it.bonus) {
        this.activatedIds.add(it.id);
        this.addScore(400, it.x, it.y - 74);
        this.audio.sfxLanternFloat();
        this.spawnBurst(it.x, it.y - 45, '#fff0b3', 22, 'pixel');
        this.flash('Bonus lantern found! +400', 2.6);
        this.pushHud(true);
        return;
      }
      if (it.orderIndex === this.orderProgress) {
        this.activatedIds.add(it.id);
        this.orderProgress++;
        this.addScore(150, it.x, it.y - 74);
        this.audio.sfxLantern(480 + this.orderProgress * 85);
        this.spawnBurst(it.x, it.y - 45, it.color || '#ffd166', 18, 'pixel');
        if (this.orderProgress === 3) {
          this.flash('Lantern order complete!', 2.8);
          this.audio.sfxQuestComplete();
        }
        this.checkExitGateOpen();
      } else {
        this.audio.sfxBoing();
        this.flash('Try: Rose → Gold → Violet', 2.8);
        this.orderProgress = 0;
        for (const other of this.level.interactables) {
          if (other.kind === 'lantern_order' && !other.bonus) {
            this.activatedIds.delete(other.id);
          }
        }
      }
      this.pushHud(true);
      return;
    }

    if (it.kind === 'minigame' && it.miniGameKind) {
      if (this.activatedIds.has(it.id) || this.miniGameDone) {
        this.flash('Trial already completed!', 2.0);
        return;
      }
      this.screen = 'MINIGAME_OPEN';
      this.callbacks.onMiniGameOpen(it.miniGameKind);
      return;
    }

    if (it.kind === 'riddle' && it.riddleId) {
      if (this.activatedIds.has(it.id)) {
        this.flash('Seal already solved.', 2.0);
        return;
      }
      if (this.keysCollected < this.level.requiredKeys) {
        this.audio.sfxBoing();
        this.flash(`Collect all items first (${this.keysCollected}/${this.level.requiredKeys}).`, 2.6);
        return;
      }
      this.screen = 'RIDDLE_OPEN';
      this.callbacks.onRiddleOpen(it.riddleId);
      return;
    }

    if (it.kind === 'mirror_reveal') {
      if (this.mirrorDone) return;
      if (this.keysCollected < this.level.requiredKeys || !this.riddleSolved) {
        this.audio.sfxBoing();
        this.flash('Gather 3 Prism Keys & solve the Riddle first.', 3.0);
        return;
      }
      this.audio.sfxReunion();
      this.callbacks.onKaifaReveal();
      return;
    }

    if (it.kind === 'exit_gate') {
      if (!this.isExitUnlocked()) {
        this.audio.sfxBoing();
        this.flash('Finish the quest steps to open the gate.', 2.8);
        return;
      }
      this.addScore(300, it.x, it.y - 90);
      this.audio.sfxQuestComplete();
      this.screen = 'LEVEL_CLEAR';
      this.callbacks.onLevelClear(this.levelIndex);
      this.pushHud(true);
      return;
    }

    if (it.kind === 'villain_boss') {
      if (this.bossDefeated) return;
      if (!this.isExitUnlocked()) {
        this.audio.sfxBoing();
        this.flash('Solve the Keep Seal first!', 2.4);
        return;
      }
      this.bossHitsLeft = Math.max(0, this.bossHitsLeft - 1);
      this.shakeTimer = 0.35;
      this.addScore(250, it.x, it.y - 98);
      this.spawnBurst(it.x, it.y - 54, '#c09bff', 22, 'pixel');
      this.spawnBurst(it.x, it.y - 54, '#ffd166', 12, 'pixel');
      if (this.bossHitsLeft > 0) {
        this.audio.sfxBoing();
        this.flash(`Dark Seal cracking! (${this.bossHitsLeft} left)`, 2.2);
        this.showDialogue('villain', 'The Umbral Lord', 'Impossible! Your lantern light burns too brightly!', 2.8);
      } else {
        this.bossDefeated = true;
        this.rifatRevealed = true;
        this.addScore(600, it.x, it.y - 110);
        this.spawnBurst(it.x, it.y - 56, '#ffd166', 36, 'pixel');
        this.spawnBurst(it.x, it.y - 56, '#ff8fb1', 18, 'heart');
        this.audio.sfxReunion();
        this.screen = 'RIFAT_REVEAL';
        this.callbacks.onRifatReveal();
      }
      this.pushHud(true);
      return;
    }

    if (it.kind === 'keeper') {
      if (!this.isExitUnlocked()) {
        this.audio.sfxBoing();
        this.flash('Complete the Final Midnight Seal first!', 2.6);
        return;
      }
      this.addScore(600);
      this.rifatRevealed = true;
      this.screen = 'FINALE';
      this.audio.playMusic('finale');
      this.audio.sfxReunion();
      this.triggerFlowerBurst();
      this.launchFirework(this.viewW * 0.25, this.viewH * 0.22, 'heart');
      this.launchFirework(this.viewW * 0.75, this.viewH * 0.2, 'heart');
      this.launchFirework(this.viewW * 0.5, this.viewH * 0.16, 'circle');
      this.callbacks.onFinaleStart(this.score, computeRank(this.score));
      this.pushHud(true);
    }
  }

  private getPlatformPosition(p: LevelPlatform): { x: number; y: number } {
    if (p.kind !== 'moving' || !p.moveRange || !p.moveSpeed) {
      return { x: p.x, y: p.y };
    }
    const offset = Math.sin(this.time * p.moveSpeed + (p.movePhase || 0)) * p.moveRange;
    if (p.moveAxis === 'x') return { x: p.x + offset, y: p.y };
    return { x: p.x, y: p.y + offset };
  }

  private getPrevPlatformPosition(p: LevelPlatform, dt: number): { x: number; y: number } {
    if (p.kind !== 'moving' || !p.moveRange || !p.moveSpeed) {
      return { x: p.x, y: p.y };
    }
    const offset = Math.sin((this.time - dt) * p.moveSpeed + (p.movePhase || 0)) * p.moveRange;
    if (p.moveAxis === 'x') return { x: p.x + offset, y: p.y };
    return { x: p.x, y: p.y + offset };
  }

  private isGateOpen(tag?: string): boolean {
    if (tag === 'exit') return this.isExitUnlocked();
    if (tag === 'switches') return this.switchesPressed >= this.level.requiredSwitches;
    return false;
  }

  private update(dt: number): void {
    this.time += dt;

    this.particles = this.particles.filter((p) => {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      return p.life < p.maxLife;
    });
    this.floatingTexts = this.floatingTexts.filter((ft) => {
      ft.life += dt;
      ft.y -= 28 * dt;
      return ft.life < ft.maxLife;
    });
    this.rockets = this.rockets.filter((r) => {
      r.y += r.vy * dt;
      if (Math.random() < 0.7) {
        this.particles.push({
          x: r.x + (Math.random() - 0.5) * 4,
          y: r.y + 4,
          vx: (Math.random() - 0.5) * 18,
          vy: 26,
          size: 3,
          color: '#ffe8a3',
          life: 0,
          maxLife: 0.24,
          gravity: 0,
          kind: 'pixel',
        });
      }
      if (r.y <= r.targetY) {
        this.explodeFirework(r.x, r.y, r.color, r.shape);
        return false;
      }
      return true;
    });

    if (this.screen === 'TITLE' || this.screen === 'PROLOGUE') {
      this.fwTimer -= dt;
      if (this.fwTimer <= 0) {
        this.fwTimer = 2.6 + Math.random() * 1.8;
        this.launchFirework(
          this.viewW * (0.16 + Math.random() * 0.68),
          this.viewH * (0.12 + Math.random() * 0.22),
          'circle'
        );
      }
      return;
    }

    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);

    // Animate falling flower petals (gentle in Realms 9-10, HUGE lush rain in Finale!)
    const wantsPetals = this.screen === 'FINALE' || this.levelIndex >= 8;
    if (wantsPetals) {
      const targetCount = this.screen === 'FINALE' ? 115 : 22;
      if (this.petals.length < targetCount) {
        const spawnNow = this.screen === 'FINALE' ? 3 : 1;
        for (let i = 0; i < spawnNow; i++) {
          this.petals.push({
            x: Math.random() * this.viewW,
            y: -12 - Math.random() * 40,
            vx: -20 + Math.random() * 40,
            vy: this.screen === 'FINALE' ? 46 + Math.random() * 56 : 26 + Math.random() * 28,
            size: this.screen === 'FINALE' ? 5 + Math.random() * 5 : 4 + Math.random() * 3,
            angle: Math.random() * Math.PI * 2,
            spin: -3 + Math.random() * 6,
            color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
          });
        }
      }
      this.petals = this.petals.filter((p) => {
        p.x += (p.vx + Math.sin(this.time * 2.1 + p.angle) * 18) * dt;
        p.y += p.vy * dt;
        p.angle += p.spin * dt;
        return p.y < this.viewH + 30 && p.x > -40 && p.x < this.viewW + 40;
      });
    }

    if (this.screen === 'FINALE') {
      this.fwTimer -= dt;
      if (this.fwTimer <= 0) {
        this.fwTimer = 0.85 + Math.random() * 0.75;
        this.launchFirework(
          this.viewW * (0.14 + Math.random() * 0.72),
          this.viewH * (0.12 + Math.random() * 0.24),
          Math.random() < 0.55 ? 'heart' : 'circle'
        );
      }
      if (Math.random() < 0.14) {
        const groundY = this.getFinaleGroundY();
        this.particles.push({
          x: this.viewW / 2 + (Math.random() - 0.5) * 130,
          y: groundY - 125,
          vx: (Math.random() - 0.5) * 32,
          vy: -(24 + Math.random() * 28),
          size: 6,
          color: '#ff96b9',
          life: 0,
          maxLife: 1.5,
          gravity: -8,
          kind: 'heart',
        });
      }
      return;
    }

    if (this.screen !== 'PLAYING') return;

    if (this.dialogue) {
      this.dialogueTimer -= dt;
      if (this.dialogueTimer <= 0) {
        this.dialogue = null;
        this.pushHud(true);
      }
    }
    if (this.flashMessage) {
      this.flashTimer -= dt;
      if (this.flashTimer <= 0) {
        this.flashMessage = null;
        this.pushHud(true);
      }
    }
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.actionTimer > 0) this.actionTimer = Math.max(0, this.actionTimer - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.jumpBuffer > 0) this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0 && this.combo > 1) {
        this.combo = 1;
        this.pushHud(true);
      }
    }

    // Sweet mid-realm whisper from the Keeper (respects per-realm ratio — ZERO whispers on Realms 1-2!)
    const whisperRatio = this.level.whisperTriggerRatio ?? 0.42;
    if (!this.keeperWhisperShown && this.level.keeperWhisper && this.px > this.level.width * whisperRatio) {
      this.keeperWhisperShown = true;
      const voiceLabel = this.levelIndex >= 4 ? 'A Familiar Voice' : 'The Keeper';
      this.showDialogue('keeper', voiceLabel, this.level.keeperWhisper, 5.4);
    }

    // Tick stunned hazards and flash timers
    for (const [hid, left] of Array.from(this.stunnedHazards.entries())) {
      const next = left - dt;
      if (next <= 0) this.stunnedHazards.delete(hid);
      else this.stunnedHazards.set(hid, next);
    }
    if (this.villainHpFlash > 0) this.villainHpFlash = Math.max(0, this.villainHpFlash - dt);
    if (this.botActionTimer > 0) this.botActionTimer = Math.max(0, this.botActionTimer - dt);
    if (this.botTaskCooldown > 0) this.botTaskCooldown = Math.max(0, this.botTaskCooldown - dt);
    if (this.botShotCooldown > 0) this.botShotCooldown = Math.max(0, this.botShotCooldown - dt);

    // Active Companion Bot AI (Keeper in Realms 4b-6, Real Rifat in Realms 9-10!)
    if (this.companionActive && this.abductionState === 'idle') {
      const speaker = this.companionMode === 'rifat' ? 'partner' : 'keeper';
      const botName = this.companionMode === 'rifat' ? TRUE_PARTNER_NAME : 'The Keeper';

      // Choose best proactive task:
      // 1) Unactivated switch within 360px
      // 2) Unlit shrine within 260px (if shrines still needed)
      // 3) Nearby active hazard within 220px (shoot golden bolt to stun it!)
      // 4) Non-note collectible within 230px (NEVER collect notes — Kaifa opens letters herself!)
      let taskX = this.px - this.facing * 58;
      let taskY = this.py;
      let targetSwitch: LevelInteractable | null = null;
      let targetShrine: LevelInteractable | null = null;
      let targetCollectible: { id: string; x: number; y: number; kind: string } | null = null;
      let targetHazardPos: { id: string; x: number; y: number } | null = null;
      let statusLabel = 'With you';

      for (const it of this.level.interactables) {
        if (this.activatedIds.has(it.id)) continue;
        const d = Math.hypot(this.px - it.x, this.py - it.y);
        if (it.kind === 'switch' && d < 360) {
          if (!targetSwitch || d < Math.hypot(this.px - targetSwitch.x, this.py - targetSwitch.y)) {
            targetSwitch = it;
          }
        } else if (it.kind === 'shrine' && this.shrinesLit < this.level.requiredShrines && d < 260) {
          if (!targetShrine || d < Math.hypot(this.px - targetShrine.x, this.py - targetShrine.y)) {
            targetShrine = it;
          }
        }
      }

      if (!targetSwitch && !targetShrine) {
        for (const h of this.level.hazards) {
          const hid = `${h.id}`;
          if (this.stunnedHazards.has(hid)) continue;
          const hx = h.x + Math.sin(this.time * h.speed + h.phase) * h.rangeX;
          const hy = h.y + Math.sin(this.time * h.speed + h.phase) * h.rangeY;
          const d = Math.hypot(this.px - hx, this.py - 32 - hy);
          if (d < 220) {
            targetHazardPos = { id: hid, x: hx, y: hy };
            break;
          }
        }
      }

      if (!targetSwitch && !targetShrine && !targetHazardPos) {
        for (const c of this.level.collectibles) {
          if (this.collectedIds.has(c.id) || c.kind === 'note') continue;
          const d = Math.hypot(this.px - c.x, this.py - 32 - c.y);
          if (d < 230) {
            targetCollectible = c;
            break;
          }
        }
      }

      if (targetSwitch) {
        taskX = targetSwitch.x;
        taskY = targetSwitch.y;
        statusLabel = 'Flipping switch';
      } else if (targetShrine) {
        taskX = targetShrine.x - 18;
        taskY = targetShrine.y;
        statusLabel = 'Lighting shrine';
      } else if (targetHazardPos) {
        statusLabel = 'Stunning wisp';
        this.botFacing = targetHazardPos.x >= this.botX ? 1 : -1;
        if (this.botShotCooldown <= 0) {
          this.botShotCooldown = 2.0;
          this.botActionTimer = 0.35;
          const dx = targetHazardPos.x - this.botX;
          const dy = targetHazardPos.y - (this.botY - 40);
          const len = Math.max(1, Math.hypot(dx, dy));
          this.bolts.push({
            x: this.botX + this.botFacing * 16,
            y: this.botY - 40,
            vx: (dx / len) * 440,
            vy: (dy / len) * 440,
            from: 'bot',
            color: '#ffd166',
            radius: 6,
            life: 1.2,
          });
          this.spawnBurst(this.botX + this.botFacing * 16, this.botY - 40, '#ffe89c', 5, 'pixel');
          this.audio.sfxSparkle();
        }
      } else if (targetCollectible) {
        taskX = targetCollectible.x;
        taskY = targetCollectible.y + 32;
        statusLabel = 'Helping gather';
      }

      this.botStatus = statusLabel;

      const dx = taskX - this.botX;
      const dy = taskY - this.botY;
      if (Math.abs(dx) > 10) {
        this.botFacing = dx >= 0 ? 1 : -1;
        this.botX += Math.sign(dx) * Math.min(Math.abs(dx), 265 * dt);
        this.botWalkAnim += dt * 10;
      } else {
        this.botFacing = this.facing;
      }

      // Smooth hop / vertical easing when leaping to higher ledges
      if (dy < -24) {
        this.botVy = -Math.min(260, Math.abs(dy) * 3.2);
        this.botY += this.botVy * dt;
      } else {
        this.botY += dy * Math.min(1, dt * 8.5);
        this.botVy = 0;
      }

      // Execute switch/shrine/collectible completion
      if (this.botTaskCooldown <= 0 && targetSwitch && Math.hypot(this.botX - targetSwitch.x, this.botY - targetSwitch.y) < 38) {
        this.botTaskCooldown = 0.7;
        this.botActionTimer = 0.4;
        this.activatedIds.add(targetSwitch.id);
        this.switchesPressed++;
        this.addScore(180, targetSwitch.x, targetSwitch.y - 34);
        this.audio.sfxLantern(587.33);
        this.spawnBurst(targetSwitch.x, targetSwitch.y - 12, '#8be9fd', 16, 'pixel');
        this.showDialogue(speaker, botName, 'Got that switch for you!', 3.0);
        this.checkExitGateOpen();
        this.pushHud(true);
      } else if (this.botTaskCooldown <= 0 && targetShrine && Math.hypot(this.botX - targetShrine.x, this.botY - targetShrine.y) < 54) {
        this.botTaskCooldown = 0.9;
        this.botActionTimer = 0.45;
        this.activatedIds.add(targetShrine.id);
        this.shrinesLit++;
        this.addScore(220, targetShrine.x, targetShrine.y - 68);
        this.audio.sfxLantern(440 + this.shrinesLit * 65);
        this.spawnBurst(targetShrine.x, targetShrine.y - 45, this.level.accentColor, 20, 'pixel');
        this.showDialogue(speaker, botName, 'I lit this shrine — keep going!', 3.2);
        this.checkExitGateOpen();
        this.pushHud(true);
      } else if (this.botTaskCooldown <= 0 && targetCollectible && Math.hypot(this.botX - targetCollectible.x, this.botY - 32 - targetCollectible.y) < 42) {
        this.botTaskCooldown = 0.65;
        this.botActionTimer = 0.35;
        this.collectedIds.add(targetCollectible.id);
        if (targetCollectible.kind === 'heart') {
          this.hearts = Math.min(MAX_HEARTS, this.hearts + 1);
          this.addScore(75, targetCollectible.x, targetCollectible.y - 14);
          this.audio.sfxHeart();
          this.spawnBurst(targetCollectible.x, targetCollectible.y, '#ff7aa2', 12, 'heart');
          this.showDialogue(speaker, botName, 'Caught a heart for you!', 2.6);
        } else {
          this.keysCollected++;
          this.addScore(200, targetCollectible.x, targetCollectible.y - 18);
          this.audio.sfxSparkle();
          this.spawnBurst(targetCollectible.x, targetCollectible.y, '#ffd166', 16, 'pixel');
          this.showDialogue(speaker, botName, 'Grabbed that seal for us!', 2.8);
          this.checkExitGateOpen();
        }
        this.pushHud(true);
      }

      // Friendly companion lines
      if (this.level.companionLines && this.level.companionLines.length > 0 && !this.dialogue) {
        this.botLineTimer -= dt;
        if (this.botLineTimer <= 0 && this.botLineIdx < this.level.companionLines.length) {
          const line = this.level.companionLines[this.botLineIdx++];
          this.botLineTimer = 8.5;
          this.showDialogue(speaker, botName, line, 4.4);
        }
      }
    }

    // Dramatic Interactive Ambush Battle & Abduction in Realm 6 (Eclipse Bridge!)
    if (
      (this.level.hasAmbush || this.level.companionMode === 'abducted') &&
      this.abductionState === 'idle' &&
      this.px >= (this.level.abductionTriggerX ?? 900)
    ) {
      this.abductionState = 'fight';
      this.ambushHitsLeft = 5;
      this.ambushOrbsCooldown = 1.5;
      this.botShotCooldown = 0.7;
      this.villainX = Math.min(this.level.width - 140, this.px + 225);
      this.villainY = 395;
      this.shakeTimer = 0.45;
      this.audio.sfxBoing();
      this.botStatus = 'Fighting Umbral Lord!';
      this.showDialogue(
        'villain',
        'The Umbral Lord',
        'Hand over the Keeper, Traveler — or face the dark!',
        3.8
      );
      window.setTimeout(() => {
        if (this.abductionState === 'fight' && this.screen === 'PLAYING') {
          this.showDialogue('keeper', 'The Keeper', 'Stay with me, Kaifa! Strike him with your lantern!', 4.2);
        }
      }, 2400);
      this.flash(this.isTouch ? 'Tap ATK to fire lantern bolts!' : 'Press J / E or Click to strike!', 3.2);
      this.pushHud(true);
    }

    if (this.abductionState === 'fight') {
      // Villain hovers aggressively & fires shadow orbs toward Kaifa
      this.villainY = 385 + Math.sin(this.time * 2.4) * 42;
      const desiredVillainX = Math.max(this.px + 185, Math.min(this.level.width - 110, this.px + 235));
      this.villainX += (desiredVillainX - this.villainX) * Math.min(1, dt * 1.4);

      this.ambushOrbsCooldown -= dt;
      if (this.ambushOrbsCooldown <= 0) {
        this.ambushOrbsCooldown = 2.05;
        const dx = this.px - this.villainX;
        const dy = (this.py - 36) - (this.villainY - 48);
        const len = Math.max(1, Math.hypot(dx, dy));
        this.bolts.push({
          x: this.villainX - 18,
          y: this.villainY - 48,
          vx: (dx / len) * 285,
          vy: (dy / len) * 285,
          from: 'villain',
          color: '#b366ff',
          radius: 9,
          life: 2.5,
        });
        this.spawnBurst(this.villainX - 18, this.villainY - 48, '#a864ff', 7, 'pixel');
      }

      // Keeper actively fights right beside Kaifa!
      const fightBotX = Math.max(40, this.villainX - 155);
      const bdx = fightBotX - this.botX;
      if (Math.abs(bdx) > 10) {
        this.botFacing = bdx >= 0 ? 1 : -1;
        this.botX += Math.sign(bdx) * Math.min(Math.abs(bdx), 240 * dt);
        this.botWalkAnim += dt * 10;
      } else {
        this.botFacing = 1;
      }
      this.botY = 488 - Math.abs(Math.sin(this.time * 3.1)) * 28;
      this.botStatus = 'Fighting Umbral Lord!';

      if (this.botShotCooldown <= 0) {
        this.botShotCooldown = 1.25;
        this.botActionTimer = 0.35;
        const dx = this.villainX - this.botX;
        const dy = (this.villainY - 46) - (this.botY - 42);
        const len = Math.max(1, Math.hypot(dx, dy));
        this.bolts.push({
          x: this.botX + 18,
          y: this.botY - 42,
          vx: (dx / len) * 470,
          vy: (dy / len) * 470,
          from: 'bot',
          color: '#ffd166',
          radius: 7,
          life: 1.4,
        });
        this.spawnBurst(this.botX + 18, this.botY - 42, '#fff0b3', 6, 'pixel');
        this.audio.sfxSparkle();
      }
    } else if (this.abductionState === 'capture') {
      this.ambushCaptureTimer -= dt;
      this.villainX += (this.botX + 18 - this.villainX) * Math.min(1, dt * 6);
      this.villainY += (this.botY - 40 - this.villainY) * Math.min(1, dt * 6);
      if (this.ambushCaptureTimer <= 0) {
        this.abductionState = 'lift';
        this.spawnBurst(this.botX, this.botY - 40, '#a864ff', 30, 'pixel');
        this.shakeTimer = 0.55;
      }
    } else if (this.abductionState === 'lift') {
      this.villainY -= 170 * dt;
      this.botY -= 170 * dt;
      if (this.villainY < -140) {
        this.abductionState = 'done';
        this.companionActive = false;
        this.botStatus = null;
        this.flash('The Keeper was taken! Follow the dropped notes!', 3.8);
        this.pushHud(true);
      }
    }

    // Update Projectile Bolts (player, bot, villain)
    const nextBolts: ProjectileBolt[] = [];
    for (const b of this.bolts) {
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.life <= 0) continue;

      if (b.from === 'player' || b.from === 'bot') {
        // Hit Umbral Lord during Realm 6 ambush fight
        if (
          this.abductionState === 'fight' &&
          Math.hypot(b.x - this.villainX, b.y - (this.villainY - 46)) < 46
        ) {
          this.villainHpFlash = 0.25;
          this.spawnBurst(this.villainX, this.villainY - 46, '#ffd166', 14, 'pixel');
          this.spawnBurst(this.villainX, this.villainY - 46, '#c09bff', 10, 'pixel');
          this.shakeTimer = 0.2;
          // Bot can weaken Villain down to 2 hits; Kaifa's bolts finish to trigger capture!
          if (b.from === 'player' || this.ambushHitsLeft > 2) {
            this.ambushHitsLeft = Math.max(1, this.ambushHitsLeft - 1);
            this.addScore(b.from === 'player' ? 160 : 80, this.villainX, this.villainY - 96);
          }
          if (this.ambushHitsLeft <= 1) {
            this.abductionState = 'capture';
            this.ambushCaptureTimer = 0.9;
            this.bolts = [];
            this.shakeTimer = 0.65;
            this.audio.sfxBoing();
            this.spawnBurst(this.botX, this.botY - 40, '#c09bff', 32, 'pixel');
            this.showDialogue(
              'villain',
              'The Umbral Lord',
              'Enough! If I cannot defeat you both, I take the lantern-bearer!',
              4.2
            );
            this.pushHud(true);
            break;
          }
          continue;
        }

        // Hit & break Realm 8 boss Dark Seal from afar!
        if (
          b.from === 'player' &&
          !this.bossDefeated &&
          this.isExitUnlocked()
        ) {
          const boss = this.level.interactables.find((it) => it.kind === 'villain_boss');
          if (boss && Math.hypot(b.x - boss.x, b.y - (boss.y - 48)) < 48) {
            this.bossHitsLeft = Math.max(0, this.bossHitsLeft - 1);
            this.shakeTimer = 0.35;
            this.addScore(250, boss.x, boss.y - 98);
            this.spawnBurst(boss.x, boss.y - 54, '#c09bff', 22, 'pixel');
            this.spawnBurst(boss.x, boss.y - 54, '#ffd166', 12, 'pixel');
            if (this.bossHitsLeft > 0) {
              this.audio.sfxBoing();
              this.flash(`Dark Seal cracking! (${this.bossHitsLeft} left)`, 2.2);
              this.showDialogue('villain', 'The Umbral Lord', 'Impossible! Your lantern light burns too brightly!', 2.8);
            } else {
              this.bossDefeated = true;
              this.rifatRevealed = true;
              this.addScore(600, boss.x, boss.y - 110);
              this.spawnBurst(boss.x, boss.y - 56, '#ffd166', 36, 'pixel');
              this.spawnBurst(boss.x, boss.y - 56, '#ff8fb1', 18, 'heart');
              this.audio.sfxReunion();
              this.screen = 'RIFAT_REVEAL';
              this.callbacks.onRifatReveal();
            }
            this.pushHud(true);
            continue;
          }
        }

        // Hit & stun patrolling hazards!
        let hitHazard = false;
        for (const h of this.level.hazards) {
          const hid = `${h.id}`;
          if (this.stunnedHazards.has(hid)) continue;
          const hx = h.x + Math.sin(this.time * h.speed + h.phase) * h.rangeX;
          const hy = h.y + Math.sin(this.time * h.speed + h.phase) * h.rangeY;
          if (Math.hypot(b.x - hx, b.y - hy) < h.radius + b.radius + 8) {
            this.stunnedHazards.set(hid, 4.5);
            this.spawnBurst(hx, hy, '#ffd166', 14, 'pixel');
            this.addScore(60, hx, hy - 18);
            this.audio.sfxLantern(659.25);
            hitHazard = true;
            break;
          }
        }
        if (hitHazard) continue;
      } else if (b.from === 'villain') {
        if (this.invulnTimer <= 0 && Math.hypot(b.x - this.px, b.y - (this.py - 34)) < 26) {
          this.hearts--;
          this.invulnTimer = 1.25;
          this.audio.sfxBoing();
          this.spawnBurst(this.px, this.py - 34, '#c09bff', 14, 'pixel');
          this.vy = -220;
          this.vx = -150;
          if (this.hearts <= 0) {
            this.hearts = MAX_HEARTS;
            this.flash('The Keeper shielded you — keep fighting!', 2.6);
          }
          this.pushHud(true);
          continue;
        }
      }

      nextBolts.push(b);
    }
    this.bolts = nextBolts;

    for (const p of this.level.platforms) {
      if (p.kind === 'gate' && p.gateTag) {
        const cur = this.gateOpenAnim.get(p.gateTag) ?? 0;
        const target = this.isGateOpen(p.gateTag) ? 1 : 0;
        this.gateOpenAnim.set(p.gateTag, cur + (target - cur) * Math.min(1, dt * 5.5));
      }
    }

    if (this.ridingPlatform) {
      const prev = this.getPrevPlatformPosition(this.ridingPlatform, dt);
      const curr = this.getPlatformPosition(this.ridingPlatform);
      this.px += curr.x - prev.x;
      this.py += curr.y - prev.y;
    }

    if (this.playerShotCooldown > 0) this.playerShotCooldown = Math.max(0, this.playerShotCooldown - dt);

    let moveAxis = this.touchAxis;
    if (this.keys.has('arrowleft') || this.keys.has('a') || this.keys.has('TouchLeft')) moveAxis = -1;
    if (this.keys.has('arrowright') || this.keys.has('d') || this.keys.has('TouchRight')) moveAxis = 1;

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.vx = this.facing * DASH_SPEED;
      this.vy *= 0.65;
    } else if (Math.abs(moveAxis) > 0.08) {
      this.facing = moveAxis >= 0 ? 1 : -1;
      // Snappy mobile joystick response: push past 28% for crisp full run speed!
      const strength = Math.abs(moveAxis) >= 0.28 ? 1 : 0.68;
      this.vx = this.facing * MOVE_SPEED * strength;
      this.walkAnim += dt * (7.5 + strength * 3);
    } else {
      this.vx *= Math.pow(0.0006, dt);
      if (Math.abs(this.vx) < 4) this.vx = 0;
    }

    if (this.grounded) {
      this.coyoteTimer = 0.18;
      this.doubleJumpReady = true;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.jumpBuffer > 0) {
      if (this.coyoteTimer > 0) {
        this.vy = JUMP_VY;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBuffer = 0;
        this.ridingPlatform = null;
        this.audio.sfxJump();
      } else if (this.doubleJumpReady) {
        this.vy = JUMP_VY * 0.9;
        this.doubleJumpReady = false;
        this.jumpBuffer = 0;
        this.spawnBurst(this.px, this.py - 8, '#ffd166', 10, 'pixel');
        this.audio.sfxJump();
      }
    }

    this.vy = Math.min(680, this.vy + GRAVITY * dt);

    // Horizontal move + solid gate collisions
    this.px += this.vx * dt;
    this.px = Math.max(24, Math.min(this.level.width - 24, this.px));

    for (const p of this.level.platforms) {
      if (p.kind !== 'gate' || this.isGateOpen(p.gateTag)) continue;
      if (this.py > p.y + 4 && this.py - PLAYER_H < p.y + p.h - 4) {
        if (this.px + PLAYER_W / 2 > p.x && this.px - PLAYER_W / 2 < p.x + p.w) {
          if (this.vx >= 0) this.px = p.x - PLAYER_W / 2;
          else this.px = p.x + p.w + PLAYER_W / 2;
          this.vx = 0;
        }
      }
    }

    // Vertical move + platform landing
    const prevFoot = this.py;
    this.py += this.vy * dt;
    this.grounded = false;
    this.ridingPlatform = null;

    if (this.vy >= 0) {
      for (const p of this.level.platforms) {
        if (p.kind === 'gate') continue;
        const pos = this.getPlatformPosition(p);
        const withinX = this.px + PLAYER_W * 0.44 > pos.x && this.px - PLAYER_W * 0.44 < pos.x + p.w;
        if (!withinX) continue;
        const landingMargin = p.kind === 'moving' ? 22 : 16;
        if (prevFoot <= pos.y + landingMargin && this.py >= pos.y) {
          this.py = pos.y;
          if (p.kind === 'bounce') {
            this.vy = BOUNCE_VY;
            this.grounded = false;
            this.doubleJumpReady = true;
            this.audio.sfxBounce();
            this.spawnBurst(this.px, pos.y, '#ffd166', 12, 'pixel');
          } else {
            this.vy = 0;
            this.grounded = true;
            this.doubleJumpReady = true;
            if (p.kind === 'moving') this.ridingPlatform = p;
          }
          break;
        }
      }
    }

    if (this.py > this.level.height + 90) {
      this.respawnAtCheckpoint('Careful! Try that jump again.');
    }

    // Collectibles (generous pickup radius on mobile!)
    const centerY = this.py - PLAYER_H / 2;
    for (const c of this.level.collectibles) {
      if (this.collectedIds.has(c.id)) continue;
      if (Math.hypot(this.px - c.x, centerY - c.y) < 48) {
        this.collectedIds.add(c.id);
        if (c.kind === 'note' && c.noteId) {
          this.addScore(250, c.x, c.y - 20);
          this.spawnBurst(c.x, c.y, '#ff9ec2', 18, 'heart');
          this.unlockNote(c.noteId);
        } else if (c.kind === 'heart') {
          this.hearts = Math.min(MAX_HEARTS, this.hearts + 1);
          this.addScore(75, c.x, c.y - 14);
          this.audio.sfxHeart();
          this.spawnBurst(c.x, c.y, '#ff7aa2', 10, 'heart');
        } else {
          this.keysCollected++;
          this.addScore(200, c.x, c.y - 18);
          this.audio.sfxSparkle();
          this.spawnBurst(c.x, c.y, '#ffd166', 16, 'pixel');
          this.checkExitGateOpen();
        }
        this.pushHud(true);
      }
    }

    // Checkpoints, switches, nearby interactables
    let closestPrompt: LevelInteractable | null = null;
    let closestDist = 86;

    for (const it of this.level.interactables) {
      const d = Math.hypot(this.px - it.x, this.py - it.y);
      if (it.kind === 'checkpoint' && !this.activatedIds.has(it.id) && d < 58) {
        this.activatedIds.add(it.id);
        this.checkpointX = it.x;
        this.checkpointY = it.y - 6;
        this.audio.sfxLantern(523.25);
        this.spawnBurst(it.x, it.y - 36, '#ffd166', 14, 'pixel');
        this.flash('Checkpoint lit!', 1.8);
      } else if (it.kind === 'switch' && !this.activatedIds.has(it.id) && d < 42) {
        this.activatedIds.add(it.id);
        this.switchesPressed++;
        this.addScore(180, it.x, it.y - 34);
        this.audio.sfxLantern(587.33);
        this.spawnBurst(it.x, it.y - 12, '#8be9fd', 14, 'pixel');
        if (it.dialogueOnActivate) this.flash(it.dialogueOnActivate, 2.8);
        this.checkExitGateOpen();
        this.pushHud(true);
      } else if (
        (it.kind === 'shrine' ||
          it.kind === 'lantern_order' ||
          it.kind === 'minigame' ||
          it.kind === 'riddle' ||
          it.kind === 'mirror_reveal' ||
          it.kind === 'villain_boss' ||
          it.kind === 'exit_gate' ||
          it.kind === 'keeper') &&
        d < closestDist
      ) {
        if (it.kind === 'shrine' && this.activatedIds.has(it.id)) continue;
        if (it.kind === 'lantern_order' && this.activatedIds.has(it.id)) continue;
        if (it.kind === 'minigame' && (this.activatedIds.has(it.id) || this.miniGameDone)) continue;
        if (it.kind === 'mirror_reveal' && this.mirrorDone) continue;
        if (it.kind === 'villain_boss' && this.bossDefeated) continue;
        closestDist = d;
        closestPrompt = it;
      }
    }
    this.nearInteractable = closestPrompt;

    // Hazards (skip stunned ones!)
    if (this.invulnTimer <= 0) {
      for (const h of this.level.hazards) {
        if (this.stunnedHazards.has(`${h.id}`)) continue;
        const hx = h.x + Math.sin(this.time * h.speed + h.phase) * h.rangeX;
        const hy = h.y + Math.sin(this.time * h.speed + h.phase) * h.rangeY;
        if (Math.hypot(this.px - hx, centerY - hy) < h.radius + 15) {
          this.hearts--;
          this.invulnTimer = 1.35;
          this.audio.sfxBoing();
          this.spawnBurst(this.px, centerY, '#ff8fb1', 12, 'pixel');
          this.vy = -275;
          this.vx = this.px < hx ? -190 : 190;
          if (this.hearts <= 0) {
            this.respawnAtCheckpoint('Restored at the last lantern!');
          } else {
            this.pushHud(true);
          }
          break;
        }
      }
    }

    // Smooth responsive camera follow (keeps slightly more space ahead on portrait phones!)
    const maxCamX = Math.max(0, this.level.width - this.viewW);
    const targetCamX = Math.max(0, Math.min(maxCamX, this.px - this.viewW * (this.isPortrait ? 0.42 : 0.44)));
    const targetCamY = this.computeTargetCamY();
    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 6.5);
    this.camY += (targetCamY - this.camY) * Math.min(1, dt * 5);

    if (this.time - this.lastHudPush > 0.16) {
      this.pushHud(false);
    }
  }

  private respawnAtCheckpoint(msg: string): void {
    this.px = this.checkpointX;
    this.py = this.checkpointY;
    this.vx = 0;
    this.vy = 0;
    this.hearts = MAX_HEARTS;
    this.invulnTimer = 1.4;
    this.audio.sfxBoing();
    this.flash(msg, 2.2);
    this.pushHud(true);
  }

  private spawnBurst(x: number, y: number, color: string, count: number, kind: 'pixel' | 'heart'): void {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = kind === 'heart' ? 45 + Math.random() * 60 : 55 + Math.random() * 105;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        size: kind === 'heart' ? 6.5 : 4 + Math.random() * 2.5,
        color,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.45,
        gravity: 95,
        kind,
      });
    }
  }

  private getFinaleGroundY(): number {
    return this.isPortrait ? Math.round(this.viewH * 0.72) : Math.round(this.viewH * 0.83);
  }

  private launchFirework(x: number, targetY: number, shape: 'circle' | 'heart'): void {
    const color = FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)];
    const startY = this.getFinaleGroundY() - 18;
    this.rockets.push({ x, y: startY, vy: -(280 + Math.random() * 60), targetY, color, shape });
  }

  private explodeFirework(x: number, y: number, color: string, shape: 'circle' | 'heart'): void {
    this.audio.sfxFirework();
    const count = shape === 'heart' ? 30 : 28;
    for (let i = 0; i < count; i++) {
      const t = (Math.PI * 2 * i) / count;
      let vx: number;
      let vy: number;
      if (shape === 'heart') {
        vx = 16 * Math.pow(Math.sin(t), 3) * 5.8;
        vy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 5.8;
      } else {
        const s = 72 + (i % 3) * 30;
        vx = Math.cos(t) * s;
        vy = Math.sin(t) * s;
      }
      this.particles.push({
        x,
        y,
        vx,
        vy,
        size: i % 2 === 0 ? 5 : 3.5,
        color: i % 4 === 0 ? '#fff9e6' : color,
        life: 0,
        maxLife: 1.0 + Math.random() * 0.45,
        gravity: 55,
        kind: 'pixel',
      });
    }
  }

  private pushHud(force: boolean): void {
    if (!force && this.time - this.lastHudPush < 0.14) return;
    this.lastHudPush = this.time;

    const L = this.level;
    const steps: { label: string; done: boolean }[] = [];
    if (L.requiredKeys > 0) {
      const keyWord = L.index === 1 ? 'Shards' : L.index === 2 ? 'Compass' : L.index === 7 ? 'Seals' : L.index === 8 ? 'Blossoms' : 'Keys';
      steps.push({ label: `${keyWord} ${this.keysCollected}/${L.requiredKeys}`, done: this.keysCollected >= L.requiredKeys });
    }
    if (L.requiredShrines > 0) {
      const word = L.index === 4 ? 'Beacons' : L.index === 9 ? 'Lanterns' : 'Shrines';
      steps.push({ label: `${word} ${this.shrinesLit}/${L.requiredShrines}`, done: this.shrinesLit >= L.requiredShrines });
    }
    if (L.requiredOrderCount > 0) {
      steps.push({ label: `Order ${this.orderProgress}/3`, done: this.orderProgress >= 3 });
    }
    if (L.requiredSwitches > 0) {
      steps.push({ label: `Switches ${this.switchesPressed}/${L.requiredSwitches}`, done: this.switchesPressed >= L.requiredSwitches });
    }
    if (L.requireMiniGame) {
      const mgLabel =
        L.requireMiniGame === 'chime'
          ? 'Chime'
          : L.requireMiniGame === 'stars'
            ? 'Stars'
            : L.requireMiniGame === 'lock'
              ? 'Lock Seal'
              : L.requireMiniGame === 'match'
                ? 'Pairs'
                : 'Lanterns';
      steps.push({ label: mgLabel, done: this.miniGameDone });
    }
    if (L.requireRiddle) {
      const riddleLabel = L.interactables.find((i) => i.kind === 'riddle')?.label || 'Riddle';
      steps.push({ label: riddleLabel, done: this.riddleSolved });
    }
    if (L.requireMirror) {
      steps.push({ label: 'Mirror', done: this.mirrorDone });
    }
    if (L.requireBoss) {
      steps.push({ label: this.bossDefeated ? 'Keeper Free' : `Seal (${this.bossHitsLeft})`, done: this.bossDefeated });
    }

    let prompt: string | null = null;
    if (this.abductionState === 'fight') {
      prompt = this.isTouch ? 'Tap · Fire Lantern Bolt' : 'E · Fire Lantern Bolt';
    } else if (this.nearInteractable) {
      const n = this.nearInteractable;
      const prefix = this.isTouch ? 'Tap' : 'E ·';
      prompt = n.kind === 'exit_gate'
        ? `${prefix} Enter ${n.label || 'Gate'}`
        : n.kind === 'keeper'
          ? `${prefix} ${this.levelIndex === 9 ? 'Celebrate!' : 'Meet the Keeper'}`
          : n.kind === 'villain_boss'
            ? `${prefix} Strike Dark Seal (${this.bossHitsLeft})`
            : n.kind === 'mirror_reveal'
              ? `${prefix} Look in Mirror`
              : n.kind === 'minigame'
                ? `${prefix} Play ${n.label || 'Trial'}`
                : n.kind === 'riddle'
                  ? `${prefix} ${n.label || 'Answer Seal'}`
                  : `${prefix} Light ${n.label || 'Lantern'}`;
    }

    this.callbacks.onHudUpdate({
      levelIndex: this.levelIndex,
      totalLevels: QUEST_LEVELS.length,
      realmName: L.realmName,
      questTitle: L.questTitle,
      questSteps: steps,
      notesFound: Array.from(this.notesFound),
      totalRegularNotes: 12,
      hearts: this.hearts,
      maxHearts: MAX_HEARTS,
      score: this.score,
      combo: this.combo,
      rank: computeRank(this.score),
      bossHitsLeft: this.bossHitsLeft,
      muted: this.audio.isMuted(),
      kaifaRevealed: this.kaifaRevealed,
      rifatRevealed: this.rifatRevealed,
      companionActive: this.companionActive,
      ambushActive: this.abductionState === 'fight',
      companionStatus: this.companionActive ? this.botStatus : null,
      nearPrompt: prompt,
      dialogue: this.dialogue,
      flashMessage: this.flashMessage,
      orderHint: L.orderHintText && this.orderProgress < 3 ? L.orderHintText : null,
    });
  }

  // ==================== RENDERING ====================
  private render(): void {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    if (this.screen === 'TITLE' || this.screen === 'PROLOGUE') {
      this.drawMysteryBackdrop(ctx);
      return;
    }

    if (this.screen === 'FINALE') {
      this.drawFinaleBackdrop(ctx);
      return;
    }

    // Full-bleed luminous realm sky
    const g = ctx.createLinearGradient(0, 0, 0, this.viewH);
    g.addColorStop(0, this.level.skyTop);
    g.addColorStop(0.55, this.level.skyMid);
    g.addColorStop(1, this.level.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // Flowing luminous Aurora Borealis ribbons across the night sky!
    this.drawAurora(ctx, this.levelIndex <= 3 ? 0.34 : 0.2);

    // Stars filling full sky cleanly
    const skyMaxY = this.viewH * 0.65;
    for (const s of this.stars) {
      const sx = ((s.x * 1600 - this.camX * 0.08) % this.viewW + this.viewW) % this.viewW;
      const sy = 14 + s.y * skyMaxY;
      ctx.globalAlpha = 0.5 + 0.5 * (0.5 + 0.5 * Math.sin(this.time * s.speed + s.phase));
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(sx), Math.round(sy), s.size, s.size);
    }
    ctx.globalAlpha = 1;

    this.drawMoon(ctx, this.viewW * 0.78 - this.camX * 0.02, this.isPortrait ? 132 : 84, this.level.skyTop);

    // Soft diagonal moonlight shafts for dreamy aura depth
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const bx = this.viewW * (0.28 + i * 0.25) - ((this.camX * 0.08) % 180);
      const beam = ctx.createLinearGradient(bx, 0, bx - 120, this.viewH);
      beam.addColorStop(0, 'rgba(255, 248, 214, 0.1)');
      beam.addColorStop(1, 'rgba(255, 248, 214, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 76, 0);
      ctx.lineTo(bx - 120, this.viewH);
      ctx.lineTo(bx - 198, this.viewH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Parallax hills anchored cleanly to ground horizon (luminous twilight tint)
    const horizonY = Math.round(492 - this.camY - 96);
    ctx.fillStyle = 'rgba(24, 20, 48, 0.36)';
    ctx.beginPath();
    ctx.moveTo(0, this.viewH);
    for (let x = 0; x <= this.viewW + 40; x += 40) {
      const wx = x + this.camX * 0.22;
      const y = horizonY - Math.sin(wx * 0.006) * 38 - Math.cos(wx * 0.013) * 16;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(this.viewW, this.viewH);
    ctx.closePath();
    ctx.fill();

    // Subtle themed realm landmarks in parallax
    this.drawRealmLandmarks(ctx, horizonY + 18);

    // Drifting ambient fireflies / starlight dust motes
    for (const f of this.fireflies) {
      const fx = ((f.x * this.viewW * 1.4 - this.camX * 0.14 + Math.sin(this.time * f.speed + f.phase) * 18) % this.viewW + this.viewW) % this.viewW;
      const fy = f.y * this.viewH + Math.cos(this.time * f.speed * 0.9 + f.phase) * 14;
      const alpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.time * 2.2 + f.phase));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#fff0b3';
      ctx.fillRect(Math.round(fx), Math.round(fy), f.size, f.size);
    }
    ctx.globalAlpha = 1;

    const shakeX = this.shakeTimer > 0 ? Math.round((Math.random() - 0.5) * 10) : 0;
    const shakeY = this.shakeTimer > 0 ? Math.round((Math.random() - 0.5) * 8) : 0;
    ctx.save();
    ctx.translate(Math.round(-this.camX) + shakeX, Math.round(-this.camY) + shakeY);

    // Solid bottom depth under chasm/world on tall portrait phones
    const belowColor = this.level.index === 2 ? '#1a4263' : this.level.groundColor;
    ctx.fillStyle = belowColor;
    ctx.fillRect(-100, 560, this.level.width + 200, 600);

    for (const p of this.level.platforms) this.drawPlatform(ctx, p);
    for (const it of this.level.interactables) this.drawInteractable(ctx, it);
    for (const c of this.level.collectibles) {
      if (!this.collectedIds.has(c.id)) this.drawCollectible(ctx, c);
    }
    for (const h of this.level.hazards) this.drawHazard(ctx, h);

    const drawH = this.getCharDrawH();

    // Draw Companion Bot (Cloaked Keeper in 4b-6, Real Rifat in 9-10!)
    if (this.companionActive) {
      // Radiant companion aura
      const botHalo = ctx.createRadialGradient(this.botX, this.botY - drawH * 0.48, 8, this.botX, this.botY - drawH * 0.48, drawH * 0.72);
      botHalo.addColorStop(0, this.companionMode === 'rifat' ? 'rgba(255,158,194,0.34)' : 'rgba(139,233,253,0.32)');
      botHalo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = botHalo;
      ctx.beginPath();
      ctx.arc(this.botX, this.botY - drawH * 0.48, drawH * 0.72, 0, Math.PI * 2);
      ctx.fill();

      if (this.companionMode === 'rifat') {
        const frames: SpritePose[] = ['walk1', 'walk2', 'walk3', 'walk2'];
        const bPose: SpritePose =
          this.botActionTimer > 0
            ? 'action'
            : Math.abs(this.px - this.botX) > 68
              ? frames[Math.floor(this.botWalkAnim) % frames.length]
              : 'pose';
        this.drawRealSpritePose(ctx, 'partner', this.botX, this.botY, this.botFacing, drawH, bPose);
        this.drawMiniBadge(ctx, this.botX, this.botY - drawH - 12, 'RIFAT', '#ff9ec2');
      } else {
        this.drawCloakedKeeper(ctx, this.botX, this.botY);
        if (this.abductionState === 'capture' || this.abductionState === 'lift') {
          ctx.strokeStyle = '#c09bff';
          ctx.lineWidth = 3.5;
          ctx.strokeRect(Math.round(this.botX - 28), Math.round(this.botY - drawH - 12), 56, drawH + 14);
        } else {
          this.drawMiniBadge(ctx, this.botX, this.botY - drawH - 16, 'KEEPER', '#8be9fd');
        }
      }
    }

    // Draw Umbral Lord during Realm 6 interactive ambush battle & abduction!
    if (this.abductionState === 'fight' || this.abductionState === 'capture' || this.abductionState === 'lift') {
      this.drawUmbralLord(ctx, this.villainX, this.villainY);
      if (this.villainHpFlash > 0) {
        ctx.fillStyle = 'rgba(255, 240, 180, 0.5)';
        ctx.beginPath();
        ctx.arc(Math.round(this.villainX), Math.round(this.villainY - 48), 38, 0, Math.PI * 2);
        ctx.fill();
      }
      if (this.abductionState === 'fight') {
        const bx = Math.round(this.villainX - 30);
        const by = Math.round(this.villainY - 116);
        ctx.fillStyle = '#140c24';
        ctx.fillRect(bx, by, 60, 8);
        const pct = Math.max(0, (this.ambushHitsLeft - 1) / 4);
        ctx.fillStyle = '#ff6f9c';
        ctx.fillRect(bx + 1, by + 1, Math.round(58 * pct), 6);
        this.drawMiniBadge(ctx, this.villainX, by - 6, 'UMBRAL LORD', '#c09bff');
      }
    }

    // Draw Projectile Bolts
    for (const b of this.bolts) {
      const bg = ctx.createRadialGradient(b.x, b.y, 1, b.x, b.y, b.radius * 2.4);
      bg.addColorStop(0, '#fffdf0');
      bg.addColorStop(0.45, b.color);
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.invulnTimer <= 0 || Math.floor(this.time * 16) % 2 === 0) {
      if (this.kaifaRevealed) {
        this.drawRealCharacter(ctx, 'kaifa', this.px, this.py, this.facing, drawH);
      } else {
        this.drawCloakedTraveler(ctx, this.px, this.py, this.facing);
      }
    }

    this.drawParticles(ctx);
    this.drawFloatingTexts(ctx);
    ctx.restore();

    // Gentle orchard / summit petals in Realms 9-10
    if (this.levelIndex >= 8) {
      this.drawPetals(ctx);
    }
  }

  private drawRealmLandmarks(ctx: CanvasRenderingContext2D, baseY: number): void {
    const idx = this.level.index;
    const parallax = this.camX * 0.35;
    if (idx === 0) {
      // Pine tree silhouettes
      ctx.fillStyle = 'rgba(13, 28, 34, 0.72)';
      for (let i = 0; i < 14; i++) {
        const tx = ((i * 155 - parallax) % (this.viewW + 240) + this.viewW + 240) % (this.viewW + 240) - 100;
        const th = 48 + (i % 3) * 18;
        ctx.fillRect(Math.round(tx - 16), baseY - th * 0.4, 32, th * 0.4 + 90);
        ctx.fillRect(Math.round(tx - 11), baseY - th * 0.72, 22, th * 0.35);
        ctx.fillRect(Math.round(tx - 5), baseY - th, 10, th * 0.32);
      }
    } else if (idx === 1) {
      // Drifting distant amber lanterns
      for (let i = 0; i < 9; i++) {
        const lx = ((i * 130 - parallax * 0.5) % (this.viewW + 100) + this.viewW + 100) % (this.viewW + 100) - 40;
        const ly = baseY - 60 - (i % 3) * 44 + Math.sin(this.time * 1.4 + i) * 8;
        ctx.fillStyle = 'rgba(255, 198, 120, 0.5)';
        ctx.fillRect(Math.round(lx), Math.round(ly), 10, 14);
      }
    } else if (idx === 2) {
      // Shimmering lake water bands
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = `rgba(139, 233, 253, ${0.12 - i * 0.015})`;
        ctx.fillRect(0, baseY + 12 + i * 16, this.viewW, 3);
      }
    } else if (idx === 3) {
      // Tall crystal spires
      ctx.fillStyle = 'rgba(130, 82, 165, 0.35)';
      for (let i = 0; i < 8; i++) {
        const cx = ((i * 190 - parallax) % (this.viewW + 240) + this.viewW + 240) % (this.viewW + 240) - 80;
        ctx.beginPath();
        ctx.moveTo(cx - 14, baseY + 90);
        ctx.lineTo(cx, baseY - 75 - (i % 2) * 35);
        ctx.lineTo(cx + 14, baseY + 90);
        ctx.closePath();
        ctx.fill();
      }
    } else if (idx === 4) {
      // Soft twilight clouds
      ctx.fillStyle = 'rgba(255, 200, 225, 0.16)';
      for (let i = 0; i < 6; i++) {
        const cx = ((i * 220 - parallax * 0.4 + this.time * 8) % (this.viewW + 260)) - 120;
        const cy = baseY - 95 - (i % 3) * 42;
        ctx.fillRect(Math.round(cx), Math.round(cy), 96, 18);
        ctx.fillRect(Math.round(cx + 18), Math.round(cy - 10), 60, 14);
      }
    } else {
      // Grand spire silhouettes in the violet night
      ctx.fillStyle = 'rgba(30, 16, 48, 0.58)';
      for (let i = 0; i < 5; i++) {
        const sx = ((i * 260 - parallax * 0.4) % (this.viewW + 280) + this.viewW + 280) % (this.viewW + 280) - 100;
        ctx.fillRect(Math.round(sx - 18), baseY - 70, 36, 160);
        ctx.beginPath();
        ctx.moveTo(sx - 22, baseY - 70);
        ctx.lineTo(sx, baseY - 128);
        ctx.lineTo(sx + 22, baseY - 70);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  private drawAurora(ctx: CanvasRenderingContext2D, alphaScale = 0.3): void {
    ctx.save();
    const bands = [
      { y: this.viewH * 0.2, color: 'rgba(114, 242, 224,', amp: 24, spd: 0.55, thick: 48 },
      { y: this.viewH * 0.29, color: 'rgba(204, 153, 255,', amp: 20, spd: 0.42, thick: 40 },
      { y: this.viewH * 0.37, color: 'rgba(255, 179, 200,', amp: 16, spd: 0.65, thick: 32 },
    ];
    for (let i = 0; i < bands.length; i++) {
      const b = bands[i];
      const grad = ctx.createLinearGradient(0, b.y - b.thick, 0, b.y + b.thick);
      grad.addColorStop(0, `${b.color} 0)`);
      grad.addColorStop(0.5, `${b.color} ${alphaScale})`);
      grad.addColorStop(1, `${b.color} 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, b.y - b.thick);
      for (let x = 0; x <= this.viewW + 30; x += 30) {
        const wy = b.y + Math.sin(x * 0.011 + this.time * b.spd + i * 2.1) * b.amp;
        ctx.lineTo(x, wy - b.thick * 0.5);
      }
      for (let x = this.viewW + 30; x >= 0; x -= 30) {
        const wy = b.y + Math.sin(x * 0.011 + this.time * b.spd + i * 2.1) * b.amp;
        ctx.lineTo(x, wy + b.thick * 0.55);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawMysteryBackdrop(ctx: CanvasRenderingContext2D): void {
    // Rich luminous twilight-to-rose-gold night sky (never pitch dark!)
    const g = ctx.createLinearGradient(0, 0, 0, this.viewH);
    g.addColorStop(0, '#18244a');
    g.addColorStop(0.45, '#3b2c68');
    g.addColorStop(0.78, '#7a457d');
    g.addColorStop(1, '#c46f85');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // Shimmering aurora borealis ribbons
    this.drawAurora(ctx, 0.36);

    for (const s of this.stars) {
      ctx.globalAlpha = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(this.time * s.speed + s.phase));
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(s.x * this.viewW), Math.round(14 + s.y * this.viewH * 0.65), s.size, s.size);
    }
    ctx.globalAlpha = 1;

    // Warm floating fireflies across the title sky
    for (const f of this.fireflies) {
      const fx = f.x * this.viewW;
      const fy = f.y * this.viewH + Math.sin(this.time * f.speed + f.phase) * 12;
      ctx.globalAlpha = 0.3 + 0.6 * (0.5 + 0.5 * Math.sin(this.time * 2.2 + f.phase));
      ctx.fillStyle = '#fff0b3';
      ctx.fillRect(Math.round(fx), Math.round(fy), f.size, f.size);
    }
    ctx.globalAlpha = 1;

    const cx = Math.round(this.viewW / 2);
    const groundY = this.getFinaleGroundY();
    this.drawMoon(ctx, cx, this.isPortrait ? Math.round(this.viewH * 0.16) : 92, '#222854');

    // Radiant golden horizon mist behind the spire
    const hGlow = ctx.createRadialGradient(cx, groundY - 40, 20, cx, groundY - 40, Math.max(this.viewW * 0.55, 240));
    hGlow.addColorStop(0, 'rgba(255, 214, 138, 0.34)');
    hGlow.addColorStop(0.55, 'rgba(255, 158, 194, 0.16)');
    hGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = hGlow;
    ctx.beginPath();
    ctx.arc(cx, groundY - 40, Math.max(this.viewW * 0.55, 240), 0, Math.PI * 2);
    ctx.fill();

    // Distant mystery spire silhouette
    ctx.fillStyle = '#241840';
    ctx.fillRect(0, groundY - 46, this.viewW, this.viewH - groundY + 46);
    ctx.fillRect(cx - 28, groundY - 210, 56, 170);
    ctx.beginPath();
    ctx.moveTo(cx - 36, groundY - 208);
    ctx.lineTo(cx, groundY - 270);
    ctx.lineTo(cx + 36, groundY - 208);
    ctx.closePath();
    ctx.fill();

    const sg = ctx.createRadialGradient(cx, groundY - 232, 4, cx, groundY - 232, 68);
    sg.addColorStop(0, 'rgba(255, 232, 148, 0.92)');
    sg.addColorStop(0.5, 'rgba(255, 190, 120, 0.32)');
    sg.addColorStop(1, 'rgba(255, 224, 130, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(cx, groundY - 232, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8dc';
    ctx.fillRect(cx - 5, groundY - 238, 10, 12);

    ctx.fillStyle = '#2e1d4a';
    ctx.fillRect(0, groundY, this.viewW, this.viewH - groundY);
    ctx.fillStyle = '#a371b0';
    ctx.fillRect(0, groundY, this.viewW, 5);
    ctx.fillStyle = '#ffe5b4';
    ctx.globalAlpha = 0.35;
    ctx.fillRect(0, groundY, this.viewW, 2);
    ctx.globalAlpha = 1;

    // TWO MYSTERIOUS LUMINOUS SILHOUETTES ONLY (rich aura, zero spoilers!)
    const spread = this.isPortrait ? 78 : 118;
    this.drawCloakedTraveler(ctx, cx - spread, groundY, 1);
    this.drawCloakedKeeper(ctx, cx + spread, groundY);

    this.drawRockets(ctx);
    this.drawParticles(ctx);
  }

  private drawFinaleBackdrop(ctx: CanvasRenderingContext2D): void {
    const g = ctx.createLinearGradient(0, 0, 0, this.viewH);
    g.addColorStop(0, '#1e1645');
    g.addColorStop(0.5, '#462670');
    g.addColorStop(1, '#a84f7d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    this.drawAurora(ctx, 0.32);

    for (const s of this.stars) {
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(this.time * s.speed + s.phase);
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(s.x * this.viewW), Math.round(14 + s.y * this.viewH * 0.65), s.size, s.size);
    }
    ctx.globalAlpha = 1;

    const cx = Math.round(this.viewW / 2);
    const groundY = this.getFinaleGroundY();
    this.drawMoon(ctx, cx, this.isPortrait ? Math.round(this.viewH * 0.14) : 86, '#23194a');

    ctx.fillStyle = '#2d1c4d';
    ctx.fillRect(0, groundY - 76, this.viewW, 80);
    ctx.fillStyle = '#382252';
    ctx.fillRect(0, groundY, this.viewW, this.viewH - groundY);
    ctx.fillStyle = '#9c63a6';
    ctx.fillRect(0, groundY, this.viewW, 4);

    // REAL Kaifa & Rifat sprites standing together beneath fireworks & HUGE flower rain!
    const finaleH = this.isPortrait ? 156 : 138;
    const pose: SpritePose = Math.floor(this.time * 1.4) % 2 === 0 ? 'pose' : 'action';
    this.drawRealSpritePose(ctx, 'kaifa', cx - 54, groundY, 1, finaleH, pose);
    this.drawRealSpritePose(ctx, 'partner', cx + 54, groundY, -1, finaleH, pose === 'action' ? 'pose' : 'idle');
    this.drawHeart(ctx, cx, groundY - finaleH - 26 + Math.sin(this.time * 3) * 5, 13, '#ff7aa2');

    this.drawRockets(ctx);
    this.drawParticles(ctx);
    this.drawPetals(ctx);
  }

  private drawPetals(ctx: CanvasRenderingContext2D): void {
    for (const p of this.petals) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawUmbralLord(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const rx = Math.round(x);
    const ry = Math.round(y + Math.sin(this.time * 5) * 4);
    const aura = ctx.createRadialGradient(rx, ry - 48, 8, rx, ry - 48, 56);
    aura.addColorStop(0, 'rgba(168, 100, 255, 0.58)');
    aura.addColorStop(1, 'rgba(20, 8, 36, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(rx, ry - 48, 56, 0, Math.PI * 2);
    ctx.fill();

    // Jagged dark cloak
    ctx.fillStyle = '#120821';
    ctx.beginPath();
    ctx.moveTo(rx - 28, ry);
    ctx.lineTo(rx - 18, ry - 86);
    ctx.lineTo(rx + 18, ry - 86);
    ctx.lineTo(rx + 28, ry);
    ctx.closePath();
    ctx.fill();

    // Crown horns
    ctx.fillStyle = '#c09bff';
    ctx.fillRect(rx - 14, ry - 102, 5, 18);
    ctx.fillRect(rx + 9, ry - 102, 5, 18);

    // Glowing eyes
    ctx.fillStyle = '#ff6f9c';
    ctx.fillRect(rx - 8, ry - 72, 6, 4);
    ctx.fillRect(rx + 2, ry - 72, 6, 4);
  }

  private drawMoon(ctx: CanvasRenderingContext2D, mx: number, my: number, cutout: string): void {
    const halo = ctx.createRadialGradient(mx, my, 12, mx, my, 118);
    halo.addColorStop(0, 'rgba(255, 244, 194, 0.48)');
    halo.addColorStop(0.55, 'rgba(255, 224, 158, 0.16)');
    halo.addColorStop(1, 'rgba(255, 232, 163, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(mx, my, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6d1';
    ctx.beginPath();
    ctx.arc(mx, my, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cutout;
    ctx.beginPath();
    ctx.arc(mx + 10, my - 4, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawPlatform(ctx: CanvasRenderingContext2D, p: LevelPlatform): void {
    if (p.kind === 'gate') {
      const openAmt = this.gateOpenAnim.get(p.gateTag || '') ?? 0;
      if (openAmt > 0.96) return;
      const slideY = openAmt * (p.h + 24);
      const drawY = Math.max(-40, p.y - slideY);
      const drawH = p.h;
      if (p.gateTag === 'exit') {
        // Tall shimmering runic energy barrier so player clearly sees it cannot be jumped over
        ctx.fillStyle = 'rgba(71, 44, 84, 0.85)';
        ctx.fillRect(p.x, drawY, p.w, drawH);
        ctx.fillStyle = this.level.accentColor;
        ctx.globalAlpha = 0.6 + 0.3 * Math.sin(this.time * 4);
        ctx.fillRect(p.x + p.w / 2 - 3, drawY, 6, drawH);
        ctx.globalAlpha = 1;
        // Bottom stone base
        ctx.fillStyle = '#5c3b73';
        ctx.fillRect(p.x - 4, p.y + p.h - 24, p.w + 8, 24);
      } else {
        ctx.fillStyle = '#472c54';
        ctx.fillRect(p.x, p.y + slideY, p.w, p.h - slideY);
        ctx.fillStyle = '#8be9fd';
        ctx.fillRect(p.x + p.w / 2 - 2, p.y + slideY + 6, 4, Math.max(0, p.h - slideY - 12));
      }
      return;
    }

    const pos = this.getPlatformPosition(p);
    if (p.kind === 'bounce') {
      ctx.fillStyle = '#5c3b73';
      ctx.fillRect(Math.round(pos.x), Math.round(pos.y), p.w, p.h);
      ctx.fillStyle = '#ff9ec2';
      ctx.fillRect(Math.round(pos.x + 4), Math.round(pos.y - 4), p.w - 8, 8);
      ctx.fillStyle = '#fff0b3';
      ctx.fillRect(Math.round(pos.x + p.w / 2 - 12), Math.round(pos.y - 2), 24, 4);
      return;
    }

    ctx.fillStyle = this.level.groundColor;
    ctx.fillRect(Math.round(pos.x), Math.round(pos.y), p.w, p.h);
    ctx.fillStyle = p.kind === 'moving' ? this.level.accentColor : this.level.groundTop;
    ctx.fillRect(Math.round(pos.x), Math.round(pos.y), p.w, 6);
    // Crisp stone bevel highlight and subtle path lanterns on wide solid ground
    ctx.fillStyle = 'rgba(255, 245, 228, 0.14)';
    ctx.fillRect(Math.round(pos.x), Math.round(pos.y), p.w, 2);
    if (p.kind === 'solid' && p.w >= 300) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      for (let lx = pos.x + 28; lx < pos.x + p.w - 30; lx += 84) {
        ctx.fillRect(Math.round(lx), Math.round(pos.y + 14), 22, 6);
      }
      for (let lx = pos.x + 140; lx < pos.x + p.w - 110; lx += 360) {
        const px = Math.round(lx);
        const py = Math.round(pos.y);
        ctx.fillStyle = '#362348';
        ctx.fillRect(px - 2, py - 38, 4, 38);
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(px - 5, py - 44, 10, 8);
        const lg = ctx.createRadialGradient(px, py - 40, 2, px, py - 40, 26);
        lg.addColorStop(0, 'rgba(255, 214, 102, 0.28)');
        lg.addColorStop(1, 'rgba(255, 214, 102, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(px, py - 40, 26, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawMiniBadge(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, color = '#ffe8bd'): void {
    ctx.save();
    ctx.font = 'bold 9px Silkscreen, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(14, 9, 28, 0.85)';
    const w = ctx.measureText(text).width + 8;
    ctx.fillRect(Math.round(x - w / 2), Math.round(y - 10), Math.round(w), 13);
    ctx.fillStyle = color;
    ctx.fillText(text, Math.round(x), Math.round(y));
    ctx.restore();
  }

  private drawInteractable(ctx: CanvasRenderingContext2D, it: LevelInteractable): void {
    const lit = this.activatedIds.has(it.id);
    const x = Math.round(it.x);
    const y = Math.round(it.y);
    const bob = Math.sin(this.time * 3.5 + x * 0.03) * 3;

    if (it.kind === 'checkpoint') {
      ctx.fillStyle = '#38244a';
      ctx.fillRect(x - 3, y - 52, 6, 52);
      ctx.fillStyle = lit ? '#ffd166' : '#6f5c7d';
      ctx.fillRect(x - 8, y - 62, 16, 14);
      if (lit) {
        const g = ctx.createRadialGradient(x, y - 55, 2, x, y - 55, 28);
        g.addColorStop(0, 'rgba(255,209,102,0.52)');
        g.addColorStop(1, 'rgba(255,209,102,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y - 55, 28, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    if (it.kind === 'shrine') {
      ctx.fillStyle = '#402c54';
      ctx.fillRect(x - 16, y - 66, 32, 66);
      ctx.fillStyle = lit ? this.level.accentColor : '#665278';
      ctx.fillRect(x - 10, y - 54, 20, 22);
      if (lit) {
        const g = ctx.createRadialGradient(x, y - 44, 4, x, y - 44, 42);
        g.addColorStop(0, 'rgba(255,220,130,0.55)');
        g.addColorStop(1, 'rgba(255,220,130,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y - 44, 42, 0, Math.PI * 2);
        ctx.fill();
      } else {
        this.drawMiniBadge(ctx, x, y - 76 + bob, 'SHRINE', '#ffd166');
      }
      return;
    }

    if (it.kind === 'lantern_order') {
      ctx.fillStyle = '#382447';
      ctx.fillRect(x - 3, y - 44, 6, 44);
      ctx.fillStyle = lit ? '#fff5c4' : it.color || '#ffd166';
      ctx.fillRect(x - 13, y - 66, 26, 28);
      if (lit || it.bonus) {
        const g = ctx.createRadialGradient(x, y - 52, 3, x, y - 52, 34);
        g.addColorStop(0, 'rgba(255,230,150,0.48)');
        g.addColorStop(1, 'rgba(255,230,150,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y - 52, 34, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!lit && it.label) {
        this.drawMiniBadge(ctx, x, y - 76 + bob, it.label, it.color || '#ffd166');
      }
      return;
    }

    if (it.kind === 'switch') {
      ctx.fillStyle = lit ? '#8be9fd' : '#ff7aa2';
      ctx.fillRect(x - 18, y - (lit ? 4 : 10), 36, lit ? 4 : 10);
      if (!lit && it.label) this.drawMiniBadge(ctx, x, y - 22 + bob, it.label, '#8be9fd');
      return;
    }

    if (it.kind === 'minigame') {
      ctx.fillStyle = '#31214a';
      ctx.fillRect(x - 20, y - 64, 40, 64);
      const glowColor =
        it.miniGameKind === 'chime'
          ? '#ff9ec2'
          : it.miniGameKind === 'stars'
            ? '#8be9fd'
            : it.miniGameKind === 'lock'
              ? '#ffb86c'
              : it.miniGameKind === 'match'
                ? '#ff9ec2'
                : '#ffd166';
      ctx.fillStyle = lit ? '#ffd166' : glowColor;
      ctx.fillRect(x - 12, y - 54, 24, 24);
      ctx.font = 'bold 14px Silkscreen, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1a112b';
      const glyph = lit
        ? '✓'
        : it.miniGameKind === 'chime'
          ? '♪'
          : it.miniGameKind === 'stars'
            ? '★'
            : it.miniGameKind === 'lock'
              ? '◈'
              : it.miniGameKind === 'match'
                ? '♥'
                : '✦';
      ctx.fillText(glyph, x, y - 37);
      if (!lit) {
        const g = ctx.createRadialGradient(x, y - 42, 4, x, y - 42, 40);
        g.addColorStop(0, `${glowColor}88`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y - 42, 40, 0, Math.PI * 2);
        ctx.fill();
        this.drawMiniBadge(ctx, x, y - 74 + bob, it.label || 'PLAY', glowColor);
      }
      return;
    }

    if (it.kind === 'riddle') {
      ctx.fillStyle = '#3f2857';
      ctx.fillRect(x - 18, y - 62, 36, 62);
      ctx.fillStyle = lit ? '#ffd166' : '#e2b8ff';
      ctx.fillRect(x - 10, y - 52, 20, 20);
      ctx.font = 'bold 14px Silkscreen, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1a112b';
      ctx.fillText(lit ? '★' : '?', x, y - 37);
      if (!lit) this.drawMiniBadge(ctx, x, y - 72 + bob, it.label || 'RIDDLE', '#e2b8ff');
      return;
    }

    if (it.kind === 'mirror_reveal') {
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(x - 28, y - 92, 56, 92);
      const mg = ctx.createLinearGradient(x - 22, y - 86, x + 22, y - 6);
      mg.addColorStop(0, '#f3d9ff');
      mg.addColorStop(0.5, '#b8f2e6');
      mg.addColorStop(1, '#ffc8dd');
      ctx.fillStyle = mg;
      ctx.fillRect(x - 22, y - 86, 44, 80);
      if (!this.mirrorDone) this.drawMiniBadge(ctx, x, y - 102 + bob, 'MIRROR', '#ffd166');
      return;
    }

    if (it.kind === 'exit_gate') {
      const open = this.isExitUnlocked();
      ctx.strokeStyle = open ? '#ffd166' : '#6c5a7a';
      ctx.lineWidth = 6;
      ctx.strokeRect(x - 28, y - 84, 56, 84);
      if (open) {
        ctx.fillStyle = 'rgba(255, 224, 130, 0.38)';
        ctx.fillRect(x - 25, y - 81, 50, 78);
        this.drawMiniBadge(ctx, x, y - 94 + bob, 'EXIT', '#ffd166');
      }
      return;
    }

    if (it.kind === 'villain_boss') {
      if (!this.bossDefeated) {
        this.drawUmbralLord(ctx, x, y);
        // Trapped cloaked Keeper behind dark crystal cage!
        this.drawCloakedKeeper(ctx, x + 56, y);
        ctx.strokeStyle = '#c09bff';
        ctx.lineWidth = 4;
        ctx.strokeRect(x + 30, y - 94, 52, 94);
        this.drawMiniBadge(ctx, x, y - 114 + bob, `STRIKE (${this.bossHitsLeft})`, '#ff7aa2');
      } else {
        this.drawRealSpritePose(ctx, 'partner', x + 56, y, -1, 90, 'pose');
      }
      return;
    }

    if (it.kind === 'keeper') {
      if (this.levelIndex === 9) {
        // Floral Celebration Arch / Gazebo — eliminates duplicate Rifat sprite!
        const ag = ctx.createRadialGradient(x, y - 62, 10, x, y - 62, 74);
        ag.addColorStop(0, 'rgba(255, 198, 221, 0.42)');
        ag.addColorStop(0.55, 'rgba(255, 209, 102, 0.24)');
        ag.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = ag;
        ctx.beginPath();
        ctx.arc(x, y - 62, 74, 0, Math.PI * 2);
        ctx.fill();

        // Marble base plinth
        ctx.fillStyle = '#5c3b73';
        ctx.fillRect(x - 48, y - 8, 96, 8);
        // Rose-gold pillars
        ctx.fillStyle = '#f2c6a0';
        ctx.fillRect(x - 40, y - 92, 10, 84);
        ctx.fillRect(x + 30, y - 92, 10, 84);
        // Curved arch top
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(x, y - 90, 35, Math.PI, 0, false);
        ctx.stroke();

        // Blossom clusters along the arch
        const blossomPts = [
          [-35, -90],
          [-26, -112],
          [-8, -124],
          [10, -124],
          [26, -112],
          [35, -90],
        ];
        blossomPts.forEach(([bx, by], i) => {
          ctx.fillStyle = i % 2 === 0 ? '#ff9ec2' : '#fff2da';
          ctx.beginPath();
          ctx.arc(x + bx, y + by, 6, 0, Math.PI * 2);
          ctx.fill();
        });

        // Hanging warm fairy lanterns
        ctx.fillStyle = '#fff0b3';
        ctx.fillRect(x - 24, y - 78, 6, 9);
        ctx.fillRect(x + 18, y - 78, 6, 9);

        // Floating golden heart centerpiece
        this.drawHeart(ctx, x, y - 64 + Math.sin(this.time * 3) * 4, 11, '#ffd166');
        this.drawMiniBadge(ctx, x, y - 140 + bob, 'CELEBRATE', '#ffd166');
      } else {
        this.drawCloakedKeeper(ctx, x, y);
        this.drawMiniBadge(ctx, x, y - 104 + bob, 'KEEPER', '#ffd166');
      }
    }
  }

  private drawCollectible(ctx: CanvasRenderingContext2D, c: { x: number; y: number; kind: string }): void {
    const x = Math.round(c.x);
    const y = Math.round(c.y + Math.sin(this.time * 3 + x * 0.04) * 5);

    const g = ctx.createRadialGradient(x, y, 2, x, y, 22);
    g.addColorStop(0, c.kind === 'note' || c.kind === 'heart' || c.kind === 'seal' ? 'rgba(255,150,195,0.45)' : 'rgba(255,220,130,0.42)');
    g.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();

    if (c.kind === 'note') {
      ctx.fillStyle = '#fff5e4';
      ctx.fillRect(x - 13, y - 9, 26, 18);
      ctx.fillStyle = '#e5c6a3';
      ctx.beginPath();
      ctx.moveTo(x - 13, y - 9);
      ctx.lineTo(x, y + 1);
      ctx.lineTo(x + 13, y - 9);
      ctx.closePath();
      ctx.fill();
      this.drawHeart(ctx, x, y + 1, 5, '#ff5f96');
    } else if (c.kind === 'heart' || c.kind === 'seal') {
      this.drawHeart(ctx, x, y, c.kind === 'seal' ? 11 : 9, c.kind === 'seal' ? '#ffd166' : '#ff7aa2');
    } else if (c.kind === 'blossom') {
      for (let i = 0; i < 5; i++) {
        const a = (Math.PI * 2 * i) / 5 + this.time * 0.6;
        ctx.fillStyle = '#ff9ec2';
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (c.kind === 'key') {
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(x - 6, y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x, y - 2, 13, 4);
      ctx.fillRect(x + 8, y + 2, 3, 5);
    } else {
      ctx.fillStyle = c.kind === 'compass' ? '#8be9fd' : '#ffd166';
      ctx.beginPath();
      ctx.moveTo(x, y - 12);
      ctx.lineTo(x + 10, y);
      ctx.lineTo(x, y + 12);
      ctx.lineTo(x - 10, y);
      ctx.closePath();
      ctx.fill();
    }
  }

  private drawHazard(ctx: CanvasRenderingContext2D, h: { id?: string | number; x: number; y: number; rangeX: number; rangeY: number; speed: number; phase: number; radius: number; kind: string }): void {
    const x = Math.round(h.x + Math.sin(this.time * h.speed + h.phase) * h.rangeX);
    const y = Math.round(h.y + Math.sin(this.time * h.speed + h.phase) * h.rangeY);
    const stunned = h.id !== undefined && this.stunnedHazards.has(`${h.id}`);
    const color = stunned ? '#ffd166' : h.kind === 'ember' ? '#ff7b54' : h.kind === 'mist' ? '#90e0ef' : '#a864ff';
    const g = ctx.createRadialGradient(x, y, 3, x, y, h.radius * 1.6);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, h.radius * 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = stunned ? '#fff7d6' : '#fff5f5';
    ctx.fillRect(x - 5, y - 5, 10, 10);
    if (stunned) {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x, y, h.radius + 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  private drawCloakedTraveler(ctx: CanvasRenderingContext2D, x: number, footY: number, facing: 1 | -1): void {
    const rx = Math.round(x);
    const ry = Math.round(footY);
    const sc = this.getCharDrawH() / 82;
    const bob = Math.abs(this.vx) > 10 ? Math.sin(this.walkAnim * 2) * 3 : Math.sin(this.time * 2.5) * 1.5;

    ctx.save();
    ctx.translate(rx, Math.round(ry + bob));
    ctx.scale(facing * sc, sc);

    // Radiant golden-ivory mystic aura behind the Traveler!
    const aura = ctx.createRadialGradient(2, -38, 6, 2, -38, 62);
    aura.addColorStop(0, 'rgba(255, 232, 150, 0.45)');
    aura.addColorStop(0.5, 'rgba(255, 194, 120, 0.18)');
    aura.addColorStop(1, 'rgba(255, 209, 102, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(2, -38, 62, 0, Math.PI * 2);
    ctx.fill();

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 19, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boots
    ctx.fillStyle = '#24183d';
    ctx.fillRect(-9, -8, 7, 8);
    ctx.fillRect(3, -8, 7, 8);

    // Royal indigo cloak with luminous gold hem trim
    ctx.fillStyle = '#403275';
    ctx.beginPath();
    ctx.moveTo(-17, -8);
    ctx.lineTo(-11, -50);
    ctx.lineTo(11, -50);
    ctx.lineTo(18, -8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-17, -10, 35, 3);

    // Flowing bright golden scarf
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-11, -46, 22, 7);
    const tailWave = Math.sin(this.time * 4.5) * 3;
    ctx.fillRect(-20, -42 + tailWave * 0.5, 10, 12);
    ctx.fillStyle = '#fff3c4';
    ctx.fillRect(-19, -41 + tailWave * 0.5, 8, 3);

    // Hood with soft rim light
    ctx.fillStyle = '#332661';
    ctx.beginPath();
    ctx.arc(0, -56, 15, Math.PI * 0.85, Math.PI * 2.15, false);
    ctx.lineTo(14, -44);
    ctx.lineTo(-14, -44);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 226, 148, 0.72)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Two tiny bright golden eyes peeking from inside the hood
    ctx.fillStyle = '#fff5cc';
    ctx.fillRect(2, -55, 3, 3);
    ctx.fillRect(7, -55, 3, 3);

    // Bright hanging starlight lantern & double glow ring
    ctx.fillStyle = '#6c548a';
    ctx.fillRect(10, -40, 10, 3);
    ctx.fillStyle = '#fff9d6';
    ctx.fillRect(14, -37, 9, 12);
    const lg = ctx.createRadialGradient(18, -31, 3, 18, -31, 44);
    lg.addColorStop(0, 'rgba(255,244,180,0.88)');
    lg.addColorStop(0.45, 'rgba(255,209,102,0.38)');
    lg.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(18, -31, 44, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawCloakedKeeper(ctx: CanvasRenderingContext2D, x: number, footY: number): void {
    const rx = Math.round(x);
    const ry = Math.round(footY);
    const sc = this.getCharDrawH() / 82;
    const sway = Math.sin(this.time * 2) * 2;

    ctx.save();
    ctx.translate(rx, ry);
    ctx.scale(sc, sc);

    // Radiant mystic cyan-gold aura behind the Keeper!
    const aura = ctx.createRadialGradient(-4, -44, 6, -4, -44, 66);
    aura.addColorStop(0, 'rgba(139, 233, 253, 0.42)');
    aura.addColorStop(0.5, 'rgba(255, 209, 102, 0.16)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(-4, -44, 66, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rich mystic teal-plum cloak with glowing gold trim
    ctx.fillStyle = '#2d285e';
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.lineTo(-13, -70 + sway);
    ctx.lineTo(13, -70 + sway);
    ctx.lineTo(20, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8be9fd';
    ctx.fillRect(-19, -3, 38, 3);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-2, -62 + sway, 4, 54);

    // Hood with subtle glowing rim
    ctx.fillStyle = '#221e4a';
    ctx.beginPath();
    ctx.arc(0, -76 + sway, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(139, 233, 253, 0.65)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Glowing lantern staff
    ctx.fillStyle = '#a886b8';
    ctx.fillRect(-26, -88, 4, 88);
    ctx.fillStyle = '#fff5cc';
    ctx.fillRect(-31, -96, 14, 16);
    const g = ctx.createRadialGradient(-24, -88, 3, -24, -88, 52);
    g.addColorStop(0, 'rgba(255,232,140,0.85)');
    g.addColorStop(0.5, 'rgba(139,233,253,0.32)');
    g.addColorStop(1, 'rgba(255,214,102,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(-24, -88, 52, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawRealCharacter(
    ctx: CanvasRenderingContext2D,
    charId: 'kaifa' | 'partner',
    x: number,
    footY: number,
    facing: 1 | -1,
    drawH: number
  ): void {
    let pose: SpritePose = 'idle';
    if (this.actionTimer > 0) pose = 'action';
    else if (!this.grounded) pose = 'action';
    else if (Math.abs(this.vx) > 15) {
      const frames: SpritePose[] = ['walk1', 'walk2', 'walk3', 'walk2'];
      pose = frames[Math.floor(this.walkAnim) % frames.length];
    }
    this.drawRealSpritePose(ctx, charId, x, footY, facing, drawH, pose);
  }

  private drawRealSpritePose(
    ctx: CanvasRenderingContext2D,
    charId: 'kaifa' | 'partner',
    x: number,
    footY: number,
    facing: 1 | -1,
    drawH: number,
    pose: SpritePose
  ): void {
    const img = this.sprites[charId][pose] || this.sprites[charId].idle;
    if (!img) return;
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(Math.round(x), Math.round(footY + 2), 20, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    const ratio = img.naturalWidth / Math.max(1, img.naturalHeight);
    const w = Math.round(drawH * ratio);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(footY));
    ctx.scale(facing, 1);
    ctx.drawImage(img, Math.round(-w / 2), -drawH, w, drawH);
    ctx.restore();
  }

  private drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string): void {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.7);
    ctx.bezierCurveTo(x - s * 1.15, y - s * 0.05, x - s * 0.65, y - s * 0.95, x, y - s * 0.35);
    ctx.bezierCurveTo(x + s * 0.65, y - s * 0.95, x + s * 1.15, y - s * 0.05, x, y + s * 0.7);
    ctx.closePath();
    ctx.fill();
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
      if (p.kind === 'heart') this.drawHeart(ctx, p.x, p.y, p.size, p.color);
      else {
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D): void {
    ctx.textAlign = 'center';
    for (const ft of this.floatingTexts) {
      ctx.globalAlpha = Math.max(0, 1 - ft.life / ft.maxLife);
      ctx.font = 'bold 12px Silkscreen, monospace';
      ctx.fillStyle = '#140c24';
      ctx.fillText(ft.text, Math.round(ft.x) + 1.5, Math.round(ft.y) + 1.5);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    }
    ctx.globalAlpha = 1;
  }

  private drawRockets(ctx: CanvasRenderingContext2D): void {
    for (const r of this.rockets) {
      ctx.fillStyle = '#fff5d1';
      ctx.fillRect(Math.round(r.x - 2), Math.round(r.y - 6), 4, 10);
    }
  }
}

export const PARTNER_DISPLAY_AFTER_REVEAL = TRUE_PARTNER_NAME;
