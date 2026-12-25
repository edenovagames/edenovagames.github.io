/* 홈의 세션 지도: 앱의 지도(MapLayout·MapPainter·MapCanvas, 기본 다크)를 캔버스에 다시 그린 것.
   배치·칸·선·의미 확대·접기·거르기는 앱의 계산을 그대로 옮겼다. 앱이 바뀌면 여기도 고친다.
   .ezm 은 만져 보는 데모(장면을 스스로 보여 주다가 만지면 넘긴다), .ezm-card 는 하이라이트 칸의 움직이는 그림.
   예시 데이터이며 통신 코드가 없다. */
(function () {
  'use strict';
  var demo = document.querySelector('.ezm'), card = document.querySelector('.ezm-card');
  if (!demo && !card) return;
  var ko = document.documentElement.lang === 'ko';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function L(k, e) { return ko ? k : e; }

  // ───────────── 값(앱의 색과 치수) ─────────────
  var C = { bg: '#121212', card: '#1d1d1d', edge: '#2e2e2e', text: '#f3f3f3', sub: '#d3d3d3', mute: '#a1a1a1', accent: '#6c9cff', hover: 'rgba(255,255,255,.25)', dot: '#3b3b3b', field: '#404040',
    busy: '#ffa45c', busySoft: '#50301b', wait: '#d6afff', waitSoft: '#5d4671', onWait: '#1f1227', waitCard: '#312538', done: '#56e3ae', doneSoft: '#133e32', bad: '#ff7a7a', badSoft: '#482f2f', badEdge: '#a55555',
    idle: '#383838', frame: '#171717', head: '#212121', model: '#d97757' };
  var W = 288, COL = 60, SIB = 12, ATT = 28, INDENT = 32, PAD = 20, HEAD = 56, GAP = 18, TREE = 32, ROW = 36, BLOCK = 28, SESS = 16, SPILL = 36, MINZ = .12, MAXZ = 2.5;
  var UI = '"Pretendard Variable",Pretendard,"Malgun Gothic","Apple SD Gothic Neo",sans-serif', MONO = '"Cascadia Mono",Consolas,ui-monospace,monospace';

  // ───────────── 아이콘(직접 그린 선, 16×16) ─────────────
  var P = {
    project: 'M1.200 12.300V4.300A1.500 1.500 0 0 1 2.700 2.800H5.700L7.300 4.600H13.300A1.500 1.500 0 0 1 14.800 6.100V12.300A1.500 1.500 0 0 1 13.300 13.800H2.700A1.500 1.500 0 0 1 1.200 12.300ZM1.200 6.600H5.500L7.300 4.600',
    session: 'M3.200 1.800H12.800A1.900 1.900 0 0 1 14.700 3.700V12.300A1.900 1.900 0 0 1 12.800 14.200H3.200A1.900 1.900 0 0 1 1.300 12.300V3.700A1.900 1.900 0 0 1 3.200 1.800ZM1.300 4.900H14.700M6.200 8.300A1.500 1.500 0 1 0 6.200 11M8.300 8.600V8.700M8.300 10.700V10.800M10.300 7.900 11.900 11.400',
    agent: 'M4.700 3.200H11.300A1.700 1.700 0 0 1 13 4.900V6.500A1.700 1.700 0 0 1 11.300 8.200H4.700A1.700 1.700 0 0 1 3 6.500V4.900A1.700 1.700 0 0 1 4.700 3.200ZM8 3.200V1.300M6 5.600V5.800M10 5.600V5.800M1.900 10.300H14.100C14.100 13 11.800 14.700 8 14.700S1.900 13 1.900 10.300Z',
    task: gear(5.200, 5.300, 3.900, 2.750, 1.250) + gear(10.900, 11, 4.300, 3.100, 1.400),
    working: 'M3.500 2.300V13.700L13.800 8Z',
    tool: 'M14.300 4.200A3.900 3.900 0 0 1 9.200 8.600L4.500 13.500A1.800 1.800 0 0 1 2.200 11.200L7.200 6.700A3.900 3.900 0 0 1 11.700 1.700L9.400 4 9.800 6.200 12 6.600Z',
    input: 'M8 1.500A6.500 6.500 0 1 1 4.700 13.600L1.500 14.500 2.400 11.300A6.500 6.500 0 0 1 8 1.500ZM5.500 6.700H10.500M5.500 9.400H8.700',
    approval: 'M10.300 1.500A4.200 4.200 0 1 1 8.800 9.600L7.400 11H5.900V12.500H4.400V14.500H1.500V11.700L6.400 6.800A4.200 4.200 0 0 1 10.300 1.500ZM11.500 4.400V4.500',
    idle: 'M8 1.500A6.500 6.500 0 1 1 7.990 1.500Z', done: 'M1.800 8.600 5.800 12.600 14.300 3.700',
    failed: 'M8 1.300A6.700 6.700 0 1 1 7.990 1.300ZM8 4.300V8.900M8 11.300V11.400',
    interrupted: 'M3.500 2H12.500A1.500 1.500 0 0 1 14 3.500V12.500A1.500 1.500 0 0 1 12.500 14H3.500A1.500 1.500 0 0 1 2 12.500V3.500A1.500 1.500 0 0 1 3.500 2Z',
    disconnected: 'M1.500 1.500 14.500 14.500M4.500 3H13A1.300 1.300 0 0 1 14.300 4.300V8M2.200 3.700V9A1.300 1.300 0 0 0 3.500 10.300H9.500M5.500 13.300H11.500',
    search: 'M6.700 1.500A5.200 5.200 0 1 1 6.690 1.500ZM10.500 10.500 14.500 14.500'
  };
  P.starting = P.idle; P.background = P.task;
  function gear(cx, cy, out, mid, hole) {
    var s = '', n = 8;
    for (var i = 0; i < n * 4; i++) {
      var a = (i - .5) / (n * 4) * Math.PI * 2, r = i % 4 < 2 ? out : mid;
      s += (i ? 'L' : 'M') + (cx + r * Math.cos(a)).toFixed(2) + ' ' + (cy + r * Math.sin(a)).toFixed(2);
    }
    return s + 'ZM' + (cx + hole) + ' ' + cy + 'A' + hole + ' ' + hole + ' 0 1 1 ' + (cx + hole) + ' ' + (cy - .01) + 'Z';
  }
  var SHAPE = {};
  function shape(n) { return SHAPE[n] || (SHAPE[n] = new Path2D(P[n])); }
  function icon(n, size, w) { return '<svg viewBox="0 0 16 16" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="' + (w || 1.1) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (P[n] || n) + '"/></svg>'; }

  // ───────────── 상태 ─────────────
  var STATE = { starting: L('시작 중', 'Starting'), working: L('작업 중', 'Working'), tool: L('도구 실행 중', 'Running a tool'), input: L('입력 대기', 'Needs input'), approval: L('승인 대기', 'Needs approval'),
    background: L('백그라운드 실행 중', 'Running in background'), idle: L('대기', 'Idle'), done: L('완료', 'Done'), failed: L('실패', 'Failed'), interrupted: L('중단됨', 'Interrupted'), disconnected: L('연결 확인 불가', 'Not connected') };
  function busy(n) { return n.state === 'working' || n.state === 'tool' || n.state === 'background' || n.state === 'starting'; }
  function needs(n) { return n.state === 'input' || n.state === 'approval'; }
  function tone(n) { return busy(n) ? 'busy' : needs(n) ? 'wait' : n.state === 'failed' ? 'bad' : n.state === 'done' ? 'done' : 'idle'; }
  function fore(t) { return t === 'idle' ? C.sub : C[t]; }
  function soft(t) { return t === 'idle' ? C.idle : C[t + 'Soft']; }
  var FILTER = {
    sessions: function (n) { return n.kind === 'session'; }, running: busy, agents: function (n) { return n.kind === 'agent'; }, tasks: function (n) { return n.kind === 'task'; },
    input: function (n) { return n.state === 'input'; }, approval: function (n) { return n.state === 'approval'; }, done: function (n) { return n.state === 'done'; }, failed: function (n) { return n.state === 'failed'; }
  };

  // ───────────── 예시 데이터(앱의 화면 사진용 예시와 같은 짜임) ─────────────
  function world() {
    var O = 'Opus 5.6', S = 'Sonnet 5.6', H = 'Haiku 5.5';
    function s(k, title, state, o) { return node(k, 'session', title, state, o); }
    function a(k, title, state, o) { return node(k, 'agent', title, state, o); }
    function t(k, title, state, o) { return node(k, 'task', title, state, o); }
    var ended = [1, 2, 3, 4, 5, 6].map(function (i) { return t('t1' + i, L('점검 ' + i + '회차', 'Check run ' + i), 'done', { start: 40 - i * 5, end: 38 - i * 5, cmd: 'dotnet build -c Release' }); });
    return [
      node('ezer', 'project', 'ezer', 'idle', { cwd: 'C:\\dev\\ezer', kids: [
        s('s1', L('지도 화면 만들기', 'Build the map view'), 'working', { model: O, start: 42, act: 'Edit · MapCanvas.cs', kids: [
          a('a1', L('레이아웃 코드 찾기', 'Find the layout code'), 'done', { model: H, start: 39, end: 33, sum: L('배치·그리기 코드가 있는 파일 정리', 'List files with layout and drawing code') }),
          a('a2', L('500개 노드 성능 재기', 'Measure 500-node performance'), 'working', { model: S, start: 11, act: 'Bash · dotnet build -c Release', kids: [
            a('a3', L('그리기 비용 찾기', 'Find drawing costs'), 'tool', { model: H, start: 2, act: 'Grep · DrawingVisual' })] }),
          t('t1', L('변경 감시 점검', 'Watch tests'), 'working', { start: 30, sum: L('파일이 바뀌면 점검 다시 돌리기', 'Rerun tests when files change') })].concat(ended) }),
        s('s2', L('README 다듬기', 'Polish the README'), 'approval', { model: S, start: 18, act: 'Bash · git push origin main', sum: L('설치 안내를 짧게', 'Shorten the install guide') }),
        s('s3', L('릴리스 노트 정리', 'Write release notes'), 'idle', { model: O, start: 95, end: 20, sum: L('1.0 변경 사항을 사용자 말로', '1.0 changes in plain words'), kids: [
          a('a4', L('커밋 기록 모으기', 'Collect commit history'), 'done', { start: 90, end: 86 }), a('a5', L('문장 다듬기', 'Edit the wording'), 'done', { start: 60, end: 52 })] }),
        s('s4', L('지도 화면: 다른 배치 시험', 'Map view: try another layout'), 'idle', { model: O, start: 25, end: 9, sum: L('가운데 맞춤 나무와 비교', 'Compare with a centered tree'), fork: 's1' })] }),
      node('site', 'project', 'edenova-site', 'idle', { cwd: 'C:\\dev\\edenova-site', kids: [
        s('s5', L('소개 페이지', 'About page'), 'input', { model: S, start: 14, sum: L('첫 문장을 어느 쪽으로 할까요?', 'Which opening line should I use?') }),
        s('s6', L('이미지 최적화', 'Optimize images'), 'idle', { model: H, start: 64, end: 31, sum: L('히어로 이미지를 WebP로', 'Convert hero images to WebP'), kids: [
          a('a6', L('링크 검사', 'Check links'), 'failed', { start: 40, end: 35, err: '404 · /assets/hero@2x.webp' }), t('t2', L('이미지 변환', 'Convert images'), 'done', { start: 50, end: 47, cmd: 'npx sharp-cli -i hero.png' })] })] }),
      node('shop', 'project', 'shop-api', 'idle', { cwd: 'C:\\dev\\shop-api', kids: [
        s('s7', L('웹훅 재시도', 'Webhook retries'), 'background', { model: S, start: 130, sum: L('실패한 웹훅을 지수 간격으로 다시 보내기', 'Retry failed webhooks with backoff'), kids: [
          t('t3', L('통합 점검 감시', 'Integration tests (watch)'), 'working', { start: 26, end: 26, cmd: 'npm test -- --watch' }), t('t4', L('로컬 웹훅 서버', 'Local webhook server'), 'failed', { start: 40, end: 39, cmd: 'node scripts/webhook-server.js', exit: 1 })] }),
        s('s8', L('주문 내역 옮기기', 'Migrate order history'), 'interrupted', { model: O, start: 210, end: 170, sum: L('사용자가 중간에 멈춤', 'Stopped by the user') }),
        s('s9', L('다른 PC의 세션', 'Session on another PC'), 'disconnected', { start: 300, end: 0, sum: L('공유 데이터 폴더에서 읽음', 'Read from a shared data folder') })] })
    ];
  }
  function node(k, kind, title, state, o) { var n = { k: k, kind: kind, title: title, state: state, kids: [] }; for (var i in o) n[i] = o[i]; return n; }
  function each(list, f, up) { list.forEach(function (n) { f(n, up); each(n.kids, f, n); }); }
  function runtime(n, more) {
    if (n.kind === 'project' || n.start == null) return '';
    var live = busy(n) || needs(n), m = Math.max(0, Math.floor(n.start + (live ? more : 0) - (live ? 0 : n.end || 0)));
    return m < 60 ? L(m + '분', m + 'm') : L(Math.floor(m / 60) + '시간 ' + m % 60 + '분', Math.floor(m / 60) + 'h ' + m % 60 + 'm');
  }
  function line(n) { return n.state === 'failed' && n.err ? n.err : busy(n) && n.act ? n.act : n.sum || n.cmd || ''; }

  // ───────────── 배치(MapLayout) ─────────────
  function Layout() { this.rank = {}; this.next = 0; this.items = []; this.roots = []; this.by = {}; this.pack = null; this.packs = {}; this.shifts = {}; }
  Layout.prototype.build = function (graph, r) {
    var me = this, nodes = {}, up = {}, below = {}, forks = [];
    each(graph, function (n, p) { nodes[n.k] = n; if (p) up[n.k] = p.k; });
    function sum(n) {
      var b = { active: 0, agents: 0, tasks: 0, input: 0, approval: 0, failed: 0, settled: true };
      n.kids.forEach(function (c) {
        var x = sum(c);
        b.active += x.active + (busy(c) ? 1 : 0); b.input += x.input + (c.state === 'input'); b.approval += x.approval + (c.state === 'approval'); b.failed += x.failed + (c.state === 'failed');
        b.agents += x.agents + (c.kind === 'agent' && c.state !== 'done'); b.tasks += x.tasks + (c.kind === 'task' && c.state !== 'done');
        b.settled = b.settled && x.settled && !busy(c) && !needs(c);
      });
      return below[n.k] = b;
    }
    graph.forEach(sum);
    this.nodes = nodes; this.up = up; this.below = below; this.graph = graph;
    // 거르기: 맞는 것과 그 조상만. 거르지 않으면 완료한 것을 감춘다.
    var keep = {}, context = {};
    each(graph, function (n) {
      if (n.kind === 'project' ? r.filter : r.filter ? !FILTER[r.filter](n) : n.state === 'done' && !(r.matches && r.matches[n.k])) return;
      keep[n.k] = true;
      for (var u = up[n.k]; u; u = up[u]) if (!keep[u]) { keep[u] = true; if (r.filter && !FILTER[r.filter](nodes[u])) context[u] = true; }
    });
    function order(list) {
      list.filter(function (n) { return !(n.k in me.rank); }).map(function (n, i) { return [n, i]; }).sort(function (a, b) { return (a[0].kind === 'project' ? 0 : b[0].start - a[0].start) || a[1] - b[1]; }).forEach(function (p) { me.rank[p[0].k] = me.next++; });
      return list.slice().sort(function (a, b) { return me.rank[a.k] - me.rank[b.k]; });
    }
    var items = [], by = {};
    function make(n, parent, depth) {
      var b = below[n.k], it = { k: n.k, n: n, parent: parent, depth: depth, kids: [], forked: [], w: W, h: n.kind === 'project' ? HEAD : 82, below: b, context: !!context[n.k], hidden: 0, x: 0, y: 0 };
      items.push(it); by[n.k] = it;
      var kids = order(n.kids).filter(function (c) { return keep[c.k]; }), only = n.k === r.path;
      it.has = kids.length > 0 && !only;
      var shut = r.open[n.k] != null ? !r.open[n.k] : !r.filter && !r.matches && n.kind !== 'project' && b.settled && !busy(n) && !needs(n);
      if (it.has && shut) {
        it.shut = true; it.bub = { input: 0, approval: 0, failed: 0, running: 0 };
        (function walk(list) { list.forEach(function (c) { if (!keep[c.k]) return; it.hidden++; it.bub.input += c.state === 'input'; it.bub.approval += c.state === 'approval'; it.bub.failed += c.state === 'failed'; it.bub.running += busy(c); walk(c.kids); }); })(kids);
      } else it.kids = kids.map(function (c) { return make(c, it, depth + 1); });
      return it;
    }
    this.roots = order(graph).filter(function (p) { return keep[p.k] && (!r.path || r.path === p.k); }).map(function (p) { return make(p, null, 0); });
    this.items = items; this.by = by;
    items.forEach(function (it) { var o = it.n.fork && by[it.n.fork]; if (o && o.parent === it.parent) { it.origin = o; o.forked.push(it); it.w = W - INDENT; forks.push([o, it]); } });
    this.forks = forks;
    this.place(r);
  };
  function tree(it, top) {
    it.x = it.depth * (W + COL); it.y = top;
    var bottom = top + it.h, next = top;
    it.kids.forEach(function (c) { if (c.origin) return; var end = family(c, next); next = end + SIB; bottom = Math.max(bottom, end); });
    return bottom;
  }
  function cover(it, into) { into.push([it.x, it.y, it.x + it.w, it.y + it.h]); it.kids.forEach(function (c) { cover(c, into); }); return into; }
  function shift(it, x, y) { it.x += x; it.y += y; it.kids.forEach(function (c) { shift(c, x, y); }); }
  function shiftAll(it, x, y) { shift(it, x, y); it.forked.forEach(function (f) { shiftAll(f, x, y); }); }
  function right(it) { return it.kids.concat(it.forked).reduce(function (m, c) { return Math.max(m, right(c)); }, it.x + it.w + (it.shut ? SPILL : 0)); }
  function family(root, top) {
    var bottom = tree(root, top), taken = cover(root, []), floor = root.y + root.h + SIB;
    root.forked.forEach(function (f) {
      tree(f, floor); f.x = root.x + INDENT;
      var mine = cover(f, []), down = 0, again = true;
      while (again) { again = false; mine.forEach(function (m) { taken.forEach(function (t) { if (m[0] < t[2] && m[2] > t[0] && m[1] + down < t[3] + SIB && m[3] + down + SIB > t[1]) { down = t[3] + SIB - m[1]; again = true; } }); }); }
      shift(f, 0, down);
      mine.forEach(function (m) { taken.push([m[0], m[1] + down, m[2], m[3] + down]); });
      floor = f.y + f.h + SIB;
    });
    return taken.reduce(function (m, t) { return Math.max(m, t[3]); }, bottom);
  }
  function measure(blocks, k) {
    if (!blocks.length) return { w: W + 2 * PAD, h: HEAD, cols: [] };
    var n = Math.min(k, blocks.length), w = [], h = [], i;
    for (i = 0; i < n; i++) { w.push(0); h.push(-SESS); }
    blocks.forEach(function (b, j) { w[j % n] = Math.max(w[j % n], b.w); h[j % n] += SESS + b.h; });
    return { w: 2 * PAD + w.reduce(add) + BLOCK * (n - 1), h: HEAD + GAP + Math.max.apply(null, h) + PAD, cols: w };
  }
  function add(a, b) { return a + b; }
  function packed(sizes, limit) {
    var at = [], x = 0, y = 0, row = 0, width = 0, n = 0;
    sizes.forEach(function (s) { if (n && x + s.w > limit) { y += row + ROW; x = row = n = 0; } at.push([x, y]); x += s.w + TREE; row = Math.max(row, s.h); width = Math.max(width, x - TREE); n++; });
    return { at: at, w: width, h: y + row };
  }
  function two(v) { return Math.round(v * 100) / 100; }
  function best(sizes, view, previous) {
    var widest = Math.max.apply(null, sizes.map(function (s) { return s.w; })), total = sizes.map(function (s) { return s.w; }).reduce(add) + TREE * (sizes.length - 1), b = null;
    function rate(limit) { var p = packed(sizes, limit); return { limit: limit, score: Math.min(1, (view.w - 2 * view.pad) / (p.w + 60), (view.h - 2 * view.pad) / p.h), aspect: Math.abs(Math.log(p.w / p.h) - Math.log(view.w / view.h)) }; }
    for (var i = 0; i <= 48; i++) { var c = rate(widest + (total - widest) * i / 48); if (!b || two(c.score) > two(b.score) || two(c.score) === two(b.score) && c.aspect < b.aspect) b = c; }
    if (previous >= widest && previous <= total + 1) { var p = rate(previous); if (p.score >= b.score * .75) return p; }
    return b;
  }
  Layout.prototype.place = function (r) {
    var me = this;
    if (!this.roots.length) { this.extent = null; return; }
    var blocks = this.roots.map(function (root) { return root.kids.filter(function (c) { return !c.origin; }).map(function (c) { var h = family(c, 0), w = right(c) - c.x; shiftAll(c, -c.x, 0); return { it: c, w: w, h: h }; }); });
    var most = Math.max(1, Math.min(12, Math.max.apply(null, blocks.map(function (b) { return b.length; })))), id = [r.view.w, r.view.h, r.path].join(), was = this.packs[id] || {}, b = null, prev = null;
    for (var k = 1; k <= most; k++) {
      var c = best(blocks.map(function (x) { return measure(x, k); }), r.view, k === was.cols ? was.limit : 0); c.cols = k;
      if (!b || two(c.score) > two(b.score) || two(c.score) === two(b.score) && c.aspect < b.aspect) b = c;
      if (k === was.cols) prev = c;
    }
    if (prev && prev.score >= b.score * .75) b = prev;   // 앱은 .93. 예시에서는 칸 하나가 늘 때 판이 덜 뒤바뀌게 더 붙든다
    this.packs[id] = b;
    this.roots.forEach(function (root, i) {
      var list = blocks[i], n = Math.min(b.cols, list.length), cols = measure(list, b.cols).cols, x = [], y = [];
      for (var c = 0; c < n; c++) { x.push(PAD + cols.slice(0, c).reduce(add, 0) + BLOCK * c); y.push(HEAD + GAP); }
      list.forEach(function (bl, j) { shiftAll(bl.it, x[j % n], y[j % n]); y[j % n] += bl.h + SESS; });
    });
    var pack = packed(this.roots.map(function (root) { me.settle(root); return { w: root.fw, h: root.fh }; }), b.limit);
    this.roots.forEach(function (root, i) { shift(root, pack.at[i][0], pack.at[i][1]); });
    this.settleAll();
  };
  Layout.prototype.settleAll = function () {
    var e = [1e9, 1e9, -1e9, -1e9];
    this.roots.forEach(function (r) { this.settle(r); e = [Math.min(e[0], r.ax), Math.min(e[1], r.ay), Math.max(e[2], r.ax + r.fw), Math.max(e[3], r.ay + r.fh)]; }, this);
    this.extent = e;
  };
  /** 손으로 옮긴 만큼을 더해 실제 자리를 정한다. 칸은 머리 아래·왼쪽 테 안쪽에서 멈추고, 넘치면 프레임이 커진다. */
  Layout.prototype.settle = function (root) {
    var sh = this.shifts, s = sh[root.k] || [0, 0], w = W + 2 * PAD, h = HEAD;
    root.fx = root.x; root.fy = root.y; root.ax = root.x + s[0]; root.ay = root.y + s[1];
    function walk(it, cx, cy) {
      var s = sh[it.k] || [0, 0];
      it.fx = it.x + cx; it.fy = it.y + cy;
      it.ax = Math.max(it.fx + s[0], root.ax + PAD); it.ay = Math.max(it.fy + s[1], root.ay + HEAD + GAP);
      w = Math.max(w, it.ax + it.w + (it.shut ? SPILL : 0) + PAD - root.ax); h = Math.max(h, it.ay + it.h + PAD - root.ay);
      it.kids.forEach(function (c) { if (!c.origin) walk(c, it.ax - it.x, it.ay - it.y); });
      it.forked.forEach(function (f) { walk(f, it.ax - it.x, it.ay - it.y); });
    }
    root.kids.forEach(function (c) { if (!c.origin) walk(c, root.ax - root.x, root.ay - root.y); });
    root.w = root.fw = w; root.fh = h;
  };

  // ───────────── 글 재기 ─────────────
  var ruler = document.createElement('canvas').getContext('2d'), widths = {}, cuts = {}, boards = [];
  function font(size, weight, mono) { return weight + ' ' + size + 'px ' + (mono ? MONO : UI); }
  function wide(t, size, weight, mono) {
    var key = weight + (mono ? 'm' : '') + t, w = widths[key];
    if (w == null) { ruler.font = font(100, weight, mono); w = widths[key] = ruler.measureText(t).width; }
    return w * size / 100;
  }
  function cut(t, size, weight, room, mono) {
    if (wide(t, size, weight, mono) <= room + .5) return t;
    var key = weight + '|' + Math.round(room / size * 20) + '|' + t;
    if (cuts[key] != null) return cuts[key];
    var a = 0, b = t.length;
    while (a < b) { var m = (a + b + 1) >> 1; if (wide(t.slice(0, m).trimEnd() + '…', size, weight, mono) <= room) a = m; else b = m - 1; }
    return cuts[key] = a ? t.slice(0, a).trimEnd() + '…' : '';
  }
  function remeasure() { widths = {}; cuts = {}; boards.forEach(function (b) { b.dirty = true; }); }
  function loadFonts(text) {
    if (!document.fonts || !document.fonts.load) return;
    Promise.all([400, 500, 600].map(function (w) { return document.fonts.load(w + ' 14px "Pretendard Variable"', text); })).then(remeasure, function () {});
    if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', remeasure);
  }

  // ───────────── 판 하나(MapCanvas + MapPainter) ─────────────
  function detail(z) { return z >= .72 ? 3 : z >= .46 ? 2 : z >= .27 ? 1 : 0; }
  function ease(t) { t = Math.max(0, Math.min(1, t)); return 1 - Math.pow(1 - t, 3); }
  function glide(t) { t = Math.max(0, Math.min(1, t)); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function fade(hex, a) { return 'rgba(' + parseInt(hex.slice(1, 3), 16) + ',' + parseInt(hex.slice(3, 5), 16) + ',' + parseInt(hex.slice(5, 7), 16) + ',' + a + ')'; }

  function Board(canvas) {
    this.el = canvas; this.g = canvas.getContext('2d', { alpha: false });
    this.lay = new Layout(); this.rules = { filter: null, path: null, open: {}, matches: null, view: { w: 0, h: 0, pad: 48 } };
    this.graph = world(); this.w = this.h = 0; this.z = 1; this.px = this.py = 0;
    this.sel = null; this.hover = null; this.now = 0; this.cam = null; this.goal = null; this.gone = []; this.lod = null; this.fitted = true; this.dirty = true;
    this.changed = function () {}; this.moved = function () {};
    boards.push(this);
  }
  var B = Board.prototype;
  B.find = function (k) { var f = null; each(this.graph, function (n) { if (n.k === k) f = n; }); return f; };
  B.size = function () {
    var w = this.el.clientWidth, h = this.el.clientHeight, d = Math.min(3, window.devicePixelRatio || 1);
    if (!w || !h || w === this.w && h === this.h && d === this.d) return false;
    var first = !this.w, cx = (this.w / 2 - this.px) / this.z, cy = (this.h / 2 - this.py) / this.z;
    this.w = w; this.h = h; this.d = d; this.el.width = Math.round(w * d); this.el.height = Math.round(h * d);
    this.rules.view = { w: w, h: h, pad: Math.min(48, Math.round(w * .045)) };
    this.px = w / 2 - cx * this.z; this.py = h / 2 - cy * this.z;
    this.refresh(false); if (first || this.fitted) this.fit(null, false);
    return true;
  };
  /** 그래프나 규칙이 바뀌었다: 다시 짜고, 자리가 바뀐 칸은 미끄러지고, 새 칸은 옅게 나타난다. */
  B.refresh = function (move, anchor) {
    var old = this.lay.by, me = this, keep = anchor && old[anchor], now = this.now, was = {};
    Object.keys(old).forEach(function (k) { was[k] = old[k]; });
    this.lay.build(this.graph, this.rules);
    var by = this.lay.by, dx = 0, dy = 0;
    if (keep && by[anchor]) { dx = by[anchor].ax - keep.ax; dy = by[anchor].ay - keep.ay; this.px -= dx * this.z; this.py -= dy * this.z; }
    this.lay.items.forEach(function (it) {
      var o = was[it.k];
      if (o) { it.sx = it.ox = o.sx + dx; it.sy = it.oy = o.sy + dy; it.born = o.born; it.flash = o.flash; it.flashAt = o.flashAt; it.sfw = it.ofw = o.sfw; it.sfh = it.ofh = o.sfh; delete was[it.k]; }
      else { it.sx = it.ox = it.ax; it.sy = it.oy = it.ay; it.born = move ? now : -1e9; it.sfw = it.ofw = it.fw; it.sfh = it.ofh = it.fh; }
    });
    if (move) Object.keys(was).forEach(function (k) { var o = was[k]; if (o.n.kind !== 'project') { o.sx += dx; o.sy += dy; o.dead = now; me.gone.push(o); } });
    this.moveAt = move && !reduce ? now : -1e9;
    if (this.sel && !by[this.sel]) this.sel = null;
    this.step(); this.dirty = true; this.changed();
  };
  B.set = function (k, o) {
    var n = this.find(k); if (!n) return;
    var before = n.state;
    for (var i in o) n[i] = o[i];
    if (o.state && o.state !== before) { this.refresh(true); var it = this.lay.by[k]; if (it && !reduce) { it.flash = fore(tone(n)); it.flashAt = this.now; } } else { this.dirty = true; if (o.kids) this.refresh(true); }
  };
  B.add = function (k, n) { var p = this.find(k); if (p && !this.find(n.k)) { p.kids.push(n); this.refresh(true); } };
  B.drop = function (k) { each(this.graph, function (n, up) { if (n.k === k && up) up.kids = up.kids.filter(function (c) { return c !== n; }); }); this.refresh(true); };

  // 카메라
  B.frame = function (r, most) {
    var v = this.rules.view, w = r[2] - r[0], h = r[3] - r[1], z = Math.max(MINZ, Math.min(MAXZ, most || 1, (v.w - 2 * v.pad) / (w + 60), (v.h - 2 * v.pad) / h));
    return { z: z, x: r[0] + w / 2 + 30, y: r[1] + h / 2 };
  };
  B.fit = function (r, move, ms) { r = r || this.lay.extent; if (!r) return; var f = this.frame(r); this.look(f.z, f.x, f.y, move === false ? 0 : ms || 340); this.fitted = r === this.lay.extent; };
  B.around = function (keys, move, ms, most) {
    var by = this.lay.by, r = [1e9, 1e9, -1e9, -1e9];
    keys.forEach(function (k) { var i = by[k]; if (i) r = [Math.min(r[0], i.ax), Math.min(r[1], i.ay), Math.max(r[2], i.ax + i.w), Math.max(r[3], i.ay + (i.fh || i.h))]; });
    if (r[2] < 0) return;
    var f = this.frame(r, most); this.look(f.z, f.x, f.y, move === false ? 0 : ms || 340);
  };
  B.look = function (z, x, y, ms) {
    this.fitted = false; this.goal = null;
    if (!ms || reduce) { this.cam = null; this.z = z; this.px = this.w / 2 - x * z; this.py = this.h / 2 - y * z; this.dirty = true; this.moved(); return; }
    var c = { z0: this.z, x0: (this.w / 2 - this.px) / this.z, y0: (this.h / 2 - this.py) / this.z, z1: z, x1: x, y1: y, at: this.now, ms: ms, f: ms > 400 ? glide : ease };
    // 배율이 바뀌면 화면의 한 점을 붙들고 다가간다(가운데만 옮기면 휘어 보인다).
    if (Math.abs(Math.log(c.z1 / c.z0)) > .06) { c.fx = (c.z1 * c.x1 - c.z0 * c.x0) / (c.z1 - c.z0); c.fy = (c.z1 * c.y1 - c.z0 * c.y0) / (c.z1 - c.z0); }
    this.cam = c;
  };
  B.zoomAt = function (x, y, z, smooth) {
    z = Math.max(MINZ, Math.min(MAXZ, z)); this.cam = null; this.fitted = false;
    if (smooth === false || reduce) { this.px = x - (x - this.px) / this.z * z; this.py = y - (y - this.py) / this.z * z; this.z = z; this.goal = null; this.dirty = true; this.moved(); }
    else this.goal = { x: x, y: y, z: z };
  };
  B.zoomBy = function (f) { this.zoomAt(this.w / 2, this.h / 2, (this.goal ? this.goal.z : this.z) * f); };
  B.pan = function (dx, dy) { this.cam = this.goal = null; this.fitted = false; this.px += dx; this.py += dy; this.dirty = true; this.moved(); };

  B.step = function () {
    var k = ease((this.now - this.moveAt) / 260);
    this.lay.items.forEach(function (it) { it.sx = it.ox + (it.ax - it.ox) * k; it.sy = it.oy + (it.ay - it.oy) * k; if (it.fw) { it.sfw = it.ofw + (it.fw - it.ofw) * k; it.sfh = it.ofh + (it.fh - it.ofh) * k; } });
  };
  /** 한 박자. 움직이는 것이 없으면 그리지 않는다. */
  B.tick = function (dt) {
    this.now += dt;
    var c = this.cam, live = false, now = this.now;
    if (c) {
      var t = (now - c.at) / c.ms, k = c.f(t), z = Math.exp(Math.log(c.z0) + (Math.log(c.z1) - Math.log(c.z0)) * k), x, y;
      if (c.fx != null) { x = c.fx + (c.x0 - c.fx) * c.z0 / z; y = c.fy + (c.y0 - c.fy) * c.z0 / z; } else { x = c.x0 + (c.x1 - c.x0) * k; y = c.y0 + (c.y1 - c.y0) * k; }
      if (t >= 1) { z = c.z1; x = c.x1; y = c.y1; this.cam = null; }
      this.z = z; this.px = this.w / 2 - x * z; this.py = this.h / 2 - y * z; live = true; this.moved();
    } else if (this.goal) {
      var g = this.goal, nz = g.z + (this.z - g.z) * Math.exp(-dt / 70), done = Math.abs(nz - g.z) < g.z * .002;
      if (done) nz = g.z;
      this.px = g.x - (g.x - this.px) / this.z * nz; this.py = g.y - (g.y - this.py) / this.z * nz; this.z = nz; if (done) this.goal = null; live = true; this.moved();
    }
    if (now - this.moveAt < 300) { this.step(); live = true; this.moved(); }
    var d = detail(this.z);
    if (this.lod == null) this.lod = { from: d, to: d, at: -1e9 };
    if (d !== this.lod.to) this.lod = { from: this.lod.to, to: d, at: reduce ? -1e9 : now };
    if (now - this.lod.at < 180) live = true;
    this.gone = this.gone.filter(function (o) { return now - o.dead < 220; });
    if (live || this.dirty || !reduce) { this.dirty = false; this.draw(); }
  };

  // 그리기
  B.draw = function () {
    var g = this.g, z = this.z, me = this, now = this.now, still = !this.cam && !this.goal, d = this.d, lay = this.lay;
    if (!this.w) return;
    var snap = still ? function (v) { return Math.round(v * d) / d; } : function (v) { return v; };
    var px = snap(this.px), py = snap(this.py);
    g.setTransform(d, 0, 0, d, 0, 0); g.globalAlpha = 1;
    if ('textRendering' in g) g.textRendering = 'geometricPrecision';
    g.fillStyle = C.bg; g.fillRect(0, 0, this.w, this.h);
    this.dots(px, py);
    var box = function (fill, stroke, lw, x, y, w, h, r) {
      var x0 = snap(x), y0 = snap(y), x1 = snap(x + w), y1 = snap(y + h), a = stroke ? lw / 2 : 0;
      g.beginPath(); g.roundRect(x0 + a, y0 + a, Math.max(0, x1 - x0 - 2 * a), Math.max(0, y1 - y0 - 2 * a), Math.max(0, Math.min(r, (y1 - y0) / 2)));
      if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.setLineDash([]); g.stroke(); }
    };
    this.box = box; this.snap = snap;
    var lift = Math.max(0, 19 - HEAD * z), fr = Math.max(4, 14 * z);
    // 프레임
    lay.roots.forEach(function (r) {
      var x = px + r.sx * z, y = py + r.sy * z - lift, w = r.sfw * z, h = r.sfh * z + lift, open = r.sfh > HEAD + 1;
      g.globalAlpha = me.alpha(r, true);
      box(open ? C.frame : C.head, null, 0, x, y, w, h, fr);
      if (open) { g.beginPath(); g.roundRect(snap(x), snap(y), snap(x + w) - snap(x), snap(y + HEAD * z + lift) - snap(y), [fr, fr, 0, 0]); g.fillStyle = C.head; g.fill(); }
      box(null, C.field, 1, x, y, w, h, fr);
      if (me.sel === r.k || me.hover === r.k) { g.beginPath(); g.roundRect(snap(x), snap(y), snap(x + w) - snap(x), HEAD * z + lift, open ? [fr, fr, 0, 0] : fr); g.fillStyle = me.sel === r.k ? fade(C.accent, .24) : 'rgba(243,243,243,.05)'; g.fill(); }
    });
    // 선
    var path = {}, at = this.sel && lay.by[this.sel];
    while (at) { path[at.k] = true; at = at.origin || at.parent; }
    var flow = [];
    g.lineCap = 'round'; g.lineJoin = 'round';
    lay.items.forEach(function (it) {
      var p = it.parent; if (!p || p.n.kind === 'project') return;
      var a = me.alpha(it), dim = me.dimmed(it), lit = path[it.k] && path[p.k], on = lively(it), s = new Path2D();
      elbow(s, px + (p.sx + p.w) * z, py + (p.sy + ATT) * z, px + it.sx * z, py + (it.sy + ATT) * z, z);
      g.globalAlpha = dim ? 1 : a; g.setLineDash([]);
      g.strokeStyle = dim ? fade(C.field, .38) : lit ? C.accent : on ? fade(C.busy, reduce ? .6 : .38) : C.field; g.lineWidth = lit ? 2 : on && !dim ? 1.5 : 1.25;
      g.stroke(s);
      if (on && !dim && !lit && !reduce) flow.push([s, a]);
    });
    lay.forks.forEach(function (f) {
      var o = f[0], t = f[1], x = px + (o.sx + 16) * z, y = py + (o.sy + drawn(o, z)) * z, ex = px + t.sx * z, ey = py + (t.sy + ATT) * z, dim = me.dimmed(o) || me.dimmed(t), lit = path[o.k] && path[t.k];
      g.globalAlpha = 1; g.lineCap = 'butt'; g.strokeStyle = dim ? fade(C.mute, .38) : lit ? C.accent : lively(t) ? C.busy : C.mute; g.lineWidth = lit ? 1.75 : 1.25; g.setLineDash([3.75, 3.75]); g.beginPath();
      if (t.sy >= o.sy + drawn(o, z) && t.sx >= o.sx && t.sx - o.sx <= 96) { var r = Math.min(8 * z, ex - x); g.moveTo(x, y); g.lineTo(x, ey - r); g.arcTo(x, ey, x + r, ey, r); g.lineTo(ex, ey); }
      else { var fx = px + o.sx * z, fy = py + (o.sy + drawn(o, z) - 18) * z, ty = py + (t.sy + drawn(t, z) - 18) * z; g.moveTo(fx, fy); g.bezierCurveTo(fx - 18 * z, fy + 6 * z, ex - 18 * z, ty, ex - 5 * z, ty); }
      g.stroke();
    });
    g.lineCap = 'round'; g.strokeStyle = C.busy; g.lineWidth = 1.6; g.setLineDash([2.4, 7.2]); g.lineDashOffset = -(now % 750) / 750 * 9.6;
    flow.forEach(function (f) { g.globalAlpha = f[1]; g.stroke(f[0]); });
    g.setLineDash([]); g.lineDashOffset = 0;
    // 칸
    this.gone.forEach(function (o) { me.node(o, px, py, 1 - (now - o.dead) / 220); });
    lay.items.forEach(function (it) { if (it !== me.drag) me.node(it, px, py, me.alpha(it)); });
    if (this.drag) this.node(this.drag, px, py, 1);
    g.globalAlpha = 1;
  };
  function lively(it) { return busy(it.n) || it.below.active > 0; }
  function drawn(it, z) { return detail(z) <= 1 ? Math.min(it.h, 2 * ATT) : it.h; }
  function elbow(p, ax, ay, bx, by, z) {
    p.moveTo(ax, ay);
    var dy = by - ay;
    if (bx - ax < 24 * z) { var reach = Math.max(40 * z, Math.abs(bx - ax) * .5); p.bezierCurveTo(ax + reach, ay, bx - reach, by, bx, by); return; }
    if (Math.abs(dy) < .5) { p.lineTo(bx, by); return; }
    var bus = ax + Math.min(COL / 2 * z, (bx - ax) / 2), r = Math.min(10 * z, Math.abs(dy) / 2, bus - ax, bx - bus);
    p.arcTo(bus, ay, bus, by, r); p.arcTo(bus, by, bx, by, r); p.lineTo(bx, by);
  }
  B.dimmed = function (it) { var m = this.rules.matches; return !!m && !m[it.k]; };
  B.alpha = function (it, frame) { var a = reduce ? 1 : Math.min(1, (this.now - it.born) / 260); return frame ? a : a * (this.dimmed(it) ? .3 : it.context ? .55 : 1); };
  B.dots = function (px, py) {
    var g = this.g, s = 24 * this.z; while (s < 14) s *= 2;
    var r = Math.max(.6, Math.min(1.15, .9 * Math.sqrt(this.z))), x0 = ((px % s) + s) % s, y0 = ((py % s) + s) % s;
    g.fillStyle = C.dot; g.beginPath();
    for (var y = y0; y < this.h + r; y += s) for (var x = x0; x < this.w + r; x += s) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); }
    g.fill();
  };
  B.text = function (t, size, weight, color, x, y, room, mono) {
    var g = this.g; if (room != null) { if (room < size * .8) return 0; t = cut(t, size, weight, room, mono); }
    g.font = font(size, weight, mono); g.fillStyle = color; g.fillText(t, x, this.snap(y)); return wide(t, size, weight, mono);
  };
  B.glyph = function (n, size, color, cx, cy) {
    var g = this.g, k = size / 16; g.save(); g.translate(cx - size / 2, cy - size / 2); g.scale(k, k);
    g.strokeStyle = color; g.lineWidth = Math.max(1.05, .85 / k); g.lineCap = g.lineJoin = 'round'; g.setLineDash([]); g.stroke(shape(n)); g.restore();
  };
  B.pillParts = function (it) { var b = it.bub, l = []; if (b.approval) l.push(['approval', b.approval, C.wait]); if (b.input) l.push(['input', b.input, C.wait]); if (b.failed) l.push(['failed', b.failed, C.bad]); if (b.running) l.push(['working', b.running, C.busy]); return l; };
  B.knob = function (it, z) {
    if (detail(z) === 0) { var s = Math.min(it.h * .5, 9 / z); return it.n.kind === 'project' ? [it.w - s - 8, (HEAD - s) / 2, s, s] : [it.w - s / 2, ATT - s / 2, s, s]; }
    var k = Math.max(z, .8) / z;
    if (it.shut) {
      var w = Math.ceil(18 + wide('+' + it.hidden, 12, 600) + this.pillParts(it).reduce(function (m, p) { return m + 21 + wide('' + p[1], 12, 600); }, 0)), project = it.n.kind === 'project';
      return [project ? it.w - (w + 10) * k : Math.min(it.w - 12 * k, it.w + SPILL + BLOCK - 8 - w * k), (project ? HEAD / 2 : ATT) - 11 * k, w * k, 22 * k];
    }
    return [it.w - 10 * k, ATT - 10 * k, 20 * k, 20 * k];
  };
  B.drawKnob = function (it, x, y, z, a) {
    var r = this.knob(it, z), g = this.g, me = this, s = Math.max(z, .8), rx = x + r[0] * z, ry = y + r[1] * z, rw = r[2] * z, rh = r[3] * z;
    g.globalAlpha = a;
    if (!it.shut) { var cx = this.snap(rx + rw / 2), cy = this.snap(ry + rh / 2), h = 4 * s; g.beginPath(); g.arc(cx, cy, rw / 2 - .5, 0, 7); g.fillStyle = C.card; g.fill(); g.strokeStyle = C.field; g.lineWidth = 1; g.stroke(); g.beginPath(); g.moveTo(cx - h, cy); g.lineTo(cx + h, cy); g.strokeStyle = C.sub; g.lineWidth = 1.5 * s; g.stroke(); return; }
    var b = it.bub, waits = b.approval + b.input;
    if (detail(z) === 0) { this.box(waits ? C.wait : b.failed ? C.bad : b.running ? C.busy : C.mute, C.bg, 1, rx, ry, rw, rh, rh); return; }
    this.box(C.card, waits ? C.wait : b.failed ? C.badEdge : C.edge, 1, rx, ry, rw, rh, rh);
    var size = 12 * s, base = ry + rh / 2 + size * .36, tx = rx + 9 * s;
    tx += this.text('+' + it.hidden, size, 600, C.sub, tx, base);
    this.pillParts(it).forEach(function (p) { tx += 6 * s; me.glyph(p[0], 11 * s, p[2], tx + 6 * s, ry + rh / 2); tx += 15 * s; tx += me.text('' + p[1], size, 600, p[2], tx, base); });
  };
  B.node = function (it, px, py, a) {
    var z = this.z, x = px + it.sx * z, y = py + it.sy * z, me = this, l = this.lod || { from: detail(z), to: detail(z), at: -1e9 }, k = Math.min(1, (this.now - l.at) / 160);
    if (a <= 0) return;
    var project = it.n.kind === 'project', w = (project ? it.sfw : it.w) * z;
    if (x > this.w + 40 || y > this.h + 40 || x + w + 170 < 0 || y + it.h * z + 20 < 0) return;
    function inside(d, alpha) { if (alpha > 0) { me.g.globalAlpha = a * alpha; if (project) me.header(it, x, y, z, d); else me.content(it, x, y, z, d, a * alpha); } }
    if (!project) this.cardBox(it, x, y, z, a);
    if (k < 1 && l.from !== l.to) { inside(l.from, 1 - k); inside(l.to, k); } else inside(l.to, 1);
    if (it.shut || it.has && l.to >= 2 && (this.hover === it.k || this.sel === it.k)) this.drawKnob(it, x, y, z, a);
    if (it.flash) {
      var t = this.now - it.flashAt - 120;
      if (t > 1100) it.flash = null;
      else { var e = Math.max(0, t / 1100); this.g.globalAlpha = a * (1 - e * e); this.box(null, it.flash, 2, x - 4, y - 4, w + 8, drawn(it, z) * z + 8, 10 * z + 4); }
    }
  };
  B.cardBox = function (it, x, y, z, a) {
    var n = it.n, t = tone(n), d = detail(z), w = it.w * z, h = drawn(it, z) * z, r = Math.max(3, 10 * z), g = this.g, back = C.card, edge = C.edge, lw = 1;
    g.globalAlpha = a;
    if (d >= 1) { this.box('rgba(0,0,0,.12)', null, 0, x - 1, y + 2.5 * z, w + 2, h + 1, r + 1); this.box('rgba(0,0,0,.275)', null, 0, x, y + z, w, h + .5, r); }
    if (d === 0) { back = soft(t === 'done' ? 'idle' : t); edge = t === 'idle' || t === 'done' ? C.edge : fore(t); }
    else if (needs(n)) { back = C.waitCard; edge = C.wait; lw = 1.5; }
    else if (t === 'bad') edge = C.badEdge;
    if (this.hover === it.k && this.sel !== it.k && !needs(n)) edge = C.hover;
    if (this.rules.matches && this.rules.matches[it.k] && this.sel !== it.k) { edge = C.accent; lw = 1.5; }
    this.box(back, edge, lw, x, y, w, h, r);
    if (this.sel === it.k) this.box(fade(C.accent, .24), null, 0, x, y, w, h, r);
  };
  B.content = function (it, x, y, z, d, a) {
    var n = it.n, g = this.g, t = tone(n), f = fore(t), w = it.w * z, cy = y + ATT * z, cr = 16 * z, cx = x + 28 * z, ring = d >= 3 ? cr + 3.5 * z : cr + Math.max(1.5, 2.5 * z), left = d >= 3 ? 54 * z : Math.max(54 * z, 28 * z + ring + 6);
    if (d === 0) { if (cr >= 4) this.glyph(n.state, cr * 1.05, f, cx, cy); return; }
    g.beginPath(); g.arc(cx, cy, cr, 0, 7); g.fillStyle = soft(t); g.fill();
    this.glyph(d === 1 ? n.state : n.kind, Math.max(9, 15 * z), t === 'idle' ? C.sub : f, cx, cy);
    if (t === 'busy') {
      var thick = Math.max(1.25, 2 * z), s = reduce ? 0 : (this.now % 1600) / 1600 * Math.PI * 2;
      g.lineWidth = thick; g.strokeStyle = C.busySoft; g.beginPath(); g.arc(cx, cy, ring, 0, 7); g.stroke();
      g.strokeStyle = C.busy; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, ring, s - Math.PI / 2, s + Math.PI * .05); g.stroke();
    }
    var end = w - 12 * z, titleEnd = it.shut ? Math.min(end, this.knob(it, z)[0] * z - 4) : end, tx = x + left;
    if (d === 1) { var sz = Math.max(12, 13 * z); this.text(n.title, sz, 600, C.text, tx, cy + sz * .36, titleEnd - left); return; }
    if (d === 2) {
      var ts = Math.max(14 * z, 12.5), ss = Math.max(12 * z, 11.5), top = y + 12 * z + ts * .95;
      this.text(n.title, ts, 600, C.text, tx, top, titleEnd - left); this.state(n, tx, top + ss * 1.45, end - left, ss, f, false); return;
    }
    var r1 = y + 27 * z, r2 = y + 48 * z, r3 = y + 70 * z, tr = titleEnd;
    if (needs(n)) {
      var lab = L('응답 필요', 'Needs you'), pw = wide(lab, 11.5 * z, 600) + 16 * z;
      this.box(C.wait, null, 0, x + titleEnd - pw, r1 - 14.5 * z, pw, 19 * z, 99); this.text(lab, 11.5 * z, 600, C.onWait, x + titleEnd - pw + 8 * z, r1 - .8 * z); tr = titleEnd - pw - 8 * z;
    } else {
      var rt = runtime(n, this.now / 60000), rw = rt ? wide(rt, 12 * z, 400) : 0;
      if (rt) { this.text(rt, 12 * z, 400, C.mute, x + titleEnd - rw, r1); tr = titleEnd - rw - 10 * z; }
    }
    this.text(n.title, 14 * z, 600, C.text, tx, r1, tr - left);
    var room = end - left, b = it.below, live = b.active > 0, bt = '';
    if (live) bt = L(b.active + '개 실행 중', b.active + ' running');
    else if (b.agents && b.tasks) bt = L('하위 ' + (b.agents + b.tasks), b.agents + b.tasks + ' below');
    else if (b.agents) bt = L('에이전트 ' + b.agents, b.agents + (b.agents > 1 ? ' agents' : ' agent')); else if (b.tasks) bt = L('작업 ' + b.tasks, b.tasks + (b.tasks > 1 ? ' tasks' : ' task'));
    if (bt) { var bw = wide(bt, 12 * z, live ? 500 : 400), bx = x + end - bw; if (live) this.glyph('working', 9 * z, C.busy, bx - 9 * z, r2 - 4.2 * z); this.text(bt, 12 * z, live ? 500 : 400, live ? C.busy : C.mute, bx, r2); room = bx - x - (live ? 16 : 10) * z - left; }
    this.state(n, tx, r2, room, 12 * z, f, true);
    var tl = line(n), mono = n.kind === 'task' && !n.sum && n.cmd && n.state !== 'failed';
    if (tl) this.text(tl, (mono ? 12 : 12.5) * z, 400, C.sub, tx, r3, end - left, mono);
  };
  B.state = function (n, x, y, room, size, color, model) {
    var gs = size * .92, t = STATE[n.state] + (n.exit ? L(' (종료 코드 ' + n.exit + ')', ' (exit ' + n.exit + ')') : '');
    this.glyph(n.state, gs, color, x + gs / 2, y - size * .36);
    x += gs + size * .45; room -= gs + size * .45;
    var w = this.text(t, size, 500, color, x, y, room);
    if (!model || !n.model) return;
    var gap = size * .85, dot = wide('·', size, 400), mw = wide(n.model, size, 500);
    if (w + gap * 2 + dot + mw > room) return;
    this.text('·', size, 400, C.mute, x + w + gap, y); this.text(n.model, size, 500, C.model, x + w + gap * 2 + dot, y);
  };
  B.header = function (it, x, y, z, d) {
    var n = it.n, lift = Math.max(0, 19 - HEAD * z), top = y - lift, bh = HEAD * z + lift, ic = Math.max(11, 17 * z), size = Math.max(12, 15 * z), left = Math.max(7, PAD * z) + ic + Math.max(6, 10 * z), w = it.sfw * z;
    var rt = w - Math.max(8, 52 * z); if (it.shut) rt = this.knob(it, z)[0] * z - Math.max(6, 42 * z);
    var room = Math.max(1, rt - left), mid = top + bh / 2, base = d === 3 ? y + 25.5 * z : mid + size * .36, ps = d === 3 ? 12 * z : Math.max(12 * z, 11), me = this;
    this.glyph('project', ic, C.accent, x + left - ic * .5 - Math.max(6, 10 * z), d === 3 ? y + 28 * z : mid);
    var ss = n.kids.filter(function (c) { return c.kind === 'session'; }).length, waits = it.below.input + it.below.approval;
    var parts = [[L('세션 ' + ss, ss + (ss > 1 ? ' sessions' : ' session')), 400, C.sub]];
    if (it.below.active) parts.push([L(it.below.active + '개 실행 중', it.below.active + ' running'), 500, C.busy]);
    if (waits) parts.push([L(waits + '개 응답 필요', waits + (waits > 1 ? ' need you' : ' needs you')), 500, C.wait]);
    var gap = ps * 1.1, name = wide(n.title, size, 600);
    function taken() { return parts.length ? gap * 1.4 + gap * (parts.length - 1) + parts.reduce(function (m, p) { return m + wide(p[0], ps, p[1]); }, 0) : 0; }
    while (parts.length && taken() > room - Math.min(name + 2, room * .6)) parts.shift();
    var tx = x + left; tx += this.text(n.title, size, 600, C.text, tx, base, room - taken()) + gap * 1.4;
    parts.forEach(function (p, i) { if (i) { me.text('·', ps, 400, C.mute, tx + gap / 2 - wide('·', ps, 400) / 2, base); tx += gap; } tx += me.text(p[0], ps, p[1], p[2], tx, base); });
    if (d === 3) this.text(n.cwd, 12 * z, 400, C.sub, x + left, y + 44.5 * z, room);
    else if (d > 0) { var cs = Math.max(12 * z, 11), at = x + left + room - wide(n.cwd, cs, 400); if (at > tx + 24) this.text(n.cwd, cs, 400, C.sub, at, base); }
  };
  B.hit = function (sx, sy) {
    var x = (sx - this.px) / this.z, y = (sy - this.py) / this.z, list = this.lay.items, z = this.z, pad = 4 / z;
    for (var i = list.length - 1; i >= 0; i--) {
      var it = list[i], lx = x - it.sx, ly = y - it.sy;
      if (it.has && (it.shut || detail(z) >= 2 && (this.hover === it.k || this.sel === it.k))) { var k = this.knob(it, z); if (lx > k[0] - pad && lx < k[0] + k[2] + pad && ly > k[1] - pad && ly < k[1] + k[3] + pad) return { it: it, knob: true }; }
      if (lx >= 0 && ly >= 0 && lx <= it.w && ly <= drawn(it, z)) return { it: it };
    }
    return null;
  };
  B.toggle = function (it) { this.rules.open[it.k] = !!it.shut; this.refresh(true, it.k); };
  B.counts = function () {
    var c = {}, r = this.rules; for (var f in FILTER) c[f] = 0;
    each(this.graph.filter(function (p) { return !r.path || p.k === r.path; }), function (n) { if (n.kind !== 'project') for (var f in FILTER) if (FILTER[f](n)) c[f]++; });
    return c;
  };

  // ───────────── 시계와 살아 있는 예시 ─────────────
  var ACTS = {
    s1: ['Edit · MapCanvas.cs', 'Read · MapLayout.cs', 'Bash · dotnet build', 'Edit · MapPainter.cs', 'Grep · DrawEdges'],
    a2: ['Bash · dotnet build -c Release', 'Bash · dotnet run -- --bench', 'Read · bench.txt'],
    a3: ['Grep · DrawingVisual', 'Read · MapPainter.cs', 'Grep · FormattedText'], a7: ['Read · MapMinimap.cs', 'Edit · MapMinimap.cs', 'Bash · dotnet test'], s2: ['Bash · git push origin main', 'Read · README.md']
  };
  /** 보이는 동안에만 가는 시계 하나를 판과 장면이 함께 쓴다. */
  function Clock(board, box, begin) {
    var me = this, raf = 0, last = 0, waits = [], first = true;
    this.seen = false; this.paused = false; this.now = 0;
    this.wait = function (ms, tok) { return new Promise(function (go) { waits.push({ at: me.now + ms, go: go, tok: tok }); }); };
    this.each = function () {};
    function beat(t) {
      raf = 0; if (!me.seen || document.hidden) { last = 0; return; }
      var dt = last ? Math.min(64, t - last) : 0; last = t;
      if (!me.paused) {
        me.now += dt;
        for (var i = 0; i < waits.length; i++) { var w = waits[i]; if (w.tok && w.tok.dead) waits.splice(i--, 1); else if (me.now >= w.at) { waits.splice(i--, 1); w.go(); } }
        life(dt);
      }
      board.tick(me.paused && !board.cam && !board.goal ? 0 : dt); me.each();
      raf = requestAnimationFrame(beat);
    }
    var next = 1500, turn = 0;
    function life(dt) {
      if (reduce || (next -= dt) > 0) return;
      next = 900 + (turn * 531 % 700); turn++;
      var ks = Object.keys(ACTS), k = ks[turn % ks.length], n = board.find(k);
      if (n && busy(n)) { n.act = ACTS[k][(ACTS[k].indexOf(n.act) + 1) % ACTS[k].length]; if (k === 'a3') n.state = turn % 2 ? 'tool' : 'working'; board.dirty = true; }
    }
    this.wake = function () { if (!raf && me.seen && !document.hidden) { last = 0; raf = requestAnimationFrame(beat); } };
    function look(v) { me.seen = v; if (v) { board.size(); if (first) { first = false; begin(); } me.wake(); } }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { look(e.isIntersecting && e.intersectionRatio > .2); }); if (me.saw) me.saw(me.seen); }, { threshold: [0, .21, .6] }).observe(box);
    else look(true);
    document.addEventListener('visibilitychange', me.wake);
    if ('ResizeObserver' in window) new ResizeObserver(function () { if (board.size()) { board.draw(); me.each(); } }).observe(board.el);
  }
  var words = '';
  each(world(), function (n) { words += n.title + (n.sum || '') + (n.act || '') + (n.model || '') + (n.cwd || '') + (n.cmd || ''); });
  loadFonts(words + Object.keys(STATE).map(function (k) { return STATE[k]; }).join('') + '0123456789시간분세션개실행중응답필요에이전트작업하위…·+()' + 'sessions running needs you h m agents tasks below');
  var NEW = function () { return node('a7', 'agent', L('미니맵 그리기', 'Draw the minimap'), 'working', { model: 'Sonnet 5.6', start: 0, act: 'Read · MapMinimap.cs' }); };

  // ───────────── 하이라이트 칸: 조작 없이 움직이는 그림 ─────────────
  if (card) (function () {
    card.querySelectorAll('noscript').forEach(function (n) { n.remove(); });
    var cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); card.appendChild(cv);
    var b = new Board(cv);
    function to(k, dx, dy, ms) { var i = b.lay.by[k], z = Math.max(.6, Math.min(.86, b.w / 560)); if (i) b.look(z, i.ax + dx, i.ay + dy, ms); }
    b.rules.path = 'ezer';
    var clock = new Clock(b, card, async function () {
      to('s1', 255, 90, 0);
      if (reduce) { b.tick(0); return; }
      for (;;) {
        await clock.wait(2200); b.add('s1', NEW());
        await clock.wait(2600); to('a2', 262, 50, 2200);
        await clock.wait(4200); b.set('a7', { state: 'done' });
        await clock.wait(1500); b.drop('a7'); to('s2', 230, -20, 2400);
        await clock.wait(4600); b.set('s2', { state: 'working', act: 'Bash · git push origin main' });
        await clock.wait(2600); to('s1', 255, 90, 2200);
        await clock.wait(2600); b.set('s2', { state: 'approval' });
      }
    });
  })();
  if (!demo) return;

  // ───────────── 만져 보는 데모 ─────────────
  function make(html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; }
  var SEG = [L('전체 보기', 'Overview'), L('가지', 'Branches'), L('응답 필요', 'Needs you'), L('경로별', 'By path')];
  var CAP = [
    L('프로젝트마다 프레임 하나. 다가가면 모델, 시간, 지금 하는 일까지 보입니다.', 'One frame per project. Move closer to see the model, the time and what it is doing.'),
    L('서브에이전트와 백그라운드 작업이 세션에서 가지로 뻗고, 끝나면 정리됩니다.', 'Sub-agents and background tasks branch off their session, and clear away when done.'),
    L('내 응답을 기다리는 세션은 보라색입니다. 미니맵을 누르면 바로 그 자리로 갑니다.', 'Sessions waiting for you are purple. Click the minimap to jump straight to them.'),
    L('경로별 보기에서는 프로젝트 하나만 크게 봅니다.', 'By path shows one project at a time, large.')];
  var CHIPS = [['sessions', 'session', L('세션', 'Sessions'), ''], ['running', 'working', L('실행 중', 'Running'), C.busy], ['agents', 'agent', L('에이전트', 'Agents'), ''], ['tasks', 'task', L('작업', 'Tasks'), ''],
    ['input', 'input', L('입력 대기', 'Input'), C.wait], ['approval', 'approval', L('승인 대기', 'Approval'), C.wait], ['done', 'done', L('완료', 'Done'), C.done], ['failed', 'failed', L('실패', 'Failed'), C.bad]];
  var CAPS = ['m9.6 1.6 4.8 4.8-1.7.6-2.5 2.5-.5 3.3-6.5-6.5 3.3-.5L9 3.300zM6 10l-4.500 4.500', 'm14.500 1.500-5 5m0-3.800v3.800h3.800M1.500 14.500l5-5m0 3.800V9.500H2.700', 'M1.500 8h13', 'M3.200 2h9.600a1.200 1.200 0 0 1 1.200 1.200v9.600a1.200 1.200 0 0 1-1.200 1.200H3.200A1.200 1.200 0 0 1 2 12.800V3.200A1.200 1.200 0 0 1 3.200 2z', 'm2 2 12 12M14 2 2 14'];
  function tool(name, label, svg) { return '<button type="button" class="m-tool" data-do="' + name + '" aria-label="' + label + '" title="' + label + '">' + svg + '</button>'; }
  var stage = make('<div class="ezd-live"><div class="ezd-win m-win">' +
    '<div class="m-top"><span class="m-title">' + L('세션 지도', 'Session map') + '</span><span class="caps" aria-hidden="true">' + CAPS.map(function (p) { return '<i>' + icon(p, 14) + '</i>'; }).join('') + '</span></div>' +
    '<div class="m-bar"><div class="m-chips" role="group" aria-label="' + L('누르면 이것만 걸러 봅니다', 'Click to show only these') + '">' + CHIPS.map(function (c, i) {
      return (i === 4 ? '<i class="m-line"></i>' : '') + '<button type="button" class="m-chip" data-f="' + c[0] + '" aria-pressed="false"' + (c[3] ? ' style="--c:' + c[3] + '"' : '') + '>' + icon(c[1], 13, 1.15) + '<span>' + c[2] + '</span><b>0</b></button>'; }).join('') + '</div>' +
      '<div class="m-find" hidden>' + icon('search', 13, 1.2) + '<input type="text" maxlength="60" spellcheck="false" autocomplete="off" aria-label="' + L('지도에서 찾기', 'Find on the map') + '" placeholder="' + L('이름·요약·모델로 찾기', 'Find by name, summary, model') + '"><small></small></div>' + tool('find', L('찾기', 'Find'), icon('search', 14)) + '</div>' +
    '<div class="m-paths"><div class="m-seg" role="group" aria-label="' + L('지도 보기', 'Map view') + '"><button type="button" data-by="0" aria-pressed="true">' + L('모든 경로', 'All paths') + '</button><button type="button" data-by="1" aria-pressed="false">' + L('경로별', 'By path') + '</button></div><div class="m-list" role="group" aria-label="' + L('경로', 'Path') + '" hidden></div></div>' +
    '<div class="m-board"><canvas tabindex="0" role="application" aria-label="' + demo.getAttribute('aria-label').replace(/"/g, '&quot;') + '"></canvas>' +
      '<div class="m-corner"><div class="m-float m-mini"><canvas aria-hidden="true"></canvas><i class="m-tap"></i></div><div class="m-float m-zoom">' + tool('out', L('축소 (−)', 'Zoom out (−)'), icon('M3 8h10', 14, 1.2)) + '<button type="button" class="m-pct" data-do="one" title="100%"></button>' + tool('in', L('확대 (+)', 'Zoom in (+)'), icon('M3 8h10M8 3v10', 14, 1.2)) + '<i class="m-line"></i>' + tool('fit', L('전체 맞춤', 'Fit all'), icon('M4.700 2.500H3A1.500 1.500 0 0 0 1.500 4V5.500M11.300 2.500H13A1.500 1.500 0 0 1 14.500 4V5.500M4.700 13.500H3A1.500 1.500 0 0 1 1.500 12V10.500M11.300 13.500H13A1.500 1.500 0 0 0 14.500 12V10.500M4.700 5.700h6.600v4.600H4.700z', 15)) + '</div></div>' +
      '<div class="m-none" hidden><b>' + L('조건에 맞는 것이 없습니다', 'Nothing matches the filter') + '</b></div></div>' +
    '</div><div class="ezd-ctl"><div class="seg" role="group" aria-label="' + L('데모 장면', 'Demo scenes') + '">' + SEG.map(function (s, i) { return '<button type="button" data-scene="' + i + '" aria-pressed="false"><i></i><span>' + s + '</span></button>'; }).join('') + '</div><button type="button" class="play"></button></div>' +
    '<p class="ezd-cap"></p><p class="ezd-fine">' + (matchMedia('(hover: none)').matches ? L('직접 만져 보세요. 두 손가락으로 확대하고, 칸을 누르거나 옆으로 끌어 보세요. 예시 데이터입니다.', 'Try it yourself: pinch to zoom, tap a card or drag sideways. Sample data.')
      : L('직접 만져 보세요. 빈 곳이나 칸을 끌고, <kbd>Ctrl</kbd>+휠로 확대합니다(앱에서는 휠만). 예시 데이터입니다.', 'Try it yourself: drag the canvas or a card, and zoom with <kbd>Ctrl</kbd>+wheel (just the wheel in the app). Sample data.')) + '</p></div>');
  demo.querySelectorAll('noscript').forEach(function (n) { n.remove(); });
  demo.appendChild(stage);
  var $ = function (q) { return stage.querySelector(q); }, $$ = function (q) { return Array.prototype.slice.call(stage.querySelectorAll(q)); };
  var win = $('.m-win'), cv = $('.m-board>canvas'), mini = $('.m-mini canvas'), miniBox = $('.m-mini'), cap = $('.ezd-cap'), play = $('.play'), find = $('.m-find'), input = $('.m-find input'), listEl = $('.m-list'), tapEl = $('.m-tap');
  var b = new Board(cv), byPath = false, lastPath = null;

  // 머리의 수·경로 단추·미니맵
  b.changed = function () {
    var c = b.counts();
    $$('.m-chip').forEach(function (e) { var f = e.getAttribute('data-f'), n = c[f], on = b.rules.filter === f, t = e.querySelector('b'); if (t.textContent !== '' + n) t.textContent = n; e.classList.toggle('zero', !n); e.disabled = !n && !on; e.setAttribute('aria-pressed', on); });
    $$('[data-by]').forEach(function (e) { e.setAttribute('aria-pressed', (e.getAttribute('data-by') === '1') === byPath); });
    listEl.hidden = !byPath;
    if (byPath) {
      if (!listEl.childElementCount) b.graph.forEach(function (p) { var e = make('<button type="button" data-p="' + p.k + '"><span>' + p.title + '</span><b></b><em></em></button>'); listEl.appendChild(e); });
      $$('[data-p]').forEach(function (e) { var k = e.getAttribute('data-p'), s = b.lay.below[k], p = b.find(k), m = s.input + s.approval ? 'input' : s.active ? 'working' : ''; e.setAttribute('aria-pressed', k === b.rules.path); e.querySelector('b').textContent = p.kids.length; if (e.mark !== m) { e.mark = m; e.querySelector('em').innerHTML = m ? icon(m, 11, 1.3) : ''; e.querySelector('em').style.color = m === 'input' ? C.wait : C.busy; } });
    }
    $('.m-none').hidden = b.lay.items.length > 0; $('.m-corner').hidden = !b.lay.items.length;
    if (b.rules.matches) $('.m-find small').textContent = Object.keys(b.rules.matches).length;
    drawMini();
  };
  var pct = $('.m-pct'), mg = mini.getContext('2d'), map = null;
  b.moved = function () { var t = Math.round((b.goal ? b.goal.z : b.z) * 100) + '%'; if (pct.textContent !== t) pct.textContent = t; drawMini(); };
  function drawMini() {
    var e = b.lay.extent; if (!e || !b.w) return;
    var v = [-b.px / b.z, -b.py / b.z, (b.w - b.px) / b.z, (b.h - b.py) / b.z], all = v[0] <= e[0] && v[1] <= e[1] && v[2] >= e[2] && v[3] >= e[3];
    miniBox.classList.toggle('off', all);
    var w = 192, h = 120, d = Math.min(3, window.devicePixelRatio || 1); if (mini.width !== w * d) { mini.width = w * d; mini.height = h * d; }
    var gx = (e[2] - e[0]) * .06 + 40, gy = (e[3] - e[1]) * .06 + 40, x0 = e[0] - gx, y0 = e[1] - gy, ew = e[2] - e[0] + 2 * gx, eh = e[3] - e[1] + 2 * gy, s = Math.min((w - 16) / ew, (h - 16) / eh), ox = (w - ew * s) / 2 - x0 * s, oy = (h - eh * s) / 2 - y0 * s;
    map = { s: s, ox: ox, oy: oy };
    mg.setTransform(d, 0, 0, d, 0, 0); mg.clearRect(0, 0, w, h);
    function r(x, y, ww, hh, rad, f) { mg.beginPath(); mg.roundRect(x * s + ox, y * s + oy, Math.max(2, ww * s), Math.max(1.5, hh * s), rad); mg.fillStyle = f; mg.fill(); }
    b.lay.roots.forEach(function (it) { r(it.sx, it.sy, it.sfw, it.sfh, 1.5, b.sel === it.k ? fade(C.accent, .3) : C.head); });
    b.lay.items.forEach(function (it) { if (it.n.kind === 'project') return; var t = tone(it.n); r(it.sx, it.sy, it.w, it.h, 1, b.sel === it.k ? C.accent : t === 'busy' ? C.busy : t === 'wait' ? C.wait : t === 'bad' ? C.bad : C.field); });
    var a = [Math.max(1, v[0] * s + ox), Math.max(1, v[1] * s + oy), Math.min(w - 1, v[2] * s + ox), Math.min(h - 1, v[3] * s + oy)];
    if (a[2] > a[0] && a[3] > a[1]) { mg.beginPath(); mg.roundRect(Math.round(a[0]) + .75, Math.round(a[1]) + .75, Math.max(2, Math.round(a[2] - a[0]) - 1.5), Math.max(2, Math.round(a[3] - a[1]) - 1.5), 3); mg.fillStyle = fade(C.accent, .1); mg.fill(); mg.strokeStyle = C.accent; mg.lineWidth = 1.5; mg.stroke(); }
  }
  function view(on, path, ms) {
    byPath = on;
    if (on) lastPath = path || lastPath || (b.sel && rootOf(b.sel)) || 'ezer';
    b.rules.path = on ? lastPath : null; b.sel = null; b.refresh(false); b.fit(null, false);
    if (!reduce) { cv.classList.remove('swap'); void cv.offsetWidth; cv.classList.add('swap'); }
  }
  function rootOf(k) { var u = b.lay.up; while (u[k]) k = u[k]; return k; }
  function filter(f) { b.rules.filter = b.rules.filter === f ? null : f; b.refresh(true); b.fit(null, true, 340); }
  function search(q) {
    var ws = q.toLowerCase().split(/\s+/).filter(Boolean), m = null;
    if (ws.length) { m = {}; each(b.graph, function (n) { var t = [n.title, n.sum, n.act, n.model, n.cwd, n.cmd, STATE[n.state]].join(' ').toLowerCase(); if (ws.every(function (w) { return t.indexOf(w) >= 0; })) m[n.k] = true; }); }
    b.rules.matches = m; b.refresh(true); if (!m) $('.m-find small').textContent = '';
    var ks = m ? Object.keys(m).filter(function (k) { return b.lay.by[k]; }) : [];
    if (ks.length) b.around(ks, true, 340); else if (!m) b.fit();
  }
  function openFind(on) { find.hidden = !on; win.classList.toggle('finding', on); if (on) input.focus({ preventScroll: true }); else if (input.value || b.rules.matches) { input.value = ''; search(''); } }

  // ───────────── 손으로 만지기 ─────────────
  var touch = {}, press = null;
  function at(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * b.w / r.width, (e.clientY - r.top) * b.h / r.height]; }
  function fingers() { return Object.keys(touch).map(function (k) { return touch[k]; }); }
  function pinch() { var f = fingers(); return { d: Math.hypot(f[0][0] - f[1][0], f[0][1] - f[1][1]) || 1, x: (f[0][0] + f[1][0]) / 2, y: (f[0][1] + f[1][1]) / 2 }; }
  cv.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    var p = at(e), h = b.hit(p[0], p[1]);
    touch[e.pointerId] = p; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 흉내 낸 누름 */ }
    if (fingers().length === 2) { if (press && press.kind === 'drag') endDrag(); press = { kind: 'pinch', was: pinch() }; return; }
    b.cam = b.goal = null;
    press = { kind: h ? (h.knob ? 'knob' : 'node') : 'pan', it: h && h.it, x: p[0], y: p[1], lx: p[0], ly: p[1], mouse: e.pointerType === 'mouse' };
  });
  cv.addEventListener('pointermove', function (e) {
    var p = at(e);
    if (!touch[e.pointerId]) { if (e.pointerType === 'mouse') { var h = b.hit(p[0], p[1]); hover(h ? h.it.k : null); cv.style.cursor = h && h.knob ? 'pointer' : h ? 'default' : 'grab'; } return; }
    touch[e.pointerId] = p;
    if (!press) return;
    if (press.kind === 'pinch') { if (fingers().length < 2) return; var n = pinch(), w = press.was; b.pan(n.x - w.x, n.y - w.y); b.zoomAt(n.x, n.y, b.z * n.d / w.d, false); press.was = n; return; }
    if (!press.on && Math.hypot(p[0] - press.x, p[1] - press.y) > 4) {
      press.on = true;
      if (press.kind === 'node' && press.mouse) { press.kind = 'drag'; press.k = press.it.k; press.from = (b.lay.shifts[press.k] || [0, 0]).slice(); b.sel = press.k; b.moveAt = -1e9; b.step(); } else press.kind = 'pan';
      cv.style.cursor = 'grabbing';
    }
    if (!press.on) return;
    if (press.kind === 'drag') {
      b.drag = b.lay.by[press.k]; b.lay.shifts[press.k] = [press.from[0] + (p[0] - press.x) / b.z, press.from[1] + (p[1] - press.y) / b.z];
      b.lay.settleAll(); b.lay.items.forEach(function (it) { it.ox = it.ax; it.oy = it.ay; it.ofw = it.fw; it.ofh = it.fh; }); b.moveAt = -1e9; b.step(); b.dirty = true; b.fitted = false; b.moved();
    } else b.pan(p[0] - press.lx, p[1] - press.ly);
    press.lx = p[0]; press.ly = p[1];
  });
  function endDrag() { var it = b.lay.by[press.k]; b.drag = null; if (it) b.lay.shifts[press.k] = [it.ax - it.fx, it.ay - it.fy]; b.refresh(true, press.k); }
  function up(e) {
    if (!touch[e.pointerId]) return;
    delete touch[e.pointerId];
    var p = press; if (!p) return;
    if (p.kind === 'pinch') { if (!fingers().length) press = null; return; }
    if (p.kind === 'drag') endDrag();
    else if (!p.on && e.type === 'pointerup') { if (p.kind === 'knob') b.toggle(p.it); else { b.sel = p.kind === 'node' ? p.it.k : null; b.dirty = true; b.changed(); } }
    press = null; cv.style.cursor = '';
  }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointerleave', function () { hover(null); });
  function hover(k) { if (b.hover !== k) { b.hover = k; b.dirty = true; } }
  cv.addEventListener('dblclick', function (e) { var p = at(e), h = b.hit(p[0], p[1]); if (h && !h.knob) b.around([h.it.k], true, 420, 1.15); });
  // 그냥 휠은 페이지를 넘긴다. 확대는 Ctrl(⌘)+휠과 터치패드 오므리기.
  cv.addEventListener('wheel', function (e) {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault(); if (!live) go(true);
    var p = at(e), dy = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1); b.zoomAt(p[0], p[1], (b.goal ? b.goal.z : b.z) * Math.pow(Math.abs(dy) < 40 ? 1.01 : 1.0016, -dy));
  }, { passive: false });
  cv.addEventListener('keydown', function (e) {
    var m = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key];
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (m) b.pan(m[0], m[1]); else if (e.key === '+' || e.key === '=') b.zoomBy(1.25); else if (e.key === '-') b.zoomBy(.8); else if (e.key === '!' || e.key === '0') b.fit(); else if (e.key === 'Escape' && b.sel) { b.sel = null; b.dirty = true; } else return;
    e.preventDefault();
  });
  function jump(e, ms) { var r = mini.getBoundingClientRect(), x = (e.clientX - r.left) * 192 / r.width, y = (e.clientY - r.top) * 120 / r.height; if (map) b.look(b.z, (x - map.ox) / map.s, (y - map.oy) / map.s, ms); }
  mini.addEventListener('pointerdown', function (e) { try { mini.setPointerCapture(e.pointerId); } catch (x) { /* 흉내 낸 누름 */ } mini.on = true; jump(e, 340); });
  mini.addEventListener('pointermove', function (e) { if (mini.on && e.buttons) jump(e, 0); });
  ['pointerup', 'pointercancel'].forEach(function (n) { mini.addEventListener(n, function () { mini.on = false; }); });
  $$('.m-chip').forEach(function (e) { e.addEventListener('click', function () { filter(e.getAttribute('data-f')); }); });
  $$('[data-by]').forEach(function (e) { e.addEventListener('click', function () { var on = e.getAttribute('data-by') === '1'; if (on !== byPath) view(on); }); });
  listEl.addEventListener('click', function (e) { var p = e.target.closest('[data-p]'); if (p) view(true, p.getAttribute('data-p')); });
  $$('[data-do]').forEach(function (e) {
    e.addEventListener('click', function () { var d = e.getAttribute('data-do'); if (d === 'in') b.zoomBy(1.25); else if (d === 'out') b.zoomBy(.8); else if (d === 'fit') b.fit(); else if (d === 'one') b.zoomAt(b.w / 2, b.h / 2, 1); else openFind(find.hidden); });
  });
  input.addEventListener('input', function () { search(input.value); });
  input.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); openFind(false); cv.focus({ preventScroll: true }); } });

  // ───────────── 스스로 보여 주기 ─────────────
  var script = null, scene = -1, live = false, auto = !reduce, started = false, LONG = [7600, 8800, 9200, 7400], clock;
  function mark(i) {
    scene = i;
    $$('[data-scene]').forEach(function (e, n) { var l = e.querySelector('i'); e.setAttribute('aria-pressed', n === i); l.style.animation = 'none'; if (n === i && script && !reduce) { void l.offsetWidth; l.style.animation = 'ezd-run ' + LONG[i] + 'ms linear both'; } });
    if (i >= 0) { cap.textContent = CAP[i]; cap.classList.remove('in'); void cap.offsetWidth; cap.classList.add('in'); }
  }
  function reset() {
    b.graph = world(); b.rules.filter = b.rules.matches = null; b.rules.open = {}; b.lay.shifts = {}; b.sel = b.hover = null;
    if (!find.hidden) { input.value = ''; find.hidden = true; win.classList.remove('finding'); }
    byPath = false; b.rules.path = null;
  }
  var FAMILY = ['s1', 't1', 'a2', 'a3', 's4'];
  /** 좁은 화면에서는 가지 전체 대신 읽을 수 있는 만큼만 다가간다. */
  function near(keys, small, ms) { b.around(b.w > 700 ? keys : small, ms > 0, ms); }
  async function run(i, chained) {
    if (script) script.dead = true;
    var tok = script = { dead: false }; live = false; stage.classList.remove('live');
    if (!chained) { reset(); b.refresh(false); b.fit(null, false); if (i === 1) near(FAMILY, ['s1'], 0); }
    mark(i); buttons();
    if (reduce) { still(i); return; }
    if (i === 0) {
      if (chained) { reset(); b.refresh(true); b.fit(null, true, 900); }
      await clock.wait(chained ? 2600 : 1900, tok); near(FAMILY, ['s1'], 1900); await clock.wait(chained ? 5000 : 5700, tok);
    } else if (i === 1) {
      await clock.wait(700, tok); b.add('s1', NEW()); near(FAMILY.concat('a7'), ['a7'], 900);
      await clock.wait(2900, tok); b.set('a3', { state: 'done' }); near(FAMILY.concat('a7'), ['a2', 'a7'], 900);
      await clock.wait(2500, tok); b.set('a7', { state: 'done' }); near(FAMILY, ['a2'], 900);
      await clock.wait(2700, tok);
    } else if (i === 2) {
      await clock.wait(chained ? 500 : 1500, tok);
      if (chained) { near(['s1', 't1', 'a2'], ['s1'], 700); await clock.wait(900, tok); }
      else { near(['s1', 't1', 'a2'], ['s1'], 1000); await clock.wait(1200, tok); }
      tap('s2'); await clock.wait(260, tok); b.around(['s2'], true, 1500, 1.1); b.sel = null;
      await clock.wait(3300, tok); b.set('s2', { state: 'working', act: 'Bash · git push origin main' });
      await clock.wait(1700, tok); if (byPath) return; tap('s5'); await clock.wait(260, tok); b.around(['s5'], true, 1500, 1.1);
      await clock.wait(2300, tok);
    } else {
      await clock.wait(300, tok); view(true, 'site'); await clock.wait(2300, tok); view(true, 'shop'); await clock.wait(2500, tok); view(true, 'ezer'); await clock.wait(2300, tok);
    }
    if (auto) return run((i + 1) % 4, true);
    script = null; go(false);
  }
  function tap(k) { var i = b.lay.by[k]; if (!i || !map || miniBox.classList.contains('off')) return; var f = mini.clientWidth / 192; tapEl.style.left = 3 + ((i.ax + i.w / 2) * map.s + map.ox) * f + 'px'; tapEl.style.top = 3 + ((i.ay + i.h / 2) * map.s + map.oy) * f + 'px'; tapEl.classList.remove('on'); void tapEl.offsetWidth; tapEl.classList.add('on'); }
  function still(i) { script = null; if (i === 1) { b.add('s1', NEW()); near(FAMILY.concat('a7'), ['s1'], 0); } else if (i === 2) b.around(['s2'], false, 0, 1.1); else if (i === 3) view(true, 'shop'); go(false); }
  function go(byTouch) {
    live = true; auto = false; if (script) script.dead = true; script = null; clock.paused = false; stage.classList.add('live');
    if (byTouch) { b.cam = null; mark(-1); } else mark(scene);
    buttons();
  }
  function buttons() {
    var on = script && !clock.paused;
    play.innerHTML = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">' + (on ? '<path fill="currentColor" d="M4 3h2.600v10H4zM9.400 3H12v10H9.400z"/>' : '<path fill="currentColor" d="M4.500 2.700v10.600L13 8z"/>') + '</svg>';
    play.setAttribute('aria-label', on ? L('자동 재생 멈춤', 'Pause') : L('데모 재생', 'Play the demo')); play.hidden = reduce; stage.classList.toggle('paused', clock.paused);
  }
  function show() { if (!clock.seen) win.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); }
  play.addEventListener('click', function () { if (script) { clock.paused = !clock.paused; auto = true; buttons(); } else { auto = true; started = true; show(); run(Math.max(0, scene), false); } });
  $$('[data-scene]').forEach(function (e) { e.addEventListener('click', function () { auto = false; clock.paused = false; started = true; show(); run(+e.getAttribute('data-scene'), false); }); });
  win.addEventListener('pointerdown', function () { if (!live) go(true); }, true);
  win.addEventListener('focusin', function () { if (!live) go(true); });
  clock = new Clock(b, win, function () { if (started) return; started = true; if (reduce) { live = true; stage.classList.add('live'); mark(0); buttons(); } else run(0, false); });
  clock.saw = function (v) { stage.classList.toggle('away', !v); };
  b.size(); b.draw(); mark(0); buttons();
  demo.board = b;
})();
