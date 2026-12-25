/* Ezer 전용 사이트 스크립트. 없어도 모든 내용을 읽을 수 있다(가이드 목차·이동·본문은 정적 HTML).
   하는 일: 좁은 화면의 가이드 목차 열기·닫기, 가이드 안 검색, "이 페이지에서" 현재 위치 표시, 홈의 어두운/밝은 화면 사진 전환. */
(function () {
  'use strict';
  var doc = document;

  // ── 좁은 화면의 가이드 목차 ──
  var toggle = doc.querySelector('.nav-toggle');
  var nav = doc.getElementById('guide-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // ── 홈: 화면 사진 어두운/밝은 전환 ──
  var sw = doc.querySelector('.shot-switch');
  if (sw) {
    sw.hidden = false;
    var img = doc.getElementById('hero-shot');
    sw.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b || !img) return;
      sw.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      if (b.getAttribute('data-srcset')) img.srcset = b.getAttribute('data-srcset');
      img.src = b.getAttribute('data-src');
      img.alt = b.getAttribute('data-alt');
    });
  }

  // ── 홈: 스크롤에 따른 등장(스크롤은 가로채지 않는다. 움직임을 줄이는 설정이면 쓰지 않는다) ──
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var reveals = [].slice.call(doc.querySelectorAll('.reveal'));
  if (reveals.length && 'IntersectionObserver' in window && !reduce) {
    doc.documentElement.classList.add('reveal-ready');
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); rio.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { rio.observe(el); });
  }

  // ── 홈: 하이라이트 가로 스크롤 단추 ──
  var scroller = doc.querySelector('.hl-scroller');
  if (scroller) {
    var prev = doc.querySelector('.hl-prev'), next = doc.querySelector('.hl-next');
    var step = function () { var c = scroller.querySelector('.hl-card'); return c ? c.getBoundingClientRect().width + 20 : 360; };
    var sync = function () {
      // 네 장이 모두 보이는 폭에서는 넘길 것이 없으므로 키보드로 멈추는 자리도 두지 않는다
      if (scroller.scrollWidth > scroller.clientWidth + 8) scroller.setAttribute('tabindex', '0'); else scroller.removeAttribute('tabindex');
      if (prev) prev.disabled = scroller.scrollLeft < 8;
      if (next) next.disabled = scroller.scrollLeft + scroller.clientWidth >= scroller.scrollWidth - 8;
    };
    if (prev) prev.addEventListener('click', function () { scroller.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }); });
    if (next) next.addEventListener('click', function () { scroller.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }); });
    scroller.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    sync();
  }

  // ── 홈: 현재 구역 표시 ──
  var navLinks = [].slice.call(doc.querySelectorAll('.lnav-links a[data-section]'));
  if (navLinks.length && 'IntersectionObserver' in window) {
    var secMap = {};
    navLinks.forEach(function (a) { secMap[a.getAttribute('data-section')] = a; });
    var cur = null;
    var sio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          if (cur) cur.removeAttribute('aria-current');
          cur = secMap[en.target.id] || null;
          if (cur) cur.setAttribute('aria-current', 'true');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    Object.keys(secMap).forEach(function (id) { var s = doc.getElementById(id); if (s) sio.observe(s); });
  }

  // ── "이 페이지에서" 현재 위치 ──
  var tocLinks = [].slice.call(doc.querySelectorAll('.toc a'));
  if (tocLinks.length && 'IntersectionObserver' in window) {
    var map = {};
    tocLinks.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var heads = [].slice.call(doc.querySelectorAll('.article-body h2[id], .article-body h3[id]'));
    var current = null;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          if (current) current.classList.remove('active');
          current = map[en.target.id] || null;
          if (current) current.classList.add('active');
        }
      });
    }, { rootMargin: '-72px 0px -70% 0px', threshold: 0 });
    heads.forEach(function (h) { io.observe(h); });
  }

  // ── 가이드 안 검색(외부 의존 없음) ──
  var input = doc.getElementById('guide-search');
  var list = doc.getElementById('search-results');
  if (!input || !list) return;
  var index = window.EZER_SEARCH || [];
  var labels = window.EZER_SEARCH_LABELS || { none: 'No results', hint: '' };
  var active = -1;

  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mark(text, words) {
    var out = esc(text);
    words.forEach(function (w) {
      if (!w) return;
      var re = new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
      out = out.replace(re, '<mark>$1</mark>');
    });
    return out;
  }
  function snippet(text, words) {
    var low = text.toLowerCase(), pos = -1;
    for (var i = 0; i < words.length; i++) { pos = low.indexOf(words[i]); if (pos >= 0) break; }
    if (pos < 0) pos = 0;
    var start = Math.max(0, pos - 40);
    var s = text.slice(start, start + 140);
    return (start > 0 ? '… ' : '') + s + (start + 140 < text.length ? ' …' : '');
  }
  function run() {
    var q = input.value.trim().toLowerCase();
    active = -1;
    if (!q) { list.hidden = true; list.innerHTML = ''; input.setAttribute('aria-expanded', 'false'); return; }
    var words = q.split(/\s+/).filter(Boolean);
    var hits = [];
    index.forEach(function (it) {
      var t = it.t.toLowerCase(), c = it.c.toLowerCase(), x = it.x.toLowerCase(), score = 0, ok = true;
      for (var i = 0; i < words.length; i++) {
        var w = words[i], s = 0;
        if (t.indexOf(w) >= 0) s += 6;
        if (c.indexOf(w) >= 0) s += 2;
        if (x.indexOf(w) >= 0) s += 1;
        if (!s) { ok = false; break; }
        score += s;
      }
      if (ok) hits.push({ it: it, score: score });
    });
    hits.sort(function (a, b) { return b.score - a.score; });
    hits = hits.slice(0, 8);
    if (!hits.length) {
      list.innerHTML = '<li class="search-empty" role="presentation">' + esc(labels.none) + '</li>';
    } else {
      list.innerHTML = hits.map(function (h, i) {
        return '<li role="option" id="sr-' + i + '"><a href="' + esc(h.it.u) + '"><span class="r-t">' + mark(h.it.t, words) + '</span><span class="r-c">' + esc(h.it.c) +
          '</span><span class="r-x">' + mark(snippet(h.it.x, words), words) + '</span></a></li>';
      }).join('');
    }
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }
  function move(d) {
    var items = list.querySelectorAll('li[role=option]');
    if (!items.length) return;
    if (active >= 0) items[active].removeAttribute('aria-selected');
    active = (active + d + items.length) % items.length;
    items[active].setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', items[active].id);
    items[active].scrollIntoView({ block: 'nearest' });
  }
  input.addEventListener('input', run);
  input.addEventListener('focus', function () { if (input.value.trim()) run(); });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Enter') {
      var items = list.querySelectorAll('li[role=option] a');
      var target = items[active >= 0 ? active : 0];
      if (target) { e.preventDefault(); location.href = target.getAttribute('href'); }
    } else if (e.key === 'Escape') { input.value = ''; run(); input.blur(); }
  });
  doc.addEventListener('click', function (e) {
    if (!e.target.closest('.search')) { list.hidden = true; input.setAttribute('aria-expanded', 'false'); }
  });
  doc.addEventListener('keydown', function (e) {
    if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || '')) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      if (toggle && nav && !nav.classList.contains('open') && getComputedStyle(toggle).display !== 'none') { nav.classList.add('open'); toggle.setAttribute('aria-expanded', 'true'); }
      input.focus();
    }
  });
})();
