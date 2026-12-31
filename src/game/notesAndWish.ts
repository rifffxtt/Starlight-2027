import { CharacterId, QuestNote, RiddlePrompt, SaveData } from './types';

export const TRUE_PLAYER_NAME = 'Kaifa';
export const TRUE_PARTNER_NAME = 'Rifat';

export const PORTRAIT_ASSETS: Record<CharacterId, string> = {
  kaifa: './assets/sprites/kaifa/portrait.png',
  partner: './assets/sprites/partner/portrait.png',
};

export const SPRITE_PATHS = {
  kaifa: {
    idle: './assets/sprites/kaifa/idle.png',
    walk1: './assets/sprites/kaifa/walk1.png',
    walk2: './assets/sprites/kaifa/walk2.png',
    walk3: './assets/sprites/kaifa/walk3.png',
    pose: './assets/sprites/kaifa/pose.png',
    action: './assets/sprites/kaifa/action.png',
  },
  partner: {
    idle: './assets/sprites/partner/idle.png',
    walk1: './assets/sprites/partner/walk1.png',
    walk2: './assets/sprites/partner/walk2.png',
    walk3: './assets/sprites/partner/walk3.png',
    pose: './assets/sprites/partner/pose.png',
    action: './assets/sprites/partner/action.png',
  },
} as const;

export const PROLOGUE_TEXT = {
  eyebrow: 'PROLOGUE',
  title: 'The Quiet Lanterns',
  lines: [
    'On the final night of the year, ten ancient lantern realms fell into silence.',
    'A lone cloaked traveler stepped onto the forest road holding one fragile lamp.',
    'Forgotten riddles, lock seals, glowing orders, and restless shadows guard every gate.',
    'Cross all ten realms, endure what awaits in the eclipse, and claim the light at midnight.',
  ],
  button: 'Begin the Quest',
};

export const RIFAT_FINALE_TALKS: string[] = [
  'We fought through the shadows, solved every seal, and made it right here together, Kaifa.',
  'I hid behind that cloak at first so every surprise along the road would feel magical for you.',
  'Even during the ambush on the bridge, fighting right beside you felt right — I would always protect your light.',
  'Thank you for every laugh, every soft talk, and for turning ordinary days into my favorite memories.',
  'No shadow or distance could ever keep me away from you. I will always come back to your side.',
  'Happy New Year, Kaifaa! I love you forever and always.',
];

export const NEW_YEAR_WISH = {
  bannerLine1: 'HAPPY NEW YEAR KAIFAA',
  bannerLine2: 'I LOVE YOU FOREVER',
  headline: 'Happy New Year 2027, Kaifaa',
  salutation: 'My dearest Kaifa,',
  paragraphs: [
    'From the quiet pines at the very beginning to standing beside you under this rain of blossoms, every single realm, riddle, and lantern in this world was built only for you.',
    'Thank you for being so bright, so kind, and so endlessly special to me. You make hard days softer, quiet moments warmer, and every new memory worth keeping.',
    'May 2027 bring you peace, big dreams coming true, gentle mornings, and the comfort of knowing you are deeply loved every single day. Here is to forever walking side by side.',
  ],
  closing: 'Forever and always yours,',
  signature: 'Rifat',
};

