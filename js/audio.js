/* =========================================================================
   道诡异仙 · 图鉴 —— 程序化音效（WebAudio，无外部音频文件）
   心跳 / 铜铃 / 低频嗡鸣 / 耳语噪声
   ========================================================================= */
(function () {
  'use strict';

  var ctx = null;
  var master = null;
  var noiseBuf = null;
  var enabled = false;
  var drone = null;
  var heartTimer = null;
  var ambientTimer = null;
  var bpm = 62;
  var lastHeart = 0;

  function now() { return ctx ? ctx.currentTime : 0; }

  function makeNoise() {
    var len = ctx.sampleRate * 2;
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function unlock() {
    if (ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.knee.value = 24;
      comp.ratio.value = 4;
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(comp);
      comp.connect(ctx.destination);
      noiseBuf = makeNoise();
      document.addEventListener('visibilitychange', function () {
        if (!ctx) return;
        if (document.hidden) ctx.suspend();
        else if (enabled) ctx.resume();
      });
      return true;
    } catch (e) {
      ctx = null;
      return false;
    }
  }

  function setEnabled(on) {
    enabled = !!on;
    if (!ctx) return;
    if (enabled) {
      if (ctx.state === 'suspended') ctx.resume();
      master.gain.cancelScheduledValues(now());
      master.gain.setTargetAtTime(0.75, now(), 0.4);
    } else {
      master.gain.setTargetAtTime(0.0, now(), 0.25);
      stopDrone();
      stopHeart();
      stopAmbient();
    }
  }

  /* ---------- 低频嗡鸣 ---------- */
  function startDrone() {
    if (!ctx || !enabled || drone) return;
    var t = now();
    var g = ctx.createGain();
    g.gain.value = 0;
    g.gain.setTargetAtTime(0.09, t, 2.2);
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 170;
    lp.Q.value = 3.2;
    var o1 = ctx.createOscillator();
    o1.type = 'sawtooth';
    o1.frequency.value = 54.5;
    var o2 = ctx.createOscillator();
    o2.type = 'sawtooth';
    o2.frequency.value = 55.7;
    var o3 = ctx.createOscillator();
    o3.type = 'sine';
    o3.frequency.value = 110.4;
    var g3 = ctx.createGain();
    g3.gain.value = 0.25;
    o1.connect(lp); o2.connect(lp); o3.connect(g3); g3.connect(lp);
    lp.connect(g);
    g.connect(master);

    var lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.07;
    var lfoGain = ctx.createGain();
    lfoGain.gain.value = 60;
    lfo.connect(lfoGain);
    lfoGain.connect(lp.frequency);

    o1.start(t); o2.start(t); o3.start(t); lfo.start(t);
    drone = { g: g, nodes: [o1, o2, o3, lfo] };
  }

  function stopDrone() {
    if (!drone) return;
    var d = drone;
    drone = null;
    try {
      d.g.gain.setTargetAtTime(0.0001, now(), 0.6);
      setTimeout(function () {
        d.nodes.forEach(function (n) { try { n.stop(); } catch (e) {} });
      }, 1800);
    } catch (e) {}
  }

  /* ---------- 心跳 ---------- */
  function thump(t, level, freq) {
    if (!ctx || !enabled) return;
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq || 66, t);
    o.frequency.exponentialRampToValueAtTime(34, t + 0.22);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + 0.34);

    /* 一点噪声质感 */
    if (noiseBuf) {
      var src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      var f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 220;
      var ng = ctx.createGain();
      ng.gain.setValueAtTime(level * 0.32, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      src.connect(f); f.connect(ng); ng.connect(master);
      src.start(t); src.stop(t + 0.2);
    }
  }

  function startHeart(startBpm) {
    if (!ctx) return;
    bpm = startBpm || 62;
    stopHeart();
    lastHeart = now();
    heartTimer = setInterval(function () {
      if (!ctx || !enabled) return;
      var t = now();
      var period = 60 / bpm;
      if (t - lastHeart < period * 0.5) return;
      lastHeart = t;
      thump(t, 0.5, 68);
      thump(t + 0.19 * (62 / bpm), 0.34, 58);
    }, 120);
  }

  function stopHeart() {
    if (heartTimer) { clearInterval(heartTimer); heartTimer = null; }
  }

  function setBpm(v) { bpm = Math.max(40, Math.min(190, v)); }

  /* ---------- 铜铃 ---------- */
  function bell(base, level, when) {
    if (!ctx || !enabled) return;
    var t = (when || now()) + 0.01;
    base = base || 196;
    level = level == null ? 0.07 : level;
    var ratios = [1, 2.76, 5.4, 8.93];
    var amps = [1, 0.5, 0.26, 0.12];
    var dur = [4.2, 2.6, 1.6, 0.9];
    for (var i = 0; i < ratios.length; i++) {
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = base * ratios[i] * (1 + (Math.random() - 0.5) * 0.004);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(level * amps[i], t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur[i]);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + dur[i] + 0.1);
    }
  }

  /* ---------- 噪声 ---------- */
  function noiseSwell(dur, level, f0, f1, pan) {
    if (!ctx || !enabled || !noiseBuf) return;
    var t = now();
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    var f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 0.8;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.linearRampToValueAtTime(f1, t + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + dur * 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (p) p.pan.value = pan || 0;
    src.connect(f); f.connect(g);
    if (p) { g.connect(p); p.connect(master); } else g.connect(master);
    src.start(t); src.stop(t + dur + 0.1);
  }

  function whisper() {
    noiseSwell(1.6 + Math.random() * 1.4, 0.035, 700 + Math.random() * 500, 1900 + Math.random() * 900, Math.random() * 1.6 - 0.8);
  }

  function boom(level) {
    if (!ctx || !enabled) return;
    var t = now();
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(28, t + 0.9);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level || 0.5, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + 1.3);
  }

  function madBurst() {
    noiseSwell(1.5, 0.16, 300, 4200, 0);
    boom(0.42);
    bell(146.8, 0.1);
  }

  function tick() {
    if (!ctx || !enabled) return;
    var t = now();
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.value = 1200;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.018, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + 0.08);
  }

  /* ---------- 主站环境声 ---------- */
  function scheduleAmbient() {
    if (ambientTimer) clearTimeout(ambientTimer);
    var wait = 7000 + Math.random() * 14000;
    ambientTimer = setTimeout(function () {
      if (!ctx || !enabled) return;
      if (Math.random() > 0.55) bell(150 + Math.random() * 120, 0.035);
      else whisper();
      if (Math.random() > 0.8) noiseSwell(0.8, 0.03, 200, 900, Math.random() - 0.5);
      scheduleAmbient();
    }, wait);
  }

  function startAmbient() {
    if (!enabled) return;
    startDrone();
    if (!heartTimer) startHeart(58);
    scheduleAmbient();
  }

  function stopAmbient() {
    if (ambientTimer) { clearTimeout(ambientTimer); ambientTimer = null; }
  }

  function suspend() {
    stopHeart(); stopDrone(); stopAmbient();
  }

  window.Sfx = {
    unlock: unlock,
    setEnabled: setEnabled,
    isEnabled: function () { return enabled; },
    startDrone: startDrone,
    stopDrone: stopDrone,
    startHeart: startHeart,
    stopHeart: stopHeart,
    setBpm: setBpm,
    bell: bell,
    whisper: whisper,
    boom: boom,
    madBurst: madBurst,
    tick: tick,
    startAmbient: startAmbient,
    stopAmbient: stopAmbient,
    suspend: suspend,
    ready: function () { return !!ctx; }
  };
})();
