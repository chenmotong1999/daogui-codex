/* =========================================================================
   道诡异仙 · 图鉴 —— 主站逻辑
   ========================================================================= */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var state = {
    cat: 'all',
    q: '',
    order: window.ENTRIES.map(function (e) { return e.id; }),
    viewIds: [],
    theme: 'dao',
    openId: null,
    lastFocus: null
  };

  var els = {};
  var toastTimer = null;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------ */
  /* 工具                                                                */
  /* ------------------------------------------------------------------ */
  function escapeHTML(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function toast(text, ms) {
    if (!els.toast) return;
    els.toast.textContent = text;
    els.toast.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.classList.remove('on'); }, ms || 2200);
  }

  function flash(color) {
    if (!els.flash) return;
    els.flash.style.background = color || 'rgba(255,255,255,.9)';
    els.flash.classList.remove('on');
    void els.flash.offsetWidth;
    els.flash.classList.add('on');
  }

  function dangerMarks(n) {
    var out = '';
    for (var i = 0; i < 5; i++) out += '<i class="' + (i < n ? 'on' : '') + '"></i>';
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* 立绘                                                                */
  /* ------------------------------------------------------------------ */
  function initHeroPortrait() {
    var wrap = els.heroPortrait;
    if (!wrap) return;
    wrap.innerHTML = window.PORTRAIT_SVG || '';
    var svg = $('svg', wrap);
    if (!svg) return;
    svg.classList.add('portrait', 'portrait--hero');
    svg.setAttribute('aria-hidden', 'false');
    svg.setAttribute('role', 'button');
    svg.setAttribute('tabindex', '0');
    svg.setAttribute('aria-label', '李火旺，半面相。点击入魔或还醒。');

    var art = $('.hero__art');
    var cap = $('.hero__art-cap i');
    var timer = null;

    /* 卷首默认即为半面相（右半边沉在黑里） */
    svg.classList.add('mad');
    if (art) art.classList.add('is-mad');
    if (cap) cap.textContent = '点击：还醒';

    function setMad(mad) {
      svg.classList.toggle('mad', mad);
      if (art) art.classList.toggle('is-mad', mad);
      if (cap) cap.textContent = mad ? '点击：还醒' : '点击：入魔 / 还醒';
      if (window.Sfx && window.Sfx.isEnabled()) {
        if (mad) { window.Sfx.boom(0.35); window.Sfx.bell(96, 0.06); window.Sfx.setBpm(132); }
        else { window.Sfx.bell(196, 0.04); window.Sfx.setBpm(66); }
      }
    }

    function toggle() {
      var mad = !svg.classList.contains('mad');
      setMad(mad);
      if (mad) {
        clearTimeout(timer);
        timer = setTimeout(function () { setMad(false); }, 2600);
      }
    }

    svg.addEventListener('click', toggle);
    svg.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    });

    /* 测试参数：?mad=0 展示清醒相 */
    if (new URLSearchParams(location.search).get('mad') === '0') setMad(false);

    /* 偶发「清醒一瞬」或「突然入魔」 */
    if (!reduce) {
      (function flicker() {
        var wait = 18000 + Math.random() * 24000;
        setTimeout(function () {
          if (document.hidden) { flicker(); return; }
          var wasMad = svg.classList.contains('mad');
          setMad(!wasMad);
          setTimeout(function () { setMad(wasMad); }, 800 + Math.random() * 600);
          flicker();
        }, wait);
      })();
    }
  }

  /* ------------------------------------------------------------------ */
  /* 筛选与列表                                                          */
  /* ------------------------------------------------------------------ */
  function matches(entry) {
    if (state.cat !== 'all' && entry.cat !== state.cat) return false;
    var q = state.q.trim().toLowerCase();
    if (!q) return true;
    var hay = [entry.name, entry.alias, entry.brief, entry.lore, entry.reality, entry.quote, entry.catLabel]
      .concat(entry.tags || []).join(' ').toLowerCase();
    return hay.indexOf(q) > -1;
  }

  function currentView() {
    var list = [];
    state.order.forEach(function (id) {
      var e = window.ENTRY_MAP[id];
      if (e && matches(e)) list.push(e);
    });
    return list;
  }

  function renderChips() {
    var counts = { all: window.ENTRIES.length };
    window.ENTRIES.forEach(function (e) { counts[e.cat] = (counts[e.cat] || 0) + 1; });

    els.chips.innerHTML = window.CATEGORIES.map(function (c) {
      var n = counts[c.id] || 0;
      return '<button class="chip' + (state.cat === c.id ? ' on' : '') + '" type="button" role="tab" aria-selected="' + (state.cat === c.id) + '" data-cat="' + c.id + '">' +
        '<span class="chip__glyph">' + c.glyph + '</span>' + c.label +
        '<em>' + n + '</em></button>';
    }).join('');
  }

  function cardHTML(entry, i) {
    var cat = window.CAT_MAP[entry.cat] || { label: '' };
    var tags = (entry.tags || []).slice(0, 2).map(function (t) {
      return '<span>#' + escapeHTML(t) + '</span>';
    }).join('');
    return '<article class="card" data-id="' + entry.id + '" data-cat="' + entry.cat + '" style="--i:' + Math.min(i, 26) + '" tabindex="0" role="button" aria-label="' + escapeHTML(entry.name) + ' · ' + cat.label + '">' +
      '<div class="card__art">' +
        '<div class="card__sigil">' + window.sigilSVG(entry) + '</div>' +
        '<span class="card__no">' + entry.no + '</span>' +
        '<span class="card__cat">' + cat.label + '</span>' +
        '<span class="card__sweep" aria-hidden="true"></span>' +
      '</div>' +
      '<div class="card__body">' +
        '<div class="card__head"><b>' + escapeHTML(entry.name) + '</b><i>' + escapeHTML(entry.alias) + '</i></div>' +
        '<p class="card__brief">' + escapeHTML(entry.brief) + '</p>' +
        '<div class="card__foot">' +
          '<div class="card__tags">' + tags + '</div>' +
          '<div class="card__danger" title="危险度 ' + entry.danger + ' / 5">' + dangerMarks(entry.danger) + '</div>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function renderGrid() {
    var list = currentView();
    state.viewIds = list.map(function (e) { return e.id; });
    els.grid.innerHTML = list.map(cardHTML).join('');
    els.count.textContent = '共 ' + list.length + ' 条';
    els.empty.hidden = list.length > 0;
    els.grid.hidden = list.length === 0;
    if (els.clearBtn) els.clearBtn.hidden = false;
  }

  function setCat(cat) {
    state.cat = cat;
    renderChips();
    renderGrid();
    if (window.Sfx && window.Sfx.isEnabled()) window.Sfx.tick();
  }

  function search(q) {
    state.q = q;
    renderGrid();
  }

  function clearSearch() {
    state.q = '';
    els.search.value = '';
    renderGrid();
    els.search.focus();
  }

  function shuffle() {
    var a = state.order.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    state.order = a;
    renderGrid();
    toast('已洗牌 · 顺序本身也是假的');
    if (window.Sfx && window.Sfx.isEnabled()) window.Sfx.bell(220, 0.04);
  }

  /* ------------------------------------------------------------------ */
  /* 详情                                                                */
  /* ------------------------------------------------------------------ */
  function stampFor(madness) {
    if (madness >= 85) return ['已疯', 'high'];
    if (madness >= 60) return ['癫', 'mid'];
    if (madness >= 35) return ['异常', 'low'];
    return ['留观', 'calm'];
  }

  function openModal(id) {
    var entry = window.ENTRY_MAP[id];
    if (!entry) return;
    state.openId = id;
    var i = state.viewIds.indexOf(id);
    if (i < 0) {
      state.viewIds = [id];
      i = 0;
    }

    els.mNo.textContent = entry.no;
    els.mCatTag.textContent = entry.catLabel;
    els.mName.textContent = entry.name;
    els.mAlias.textContent = entry.alias || '';
    els.mQuote.textContent = entry.quote ? '「' + entry.quote + '」' : '';
    els.mLore.textContent = entry.lore || '';
    els.mReality.textContent = entry.reality || '';
    els.mSigil.innerHTML = window.sigilSVG(entry, { bare: true });
    els.mDanger.innerHTML = dangerMarks(entry.danger);
    els.mMad.textContent = entry.madness + ' / 100';
    els.mMadBar.style.width = entry.madness + '%';
    els.mMadBar.setAttribute('data-level', entry.madness >= 85 ? 'high' : entry.madness >= 60 ? 'mid' : 'low');
    els.mTags.innerHTML = (entry.tags || []).map(function (t) {
      return '<span>#' + escapeHTML(t) + '</span>';
    }).join('');
    els.mFields.innerHTML = [['类别', entry.catLabel]]
      .concat(entry.fields || [])
      .map(function (row) {
        return '<div class="field"><dt>' + escapeHTML(row[0]) + '</dt><dd>' + escapeHTML(row[1]) + '</dd></div>';
      }).join('');

    var st = stampFor(entry.madness);
    els.mStamp.textContent = st[0];
    els.mStamp.setAttribute('data-level', st[1]);

    els.modal.hidden = false;
    var panel = els.modal.querySelector('.modal__panel');
    if (panel) panel.scrollTop = 0;
    requestAnimationFrame(function () { els.modal.classList.add('open'); });
    document.body.classList.add('modal-open');
    state.lastFocus = document.activeElement;
    setTimeout(function () { els.mClose.focus(); }, 60);

    els.mIndex.textContent = (i + 1) + ' / ' + state.viewIds.length;
    if (window.Sfx && window.Sfx.isEnabled()) window.Sfx.tick();
  }

  function closeModal() {
    if (els.modal.hidden) return;
    els.modal.classList.remove('open');
    document.body.classList.remove('modal-open');
    state.openId = null;
    setTimeout(function () {
      els.modal.hidden = true;
      if (state.lastFocus && state.lastFocus.focus) state.lastFocus.focus();
    }, 240);
  }

  function step(dir) {
    if (!state.openId) return;
    var i = state.viewIds.indexOf(state.openId);
    if (i < 0) return;
    var n = (i + dir + state.viewIds.length) % state.viewIds.length;
    openModal(state.viewIds[n]);
  }

  /* ------------------------------------------------------------------ */
  /* 主题 / 声音                                                         */
  /* ------------------------------------------------------------------ */
  function setTheme(theme, silent) {
    state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    document.body.classList.toggle('theme-ward', theme === 'ward');
    els.themeLabel.textContent = theme === 'ward' ? '归诡异' : '入现世';
    els.themeIcon.textContent = theme === 'ward' ? '☾' : '◎';
    els.themeBtn.setAttribute('aria-label', theme === 'ward' ? '回到诡异世界' : '切换现世视角');

    if (!silent) {
      flash(theme === 'ward' ? 'rgba(228,236,228,.92)' : 'rgba(120,10,18,.55)');
      if (window.Sfx && window.Sfx.isEnabled()) {
        if (theme === 'ward') window.Sfx.bell(392, 0.05);
        else { window.Sfx.boom(0.28); window.Sfx.bell(146, 0.05); }
      }
      toast(theme === 'ward' ? '已入现世 · 请按医嘱服药' : '已归诡异 · 请勿相信你所见');
      if (window.Atmo) window.Atmo.setMode(theme === 'ward' ? 'ward' : 'dao');
    }
  }

  function toggleTheme() {
    setTheme(state.theme === 'ward' ? 'dao' : 'ward');
  }

  function initSound() {
    if (state.soundOn) {
      state.soundOn = false;
      window.Sfx.setEnabled(false);
      els.soundLabel.textContent = '声';
      els.soundIcon.textContent = '◌';
      els.soundBtn.classList.remove('on');
      toast('已噤声');
    } else {
      var ok = window.Sfx.unlock();
      state.soundOn = true;
      window.Sfx.setEnabled(true);
      window.Sfx.startAmbient();
      els.soundLabel.textContent = '声';
      els.soundIcon.textContent = '◉';
      els.soundBtn.classList.add('on');
      toast(ok ? '已开声 · 听见了吗' : '此界无音');
    }
  }

  /* ------------------------------------------------------------------ */
  /* 随机翻阅                                                            */
  /* ------------------------------------------------------------------ */
  function randomEntry() {
    var list = currentView();
    if (!list.length) return;
    var e = list[Math.floor(Math.random() * list.length)];
    if (window.Sfx && window.Sfx.isEnabled()) window.Sfx.bell(260, 0.05);
    flash('rgba(150,16,26,.35)');
    setTimeout(function () { openModal(e.id); }, 380);
  }

  /* ------------------------------------------------------------------ */
  /* 界面装饰                                                            */
  /* ------------------------------------------------------------------ */
  function initScrollLine() {
    var line = document.createElement('div');
    line.className = 'scroll-line';
    line.setAttribute('aria-hidden', 'true');
    document.body.appendChild(line);
    var update = function () {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var p = h > 0 ? window.scrollY / h : 0;
      line.style.transform = 'scaleX(' + Math.min(1, Math.max(0, p)) + ')';
      if (els.topbar) els.topbar.classList.toggle('is-scrolled', window.scrollY > 30);
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  function initCursor() {
    if (window.matchMedia && window.matchMedia('(hover: none)').matches) return;
    var cur = els.cursor;
    if (!cur) return;
    var tx = window.innerWidth / 2, ty = window.innerHeight / 2;
    var x = tx, y = ty, on = false;
    document.addEventListener('mousemove', function (e) {
      tx = e.clientX; ty = e.clientY;
      if (!on) { on = true; cur.classList.add('on'); }
    });
    document.addEventListener('mouseout', function (e) {
      if (!e.relatedTarget) cur.classList.remove('on');
    });
    document.addEventListener('mouseover', function (e) {
      var hot = e.target.closest && e.target.closest('a,button,.card,[data-close],input');
      cur.classList.toggle('hot', !!hot);
    });
    (function loop() {
      x += (tx - x) * 0.18;
      y += (ty - y) * 0.18;
      cur.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      requestAnimationFrame(loop);
    })();
  }

  /* ------------------------------------------------------------------ */
  /* 初始化                                                              */
  /* ------------------------------------------------------------------ */
  function bindEvents() {
    els.chips.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cat]');
      if (b) setCat(b.getAttribute('data-cat'));
    });

    var t = null;
    els.search.addEventListener('input', function (e) {
      clearTimeout(t);
      var v = e.target.value;
      t = setTimeout(function () { search(v); }, 130);
    });
    els.search.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.target.blur(); clearSearch(); }
    });

    els.grid.addEventListener('click', function (e) {
      var card = e.target.closest('.card');
      if (card) openModal(card.getAttribute('data-id'));
    });
    els.grid.addEventListener('keydown', function (e) {
      var card = e.target.closest('.card');
      if (card && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        openModal(card.getAttribute('data-id'));
      }
    });

    els.modal.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) closeModal();
    });
    els.mPrev.addEventListener('click', function () { step(-1); });
    els.mNext.addEventListener('click', function () { step(1); });

    els.themeBtn.addEventListener('click', toggleTheme);
    els.soundBtn.addEventListener('click', initSound);
    els.searchJump.addEventListener('click', function () {
      els.search.focus();
      els.search.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    els.shuffleBtn.addEventListener('click', shuffle);
    els.randomBtn.addEventListener('click', randomEntry);
    els.replayBtn.addEventListener('click', function () {
      closeModal();
      flash('rgba(120,10,18,.5)');
      setTimeout(function () { document.dispatchEvent(new CustomEvent('boot:replay')); }, 260);
    });
    els.clearBtn.addEventListener('click', clearSearch);

    document.addEventListener('keydown', function (e) {
      var tag = (e.target.tagName || '').toLowerCase();
      var typing = tag === 'input' || tag === 'textarea';

      if (e.key === 'Escape') {
        if (!els.modal.hidden) closeModal();
        return;
      }
      if (!els.modal.hidden) {
        if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
        return;
      }
      if (typing) return;
      if (e.key === '/') {
        e.preventDefault();
        els.search.focus();
        els.search.select();
      }
      if (e.key === 'r' || e.key === 'R') randomEntry();
    });
  }

  function applyURL() {
    var qs = new URLSearchParams(location.search);
    var theme = qs.get('theme');
    if (theme === 'ward') setTheme('ward', true);
    if (qs.get('static') === '1') document.body.classList.add('force-static');
    if (qs.get('view') === 'codex') document.body.classList.add('only-codex');
    var cat = qs.get('cat');
    if (cat && window.CAT_MAP[cat]) setCat(cat);
    var scrollTo = qs.get('scroll');
    if (scrollTo) {
      setTimeout(function () {
        var el = document.getElementById(scrollTo);
        if (el) el.scrollIntoView({ block: 'start' });
      }, 250);
    }
    if (qs.get('sound') === '1') {
      setTimeout(function () {
        if (window.Sfx.unlock()) {
          state.soundOn = true;
          window.Sfx.setEnabled(true);
          window.Sfx.startAmbient();
          els.soundIcon.textContent = '◉';
          els.soundBtn.classList.add('on');
        }
      }, 400);
    }
  }

  function onBootDone() {
    document.getElementById('app').classList.add('entered');
    if (window.Atmo) window.Atmo.start();
    var qs = new URLSearchParams(location.search);
    var entry = qs.get('entry');
    if (entry && window.ENTRY_MAP[entry]) {
      var modalDelay = document.body.classList.contains('force-static') ? 0 : 700;
      setTimeout(function () { openModal(entry); }, modalDelay);
    }
    if (qs.get('theme') === 'ward' && window.Atmo) window.Atmo.setMode('ward');
  }

  function init() {
    els = {
      app: $('#app'),
      topbar: $('.topbar'),
      grid: $('#grid'),
      empty: $('#empty'),
      chips: $('#chips'),
      search: $('#search'),
      count: $('#count'),
      clearBtn: $('#clearBtn'),
      shuffleBtn: $('#shuffleBtn'),
      randomBtn: $('#randomBtn'),
      replayBtn: $('#replayBtn'),
      themeBtn: $('#themeBtn'),
      themeLabel: $('#themeLabel'),
      themeIcon: $('#themeIcon'),
      soundBtn: $('#soundBtn'),
      soundLabel: $('#soundLabel'),
      soundIcon: $('#soundIcon'),
      searchJump: $('#searchJump'),
      heroPortrait: $('#heroPortrait'),
      modal: $('#modal'),
      mNo: $('#mNo'), mCatTag: $('#mCatTag'), mName: $('#mName'), mAlias: $('#mAlias'),
      mQuote: $('#mQuote'), mLore: $('#mLore'), mReality: $('#mReality'),
      mSigil: $('#mSigil'), mDanger: $('#mDanger'), mMad: $('#mMad'), mMadBar: $('#mMadBar'),
      mFields: $('#mFields'), mTags: $('#mTags'), mStamp: $('#mStamp'),
      mIndex: $('#mIndex'), mPrev: $('#mPrev'), mNext: $('#mNext'),
      mClose: $('.modal__close'),
      toast: $('#toast'), flash: $('#flash'), cursor: $('#cursor')
    };

    var s = window.stats();
    $('#statTotal').textContent = s.total;
    $('#statSiming').textContent = s.siming;
    $('#statEvil').textContent = s.evil;

    initHeroPortrait();
    renderChips();
    renderGrid();
    bindEvents();
    initScrollLine();
    initCursor();
    applyURL();

    if (window.__SFX_ON) {
      state.soundOn = true;
      els.soundIcon.textContent = '◉';
      els.soundBtn.classList.add('on');
    }

    document.addEventListener('boot:done', onBootDone);

    /* 若 boot 已被跳过（?noboot=1 在 boot.js 初始化时立即触发），补一次 */
    if (document.body.classList.contains('entered')) onBootDone();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
