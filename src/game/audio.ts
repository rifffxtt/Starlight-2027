import { MusicTrack } from './types';

// Musical note frequencies (Hz)
const N: Record<string, number> = {
  R: 0,
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, Cs5: 554.37, D5: 587.33, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.0, B5: 987.77,
  C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98,
};

interface TrackPattern {
  tempo: number; // BPM of eighth-note steps
  lead: string[];
  bass: string[];
  arp: string[];
  leadType: OscillatorType;
  leadGain: number;
  bassGain: number;
  arpGain: number;
  perc: boolean;
}

const TRACKS: Record<MusicTrack, TrackPattern> = {
  // Dreamy music-box waltz for the Title Screen
  title: {
    tempo: 136,
    leadType: 'triangle',
    leadGain: 0.09,
    bassGain: 0.06,
    arpGain: 0.032,
    perc: false,
    lead: [
      'E5', 'R', 'G5', 'A5', 'R', 'G5', 'E5', 'R',
      'D5', 'R', 'E5', 'G5', 'R', 'E5', 'D5', 'R',
      'C5', 'R', 'E5', 'G5', 'A5', 'R', 'C6', 'R',
      'B5', 'R', 'A5', 'G5', 'R', 'F5', 'E5', 'R',
    ],
    bass: [
      'C3', 'R', 'R', 'R', 'G3', 'R', 'R', 'R',
      'A3', 'R', 'R', 'R', 'E3', 'R', 'R', 'R',
      'F3', 'R', 'R', 'R', 'C3', 'R', 'R', 'R',
      'G3', 'R', 'R', 'R', 'G3', 'R', 'R', 'R',
    ],
    arp: [
      'C5', 'E5', 'G5', 'C6', 'C5', 'E5', 'G5', 'C6',
      'A4', 'C5', 'E5', 'A5', 'A4', 'C5', 'E5', 'A5',
      'F4', 'A4', 'C5', 'F5', 'F4', 'A4', 'C5', 'F5',
      'G4', 'B4', 'D5', 'G5', 'G4', 'B4', 'D5', 'G5',
    ],
  },
  // Cozy snowy stroll melody (Stage 1)
  stage1: {
    tempo: 196,
    leadType: 'square',
    leadGain: 0.042,
    bassGain: 0.065,
    arpGain: 0.025,
    perc: true,
    lead: [
      'C5', 'E5', 'G5', 'R', 'A5', 'G5', 'E5', 'C5',
      'D5', 'F5', 'A5', 'R', 'G5', 'R', 'E5', 'R',
      'C5', 'E5', 'G5', 'R', 'C6', 'B5', 'A5', 'G5',
      'F5', 'A5', 'G5', 'E5', 'D5', 'R', 'C5', 'R',
    ],
    bass: [
      'C3', 'R', 'G3', 'R', 'C3', 'R', 'G3', 'R',
      'F3', 'R', 'C3', 'R', 'G3', 'R', 'D3', 'R',
      'A3', 'R', 'E3', 'R', 'F3', 'R', 'C3', 'R',
      'D3', 'R', 'G3', 'R', 'C3', 'R', 'G3', 'R',
    ],
    arp: [
      'E4', 'G4', 'C5', 'G4', 'E4', 'G4', 'C5', 'G4',
      'F4', 'A4', 'C5', 'A4', 'G4', 'B4', 'D5', 'B4',
      'E4', 'A4', 'C5', 'A4', 'F4', 'A4', 'C5', 'A4',
      'F4', 'A4', 'D5', 'B4', 'E4', 'G4', 'C5', 'G4',
    ],
  },
  // Cheerful Lantern Market bounce (Stage 2)
  stage2: {
    tempo: 224,
    leadType: 'square',
    leadGain: 0.04,
    bassGain: 0.062,
    arpGain: 0.026,
    perc: true,
    lead: [
      'G5', 'R', 'B5', 'D6', 'R', 'B5', 'G5', 'E5',
      'A5', 'R', 'C6', 'B5', 'A5', 'G5', 'Fs5', 'R',
      'G5', 'B5', 'D6', 'R', 'E6', 'D6', 'B5', 'G5',
      'A5', 'G5', 'E5', 'D5', 'G5', 'R', 'R', 'R',
    ],
    bass: [
      'G3', 'R', 'D3', 'R', 'G3', 'R', 'B3', 'R',
      'C3', 'R', 'G3', 'R', 'D3', 'R', 'A3', 'R',
      'E3', 'R', 'B3', 'R', 'C3', 'R', 'G3', 'R',
      'D3', 'R', 'A3', 'R', 'G3', 'R', 'D3', 'R',
    ],
    arp: [
      'G4', 'B4', 'D5', 'B4', 'G4', 'B4', 'D5', 'G5',
      'E4', 'G4', 'C5', 'G4', 'Fs4', 'A4', 'D5', 'A4',
      'G4', 'B4', 'E5', 'B4', 'G4', 'C5', 'E5', 'C5',
      'D4', 'A4', 'D5', 'A4', 'G4', 'B4', 'D5', 'G5',
    ],
  },
  // Starlight Rooftop emotional anticipation (Stage 3)
  stage3: {
    tempo: 184,
    leadType: 'triangle',
    leadGain: 0.09,
    bassGain: 0.065,
    arpGain: 0.032,
    perc: true,
    lead: [
      'A5', 'R', 'E5', 'G5', 'A5', 'R', 'C6', 'R',
      'B5', 'R', 'G5', 'A5', 'G5', 'R', 'E5', 'R',
      'F5', 'R', 'A5', 'C6', 'D6', 'R', 'C6', 'R',
      'B5', 'R', 'A5', 'G5', 'A5', 'R', 'R', 'R',
    ],
    bass: [
      'A3', 'R', 'E3', 'R', 'A3', 'R', 'E3', 'R',
      'G3', 'R', 'D3', 'R', 'G3', 'R', 'D3', 'R',
      'F3', 'R', 'C3', 'R', 'F3', 'R', 'C3', 'R',
      'E3', 'R', 'G3', 'R', 'A3', 'R', 'E3', 'R',
    ],
    arp: [
      'A4', 'C5', 'E5', 'A5', 'E5', 'C5', 'A4', 'C5',
      'G4', 'B4', 'D5', 'G5', 'D5', 'B4', 'G4', 'B4',
      'F4', 'A4', 'C5', 'F5', 'C5', 'A4', 'F4', 'A4',
      'E4', 'G4', 'B4', 'E5', 'E4', 'A4', 'C5', 'E5',
    ],
  },
  // Joyous Happy New Year 2027 Finale fanfare!
  finale: {
    tempo: 208,
    leadType: 'square',
    leadGain: 0.044,
    bassGain: 0.068,
    arpGain: 0.03,
    perc: true,
    lead: [
      'C5', 'R', 'F5', 'F5', 'F5', 'A5', 'G5', 'F5',
      'G5', 'A5', 'G5', 'R', 'F5', 'R', 'D5', 'R',
      'C5', 'R', 'F5', 'F5', 'F5', 'A5', 'C6', 'R',
      'D6', 'C6', 'A5', 'G5', 'F5', 'R', 'R', 'R',
    ],
    bass: [
      'F3', 'R', 'C3', 'R', 'F3', 'R', 'C3', 'R',
      'C3', 'R', 'G3', 'R', 'D3', 'R', 'A3', 'R',
      'F3', 'R', 'C3', 'R', 'A3', 'R', 'E3', 'R',
      'Bb3', 'R', 'C3', 'R', 'F3', 'R', 'C3', 'R',
    ],
    arp: [
      'F4', 'A4', 'C5', 'F5', 'F4', 'A4', 'C5', 'F5',
      'E4', 'G4', 'C5', 'G4', 'D4', 'F4', 'A4', 'F4',
      'F4', 'A4', 'C5', 'F5', 'A4', 'C5', 'E5', 'A5',
      'G4', 'Bb4', 'D5', 'G4', 'F4', 'A4', 'C5', 'F5',
    ],
  },
};

