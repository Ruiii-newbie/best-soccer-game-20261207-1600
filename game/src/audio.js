// Senja Strikers — sound: tiny synthesised effects, no audio files.
// One clear job: whistle, kick thump and crowd swell from WebAudio alone.
(function (global) {
  'use strict';

  var audioCtx = null;
  var unlocked = false;

  function ensureCtx() {
    if (audioCtx) return audioCtx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
      return audioCtx;
    } catch (e) {
      return null;
    }
  }

  // Call from a user gesture (kickoff key, click) so the browser allows sound.
  function unlock() {
    var ctx = ensureCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    unlocked = true;
  }

  function tone(freq, dur, type, gain) {
    if (!unlocked) return;
    var ctx = ensureCtx();
    if (!ctx) return;
    try {
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(gain || 0.08, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch (e) {
      /* sound is decoration; never break the game */
    }
  }

  function noiseBurst(dur, gain) {
    if (!unlocked) return;
    var ctx = ensureCtx();
    if (!ctx) return;
    try {
      var len = Math.floor(ctx.sampleRate * dur);
      var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      var src = ctx.createBufferSource();
      var g = ctx.createGain();
      src.buffer = buffer;
      g.gain.value = gain || 0.12;
      src.connect(g);
      g.connect(ctx.destination);
      src.start();
    } catch (e) {
      /* sound is decoration; never break the game */
    }
  }

  var sfx = {
    unlock: unlock,
    kick: function () {
      tone(140, 0.09, 'triangle', 0.14);
      noiseBurst(0.05, 0.06);
    },
    whistle: function (blasts) {
      var n = blasts || 1;
      for (var i = 0; i < n; i++) {
        setTimeout(function () {
          tone(2350, 0.22, 'square', 0.05);
        }, i * 260);
      }
    },
    goalCheer: function () {
      noiseBurst(0.9, 0.16);
      tone(523, 0.3, 'sine', 0.06);
      setTimeout(function () {
        tone(659, 0.3, 'sine', 0.06);
      }, 120);
      setTimeout(function () {
        tone(784, 0.45, 'sine', 0.06);
      }, 240);
    },
  };

  global.SENJA_AUDIO = sfx;
})(typeof window !== 'undefined' ? window : globalThis);