// 8 rich handcrafted questions across the 10 realms (pure fantasy/mystery early, warm & romantic later!)
export const RIDDLES: Record<string, RiddlePrompt> = {
  'pine-riddle': {
    id: 'pine-riddle',
    title: 'The Forest Stone Question',
    question:
      'I have no wings, yet I travel through the pines at night. I have no voice, yet you hear me whisper across the leaves. What am I?',
    options: ['The winter wind', 'A brass key', 'A wooden gate'],
    correctIndex: 0,
    successLine: 'The stone seal softens with pale starlight. Move onward to the Moon Gate.',
    wrongHint: 'Listen to the soft breeze moving through the branches.',
  },
  'lake-riddle': {
    id: 'lake-riddle',
    title: 'The Lake Keeper’s Question',
    question:
      'I am bright in the sky above, yet I sleep upside-down on the quiet water below. Touch me and I ripple away. What am I?',
    options: ['A sunken stone', 'The moon’s reflection', 'A passing boat'],
    correctIndex: 1,
    successLine: 'Ripples of cyan light race toward the Mirror Door!',
    wrongHint: 'Look up toward the crescent sky and straight down into the lake.',
  },
  'mirror-riddle': {
    id: 'mirror-riddle',
    title: 'The Mirror Shrine Riddle',
    question:
      'I never speak out loud, yet whenever you step close I always show the truest version of who you are. What am I?',
    options: ['A shifting shadow', 'A quiet reflection', 'A distant cloud'],
    correctIndex: 1,
    successLine: 'The mirror glass shimmers with golden dust. Step forward and look inside.',
    wrongHint: 'Stand still and think of what waits inside the glowing glass.',
  },
  'cloud-riddle': {
    id: 'cloud-riddle',
    title: 'The Cloudstep Gate Question',
    question:
      'When two travelers carry lamps down a dark road instead of one, what happens to the shadows ahead?',
    options: ['They grow twice as deep', 'They shrink away twice as fast', 'Nothing changes'],
    correctIndex: 1,
    successLine: 'The Sky Arch glows warmly! Teamwork makes every path brighter.',
    wrongHint: 'Two lights shining together leave far less darkness behind.',
  },
  'citadel-riddle': {
    id: 'citadel-riddle',
    title: 'The Ashen Citadel Question',
    question:
      'I am fragile as a leaf, yet strong enough to lead a lost traveler across a burning fortress. What was dropped on the bridge?',
    options: ['An iron sword', 'A handwritten note', 'A cracked shield'],
    correctIndex: 1,
    successLine: 'The citadel lock bursts into amber sparks!',
    wrongHint: 'Remember what the Keeper left behind after the ambush.',
  },
  'keep-riddle': {
    id: 'keep-riddle',
    title: 'The Shadow Keep Seal',
    question:
      'Even when darkness steals a lantern away, what keeps guiding the traveler back to the one waiting behind the gate?',
    options: ['A cold stone wall', 'A flickering memory of love', 'Turning back in fear'],
    correctIndex: 1,
    successLine: 'The dark lock splits open! The Umbral Lord awaits just beyond the gate.',
    wrongHint: 'Think about the voice inside the dropped letters.',
    rewardNoteId: 'qnote-9',
  },
  'orchard-riddle': {
    id: 'orchard-riddle',
    title: 'The Blossom Question',
    question:
      'Which flower blooms brightest even in the middle of winter when two hearts walk through the cold together?',
    options: ['The flower of warmth and trust', 'A stone statue', 'A hollow branch'],
    correctIndex: 0,
    successLine: 'Pink petals whirl across the orchard in golden harmony!',
    wrongHint: 'Think about what brought both of you back together.',
  },
  'spire-promise': {
    id: 'spire-promise',
    title: 'The Final Midnight Seal',
    question:
      'Together beneath the falling stars, what makes a brand-new year truly unforgettable?',
    options: [
      'Walking into it side by side with the person you love',
      'Leaving every lantern unlit',
      'Rushing through every moment alone',
    ],
    correctIndex: 0,
    successLine: 'Golden blossoms burst across the spire! Step into the Celebration Arch together.',
    wrongHint: 'Look right beside you — you are walking into 2027 together.',
    rewardNoteId: 'qnote-12',
  },
};