export class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private currentTrack: MusicTrack | null = null;
  private timerId: number | null = null;
  private step = 0;
  private noiseBuffer: AudioBuffer | null = null;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (this.currentTrack && this.timerId === null) {
      this.startLoop(this.currentTrack);
    }
  }

  private createNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    const sampleRate = this.ctx.sampleRate;
    const len = sampleRate * 0.5;
    const buf = this.ctx.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.72, this.ctx.currentTime, 0.03);
    }
  }

  public toggleMute(): boolean {
    this.unlock();
    this.setMuted(!this.muted);
    return this.muted;
  }

  public playMusic(track: MusicTrack): void {
    if (this.currentTrack === track && this.timerId !== null) return;
    this.currentTrack = track;
    this.stopLoop();
    if (!this.ctx || this.ctx.state !== 'running') {
      return;
    }
    this.startLoop(track);
  }

  private stopLoop(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private startLoop(track: MusicTrack): void {
    this.stopLoop();
    const pattern = TRACKS[track];
    const stepMs = (60 / pattern.tempo) * 1000;
    this.step = 0;

    const tick = () => {
      if (!this.ctx || !this.masterGain || this.ctx.state !== 'running' || this.muted) return;
      const now = this.ctx.currentTime;
      const i = this.step % pattern.lead.length;
      const dur = stepMs / 1000;

      const leadNote = pattern.lead[i];
      if (leadNote && N[leadNote] > 0) {
        this.playTone(N[leadNote], pattern.leadType, pattern.leadGain, dur * 0.88, now, 0.01);
      }

      const bassNote = pattern.bass[i];
      if (bassNote && N[bassNote] > 0) {
        this.playTone(N[bassNote], 'triangle', pattern.bassGain, dur * 0.92, now, 0.012);
      }

      const arpNote = pattern.arp[i];
      if (arpNote && N[arpNote] > 0) {
        this.playTone(N[arpNote], 'square', pattern.arpGain * 0.65, dur * 0.5, now, 0.006);
      }

      if (pattern.perc && i % 4 === 2) {
        this.playSleighTick(now, 0.022);
      }
      if (pattern.perc && i % 8 === 0) {
        this.playSoftKick(now);
      }

      this.step++;
    };

    tick();
    this.timerId = window.setInterval(tick, stepMs);
  }

  private playTone(
    freq: number,
    type: OscillatorType,
    volume: number,
    duration: number,
    startTime: number,
    attack = 0.008,
    endFreq?: number
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(0.03, duration));

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private playSoftKick(startTime: number): void {
    this.playTone(125, 'sine', 0.055, 0.09, startTime, 0.004, 42);
  }

  private playSleighTick(startTime: number, vol = 0.025): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 5200;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.045);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(startTime);
    src.stop(startTime + 0.05);
  }

  // --- Sound Effects ---
  public sfxJump(): void {
    if (!this.ctx || this.muted) return;
    this.unlock();
    const now = this.ctx.currentTime;
    this.playTone(290, 'square', 0.055, 0.11, now, 0.004, 590);
  }

  public sfxBounce(): void {
    if (!this.ctx || this.muted) return;
    this.unlock();
    const now = this.ctx.currentTime;
    this.playTone(240, 'triangle', 0.1, 0.16, now, 0.005, 680);
  }

  public sfxSparkle(): void {
    if (!this.ctx || this.muted) return;
    this.unlock();
    const now = this.ctx.currentTime;
    this.playTone(740, 'square', 0.035, 0.08, now, 0.003, 1280);
    this.playTone(987, 'triangle', 0.06, 0.12, now + 0.04, 0.005, 1480);
  }

  public sfxHeart(): void {
    if (!this.ctx || this.muted) return;
    this.unlock();
    const now = this.ctx.currentTime;
    this.playTone(659.25, 'square', 0.048, 0.08, now, 0.004);
    this.playTone(987.77, 'square', 0.048, 0.14, now + 0.06, 0.004);
  }

  public sfxLantern(freq = 523.25): void {
    if (!this.ctx || this.muted) return;
    this.unlock();
    const now = this.ctx.currentTime;
    this.playTone(freq, 'triangle', 0.11, 0.25, now, 0.008);
    this.playTone(freq * 1.25, 'square', 0.035, 0.22, now + 0.05, 0.008);
    this.playTone(freq * 1.5, 'triangle', 0.09, 0.35, now + 0.1, 0.008);
  }

  public sfxNoteFound(): void {
    if (!this.ctx || this.muted) return;
    this.unlock();
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((f, idx) => {
      this.playTone(f, 'triangle', 0.095, 0.28, now + idx * 0.075, 0.008);
      this.playTone(f, 'square', 0.025, 0.2, now + idx * 0.075, 0.006);
    });
  }

  public sfxQuestComplete(): void {
    if (!this.ctx || this.muted) return;
    this.unlock();
    const now = this.ctx.currentTime;
    const notes = [392, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.playTone(f, 'square', 0.045, 0.16, now + idx * 0.08, 0.005);
    });
  }

  public sfxBoing(): void {
    if (!this.ctx || this.muted) return;
    this.unlock();
    const now = this.ctx.currentTime;
    this.playTone(220, 'square', 0.045, 0.16, now, 0.005, 120);
  }

  public sfxFirework(): void {
    if (!this.ctx || this.muted || !this.noiseBuffer || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600 + Math.random() * 900, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.32);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.085, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.36);

    // Subtle sparkle ping
    this.playTone(900 + Math.random() * 600, 'triangle', 0.035, 0.12, now + 0.04, 0.005, 1800);
  }

  public sfxTalk(pitch = 520): void {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const wobble = (Math.random() - 0.5) * 70;
    this.playTone(pitch + wobble, 'triangle', 0.032, 0.045, now, 0.004);
  }

  public sfxTick(high = false): void {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    this.playTone(high ? 988 : 587, 'square', 0.04, 0.08, now, 0.004);
  }

  public sfxRhythmHit(): void {
    if (!this.ctx || this.muted) return;
    this.unlock();
    const now = this.ctx.currentTime;
    this.playTone(659.25, 'triangle', 0.1, 0.18, now, 0.006);
    this.playTone(1046.5, 'square', 0.04, 0.16, now + 0.04, 0.005);
  }

  public sfxLanternFloat(): void {
    if (!this.ctx || this.muted) return;
    this.unlock();
    const now = this.ctx.currentTime;
    this.playTone(392, 'triangle', 0.08, 0.35, now, 0.04, 659);
    this.playTone(523.25, 'triangle', 0.06, 0.4, now + 0.08, 0.04, 783.99);
  }

  public sfxReunion(): void {
    if (!this.ctx || this.muted) return;
    this.unlock();
    const now = this.ctx.currentTime;
    const chord = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, i) => {
      this.playTone(f, 'triangle', 0.075, 0.9, now + i * 0.06, 0.02);
    });
  }

  public dispose(): void {
    this.stopLoop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
