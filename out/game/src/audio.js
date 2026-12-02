// Optional procedural WebAudio synthesizer; stays silent until user interaction or if muted.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx.state === 'running' ? ctx : null;
  }

  function unlock() {
    ensureContext();
  }

  function tone(freqStart, freqEnd, duration, type = 'triangle', gainPeak = 0.08) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  function isMuted() {
    return muted;
  }

  return {
    unlock,
    toggleMute,
    isMuted,
    playShot: (prism) => tone(prism ? 760 : 620, prism ? 420 : 280, 0.07, 'triangle', 0.045),
    playDash: () => tone(260, 680, 0.14, 'sine', 0.07),
    playHit: () => tone(210, 120, 0.05, 'square', 0.025),
    playKill: (boss) => tone(boss ? 190 : 380, boss ? 55 : 130, boss ? 0.42 : 0.13, 'sawtooth', boss ? 0.11 : 0.055),
    playEmber: () => tone(680, 1080, 0.08, 'sine', 0.045),
    playPickup: (kind) => {
      if (kind === 'flare') tone(440, 1180, 0.32, 'triangle', 0.09);
      else if (kind === 'prism') tone(520, 960, 0.2, 'sine', 0.075);
      else tone(390, 740, 0.22, 'triangle', 0.075);
    },
    playHurt: () => tone(170, 58, 0.24, 'sawtooth', 0.1),
    playBossPhase: () => tone(140, 420, 0.45, 'sawtooth', 0.09),
    playWaveStart: (boss) => tone(boss ? 150 : 320, boss ? 95 : 540, boss ? 0.4 : 0.22, 'triangle', 0.07),
    playGameOver: () => tone(240, 62, 0.55, 'sawtooth', 0.09),
  };
}
