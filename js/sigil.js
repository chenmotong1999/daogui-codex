/* =========================================================================
   道诡异仙 · 图鉴 —— 程序化「灵签」图形
   每个条目按 id 生成确定性墨晕 + 所属类别徽记 + 名讳水印
   ========================================================================= */
(function () {
  'use strict';

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function rng(seed) {
    var s = seed || 1;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  /* 平滑闭合墨团 */
  function blob(cx, cy, r, wobble, n, rand) {
    var pts = [];
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2;
      var rr = r * (1 - wobble + rand() * wobble * 2);
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * (0.8 + rand() * 0.4)]);
    }
    var d = 'M' + ((pts[0][0] + pts[n - 1][0]) / 2).toFixed(1) + ' ' + ((pts[0][1] + pts[n - 1][1]) / 2).toFixed(1);
    for (var j = 0; j < n; j++) {
      var p = pts[j];
      var q = pts[(j + 1) % n];
      var mx = ((p[0] + q[0]) / 2).toFixed(1);
      var my = ((p[1] + q[1]) / 2).toFixed(1);
      d += 'Q' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ' ' + mx + ' ' + my;
    }
    return d + 'Z';
  }

  var EMBLEMS = {
    character:
      '<path d="M100 46c28 0 45 15 47 42 2 27-11 49-47 60-36-11-49-33-47-60 2-27 19-42 47-42Z"/>' +
      '<path d="M76 84l18 6-18 7Z" fill="currentColor"/>' +
      '<path d="M124 84l-18 6 18 7Z" fill="currentColor"/>' +
      '<path d="M86 116c9 6 19 6 28 0"/>' +
      '<path d="M96 116l4 12 4-12"/>' +
      '<path d="M66 72l24 6M134 72l-24 6"/>',
    siming:
      '<path d="M100 40 154 134H46Z"/>' +
      '<path d="M74 96c14-14 38-14 52 0-14 14-38 14-52 0Z"/>' +
      '<circle cx="100" cy="96" r="7"/>' +
      '<path d="M100 118v10M62 134h76"/>' +
      '<path d="M100 34v-10M54 140l-8 8M146 140l8 8"/>',
    evil:
      '<path d="M64 50c18 34 22 68 10 102" stroke-width="7"/>' +
      '<path d="M100 38c16 40 18 78 8 114" stroke-width="6"/>' +
      '<path d="M136 52c12 34 8 68-6 100" stroke-width="5"/>' +
      '<path d="M56 160l10-10M88 164l8-12M120 160l10-10M144 148l8-8" stroke-width="2.5"/>',
    item:
      '<circle cx="100" cy="100" r="46"/>' +
      '<rect x="86" y="86" width="28" height="28" rx="2"/>' +
      '<circle cx="100" cy="100" r="34" stroke-dasharray="3 7"/>' +
      '<path d="M100 46v14M100 140v14M46 100h14M140 100h14"/>',
    sect:
      '<path d="M62 152V72l38-26 38 26v80"/>' +
      '<path d="M84 152v-42h32v42"/>' +
      '<path d="M62 72h76M82 56h36"/>' +
      '<circle cx="76" cy="92" r="2.5" fill="currentColor"/><circle cx="124" cy="92" r="2.5" fill="currentColor"/>',
    lore:
      '<circle cx="100" cy="100" r="46" stroke-dasharray="2 8"/>' +
      '<path d="M66 84h68M66 100h30M104 100h30M66 116h68"/>' +
      '<circle cx="100" cy="100" r="4" fill="currentColor"/>' +
      '<path d="M100 40v-8M100 168v-8M40 100h-8M168 100h-8"/>',
    reality:
      '<path d="M88 60h24v28h28v24h-28v28H88v-28H60V88h28Z"/>' +
      '<path d="M52 164h20l8-16 10 30 10-22 8 12h30"/>'
  };

  window.sigilSVG = function (entry, opts) {
    opts = opts || {};
    var seed = hash(entry.id);
    var rand = rng(seed);
    var glyph = (entry.name || '?').charAt(0);
    var catGlyph = (window.CAT_MAP[entry.cat] || {}).glyph || '?';
    var rot = (rand() * 40 - 20).toFixed(1);
    var parts = [];

    parts.push('<svg class="sigil__svg" viewBox="0 0 200 200" aria-hidden="true" focusable="false">');

    /* 墨晕 */
    parts.push('<g class="sigil__ink" fill="currentColor">');
    var i;
    for (i = 0; i < 4; i++) {
      var cx = 100 + (rand() - 0.5) * 56;
      var cy = 100 + (rand() - 0.5) * 56;
      var r = 24 + rand() * 34;
      parts.push('<path d="' + blob(cx, cy, r, 0.34, 7 + Math.floor(rand() * 3), rand) + '" opacity="' + (0.05 + rand() * 0.06).toFixed(3) + '"/>');
    }
    parts.push('</g>');

    /* 细弧 */
    parts.push('<g class="sigil__arcs" fill="none" stroke="currentColor" stroke-width="1">');
    for (i = 0; i < 3; i++) {
      var ar = 58 + rand() * 26;
      var a0 = rand() * 360;
      var a1 = a0 + 40 + rand() * 90;
      parts.push('<path d="M' + (100 + Math.cos(a0 * Math.PI / 180) * ar).toFixed(1) + ' ' + (100 + Math.sin(a0 * Math.PI / 180) * ar).toFixed(1) +
        ' A' + ar.toFixed(1) + ' ' + ar.toFixed(1) + ' 0 0 1 ' + (100 + Math.cos(a1 * Math.PI / 180) * ar).toFixed(1) + ' ' + (100 + Math.sin(a1 * Math.PI / 180) * ar).toFixed(1) + '" opacity="' + (0.08 + rand() * 0.1).toFixed(2) + '"/>');
    }
    parts.push('</g>');

    /* 外环 */
    parts.push('<g class="sigil__ring" fill="none" stroke="currentColor" transform="rotate(' + rot + ' 100 100)">');
    parts.push('<circle cx="100" cy="100" r="78" stroke-width="1.1" stroke-dasharray="' + (rand() > 0.5 ? '1 6' : '18 7 2 7') + '" opacity=".45"/>');
    parts.push('<circle cx="100" cy="100" r="70" stroke-width=".7" opacity=".18"/>');
    for (i = 0; i < 8; i++) {
      var ang = i * 45;
      parts.push('<path d="M100 18v6" stroke-width="1.4" opacity=".4" transform="rotate(' + ang + ' 100 100)"/>');
    }
    parts.push('</g>');

    /* 名讳水印 */
    parts.push('<text class="sigil__glyph" x="100" y="104" text-anchor="middle" dominant-baseline="middle" font-size="96" fill="currentColor" opacity=".1">' + glyph + '</text>');

    /* 类别徽记 */
    parts.push('<g class="sigil__emblem" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity=".82" transform="translate(100 100) scale(.86) translate(-100 -100)">');
    parts.push(EMBLEMS[entry.cat] || EMBLEMS.lore);
    parts.push('</g>');

    /* 角标与印 */
    parts.push('<g class="sigil__marks" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".35">');
    parts.push('<path d="M10 22V10h12M178 10h12v12M190 178v12h-12M22 190H10v-12"/>');
    parts.push('</g>');
    parts.push('<g class="sigil__seal" transform="translate(150 20)">');
    parts.push('<rect width="30" height="30" rx="2" fill="none" stroke="currentColor" stroke-width="1.4" opacity=".55"/>');
    parts.push('<text x="15" y="21" text-anchor="middle" font-size="15" fill="currentColor" opacity=".7" font-family="Noto Serif SC, SimSun, serif">' + catGlyph + '</text>');
    parts.push('</g>');

    /* 编号 */
    if (!opts.bare) {
      parts.push('<text x="100" y="192" text-anchor="middle" font-size="7.5" letter-spacing="2" fill="currentColor" opacity=".38" font-family="Consolas, monospace">NO. ' + entry.no + '</text>');
    }

    parts.push('</svg>');
    return parts.join('');
  };
})();
