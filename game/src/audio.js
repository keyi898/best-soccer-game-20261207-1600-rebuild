// audio.js — all sound is made, not loaded: WebAudio tones for the whistle
// and kicks, and filtered noise for the crowd, so the game needs no files.

(function () {
  'use strict';

  var SOCCER = window.SOCCER || (window.SOCCER = {});

  function makeAudio() {
    return { ctx: null, muted: false, crowdGain: null, crowdSrc: null };
  }

  function ensure(audio) {
    if (audio.ctx) {
      if (audio.ctx.state === 'suspended') audio.ctx.resume();
      return true;
    }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      audio.ctx = new AC();
      return true;
    } catch (e) { return false; }
  }

  function tone(audio, freq, dur, type, vol, slideTo) {
    if (!ensure(audio) || audio.muted) return;
    var ctx = audio.ctx;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  // Short low thump for a kick, higher for a pass.
  function kick(audio, hard) {
    tone(audio, hard ? 130 : 190, 0.12, 'triangle', hard ? 0.5 : 0.3, 60);
  }

  // The referee's whistle: two sharp blasts for a goal, one long for full time.
  function whistle(audio, blasts) {
    if (!ensure(audio) || audio.muted) return;
    for (var i = 0; i < blasts; i++) {
      (function (n) {
        setTimeout(function () { tone(audio, 2350, 0.28, 'square', 0.08); }, n * 380);
      })(i);
    }
  }

  // Crowd: a loop of filtered noise whose volume swells on a goal.
  function startCrowdBed(audio) {
    if (!ensure(audio) || audio.crowdSrc) return;
    var ctx = audio.ctx;
    var len = ctx.sampleRate * 2;
    var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    var filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 700;
    filter.Q.value = 0.6;
    var gain = ctx.createGain();
    gain.gain.value = 0.018;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    audio.crowdSrc = src;
    audio.crowdGain = gain;
  }

  function cheer(audio) {
    if (!ensure(audio) || audio.muted || !audio.crowdGain) return;
    var gain = audio.crowdGain.gain;
    var now = audio.ctx.currentTime;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(0.22, now + 0.15);
    gain.exponentialRampToValueAtTime(0.03, now + 2.8);
  }

  function setMuted(audio, muted) {
    audio.muted = muted;
    if (audio.crowdGain) audio.crowdGain.gain.value = muted ? 0 : 0.018;
  }

  SOCCER.makeAudio = makeAudio;
  SOCCER.audioKick = kick;
  SOCCER.audioWhistle = whistle;
  SOCCER.audioStartCrowd = startCrowdBed;
  SOCCER.audioCheer = cheer;
  SOCCER.audioSetMuted = setMuted;
})();