// All 12 Keeper Notes appear ONLY starting from Realm 6 (after the Villain abducts the Keeper!)
export const QUEST_NOTES: QuestNote[] = [
  {
    id: 'qnote-1',
    levelIndex: 5,
    realmName: 'Realm 6 · Eclipse Bridge',
    mysteryTitle: 'Dropped Note I · Left in the Mist',
    revealedTitle: 'So Proud of How We Fought',
    mysterySignature: '— The Keeper',
    revealedSignature: 'Still with you, Rifat',
    hint: 'Dropped on the broken arch right after the ambush on Eclipse Bridge.',
    body: 'If you find this scrap of paper, please do not be scared. Fighting right beside you on that bridge proved how brave you are. I dropped this on purpose so you know I am okay.',
  },
  {
    id: 'qnote-2',
    levelIndex: 5,
    realmName: 'Realm 6 · Eclipse Bridge',
    mysteryTitle: 'Dropped Note II · A Warm Spark',
    revealedTitle: 'The Way You Glow',
    mysterySignature: '— The Keeper',
    revealedSignature: 'Watching out for you, Rifat',
    hint: 'Resting on the far side of Eclipse Bridge near the exit gate.',
    body: 'Walking beside you back in the clouds was the easiest part of the whole journey. Even behind this cloak, it was hard not to smile every time you cleared a jump.',
  },
  {
    id: 'qnote-3',
    levelIndex: 6,
    realmName: 'Realm 7 · Ashen Citadel',
    mysteryTitle: 'Dropped Note III · Quiet Care',
    revealedTitle: 'Every Little Smile',
    mysterySignature: '— The Keeper',
    revealedSignature: 'With warmth, Rifat',
    hint: 'Hidden on the west stone ledge above the first ember patrol.',
    body: 'You might not realize it yet, Kaifa, but I have been noticing your laugh and kindness for a long, long time. That is why every lantern in these realms felt worth lighting.',
  },
  {
    id: 'qnote-4',
    levelIndex: 6,
    realmName: 'Realm 7 · Ashen Citadel',
    mysteryTitle: 'Dropped Note IV · Closer Than You Think',
    revealedTitle: 'My Calm in Any Storm',
    mysterySignature: '— A Familiar Voice',
    revealedSignature: 'Yours truly, Rifat',
    hint: 'Perched high above the middle citadel lift.',
    body: 'Even trapped inside this dark citadel, the thought of seeing your face again keeps me completely calm. You always knew how to make heavy days feel light.',
  },
  {
    id: 'qnote-5',
    levelIndex: 6,
    realmName: 'Realm 7 · Ashen Citadel',
    mysteryTitle: 'Dropped Note V · Almost Unmasked',
    revealedTitle: 'Not a Stranger Anymore',
    mysterySignature: '— A Familiar Voice',
    revealedSignature: 'Missing you, Rifat',
    hint: 'Waiting near the eastern balcony before the Citadel Gate.',
    body: 'By now you probably suspect I am not just some random Keeper in a cloak. Hold on just a little longer — I cannot wait to drop this disguise and tell you properly.',
  },
  {
    id: 'qnote-6',
    levelIndex: 7,
    realmName: 'Realm 8 · Shadow Keep',
    mysteryTitle: 'Dropped Note VI · Almost Free',
    revealedTitle: 'My Favorite Person',
    mysterySignature: '— Someone Close',
    revealedSignature: 'Always yours, Rifat',
    hint: 'Tucked on the upper parapet above the first Siege Switch.',
    body: 'I kept thinking about how brave you are for crossing all these realms just to reach me. Every single second with you feels like coming home.',
  },
  {
    id: 'qnote-7',
    levelIndex: 7,
    realmName: 'Realm 8 · Shadow Keep',
    mysteryTitle: 'Dropped Note VII · One Letter Left',
    revealedTitle: 'Every Clue Led to Me',
    mysterySignature: '— R.',
    revealedSignature: 'With all my heart, Rifat',
    hint: 'Shining above the crystal bounce pad inside Shadow Keep.',
    body: 'Look how tiny this signature is getting. One letter — just enough for your heart to guess who built this entire starlit adventure for you.',
  },
  {
    id: 'qnote-8',
    levelIndex: 7,
    realmName: 'Realm 8 · Shadow Keep',
    mysteryTitle: 'Dropped Note VIII · Right Behind the Cage',
    revealedTitle: 'No More Hiding',
    mysterySignature: '— R.',
    revealedSignature: 'Right here waiting, Rifat',
    hint: 'Balanced on the shadow spire ledge beside the Keep Gate.',
    body: 'When that dark seal breaks, I will finally stop hiding. I love you more than any riddle or sky of lanterns could ever put into words.',
  },
  {
    id: 'qnote-9',
    levelIndex: 7,
    realmName: 'Realm 8 · Shadow Keep',
    mysteryTitle: 'Dropped Note IX · The Keep Seal',
    revealedTitle: 'Forever Starting Now',
    mysterySignature: '— Rifat',
    revealedSignature: 'Forever yours, Rifat',
    hint: 'Awarded by solving the Shadow Keep Seal riddle.',
    body: 'Yes, Kaifa — it is me, Rifat. Break the Umbral Lord’s dark seal just ahead, and let us finish the last two realms together, side by side.',
  },
  {
    id: 'qnote-10',
    levelIndex: 8,
    realmName: 'Realm 9 · Starlit Orchard',
    mysteryTitle: 'Love Letter X · Side by Side',
    revealedTitle: 'Walking With You',
    mysterySignature: '— Rifat',
    revealedSignature: 'Walking beside you, Rifat',
    hint: 'Floating beneath the golden blossom arch in Starlit Orchard.',
    body: 'This is my favorite part of the whole game — no more cloaks, no more hiding, just the two of us walking through the orchard together.',
  },
  {
    id: 'qnote-11',
    levelIndex: 8,
    realmName: 'Realm 9 · Starlit Orchard',
    mysteryTitle: 'Love Letter XI · My Promise for 2027',
    revealedTitle: 'Promises for Every Tomorrow',
    mysterySignature: '— Rifat',
    revealedSignature: 'Endlessly yours, Rifat',
    hint: 'Hidden high above the twin crystal bounce terrace.',
    body: 'In 2027, I promise to keep cheering for your dreams, listening with patience, holding your hand through tough nights, and choosing you every single day.',
  },
  {
    id: 'qnote-12',
    levelIndex: 9,
    realmName: 'Realm 10 · Midnight Blossom Spire',
    mysteryTitle: 'Love Letter XII · Midnight Wish',
    revealedTitle: 'I Love You Forever, Kaifaa',
    mysterySignature: '— Rifat',
    revealedSignature: 'All my love forever, Rifat',
    hint: 'Unlocked by answering the Final Midnight Seal at the spire.',
    body: 'Out of every star in the sky and every day waiting in the new year, my favorite place will always be right beside you. Happy New Year, Kaifaa — I love you forever.',
  },
  {
    id: 'qnote-13-secret',
    levelIndex: 10,
    realmName: 'Secret Keepsake · All 12 Found',
    mysteryTitle: 'Hidden XIII · The Complete Heart',
    revealedTitle: 'Every Single Letter Found!',
    mysterySignature: '— Rifat',
    revealedSignature: 'Happy New Year, my love — Rifat',
    hint: 'Unlocks automatically once all 12 letters are collected.',
    body: 'You found every single hidden letter from the bridge to the spire! Thank you for being my favorite adventure, my calmest smile, and my forever person. Happy New Year 2027, Kaifaa!',
    secretBonus: true,
  },
];

