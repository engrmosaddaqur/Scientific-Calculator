import { HapticStrength } from '../types/calculator';

let audioCtx: AudioContext | null = null;

interface CapacitorHapticsPlugin {
  impact?: (options: { style: 'LIGHT' | 'MEDIUM' | 'HEAVY' }) => Promise<void>;
  vibrate?: (options: { duration?: number }) => Promise<void>;
}

const STRENGTH_MS: Record<HapticStrength, number> = {
  light: 12,
  medium: 22,
  strong: 38,
};

const STRENGTH_CAP: Record<HapticStrength, 'LIGHT' | 'MEDIUM' | 'HEAVY'> = {
  light: 'LIGHT',
  medium: 'MEDIUM',
  strong: 'HEAVY',
};

export function triggerVibration(strength: HapticStrength = 'medium') {
  const duration = STRENGTH_MS[strength] ?? 22;

  try {
    const cap = (window as unknown as {
      Capacitor?: { isNativePlatform?: () => boolean; Plugins?: { Haptics?: CapacitorHapticsPlugin } };
    }).Capacitor;
    const haptics = cap?.Plugins?.Haptics;
    if (haptics && cap?.isNativePlatform?.()) {
      if (strength === 'strong' && typeof haptics.vibrate === 'function') {
        void haptics.vibrate({ duration }).catch(() => {
          navigator.vibrate?.(duration);
        });
        return;
      }
      if (typeof haptics.impact === 'function') {
        void haptics.impact({ style: STRENGTH_CAP[strength] ?? 'MEDIUM' }).catch(() => {
          navigator.vibrate?.(duration);
        });
        return;
      }
    }
  } catch {
    // Fallback to web Vibration API below
  }

  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(duration);
    } catch {
      // Ignore unsupported environments
    }
  }
}

export function triggerKeyFeedback(
  soundEnabled: boolean,
  hapticsEnabled: boolean,
  hapticStrength: HapticStrength = 'medium'
) {
  if (hapticsEnabled) {
    triggerVibration(hapticStrength);
  }
  if (soundEnabled && typeof window !== 'undefined') {
    try {
      const AudioContextClass =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === 'suspended') {
        void audioCtx.resume();
      }
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(680, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(220, audioCtx.currentTime + 0.025);
      gain.gain.setValueAtTime(0.035, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.025);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.03);
    } catch {
      // Ignore audio errors
    }
  }
}
