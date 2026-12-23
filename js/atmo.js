/* =========================================================================
   道诡异仙 · 图鉴 —— 气息层：浮尘 / 余烬 / 雾（Canvas）
   ========================================================================= */
(function () {
  'use strict';

  var canvas, ctx, W = 0, H = 0, dpr = 1;
  var parts = [];
  var mode = 'dao';
  var running = false;
  var raf = null;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mouse = { x: 0.5, y: 0.5 };
  var mx = 0, my = 0;
  var t = 0;

  function rnd(a, b) { return a + Math.random() * (b - a); }

  function resize() {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function isWard() { return mode === 'ward'; }

  function spawn() {
    parts = [];
    var n = isWard() ? 46 : 92;
    for (var i = 0; i < n; i++) parts.push(make(i));
  }

  function make(i) {
    var ward = isWard();
    var type = i % 9 === 0 ? 'ember' : (i % 7 === 0 ? 'mote' : 'ash');
    if (ward) type = i % 8 === 0 ? 'mote' : 'ash';
    return {
      type: type,
      x: Math.random() * W,
      y: Math.random() * H,
      vx: rnd(-.12, .12),
      vy: type === 'ember' ? rnd(-.5, -.18) : rnd(-.16, .04),
      r: type === 'ember' ? rnd(1, 2.2) : rnd(.6, 1.7),
      a: type === 'ember' ? rnd(.16, .5) : rnd(.06, .32),
      ph: rnd(0, Math.PI * 2),
      sp: rnd(.002, .008)
    };
  }

  function drawFog() {
    var ward = isWard();
    var c1 = ward ? '47,107,79' : '140,20,34';
    var c2 = ward ? '80,120,96' : '60,24,86';
    var g1 = ctx.createRadialGradient(
      W * (0.3 + Math.sin(t * 0.00018) * 0.1), H * 0.28, 0,
      W * 0.3, H * 0.28, Math.max(W, H) * 0.55
    );
    g1.addColorStop(0, 'rgba(' + c1 + ',' + (ward ? 0.05 : 0.075) + ')');
    g1.addColorStop(1, 'rgba(' + c1 + ',0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    var g2 = ctx.createRadialGradient(
      W * (0.75 + Math.cos(t * 0.00014) * 0.08), H * 0.72, 0,
      W * 0.75, H * 0.72, Math.max(W, H) * 0.5
    );
    g2.addColorStop(0, 'rgba(' + c2 + ',' + (ward ? 0.04 : 0.06) + ')');
    g2.addColorStop(1, 'rgba(' + c2 + ',0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    drawFog();

    var ward = isWard();
    var px = (mouse.x - 0.5) * 18;
    var py = (mouse.y - 0.5) * 12;

    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      p.ph += p.sp;
      p.x += p.vx + Math.sin(p.ph) * 0.09;
      p.y += p.vy;

      if (p.y < -20) { p.y = H + 10; p.x = Math.random() * W; }
      if (p.y > H + 20) { p.y = -10; p.x = Math.random() * W; }
      if (p.x < -20) p.x = W + 10;
      if (p.x > W + 20) p.x = -10;

      var ox = px * (p.r / 2);
      var oy = py * (p.r / 2);
      var alpha = p.a * (0.62 + Math.sin(p.ph * 1.7) * 0.38);

      if (p.type === 'ember') {
        ctx.globalCompositeOperation = 'lighter';
        var g = ctx.createRadialGradient(p.x + ox, p.y + oy, 0, p.x + ox, p.y + oy, p.r * 6);
        g.addColorStop(0, 'rgba(255,80,64,' + (alpha * 0.9) + ')');
        g.addColorStop(1, 'rgba(160,20,24,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x + ox, p.y + oy, p.r * 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      } else {
        ctx.fillStyle = ward
          ? 'rgba(52,86,68,' + (alpha * 0.55) + ')'
          : (p.type === 'mote' ? 'rgba(200,164,100,' + alpha + ')' : 'rgba(232,221,201,' + alpha + ')');
        ctx.beginPath();
        ctx.arc(p.x + ox, p.y + oy, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    t += 16;
  }

  function loop() {
    if (!running) return;
    raf = requestAnimationFrame(loop);
    draw();
  }

  function start() {
    if (!canvas) {
      canvas = document.getElementById('atmosphere');
      if (!canvas) return;
      ctx = canvas.getContext('2d');
      window.addEventListener('resize', function () { resize(); });
    }
    if (running) return;
    running = true;
    resize();
    if (!parts.length) spawn();
    if (reduce) { draw(); running = false; return; }
    loop();
  }

  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = null;
  }

  function setMode(m) {
    mode = m === 'ward' ? 'ward' : 'dao';
    spawn();
    if (canvas) canvas.style.opacity = mode === 'ward' ? '.32' : '.9';
    if (reduce) draw();
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
    else if (!reduce) start();
  });

  window.addEventListener('mousemove', function (e) {
    mouse.x = e.clientX / window.innerWidth;
    mouse.y = e.clientY / window.innerHeight;
  }, { passive: true });

  window.Atmo = { start: start, stop: stop, setMode: setMode };
})();