export const SAVE_STORAGE_KEY = 'lanterns_of_2027_grand_v3';

export function computeRank(score: number): 'S' | 'A' | 'B' | 'C' {
  if (score >= 9500) return 'S';
  if (score >= 6500) return 'A';
  if (score >= 3800) return 'B';
  return 'C';
}

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) {
      return {
        unlockedNotes: [],
        highestLevel: 0,
        bestScore: 0,
        bestRank: 'C',
        kaifaRevealed: false,
        rifatRevealed: false,
        hasCompleted: false,
      };
    }
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const rank = parsed.bestRank === 'S' || parsed.bestRank === 'A' || parsed.bestRank === 'B' ? parsed.bestRank : 'C';
    return {
      unlockedNotes: Array.isArray(parsed.unlockedNotes) ? parsed.unlockedNotes : [],
      highestLevel: typeof parsed.highestLevel === 'number' ? parsed.highestLevel : 0,
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      bestRank: rank,
      kaifaRevealed: Boolean(parsed.kaifaRevealed),
      rifatRevealed: Boolean(parsed.rifatRevealed),
      hasCompleted: Boolean(parsed.hasCompleted),
    };
  } catch {
    return {
      unlockedNotes: [],
      highestLevel: 0,
      bestScore: 0,
      bestRank: 'C',
      kaifaRevealed: false,
      rifatRevealed: false,
      hasCompleted: false,
    };
  }
}

export function writeSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage issues
  }
}
