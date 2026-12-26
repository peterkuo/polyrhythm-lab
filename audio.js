'use strict';

// Ultra-low-latency Web Audio lookahead scheduler for Polyrhythm Lab.
// Strictly NO silent/inaudible audio anti-sleep loops (R020).
const PolyrhythmAudio = (() => {
  let ctx = null;
  let noiseBuffer = null;

  function ensureContext() {
    if (!ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      ctx = new AudioCtor({ latencyHint: 'interactive' });
      // Pre-build a tiny 0.08s noise burst buffer for crisp drum snare/rim textures.
      const len = Math.floor(ctx.sampleRate * 0.08);
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
      }
    }
    return ctx;
  }

  function unlock() {
    const c = ensureContext();
    if (!c) return null;
    if (c.state === 'suspended') {
      c.resume().catch(() => {});
    }
    return c;
  }

  function suspend() {
    if (ctx && ctx.state === 'running') {
      ctx.suspend().catch(() => {});
    }
  }

  function close() {
    if (ctx) {
      const old = ctx;
      ctx = null;
      noiseBuffer = null;
      old.close().catch(() => {});
    }
  }

  function currentTime() {
    return ctx ? ctx.currentTime : 0;
  }

  // Synthesize crisp acoustic-inspired percussion at exact AudioContext timestamp.
  function trigger(track, voice, level, volume, time, isCoincident) {
    if (level <= 0 || volume <= 0) return;
    const c = ctx;
    if (!c) return;

    const accentGain = level === 3 ? 1.0 : level === 2 ? 0.62 : 0.28;
    const peak = Math.min(0.95, accentGain * Math.max(0, Math.min(1, volume)));
    if (peak < 0.005) return;

    const isA = track === 'A';
    const pitchBoost = level === 3 ? 1.12 : level === 1 ? 0.94 : 1.0;
    const t = Math.max(time, c.currentTime);

    const out = c.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.connect(c.destination);

    if (voice === 'woodblock') {
      const osc = c.createOscillator();
      const bp = c.createBiquadFilter();
      const base = (isA ? 540 : 880) * pitchBoost;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(base * 1.18, t);
      osc.frequency.exponentialRampToValueAtTime(base, t + 0.025);
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(base * 1.25, t);
      bp.Q.setValueAtTime(5.2, t);
      out.gain.linearRampToValueAtTime(peak * 0.9, t + 0.002);
      out.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      osc.connect(bp);
      bp.connect(out);
      osc.start(t);
      osc.stop(t + 0.085);
    } else if (voice === 'clave') {
      const osc1 = c.createOscillator();
      const osc2 = c.createOscillator();
      const base = (isA ? 1480 : 2120) * pitchBoost;
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(base, t);
      osc2.frequency.setValueAtTime(base * 1.62, t);
      const subGain = c.createGain();
      subGain.gain.setValueAtTime(0.28, t);
      out.gain.linearRampToValueAtTime(peak * 0.68, t + 0.0015);
      out.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
      osc1.connect(out);
      osc2.connect(subGain);
      subGain.connect(out);
      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + 0.065);
      osc2.stop(t + 0.065);
    } else if (voice === 'drum') {
      const osc = c.createOscillator();
      const startF = (isA ? 175 : 290) * pitchBoost;
      const endF = (isA ? 52 : 120);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startF, t);
      osc.frequency.exponentialRampToValueAtTime(endF, t + 0.085);
      out.gain.linearRampToValueAtTime(peak * 0.95, t + 0.003);
      out.gain.exponentialRampToValueAtTime(0.0001, t + (isA ? 0.17 : 0.11));
      osc.connect(out);
      osc.start(t);
      osc.stop(t + 0.19);
      if (noiseBuffer) {
        const noiseNode = c.createBufferSource();
        noiseNode.buffer = noiseBuffer;
        const hp = c.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(isA ? 900 : 1800, t);
        const ng = c.createGain();
        ng.gain.setValueAtTime(peak * (isA ? 0.12 : 0.24), t);
        ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
        noiseNode.connect(hp);
        hp.connect(ng);
        ng.connect(c.destination);
        noiseNode.start(t);
        noiseNode.stop(t + 0.05);
      }
    } else if (voice === 'chime') {
      const osc = c.createOscillator();
      const harmonic = c.createOscillator();
      const base = (isA ? 392 : 587.33) * pitchBoost;
      osc.type = 'sine';
      harmonic.type = 'sine';
      osc.frequency.setValueAtTime(base, t);
      harmonic.frequency.setValueAtTime(base * 2, t);
      const hg = c.createGain();
      hg.gain.setValueAtTime(0.18, t);
      out.gain.linearRampToValueAtTime(peak * 0.55, t + 0.006);
      out.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
      osc.connect(out);
      harmonic.connect(hg);
      hg.connect(out);
      osc.start(t);
      harmonic.start(t);
      osc.stop(t + 0.28);
      harmonic.stop(t + 0.28);
    } else {
      // Precision digital click
      const osc = c.createOscillator();
      const freq = (isA ? 1020 : 1560) * (isCoincident && isA ? 1.15 : pitchBoost);
      osc.type = 'square';
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(3200, t);
      osc.frequency.setValueAtTime(freq, t);
      out.gain.linearRampToValueAtTime(peak * 0.36, t + 0.001);
      out.gain.exponentialRampToValueAtTime(0.0001, t + 0.026);
      osc.connect(lp);
      lp.connect(out);
      osc.start(t);
      osc.stop(t + 0.032);
    }
  }

  function preview(voiceA, volA, voiceB, volB) {
    const c = unlock();
    if (!c) return;
    const now = c.currentTime + 0.02;
    trigger('A', voiceA, 3, volA, now, true);
    trigger('B', voiceB, 2, volB, now + 0.26, false);
    trigger('A', voiceA, 2, volA, now + 0.52, false);
  }

  return { ensureContext, unlock, suspend, close, currentTime, trigger, preview };
})();
