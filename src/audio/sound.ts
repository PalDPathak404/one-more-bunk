// Procedural WebAudio sound effects for ONE MORE BUNK.
// No copyrighted audio assets; safe against autoplay blocks and mute toggle.

let audioCtx: AudioContext | null = null;
let muted = false;

export function setSoundMuted(next: boolean): void {
  muted = next;
}

export function isSoundMuted(): boolean {
  return muted;
}

function getCtx(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null;
  const AudioCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtor) return null;
  if (!audioCtx) {
    try {
      audioCtx = new AudioCtor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number,
  delay = 0,
  endFreq?: number
): void {
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, endFreq),
      now + duration
    );
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/** Classic brass campus bell chime */
export function playBellChime(): void {
  playTone(880, 0.55, 'triangle', 0.14, 0);
  playTone(1320, 0.48, 'sine', 0.08, 0.01);
  playTone(660, 0.65, 'triangle', 0.12, 0.22);
  playTone(990, 0.52, 'sine', 0.07, 0.23);
}

/** Soft phone message buzz + pop */
export function playPhoneBuzz(): void {
  playTone(165, 0.09, 'sawtooth', 0.045, 0, 140);
  playTone(165, 0.09, 'sawtooth', 0.045, 0.12, 140);
  playTone(540, 0.08, 'sine', 0.06, 0.23, 720);
}

/** Soft click / tap feedback */
export function playClick(): void {
  playTone(520, 0.06, 'sine', 0.06, 0, 400);
}

/** Soft footstep tap while student walks */
export function playStep(): void {
  playTone(170, 0.045, 'triangle', 0.03, 0, 95);
}

/** Positive feedback: present / +1 project / clean escape */
export function playPositive(): void {
  playTone(523.25, 0.14, 'triangle', 0.1, 0);
  playTone(659.25, 0.16, 'triangle', 0.1, 0.08);
  playTone(783.99, 0.28, 'sine', 0.09, 0.16);
}

/** Bad news: absent / caught roll call / timeout */
export function playNegative(): void {
  playTone(260, 0.18, 'sawtooth', 0.075, 0, 170);
  playTone(185, 0.28, 'sawtooth', 0.075, 0.14, 120);
}

/** Rubber stamp slam on result screen */
export function playStamp(): void {
  playTone(110, 0.16, 'triangle', 0.2, 0, 52);
  playTone(220, 0.08, 'square', 0.05, 0.01, 90);
}

/** Gentle night transition chord */
export function playNightChord(): void {
  playTone(293.66, 0.55, 'sine', 0.06, 0);
  playTone(349.23, 0.55, 'sine', 0.05, 0.05);
  playTone(440.0, 0.65, 'sine', 0.045, 0.1);
}

/** Light fanfare for winning ending */
export function playVictory(): void {
  playTone(523.25, 0.16, 'triangle', 0.1, 0);
  playTone(659.25, 0.16, 'triangle', 0.1, 0.1);
  playTone(783.99, 0.18, 'triangle', 0.1, 0.2);
  playTone(1046.5, 0.45, 'sine', 0.11, 0.3);
}
