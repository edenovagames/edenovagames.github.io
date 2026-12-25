/* 홈 "여기서 바로 답하기"의 데모: 앱의 세션 상세 화면(기본 다크)을 HTML 로 다시 만든 것.
   보내기 → 대기열 → 중단 → 제안 채우기를 스스로 보여 주다가, 방문자가 만지면 멈추고 그대로 조작을 받는다.
   실제 작업은 하지 않고, 쓴 글은 이 페이지 밖으로 나가지 않는다(통신 코드가 없다).
   색·치수·문구는 앱 소스(Theme.cs, DetailView, ChatPanel, DetailSend)의 값이다. 앱이 바뀌면 여기도 고친다. */
(function () {
  'use strict';
  var root = document.querySelector('.ezd:not(.ezm)');
  if (!root) return;
  var ko = document.documentElement.lang === 'ko';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var IMG = root.getAttribute('data-img');
  function L(k, e) { return ko ? k : e; }

  // ───────────── 글 ─────────────
  var R = {
    fix: L('가입 화면에서 비밀번호 확인 칸이 비어 있어도 가입이 되는 문제를 고쳐 줘', 'Sign-up succeeds even when the confirm-password field is empty. Please fix it.'),
    i18n: L('좋아. 이제 오류 문구도 영어와 한국어로 보이게 해 줘', 'Good. Now show the error messages in English and Korean too.'),
    readme: L('README에 언어 설정 방법도 적어 줘', 'Add the language setting to the README as well'),
    commit: L('변경한 내용을 커밋해 줘', 'Commit the changes')
  };
  var TESTS = L('단위 테스트 실행', 'Run unit tests');
  var CAP = [
    L('<kbd data-k="enter">Enter</kbd>로 보내면 쉬던 세션이 바로 작업을 시작합니다.', 'Press <kbd data-k="enter">Enter</kbd> and the idle session gets to work.'),
    L('작업 중에 보낸 요청은 대기열에서 기다리고, 그동안 취소할 수 있습니다.', 'Requests sent while it works wait in the queue, and you can cancel them there.'),
    L('입력 칸이 비어 있으면 보내기 단추가 중단으로 바뀝니다. 앱에서는 <kbd data-k="stop">Shift</kbd><kbd data-k="stop">Esc</kbd>로도 멈춥니다.', 'With the box empty, Send becomes Stop. In the app, <kbd data-k="stop">Shift</kbd><kbd data-k="stop">Esc</kbd> works too.'),
    L('Claude Code가 제안한 다음 요청은 <kbd data-k="fill">→</kbd> 키로 채웁니다.', 'Press <kbd data-k="fill">→</kbd> to fill in the next request Claude Code suggests.')
  ];
  var SEG = [L('보내기', 'Send'), L('대기열', 'Queue'), L('중단', 'Stop'), L('제안 채우기', 'Suggestion')];

  // ───────────── 아이콘(직접 그린 선) ─────────────
  function svg(size, body, w, extra) {
    return '<svg viewBox="0 0 16 16" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="' + (w || 1.1) +
      '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + body + '</svg>';
  }
  var I = {
    back: svg(16, '<path d="M14.6 8H1.5M7 2.4 1.4 8 7 13.6"/>'),
    pin: svg(14, '<path d="m9.6 1.6 4.8 4.8-1.7.6-2.5 2.5-.5 3.3-6.5-6.5 3.3-.5L9 3.300zM6 10l-4.500 4.500"/>'),
    shrink: svg(14, '<path d="m14.500 1.500-5 5m0-3.800v3.800h3.800M1.500 14.500l5-5m0 3.800V9.500H2.700"/>'),
    min: svg(14, '<path d="M1.500 8h13"/>'), max: svg(14, '<rect x="2" y="2" width="12" height="12" rx="1.200"/>'), close: svg(14, '<path d="m2 2 12 12M14 2 2 14"/>'),
    erase: svg(14, '<path d="M9.300 1.800 14.200 6.700 7 13.900H4.600L1.800 11.100a1 1 0 0 1 0-1.400zM5.200 5.900l4.900 4.900"/>'),
    power: svg(14, '<path d="M8 1.200v6.300M4.600 3.300a5.800 5.800 0 1 0 6.800 0"/>'),
    out: svg(14, '<path d="M6.500 2.800H3.300a1.300 1.300 0 0 0-1.300 1.300v8.600A1.300 1.300 0 0 0 3.300 14h8.600a1.300 1.300 0 0 0 1.300-1.300V9.500M9.500 1.800h4.700v4.700M14 2 7.500 8.500"/>'),
    info: svg(14, '<circle cx="8" cy="8" r="6.600"/><path d="M8 7.300v4M8 4.700v.1"/>'),
    list: svg(15, '<path d="M4.800 3.500h10M4.800 8h10M4.800 12.500h10M1.300 3.500h.1M1.300 8h.1M1.300 12.500h.1"/>', 1.2),
    clip: svg(15, '<path d="m13.900 7.300-6 6a3.700 3.700 0 0 1-5.200-5.200l6.700-6.700a2.500 2.500 0 0 1 3.500 3.500l-6.700 6.700a1.200 1.200 0 0 1-1.800-1.700l5.700-5.700"/>'),
    chev: svg(10, '<path d="m2 5 6 6 6-6"/>', 1.4, ' class="chev"'),
    pencil: svg(12, '<path d="M10.800 2.200a1.700 1.700 0 0 1 2.900 2.900L5 13.800l-3.600.8.800-3.600z"/>'),
    check: svg(13, '<path d="m1.800 8.600 4 4 8.500-8.900"/>'),
    warn: svg(13, '<circle cx="8" cy="8" r="6.700"/><path d="M8 4.300v4.600M8 11.300v.1"/>', 1.3),
    watch: svg(13, '<circle cx="8" cy="9" r="5.800"/><path d="M8 5.700V9M6.300 1h3.400M12.600 3.800l.7.700"/>', 1.3),
    copy: svg(13, '<rect x="5" y="2" width="8.500" height="10" rx="1.600"/><path d="M10.500 14H4.300a1.800 1.800 0 0 1-1.800-1.800V5"/>'),
    x: svg(11, '<path d="m2.500 2.500 11 11M13.500 2.500l-11 11"/>', 1.3),
    down: svg(12, '<path d="M8 2v11.500M3 8.700l5 5 5-5"/>', 1.4)
  };
  var ACT = {
    send: '<path d="M8 13.500V3M3.500 7.500 8 3l4.500 4.500" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    stop: '<rect x="3" y="3" width="10" height="10" rx="2" fill="currentColor"/>'
  };
  // 앱이 모델 이름 앞에 보이는 Claude 로고(원본 경로와 색)
  var LOGO = '<svg class="logo" viewBox="6 6 236 236" width="18" height="18" aria-hidden="true"><path fill="#D97757" d="M52.4285 162.873L98.7844 136.879L99.5485 134.602L98.7844 133.334H96.4921L88.7237 132.862L62.2346 132.153L39.3113 131.207L17.0249 130.026L11.4214 128.844L6.2 121.873L6.7094 118.447L11.4214 115.257L18.171 115.847L33.0711 116.911L55.485 118.447L71.6586 119.392L95.728 121.873H99.5485L100.058 120.337L98.7844 119.392L97.7656 118.447L74.5877 102.732L49.4995 86.1905L36.3823 76.62L29.3779 71.7757L25.8121 67.2858L24.2839 57.3608L30.6515 50.2716L39.3113 50.8623L41.4763 51.4531L50.2636 58.1879L68.9842 72.7209L93.4357 90.6804L97.0015 93.6343L98.4374 92.6652L98.6571 91.9801L97.0015 89.2625L83.757 65.2772L69.621 40.8192L63.2534 30.6579L61.5978 24.632C60.9565 22.1032 60.579 20.0111 60.579 17.4246L67.8381 7.49965L71.9133 6.19995L81.7193 7.49965L85.7946 11.0443L91.9074 24.9865L101.714 46.8451L116.996 76.62L121.453 85.4816L123.873 93.6343L124.764 96.1155H126.292V94.6976L127.566 77.9197L129.858 57.3608L132.15 30.8942L132.915 23.4505L136.608 14.4708L143.994 9.62643L149.725 12.344L154.437 19.0788L153.8 23.4505L150.998 41.6463L145.522 70.1215L141.957 89.2625H143.994L146.414 86.7813L156.093 74.0206L172.266 53.698L179.398 45.6635L187.803 36.802L193.152 32.5484H203.34L210.726 43.6549L207.415 55.1159L196.972 68.3492L188.312 79.5739L175.896 96.2095L168.191 109.585L168.882 110.689L170.738 110.53L198.755 104.504L213.91 101.787L231.994 98.7149L240.144 102.496L241.036 106.395L237.852 114.311L218.495 119.037L195.826 123.645L162.07 131.592L161.696 131.893L162.137 132.547L177.36 133.925L183.855 134.279H199.774L229.447 136.524L237.215 141.605L241.8 147.867L241.036 152.711L229.065 158.737L213.019 154.956L175.45 145.977L162.587 142.787H160.805V143.85L171.502 154.366L191.242 172.089L215.82 195.011L217.094 200.682L213.91 205.172L210.599 204.699L188.949 188.394L180.544 181.069L161.696 165.118H160.422V166.772L164.752 173.152L187.803 207.771L188.949 218.405L187.294 221.832L181.308 223.959L174.813 222.777L161.187 203.754L147.305 182.486L136.098 163.345L134.745 164.2L128.075 235.42L125.019 239.082L117.887 241.8L111.902 237.31L108.718 229.984L111.902 215.452L115.722 196.547L118.779 181.541L121.58 162.873L123.291 156.636L123.14 156.219L121.773 156.449L107.699 175.752L86.304 204.699L69.3663 222.777L65.291 224.431L58.2867 220.768L58.9235 214.27L62.8713 208.48L86.304 178.705L100.44 160.155L109.551 149.507L109.462 147.967L108.959 147.924L46.6977 188.512L35.6182 189.93L30.7788 185.44L31.4156 178.115L33.7079 175.752L52.4285 162.873Z"/></svg>';

  // ───────────── 도우미 ─────────────
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function make(html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; }
  function inline(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<span class="mark">$1</span>'); }
  function rich(s) {
    var out = '', list = false;
    s.split('\n').forEach(function (line) {
      if (line.slice(0, 2) === '- ') { if (!list) { out += '<ul>'; list = true; } out += '<li>' + inline(line.slice(2)) + '</li>'; return; }
      if (list) { out += '</ul>'; list = false; }
      if (line) out += '<p>' + inline(line) + '</p>';
    });
    return out + (list ? '</ul>' : '');
  }
  function when(d) {
    var hm = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2), md = (d.getMonth() + 1) + '/' + d.getDate();
    return ko ? md + '(' + '일월화수목금토'[d.getDay()] + ') ' + hm : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()] + ' ' + md + ' ' + hm;
  }
  function span(sec) {
    sec = Math.max(0, Math.floor(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m ? L(m + '분 ' + ('0' + s).slice(-2) + '초', m + 'm ' + ('0' + s).slice(-2) + 's') : L(s + '초', s + 's');
  }
  function since(sec) { return sec >= 60 ? L(Math.floor(sec / 60) + '분', Math.floor(sec / 60) + 'm') : span(sec); }
  function count(n) { return n < 1000 ? String(Math.round(n)) : (n / 1000).toFixed(1) + 'k'; }
  function base(p) { return p.split('/').pop(); }

  // ───────────── 시계: 보이는 동안에만 간다 ─────────────
  var now = 0, last = 0, waits = [], seen = false, raf = 0, paused = false;
  function running() { return seen && !document.hidden; }
  function beat(t) {
    raf = 0;
    if (!running()) { last = 0; return; }
    var dt = last && !paused ? Math.min(64, t - last) : 0;
    last = t;
    now += dt;
    for (var i = 0; i < waits.length; i++) {
      var w = waits[i];
      if (w.tok && w.tok.dead) { waits.splice(i--, 1); continue; }
      if (now >= w.at) { waits.splice(i--, 1); w.go(); }
    }
    frame(dt);
    raf = requestAnimationFrame(beat);
  }
  function wake() { if (!raf && running()) { last = 0; raf = requestAnimationFrame(beat); } }
  function wait(ms, tok) { return new Promise(function (go) { waits.push({ at: now + ms, go: go, tok: tok }); }); }

  // ───────────── 뼈대 ─────────────
  var stage = make('<div class="ezd-live">' +
    '<div class="ezd-win" data-state="idle">' +
      '<div class="top"><div class="title-row"><span class="ic back">' + I.back + '</span><span class="pill"></span><span class="title">' + L('가입 화면 검증 수정', 'Fix sign-up validation') + '</span>' +
        '<span class="caps" aria-hidden="true">' + [I.pin, I.shrink, I.min, I.max, I.close].map(function (i) { return '<i>' + i + '</i>'; }).join('') + '</span></div>' +
      '<div class="tools"><div class="tabs" role="group" aria-label="' + L('보는 방법', 'View') + '">' +
        [['chat', L('대화', 'Conversation')], ['all', L('전체 내용', 'Everything')], ['only', L('요청만 모아보기', 'Requests only')]].map(function (t, i) {
          return '<button type="button" data-tab="' + t[0] + '" aria-pressed="' + (i === 0) + '">' + t[1] + '</button>'; }).join('') + '</div>' +
        '<div class="acts" aria-hidden="true"><span class="busy-off">' + I.erase + L('대화 비우기', 'Clear') + '</span><span class="busy-off">' + I.power + L('대화 종료', 'End') + '</span><span>' + I.out + L('터미널 창으로', 'Go to terminal') + '</span><span>' + I.info + L('세션 정보', 'Session') + ' <em>▼</em></span></div></div>' +
      '<div class="stats"><div><small>' + L('작업 시간', 'Worked') + '</small><b data-n="work"></b></div><div><small data-n="whenName"></small><b data-n="when"></b></div><div><small>' + L('출력 토큰', 'Output tokens') + '</small><b data-n="out"></b></div><div><small>' + L('컨텍스트', 'Context') + '</small><b data-n="ctx"></b></div></div></div>' +
      '<div class="mid"><div class="scroll" tabindex="-1"><div class="chat view"></div><div class="working" hidden><img alt="" width="28" height="28"><div><div class="w1"><b class="w-on">' + L('작업 중', 'Working') + '</b><b class="w-t"></b><span class="w-r"></span></div><div class="w2"></div></div></div><div class="queue"></div>' +
        '<div class="all view" hidden></div><div class="only view" hidden></div></div>' +
        '<button type="button" class="latest" hidden><span></span>' + I.down + '</button></div>' +
      '<div class="compose"><div class="note" role="status" hidden></div><div class="row"><div class="field"><textarea rows="1" maxlength="600" spellcheck="false" autocomplete="off" aria-label="' + L('이 세션에 요청 보내기(데모)', 'Send a request to this session (demo)') + '"></textarea><div class="ghost" aria-hidden="true"></div></div>' +
        '<span class="ic mini" aria-hidden="true">' + I.list + '</span><span class="ic mini" aria-hidden="true">' + I.clip + '</span>' +
        '<span class="model">' + LOGO + '<span>Opus 5.6<span class="eff"> · ' + L('높음', 'High') + '</span></span><svg viewBox="0 0 9 6" width="9" height="6" aria-hidden="true"><path d="M1 1l3.500 3.500L8 1" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
        '<button type="button" class="act"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><g data-i="send">' + ACT.send + '</g><g data-i="stop">' + ACT.stop + '</g></svg></button></div></div>' +
    '</div>' +
    '<div class="ezd-ctl"><div class="seg" role="group" aria-label="' + L('데모 장면', 'Demo scenes') + '">' + SEG.map(function (s, i) { return '<button type="button" data-scene="' + i + '" aria-pressed="false"><i></i><span>' + s + '</span></button>'; }).join('') + '</div>' +
      '<button type="button" class="play"></button></div>' +
    '<p class="ezd-cap"></p>' +
    '<p class="ezd-fine">' + L('직접 써 보세요. 예시 세션이며, 쓴 글은 어디로도 전송되지 않습니다.', 'Try it yourself. This is a sample session, and nothing you type is sent anywhere.') + '</p></div>');
  root.querySelectorAll('noscript').forEach(function (n) { n.remove(); });
  root.appendChild(stage);

  var $ = function (q) { return stage.querySelector(q); };
  var win = $('.ezd-win'), scroll = $('.scroll'), chat = $('.chat'), queue = $('.queue'), working = $('.working'), all = $('.all'), only = $('.only');
  var box = $('textarea'), ghost = $('.ghost'), act = $('.act'), noteEl = $('.note'), latest = $('.latest'), cap = $('.ezd-cap'), play = $('.play');
  var N = {}; stage.querySelectorAll('[data-n]').forEach(function (e) { N[e.getAttribute('data-n')] = e; });
  var orb = working.querySelector('img');
  function orbSrc(kind) { return IMG + 'orb-' + kind + '-chip' + (reduce || paused ? '-still' : '') + '.webp'; }

  // ───────────── 대화의 줄 ─────────────
  function you(text, opt) {
    opt = opt || {};
    var e = make('<div class="you"><div class="who"><b>' + L('나', 'You') + '</b><time>' + when(opt.at || new Date()) + '</time>' + (opt.added ? '<span>' + L('작업 중에 추가', 'Added while working') + '</span>' : '') + '</div><div class="txt"></div></div>');
    e.querySelector('.txt').textContent = text;
    return e;
  }
  function claude(md) { return make('<div class="claude"><i></i><div class="txt">' + rich(md) + '</div></div>'); }
  function info(text) { var e = make('<div class="info"></div>'); e.textContent = text; return e; }
  function diffOf(t) { return t.diff || []; }
  function sums(ds) {
    var a = 0, r = 0;
    ds.forEach(function (l) { if (l[0] === '+') a++; else if (l[0] === '-') r++; });
    return (a ? '<span class="add">+' + a + '</span>' : '') + (r ? '<span class="rem">−' + r + '</span>' : '');
  }
  function diffView(t) {
    var o = t.at, n = t.at;
    return '<div class="diff">' + t.diff.map(function (l) {
      var m = l[0], no = m === '-' ? o++ : m === '+' ? n++ : (o++, n++);
      return '<div class="' + (m === '+' ? 'p' : m === '-' ? 'm' : '') + '"><i>' + no + '</i><u>' + (m === ' ' ? '' : m) + '</u><span>' + esc(l.slice(1)) + '</span></div>';
    }).join('') + '</div>';
  }
  function toolBody(t) {
    if (t.diff) return diffView(t);
    var out = t.input ? '<pre>' + esc(t.input) + '</pre>' : '';
    if (t.result) out += '<small class="' + (t.error ? 'bad' : '') + '">' + (t.error ? L('오류', 'Error') : L('결과', 'Result')) + '</small><pre>' + esc(t.result) + '</pre>';
    return out || '<small>' + L('아직 결과가 없습니다', 'No result yet') + '</small>';
  }
  function fold(row, body, fill) {
    row.addEventListener('click', function () {
      var open = row.getAttribute('aria-expanded') !== 'true';
      row.setAttribute('aria-expanded', open);
      if (open && fill) body.firstChild.innerHTML = fill();
      body.classList.toggle('open', open);
      if (open) follow = false;
    });
  }
  function foldBody(cls) { return '<div class="fold ' + (cls || '') + '"><div></div></div>'; }
  function tool(t) {
    var path = t.path, e = make('<div class="tool"><button type="button" class="line" aria-expanded="false"><span class="g"></span><b>' + t.name + '</b><span class="s">' +
      (t.diff ? esc(base(path)) + '<span class="dir">' + esc(path.split('/').slice(0, -1).join('\\')) + '</span>' : esc(path || t.sum)) + '</span><span class="n"></span>' + I.chev + '</button>' + foldBody('box') + '</div>');
    var row = e.firstChild;
    e.paint = function () {
      e.querySelector('.g').className = 'g ' + (t.error ? 'bad' : t.done ? '' : 'on');
      e.querySelector('.g').innerHTML = t.error ? I.warn : t.done ? I.check : I.watch;
      e.querySelector('.n').innerHTML = t.done && !t.error && t.diff ? sums(t.diff) : '';
      if (row.getAttribute('aria-expanded') === 'true') e.querySelector('.fold > div').innerHTML = toolBody(t);
    };
    e.finish = function (error) { t.done = true; if (error) { t.error = true; t.result = error; delete t.diff; } e.paint(); };
    e.paint();
    fold(row, e.querySelector('.fold'), function () { return toolBody(t); });
    return e;
  }
  function group(ts) {
    var bad = ts.filter(function (t) { return t.error; }).length;
    var e = make('<div class="tool group"><button type="button" class="line" aria-expanded="false"><span class="g ' + (bad ? 'bad' : '') + '">' + (bad ? I.warn : I.check) + '</span><b>' + L('도구 ' + ts.length + '번', ts.length + ' tool calls') + '</b><span class="s dim">' +
      ts.map(function (t) { return t.name; }).join('&ensp;·&ensp;') + '</span><span class="n bad">' + (bad ? L('오류 ' + bad, bad + ' error' + (bad > 1 ? 's' : '')) : '') + '</span>' + I.chev + '</button>' + foldBody('rows') + '</div>');
    var rows = e.querySelector('.fold > div');
    ts.forEach(function (t) { t.done = true; rows.appendChild(tool(t)); });
    fold(e.firstChild, e.querySelector('.fold'));
    ts.filter(function (t) { return t.diff && !t.error; }).forEach(function (t) {
      var f = make('<div class="file"><button type="button" class="line" aria-expanded="false">' + I.pencil + '<span>' + esc(base(t.path)) + '</span><span class="n">' + sums(t.diff) + '</span></button>' + foldBody('box') + '</div>');
      fold(f.firstChild, f.querySelector('.fold'), function () { return '<small>' + esc(t.path) + '</small>' + diffView(t); });
      e.appendChild(f);
    });
    return e;
  }

  // ───────────── 예시 작업 ─────────────
  function first() {
    return [
      claude(L('가입 화면의 검증 코드를 먼저 확인하겠습니다.', "I'll look at the sign-up validation code first.")),
      group([
        { name: 'Grep', sum: 'confirmPassword  ·  src/auth', result: 'src/auth/SignUpForm.tsx:42\nsrc/auth/validate.ts:11' },
        { name: 'Read', path: 'src/auth/validate.ts', result: "export function validate(form) {\n  if (!form.email) return 'email';\n  return null;\n}" },
        { name: 'Edit', path: 'src/auth/validate.ts', at: 41, diff: [' export function validate(form) {', "   if (!form.email) return 'email';", '-  return null;', "+  if (form.password !== form.confirmPassword) return 'confirm';", '+  return null;', ' }'] },
        { name: 'Bash', sum: TESTS, input: 'npm test -- validate', error: true, result: "FAIL  src/auth/validate.test.ts\n  ● rejects an empty confirmation\n    Expected: 'confirm'\n    Received: null" }
      ]),
      claude(L('테스트가 실패했습니다. 테스트 쪽이 **빈 문자열**을 `undefined`로 넘기고 있어서 비교 조건을 보강합니다.\n- 빈 값도 불일치로 본다\n- 테스트 입력을 실제 폼과 같게 맞춘다',
        "The test failed: it passes `undefined` instead of an **empty string**, so I'll tighten the comparison.\n- Treat an empty value as a mismatch\n- Make the test input match the real form")),
      tool({ name: 'Edit', path: 'src/auth/validate.ts', at: 43, done: true, diff: ["-  if (form.password !== form.confirmPassword) return 'confirm';", "+  if ((form.confirmPassword ?? '') !== form.password) return 'confirm';", '   return null;'] }),
      tool({ name: 'Bash', sum: TESTS, input: 'npm test -- validate', done: true, result: 'PASS  src/auth/validate.test.ts\n  4 passed' }),
      claude(FIXED),
      info(L('작업 시간 2분 41초', 'Worked for 2m 41s'))
    ];
  }
  var FIXED = L('고쳤습니다. 비밀번호 확인 칸이 비어 있거나 다르면 가입이 거절되고, 테스트 4개가 모두 통과합니다.', 'Fixed. Sign-up is now rejected when the confirmation is empty or different, and all 4 tests pass.');
  function plan(text) {
    if (text === R.i18n) return [
      { t: { name: 'Read', path: 'src/i18n/messages.ts', result: "export const messages = {\n  en: { signUp: 'Sign up' },\n  ko: { signUp: '가입하기' },\n};" }, ms: 1500, k: 210 },
      { t: { name: 'Edit', path: 'src/i18n/messages.ts', at: 1, diff: [' export const messages = {', "-  en: { signUp: 'Sign up' },", "-  ko: { signUp: '가입하기' },", "+  en: { signUp: 'Sign up', confirm: 'Passwords do not match' },", "+  ko: { signUp: '가입하기', confirm: '비밀번호가 서로 다릅니다' },", ' };'] }, ms: 2300, k: 640, gate: 1 },
      { t: { name: 'Bash', sum: TESTS, input: 'npm test', result: 'PASS  src/i18n/messages.test.ts\nPASS  src/auth/validate.test.ts\n  6 passed' }, ms: 1900, k: 120 },
      { say: L('오류 문구를 `messages.ts`로 옮겼습니다. 이제 브라우저 언어에 맞춰 영어나 한국어로 보이고, 테스트 6개가 모두 통과합니다.', 'The error messages now live in `messages.ts` and follow the browser language, in English or Korean. All 6 tests pass.') }];
    if (text === R.readme) return [
      { t: { name: 'Read', path: 'README.md', result: '# sample-app\n\n## Setup\nnpm install' }, ms: 1300, k: 160 },
      { t: { name: 'Edit', path: 'README.md', at: 3, diff: [' ## Setup', ' npm install', '+', '+## Language', '+Error messages follow the browser language (en, ko).'] }, ms: 2600, k: 380, gate: 2 },
      { say: L('README에 언어 설정 방법을 추가했습니다.', 'I added the language setting to the README.') }];
    if (text === R.commit) return [
      { t: { name: 'Bash', sum: L('변경 내용 확인', 'Review the changes'), input: 'git diff --stat', result: ' src/auth/validate.ts | 3 ++-\n 1 file changed, 2 insertions(+), 1 deletion(-)' }, ms: 1300, k: 140 },
      { t: { name: 'Bash', sum: L('커밋 만들기', 'Create the commit'), input: 'git commit -am "fix: reject an empty password confirmation"', result: '[main 3f2a91c] fix: reject an empty password confirmation' }, ms: 1500, k: 190 },
      { say: L('커밋했습니다. 메시지는 `fix: reject an empty password confirmation`입니다.', 'Committed as `fix: reject an empty password confirmation`.') }];
    return [
      { ms: 1500, k: 90 },
      { t: { name: 'Read', path: 'src/auth/validate.ts', result: L('(데모)', '(demo)') }, ms: 2600, k: 180 },
      { say: L('이 페이지는 데모라서 실제로 작업하지는 않습니다. Ezer에서는 이 요청이 그대로 세션의 Claude Code로 전달되고, 답변이 여기에 이어집니다.', 'This page is a demo, so no real work happens here. In Ezer, this request goes straight to the session\'s Claude Code and the reply continues right here.') }];
  }

  // ───────────── 상태 ─────────────
  var S, turnTok = null, follow = true, tab = 'chat', hold = null, sentLast = '', recalled = [], status = { until: 0 };
  function doing(t) {
    var v = { Read: L('파일 읽기', 'Reading'), Edit: L('파일 수정', 'Editing'), Bash: L('명령 실행', 'Running command') }[t.name];
    return v + ' · ' + (t.path ? base(t.path) : t.sum);
  }
  var THINK = L('생각 중 · 응답 작성 중', 'Thinking · writing a reply');
  function put(e, quiet) {
    if (!quiet && !reduce) e.classList.add('in');
    chat.appendChild(e);
    return e;
  }
  function reset() {
    if (turnTok) turnTok.dead = true;
    turnTok = null; hold = null;
    chat.textContent = ''; queue.textContent = '';
    var nine = new Date(Date.now() - 9 * 60000);
    S = { busy: false, t0: 0, worked: 161, doneAt: now - 250, out: 6100, shown: 6100, ctx: 21, waiting: [], suggestion: R.commit, step: '', reply: FIXED, requests: [{ text: R.fix, at: nine }], tool: null };
    put(you(R.fix, { at: nine }), true);
    first().forEach(function (e) { put(e, true); });
    say(null); setText(''); setTab('chat'); follow = true;
    paint(); bottom(true);
  }
  function say(text, ms) {
    status = { text: text, until: text && ms ? now + ms : 0 };
    noteEl.hidden = !text;
    noteEl.textContent = text || '';
  }

  async function turn(text, added, given) {
    var tok = turnTok = { dead: false };
    S.busy = true; S.t0 = now; S.out = S.shown = S.goal = 0; S.reply = ''; S.step = THINK; S.suggestion = null;
    if (!given) request(text, added);
    paint();
    var steps = plan(text);
    await wait(700, tok);
    while (steps.length) {
      var s = steps.shift();
      if (s.t) {
        S.step = doing(s.t); S.tool = put(tool(s.t)); paint(); toEnd();
        S.goal = S.out + s.k; await wait(s.ms, tok);
        while (hold && s.gate) { S.goal += 14; await wait(120, tok); }
        S.out = S.goal; S.tool.finish(); S.tool = null; S.step = THINK; paint(); toEnd();
        await wait(420, tok);
      } else if (s.say) { await write(s.say, tok); }
      else { S.goal = S.out + s.k; await wait(s.ms, tok); }
      // 대기하던 요청은 지금 작업에 이어서 받는다.
      if (S.waiting.length && now - S.waiting[0].at > 1500) {
        var w = S.waiting.shift(); accept(w);
        S.reply = ''; steps = steps.concat(plan(w.text)); paint();
        await wait(650, tok);
      }
    }
    if (S.waiting.length) { await wait(900, tok); if (S.waiting.length) { var n = S.waiting.shift(); accept(n); finish(false); return turn(n.text, true, true); } }
    finish(true);
  }
  async function write(md, tok) {
    var e = put(claude('')), txt = e.querySelector('.txt'), i = 0;
    S.step = THINK; S.goal = S.out + Math.round(md.length * 1.4);
    while (i < md.length && !reduce) {
      i += ko ? 2 : 4;
      var part = md.slice(0, i), odd = (part.match(/`/g) || []).length % 2;
      txt.innerHTML = rich(odd ? part + '`' : part);
      S.reply = part; toEnd();
      await wait(34, tok);
    }
    txt.innerHTML = rich(md); S.reply = md; toEnd(); paint();
    await wait(300, tok);
  }
  function finish(end) {
    var sec = (now - S.t0) / 1000;
    if (S.goal > S.out) S.out = S.goal;
    if (end) put(info(L('작업 시간 ', 'Worked for ') + span(sec)));
    S.busy = false; S.worked = sec; S.doneAt = now; S.shown = S.out; S.ctx = Math.min(38, S.ctx + 1);
    var over = S.requests.map(function (r) { return r.text; });
    S.suggestion = end && over.indexOf(R.commit) < 0 ? R.commit : null;
    paint(); toEnd();
  }
  function request(text, added) {
    S.requests.push({ text: text, at: new Date() });
    put(you(text, { added: added })); toEnd();
  }
  /** 흐린 대기 요청이 그 자리에서 진짜 요청으로 바뀐다. */
  function accept(w) {
    S.requests.push({ text: w.text, at: new Date() });
    var e = w.el, who = e.querySelector('.who');
    if (e.querySelector('button')) e.querySelector('button').remove();
    who.insertAdjacentHTML('beforeend', '<time>' + when(new Date()) + '</time><span>' + L('작업 중에 추가', 'Added while working') + '</span>');
    chat.appendChild(e);
    void e.offsetWidth;
    e.classList.remove('pend');
    toEnd();
  }
  function enqueue(text) {
    var e = you(text), w = { text: text, el: e, at: now };
    e.classList.add('pend');
    e.querySelector('time').remove();
    e.insertAdjacentHTML('beforeend', '<div class="state"><div>' + L('요청 대기열에 있습니다.', 'Request queued.') + '</div></div>');
    var x = make('<button type="button" aria-label="' + L('이 대기 요청 취소', 'Cancel this queued request') + '">' + I.x + L('취소', 'Cancel') + '</button>');
    e.querySelector('.who').appendChild(x);
    x.addEventListener('click', function () { cancel(w); });
    if (!reduce) e.classList.add('in');
    queue.appendChild(e); S.waiting.push(w); follow = true; toEnd();
  }
  async function cancel(w) {
    var i = S.waiting.indexOf(w);
    if (i < 0) return;
    S.waiting.splice(i, 1);
    w.el.querySelector('button').disabled = true;
    w.el.querySelector('.state > div').textContent = L('취소하는 중…', 'Cancelling…');
    say(L('대기 요청을 취소하는 중…', 'Cancelling the queued request…'));
    focusBox();
    await wait(480);
    w.el.remove(); recalled.unshift(w.text);
    say(L('대기 요청을 취소했습니다 · 빈 입력 칸의 ↑ 로 다시 불러올 수 있습니다', 'Cancelled · press ↑ in the empty box to get it back'), 8000);
    paint();
  }

  // ───────────── 입력 칸과 단추 ─────────────
  var typed = '';            // 스스로 보여 줄 때 쓰는 글(초점과 자판을 건드리지 않으려고 칸 위에 그린다)
  var acting = null, held = 0;
  function text() { return typed || box.value; }
  function setText(v) { typed = ''; box.value = v; grow(); }
  function grow() {
    box.style.height = 'auto';
    box.style.height = Math.min(140, Math.max(33, box.scrollHeight)) + 'px';
  }
  function gate(v) {
    if (v[0] === '/') return L('/ 로 시작하는 명령은 보내지 않습니다(모델을 부르는 명령이 있어 토큰이 들 수 있습니다)', 'Commands starting with / are not sent (some call the model and use tokens)');
    if (v[0] === '!') return L('! 로 시작하는 글은 보내지 않습니다(이 PC 에서 바로 실행됩니다)', 'Text starting with ! is not sent (it would run on this PC)');
    return null;
  }
  function compose(byUser) {
    var v = text().trim(), no = v ? gate(v) : null;
    var want = !v && S.busy ? 'stop' : 'send';
    if (want !== acting) { held = acting && !byUser ? now + 600 : 0; acting = want; act.setAttribute('data-act', want); }
    var ready = want === 'stop' || (v && !no);
    act.classList.toggle('rest', !ready);
    act.setAttribute('aria-disabled', !ready);
    var name = want === 'stop' ? L('작업 중단 (Shift+Esc)', 'Stop (Shift+Esc)') : L('보내기 (Enter)', 'Send (Enter)');
    act.setAttribute('aria-label', name); act.title = name;
    if (no) { noteEl.hidden = false; noteEl.textContent = no; }
    else if (!status.text) noteEl.hidden = true;
    // 안내: 비어 있을 때만
    var h = '';
    if (typed) h = '<span class="t">' + esc(typed) + '</span><i class="caret"></i>';
    else if (!box.value) h = S.busy ? '<span class="h">' + L('작업 중 · 다음 요청을 쓰고 Ctrl+Enter 로 바로 보내기', 'Working · write the next request and press Ctrl+Enter to send it now') + '</span>'
      : S.suggestion ? '<button type="button" tabindex="-1">' + esc(S.suggestion) + '<span class="k">' + L('→ 키로 채우기', '→ to fill in') + '</span></button>'
      : '<span class="h">' + L('이 세션에 요청 보내기  ·  Enter 보내기, Shift+Enter 줄바꿈', 'Send a request to this session  ·  Enter sends, Shift+Enter adds a line') + '</span>';
    if (ghost.innerHTML !== h) ghost.innerHTML = h;
  }
  function send() {
    var v = text().trim();
    if (!v || gate(v)) return;
    setText(''); sentLast = v; follow = true;
    if (tab !== 'chat') setTab('chat');
    if (S.busy) { enqueue(v); say(L('보냈습니다 · 지금 작업에 이어서 처리합니다', 'Sent · it will be handled as the work goes on'), 5000); compose(); }
    else { say(null); turn(v); }
  }
  function stop() {
    if (!S.busy) return;
    if (turnTok) turnTok.dead = true;
    if (S.tool) { S.tool.finish('[Request interrupted by user]'); S.tool = null; }
    put(info(L('사용자가 작업을 중단했습니다', 'You interrupted the work')));
    finish(false);
    if (S.waiting.length) {
      var w = S.waiting.shift(); accept(w);
      say(L('중단했습니다 · 보내 둔 요청을 이어서 처리합니다', 'Stopped · continuing with the request you queued'), 6000);
      turn(w.text, true, true);
    } else say(L('작업을 중단했습니다', 'Stopped'), 6000);
    toEnd();
  }
  function press() {
    if (now < held) return;
    act.classList.add('down');
    setTimeout(function () { act.classList.remove('down'); }, 150);
    if (acting === 'stop') stop(); else send();
  }
  function fill() {
    if (!S.suggestion) return;
    setText(S.suggestion); compose(true);
  }
  function focusBox() { if (stage.contains(document.activeElement)) box.focus({ preventScroll: true }); }

  // ───────────── 그리기 ─────────────
  function paint() {
    var b = S.busy;
    win.setAttribute('data-state', b ? 'working' : 'idle');
    stage.setAttribute('data-state', b ? 'working' : 'idle');
    $('.pill').textContent = b ? L('작업 중', 'Working') : L('대기', 'Idle');
    var show = b && tab === 'chat';
    if (show && working.hidden) orb.src = orbSrc('working');
    working.hidden = !show;
    working.querySelector('.w2').textContent = S.step;
    N.whenName.textContent = b ? L('완료 후', 'Finished ago') : L('멈춘 지', 'Stopped ago');
    N.ctx.textContent = S.ctx + '%';
    numbers(); views(); compose();
  }
  function set(e, v) { if (e.textContent !== v) e.textContent = v; }
  function numbers() {
    var b = S.busy, sec = b ? (now - S.t0) / 1000 : S.worked;
    set(N.work, span(sec));
    set(N.when, b ? '—' : since((now - S.doneAt) / 1000));
    set(N.out, S.shown > 0 ? '↓ ' + count(S.shown) : '—');
    if (b) {
      set($('.w-t'), span(sec));
      set($('.w-r'), S.shown > 0 ? '↓ ' + count(S.shown) + ' ' + L('토큰', 'tokens') : '');
    }
    var sub = all.querySelector('.sub');
    if (sub) set(sub, L(span(sec) + ' 작업', span(sec) + ' of work'));
  }
  var tick = 0, dragging = false;
  function frame(dt) {
    if (S.busy && S.goal > S.shown) S.shown = Math.min(S.goal, S.shown + Math.max(.4, (S.goal - S.shown) * dt / 700));
    tick += dt;
    if (tick > 50) { tick = 0; numbers(); }
    if (held && now >= held) held = 0;
    act.classList.toggle('held', held > now);
    if (status.until && now > status.until) { say(null); compose(); }
    if (follow && !dragging) {
      var gap = scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop;
      if (gap > .5) { mine = true; scroll.scrollTop += Math.max(1, gap * (1 - Math.exp(-dt / 90))); }
    }
  }
  var mine = false;
  function toEnd() { if (reduce && follow) bottom(true); }
  function bottom() { mine = true; scroll.scrollTop = scroll.scrollHeight; }
  scroll.addEventListener('scroll', function () {
    if (mine) { mine = false; sayLatest(); return; }
    follow = scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop <= 3;
    sayLatest();
  }, { passive: true });
  scroll.addEventListener('wheel', function (e) { if (live && e.deltaY < 0) follow = false; }, { passive: true });
  function sayLatest() {
    var away = !follow && tab === 'chat' && scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop > 60;
    latest.hidden = !away;
    if (away) set(latest.firstChild, L('최신으로', 'Latest'));
  }
  latest.addEventListener('click', function () { follow = true; latest.hidden = true; focusBox(); });
  // 막대를 끌거나 손가락으로 넘기는 동안에는 맨 아래로 끌어내리지 않는다.
  scroll.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') dragging = true; });
  scroll.addEventListener('touchstart', function () { dragging = true; }, { passive: true });
  ['pointerup', 'touchend', 'touchcancel'].forEach(function (n) { window.addEventListener(n, function () { dragging = false; }, { passive: true }); });

  // ───────────── 다른 두 탭 ─────────────
  function setTab(t) {
    tab = t;
    stage.querySelectorAll('[data-tab]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-tab') === t); });
    chat.hidden = queue.hidden = t !== 'chat'; all.hidden = t !== 'all'; only.hidden = t !== 'only';
  }
  function section(head, body, cls) { return '<div class="sect ' + (cls || '') + '"><div class="h">' + head + '</div><div class="txt">' + body + '</div></div>'; }
  function views() {
    if (tab === 'all') {
      var r = S.requests[S.requests.length - 1], b = S.busy, key = [r.text, b, S.reply, S.step].join('|');
      if (all.key === key) return;
      if (all.key && all.req === r.text && all.busy === b) {
        var body = all.querySelector('.ans .txt');
        body.innerHTML = answer();
        all.key = key; return;
      }
      all.key = key; all.req = r.text; all.busy = b;
      all.innerHTML = section(L('요청', 'Request'), '<p>' + esc(r.text) + '</p>') +
        '<div class="link"><i></i><img alt="" width="48" height="48" src="' + orbSrc(b ? 'working' : 'idle') + '"><div><b>' +
        (b ? L('이 요청에 답하는 중', 'Answering this request') : S.reply ? L('이 요청에 대한 답변', 'Reply to this request') : L('이 요청에 남긴 답변이 없습니다', 'No reply to this request')) + '</b><span class="sub"></span></div><i></i></div>' +
        section(b ? L('지금까지의 답변', 'Reply so far') : L('답변', 'Reply'), answer(), 'ans');
    } else if (tab === 'only') {
      if (only.n === S.requests.length && only.childElementCount) return;
      only.n = S.requests.length;
      only.innerHTML = S.requests.map(function (r, i) { return section(L('요청 ' + (i + 1), 'Request ' + (i + 1)) + '<time>' + when(r.at) + '</time>', '<p>' + esc(r.text) + '</p>'); }).reverse().join('');
    }
  }
  function answer() {
    return (S.busy ? '<div class="now"><b>' + L('지금 하는 일', 'Doing now') + '</b><span>' + esc(S.step) + '</span></div>' : '') +
      (S.reply ? rich(S.reply) : '<p class="dim">' + (S.busy ? L('답변이 작성되면 여기에 표시됩니다.', 'The reply will appear here as it is written.') : L('표시할 답변이 없습니다.', 'There is no reply to show.')) + '</p>');
  }

  // ───────────── 스스로 보여 주기 ─────────────
  var script = null, scene = -1, live = false, auto = !reduce, started = false;
  var LONG = [7600, 6200, 5200, 9800];   // 장면마다의 대략의 길이(막대용)
  function hit(k) {
    cap.querySelectorAll('kbd[data-k="' + k + '"]').forEach(function (e) { e.classList.add('hit'); setTimeout(function () { e.classList.remove('hit'); }, 420); });
  }
  function mark(i) {
    scene = i;
    stage.querySelectorAll('[data-scene]').forEach(function (b, n) {
      b.setAttribute('aria-pressed', n === i);
      var line = b.querySelector('i');
      line.style.animation = 'none';
      if (n === i && script && !reduce) { void line.offsetWidth; line.style.animation = 'ezd-run ' + LONG[i] + 'ms linear both'; }
    });
    if (i >= 0) { cap.innerHTML = CAP[i]; cap.classList.remove('in'); void cap.offsetWidth; cap.classList.add('in'); }
  }
  async function typeOut(v, tok) {
    for (var i = 1; i <= v.length; i++) {
      typed = v.slice(0, i); compose(true);
      await wait(v[i - 1] === ' ' ? 34 : (ko ? 62 : 30) + (i * 37 % 29), tok);
    }
  }
  function tap(k) { hit(k); held = 0; press(); }
  /** 장면의 시작 모습을 곧바로 만든다(앞 장면에서 이어질 때는 부르지 않는다). */
  function stageFor(i) {
    reset();
    if (i === 1 || i === 2) {
      put(you(R.i18n), true); S.requests.push({ text: R.i18n, at: new Date() });
      var p = plan(R.i18n);
      if (i === 2) {
        p.slice(0, 3).forEach(function (s) { s.t.done = true; put(tool(s.t), true); });
        put(claude(p[3].say), true);
      }
      hold = {}; turn(i === 1 ? R.i18n : R.readme, i === 2, i === 1);
    }
    bottom();
    if (!reduce) { win.classList.remove('swap'); void win.offsetWidth; win.classList.add('swap'); }
  }
  async function run(i, chained) {
    if (script) script.dead = true;
    var tok = script = { dead: false };
    live = false; stage.classList.remove('live');
    if (!chained) stageFor(i);
    mark(i); buttons();
    if (reduce) { still(i); return; }
    if (i === 0) {
      await wait(1100, tok); hold = {};
      await typeOut(R.i18n, tok); await wait(520, tok);
      tap('enter'); await wait(3300, tok);
    } else if (i === 1) {
      await wait(chained ? 300 : 1100, tok);
      await typeOut(R.readme, tok); await wait(480, tok);
      tap('enter'); await wait(3000, tok);
    } else if (i === 2) {
      // 대기하던 요청이 받아들여져 그 작업이 도는 동안에 멈춘다.
      if (chained) { hold = null; await until(function () { return !S.waiting.length && S.tool; }, tok, 9000); }
      await wait(chained ? 1450 : 2300, tok);
      tap('stop'); await wait(2900, tok);
    } else {
      await wait(1700, tok);
      hit('fill'); typed = S.suggestion || R.commit; compose(true); ghost.classList.add('sweep');
      await wait(1100, tok); ghost.classList.remove('sweep');
      tap('enter'); await until(function () { return !S.busy; }, tok, 12000); await wait(2200, tok);
    }
    if (auto) return run((i + 1) % 4, i < 2);
    script = null; go(false);
  }
  async function until(ok, tok, most) { var end = now + most; while (!ok() && now < end) await wait(80, tok); }
  /** 동작 줄이기: 움직이지 않고 장면의 결과만 보인다. */
  function still(i) {
    script = null;
    if (i === 0) { turn(R.i18n); }
    else if (i === 1) { enqueue(R.readme); compose(); }
    else if (i === 2) stop();
    else compose();
    go(false); bottom();
  }

  /** 방문자가 만졌다: 보여 주던 것을 멈추고 그 상태 그대로 넘긴다. */
  function go(byTouch) {
    live = true; hold = null; auto = false;
    if (script) script.dead = true;
    script = null;
    if (paused) { paused = false; orb.src = orbSrc('working'); }
    stage.classList.add('live');
    if (typed) { var v = typed; ghost.classList.remove('sweep'); setText(v); }
    if (byTouch) mark(-1); else mark(scene);
    buttons(); compose(true);
  }
  function buttons() {
    var on = script && !paused;
    play.innerHTML = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">' + (on ? '<path fill="currentColor" d="M4 3h2.600v10H4zM9.400 3H12v10H9.400z"/>' : '<path fill="currentColor" d="M4.500 2.700v10.600L13 8z"/>') + '</svg>';
    play.setAttribute('aria-label', on ? L('자동 재생 멈춤', 'Pause') : L('데모 재생', 'Play the demo'));
    play.hidden = reduce;
    stage.classList.toggle('paused', paused);
  }

  /** 단추만 보이고 창이 거의 가려져 있으면(휴대전화) 창이 보이는 만큼만 넘긴다. */
  function show() { if (!seen) win.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); }
  play.addEventListener('click', function () {
    if (script) { paused = !paused; auto = true; buttons(); if (S.busy) orb.src = orbSrc('working'); }
    else { auto = true; started = true; show(); run(Math.max(0, scene), false); }
  });
  stage.querySelectorAll('[data-scene]').forEach(function (b) {
    b.addEventListener('click', function () {
      auto = false; paused = false; started = true;   // 고른 장면을 뒤늦게 시작하는 자동 재생이 덮지 않게
      show(); run(+b.getAttribute('data-scene'), false);
    });
  });
  stage.querySelectorAll('[data-tab]').forEach(function (b) {
    b.addEventListener('click', function () { setTab(b.getAttribute('data-tab')); all.key = null; follow = tab === 'chat'; paint(); if (tab === 'chat') bottom(); else { mine = true; scroll.scrollTop = 0; } sayLatest(); });
  });
  win.addEventListener('pointerdown', function () { if (!live) go(true); }, true);
  win.addEventListener('focusin', function () { if (!live) go(true); });
  act.addEventListener('click', function () { press(); focusBox(); });
  ghost.addEventListener('click', function (e) { if (e.target.closest('button')) { fill(); } box.focus({ preventScroll: true }); });
  box.addEventListener('input', function () { typed = ''; if (status.text) say(null); grow(); compose(true); });
  box.addEventListener('keydown', function (e) {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (!e.repeat && box.value.trim()) { held = 0; press(); } }
    else if (e.key === 'Escape' && e.shiftKey) { e.preventDefault(); if (!e.repeat) stop(); }
    else if (e.key === 'Escape' && box.value) { setText(''); compose(true); }
    else if (e.key === 'ArrowRight' && !box.value && !S.busy && S.suggestion) { e.preventDefault(); fill(); }
    else if (e.key === 'ArrowUp' && !box.value) { var back = recalled.shift() || sentLast; if (back) { e.preventDefault(); setText(back); compose(true); } }
  });

  // ───────────── 시작 ─────────────
  reset(); mark(0); buttons();
  function begin() { if (!started) { started = true; if (reduce) { live = true; stage.classList.add('live'); mark(3); compose(); } else run(0, false); } wake(); }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (en) { seen = en.isIntersecting && en.intersectionRatio > .25; });
      stage.classList.toggle('away', !seen);
      if (seen) begin();
    }, { threshold: [0, .26, .6] }).observe(win);
  } else { seen = true; begin(); }
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('resize', function () { grow(); if (follow) bottom(); });
})();
