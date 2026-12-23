/* =========================================================================
   道诡异仙 · 图鉴 —— 动态开机「请神 · 疯癫相」
   ========================================================================= */
(function () {
  'use strict';

  var boot, gate, portraitWrap, logEl, barEl, pctEl, warnEl, stripsEl, flashEl, skipBtn;
  var started = false;
  var timers = [];
  var runId = 0;
  var reduce = false;
  var soundOn = false;

  var LOGS = [
    ['戌时三刻', '大傩 · 监天司 残卷典藏 启动', ''],
    ['戌时三刻', '灵台自检 …… 完', ''],
    ['戌时三刻', '检索心素名录 …… 一〇八位', ''],
    ['戌时末', '校验铜钱面罩 …… 裂痕 三', ''],
    ['亥时初', '连接迷惘天道 …… 成', ''],
    ['亥时初', '司命注视度 …… 九七', ''],
    ['亥时初', '观测者情绪 …… 失序', 'warn'],
    ['亥时初', '警告：左右半身 生命体征不一致', 'bad'],
    ['亥时初', '警告：观测者已疯', 'bad'],
    ['亥时初', '请勿相信你所见', 'bad'],
    ['亥时初', '请勿相信你所见', 'bad'],
    ['亥时初', '载入：李火旺 · 半面相', 'last']
  ];
  var PCTS = [8, 16, 26, 37, 48, 59, 71, 79, 86, 92, 96, 100];

  function later(fn, ms) {
    var id = window.setTimeout(function () {
      var idx = timers.indexOf(id);
      if (idx > -1) timers.splice(idx, 1);
      fn();
    }, ms);
    timers.push(id);
    return id;
  }

  function clearTimers() {
    timers.forEach(function (t) { clearTimeout(t); });
    timers = [];
  }

  function setLogLine(i) {
    var item = LOGS[i];
    var row = document.createElement('div');
    row.className = 'log-line ' + (item[2] || '');
    row.innerHTML = '<span class="log-time">[' + item[0] + ']</span><span class="log-text">' + item[1] + '</span>';
    logEl.appendChild(row);
    /* 只保留最近 9 行 */
    while (logEl.children.length > 9) logEl.removeChild(logEl.firstChild);
    if (barEl) barEl.style.width = PCTS[i] + '%';
    if (pctEl) pctEl.textContent = (PCTS[i] < 10 ? '0' : '') + PCTS[i] + '%';
  }

  function addMadLog(text, cls) {
    var row = document.createElement('div');
    row.className = 'log-line ' + (cls || 'bad');
    row.innerHTML = '<span class="log-time">[!!]</span><span class="log-text">' + text + '</span>';
    logEl.appendChild(row);
    while (logEl.children.length > 9) logEl.removeChild(logEl.firstChild);
  }

  function makePortrait() {
    portraitWrap.innerHTML = window.PORTRAIT_SVG || '';
    var svg = portraitWrap.querySelector('svg');
    if (svg) {
      svg.classList.add('portrait', 'portrait--boot');
      svg.setAttribute('aria-hidden', 'true');
    }
  }

  function resetBoot() {
    clearTimers();
    boot.classList.remove('play', 'is-mad', 'exit');
    boot.hidden = false;
    started = false;
    gate.classList.remove('gone');
    gate.hidden = false;
    warnEl.classList.remove('on');
    stripsEl.classList.remove('on');
    flashEl.classList.remove('on');
    logEl.innerHTML = '';
    barEl.style.width = '0%';
    pctEl.textContent = '00%';
    skipBtn.hidden = true;
    makePortrait();
  }

  function start(withSound) {
    if (started) return;
    started = true;
    soundOn = !!withSound;
    window.__SFX_ON = soundOn;

    if (window.Sfx) {
      window.Sfx.unlock();
      window.Sfx.setEnabled(soundOn);
      if (soundOn) {
        window.Sfx.startHeart(64);
        window.Sfx.startDrone();
        window.Sfx.bell(174.6, 0.07);
      }
    }

    gate.classList.add('gone');
    later(function () { gate.hidden = true; }, 320);
    skipBtn.hidden = false;

    boot.classList.add('play');
    var id = ++runId;

    var t0 = 420;
    var step = reduce ? 110 : 380;

    LOGS.forEach(function (_, i) {
      later(function () {
        if (id !== runId) return;
        setLogLine(i);
        if (soundOn && window.Sfx) {
          if (i === 1 || i === 4) window.Sfx.bell(150 + i * 22, 0.045);
          if (i === 6) window.Sfx.whisper();
        }
      }, t0 + i * step);
    });

    if (soundOn && window.Sfx) {
      later(function () { if (id === runId) window.Sfx.startHeart(76); }, 2600);
      later(function () { if (id === runId) window.Sfx.bell(146.8, 0.06); }, 3520);
      later(function () { if (id === runId) window.Sfx.bell(196, 0.05); }, 3900);
    }

    var tMad = reduce ? 2100 : 6300;
    var tExit = reduce ? 3000 : 8700;

    later(function () {
      if (id !== runId) return;
      mad();
    }, tMad);

    later(function () {
      if (id !== runId) return;
      exit();
    }, tExit);
  }

  function mad() {
    boot.classList.add('is-mad');
    var p = portraitWrap.querySelector('.portrait');
    if (p) p.classList.add('mad');
    stripsEl.classList.add('on');
    warnEl.classList.add('on');
    flashEl.classList.add('on');
    if (barEl) barEl.style.width = '100%';
    if (pctEl) pctEl.textContent = '100%';

    addMadLog('警告：右半身 已无体温', 'bad');
    addMadLog('警告：观测者 已疯', 'bad');

    if (window.Sfx && soundOn) {
      window.Sfx.madBurst();
      window.Sfx.setBpm(152);
      window.Sfx.startHeart(152);
      window.Sfx.bell(98, 0.08);
    }

    later(function () { flashEl.classList.remove('on'); }, 420);
    later(function () { stripsEl.classList.remove('on'); }, 3600);
  }

  function exit() {
    boot.classList.add('exit');
    document.body.classList.remove('is-booting');
    document.body.classList.add('entered');
    if (window.Sfx) {
      window.Sfx.setBpm(66);
      window.Sfx.startHeart(58);
    }
    later(function () {
      boot.hidden = true;
      boot.classList.remove('play', 'is-mad', 'exit');
      started = false;
      if (window.Sfx) window.Sfx.startAmbient();
      document.dispatchEvent(new CustomEvent('boot:done'));
    }, reduce ? 320 : 1000);
  }

  function skipAll() {
    clearTimers();
    started = true;
    gate.hidden = true;
    boot.hidden = true;
    boot.classList.remove('play', 'is-mad', 'exit');
    document.body.classList.remove('is-booting');
    document.body.classList.add('entered');
    if (window.Sfx) window.Sfx.startAmbient();
    document.dispatchEvent(new CustomEvent('boot:done'));
  }

  function skip() {
    if (!started) { skipAll(); return; }
    clearTimers();
    if (window.Sfx) { window.Sfx.madBurst(); window.Sfx.startHeart(58); }
    flashEl.classList.add('on');
    later(function () { exit(); }, 90);
  }

  function init() {
    boot = document.getElementById('boot');
    gate = document.getElementById('gate');
    portraitWrap = document.getElementById('bootPortrait');
    logEl = document.getElementById('bootLog');
    barEl = document.getElementById('bootBar');
    pctEl = document.getElementById('bootPct');
    warnEl = document.getElementById('bootWarn');
    stripsEl = document.getElementById('strips');
    flashEl = document.getElementById('bootFlash');
    skipBtn = document.getElementById('skipBtn');

    reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* 测试参数：?noboot=1 直接入卷；?autostart=1 自动演示开机 */
    var qs = new URLSearchParams(location.search);
    if (qs.get('noboot') === '1' || qs.get('skipboot') === '1') {
      makePortrait();
      skipAll();
      return;
    }

    makePortrait();
    skipBtn.hidden = true;

    var freeze = qs.get('freeze') === '1';
    if (reduce || freeze) boot.classList.add('no-reveal');

    if (freeze) {
      boot.classList.add('play');
      gate.hidden = true;
      skipBtn.hidden = false;
      LOGS.forEach(function (_, i) { setLogLine(i); });
      mad();
      return;
    }

    if (qs.get('autostart') === '1') {
      setTimeout(function () { start(false); }, 260);
    }

    var startSound = document.getElementById('startSound');
    var startMute = document.getElementById('startMute');
    var gateCoin = document.getElementById('gateCoin');

    function ignite(withSound) {
      return function (e) {
        if (e) e.preventDefault();
        start(withSound);
      };
    }

    startSound.addEventListener('click', ignite(true));
    gateCoin.addEventListener('click', ignite(true));
    startMute.addEventListener('click', ignite(false));
    skipBtn.addEventListener('click', skip);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (!started) skipAll();
        else if (!boot.hidden) skip();
      }
    });

    document.addEventListener('boot:replay', replay);
  }

  function replay() {
    if (!started && !boot.hidden) return;
    clearTimers();
    resetBoot();
    soundOn = !!(window.Sfx && window.Sfx.isEnabled());
    document.body.classList.add('is-booting');
    document.body.classList.remove('entered');
    var app = document.getElementById('app');
    if (app) app.classList.remove('entered');
    window.scrollTo(0, 0);
    started = false;
    gate.hidden = true;
    skipBtn.hidden = false;
    boot.classList.remove('exit', 'is-mad');
    later(function () {
      started = true;
      boot.classList.add('play');
      var id = ++runId;
      var t0 = 260;
      var step = reduce ? 90 : 330;
      LOGS.forEach(function (_, i) {
        later(function () {
          if (id !== runId) return;
          setLogLine(i);
        }, t0 + i * step);
      });
      if (window.Sfx) {
        window.Sfx.setEnabled(soundOn);
        window.Sfx.startHeart(72);
        window.Sfx.startDrone();
        window.Sfx.bell(174.6, 0.06);
      }
      later(function () { if (id === runId) mad(); }, reduce ? 1900 : 5200);
      later(function () { if (id === runId) exit(); }, reduce ? 2900 : 7600);
    }, 220);
  }

  window.Boot = { init: init, replay: replay, skipAll: skipAll };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
