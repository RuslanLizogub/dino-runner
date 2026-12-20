// Warm modern arcade Web Audio API synth (zero external audio files)
window.DinoAudio = (() => {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playNote(freqStart, freqEnd, duration, type = 'triangle', volume = 0.12, delay = 0) {
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(audio.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playJump() {
    playNote(310, 640, 0.11, 'triangle', 0.14, 0);
    playNote(465, 880, 0.08, 'sine', 0.06, 0.015);
  }

  function playLand() {
    playNote(130, 75, 0.055, 'sine', 0.07, 0);
  }

  function playMilestone() {
    // Cheerful ascending triad chime (C5 -> E5 -> G5 -> C6)
    playNote(523.25, 523.25, 0.09, 'triangle', 0.11, 0);
    playNote(659.25, 659.25, 0.09, 'triangle', 0.11, 0.075);
    playNote(783.99, 783.99, 0.11, 'triangle', 0.12, 0.15);
    playNote(1046.5, 1046.5, 0.22, 'sine', 0.12, 0.22);
  }

  function playLevelUp() {
    // Bold heroic fanfare on crossing every 1000 points!
    playNote(523.25, 523.25, 0.09, 'triangle', 0.13, 0);      // C5
    playNote(659.25, 659.25, 0.09, 'triangle', 0.13, 0.08);   // E5
    playNote(783.99, 783.99, 0.09, 'triangle', 0.14, 0.16);   // G5
    playNote(1046.5, 1046.5, 0.16, 'triangle', 0.14, 0.24);   // C6
    playNote(1318.5, 1318.5, 0.28, 'sine', 0.12, 0.34);       // E6
  }

  function playGameOver() {
    playNote(290, 210, 0.13, 'sawtooth', 0.08, 0);
    playNote(210, 125, 0.28, 'triangle', 0.12, 0.12);
  }

  function isMuted() {
    return muted;
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  return {
    playJump,
    playLand,
    playMilestone,
    playLevelUp,
    playGameOver,
    isMuted,
    toggleMute,
  };
})();
