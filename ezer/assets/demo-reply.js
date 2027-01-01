/* 홈 "여기서 바로 답하기"의 데모: 앱의 세션 상세 화면(기본 다크)을 HTML 로 다시 만든 것.
   보내기 → 대기열 → 중단 → 제안 채우기를 정해진 차례대로 되풀이해 보여 준다. 방문자가 누를 수 있는 것은
   창 아래의 장면 이름뿐이고(누르면 그 장면부터 재생), 창 안의 마우스와 터치는 페이지로 지나간다. 통신 코드가 없다.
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
  var LONG = [7000, 5400, 5400, 11000];   // 장면마다의 대략의 길이(진행 막대용). 바로 골라 연 대기열·중단은 LEAD 만큼 길다
  var LEAD = 900;

  // ───────────── 아이콘(직접 그린 선) ─────────────
  function svg(size, body, w, extra) {
    return '<svg viewBox="0 0 16 16" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="' + (w || 1.1) +
      '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + body + '</svg>';
  }
  var I = {
    back: svg(16, '<path d="M14.6 8H1.5M7 2.4 1.4 8 7 13.6"/>'),
    gear: svg(14, '<circle cx="8" cy="8" r="2.100"/><path d="M8 1.400 9.100 3.200l2.100-.5.9 2 1.900 1-.6 2.300.6 2.300-1.900 1-.9 2-2.100-.5L8 14.600l-1.100-1.800-2.100.5-.9-2-1.900-1L2.600 8 2 5.700l1.900-1 .9-2 2.100.5z"/>'),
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
    x: svg(11, '<path d="m2.500 2.500 11 11M13.500 2.500l-11 11"/>', 1.3)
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
  var now = 0, last = 0, waits = [], seen = false, raf = 0;
  function running() { return seen && !document.hidden; }
  function beat(t) {
    raf = 0;
    if (!running()) { last = 0; return; }
    var dt = last ? Math.min(64, t - last) : 0;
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
    '<div class="ezd-win" data-state="idle" aria-hidden="true">' +
      '<div class="top"><div class="title-row"><span class="ic back">' + I.back + '</span><span class="pill"></span><span class="title">' + L('가입 화면 검증 수정', 'Fix sign-up validation') + '</span>' +
        '<span class="caps" aria-hidden="true">' + [I.gear, I.pin, I.shrink, I.min, I.max, I.close].map(function (i) { return '<i>' + i + '</i>'; }).join('') + '</span></div>' +
      '<div class="tools"><div class="tabs">' +
        '<span class="on">' + L('대화', 'Conversation') + '</span><span>' + L('전체 내용', 'Everything') + '</span><span>' + L('요청만 모아보기', 'Requests only') + '</span></div>' +
        '<div class="acts" aria-hidden="true"><span class="busy-off">' + I.erase + L('대화 비우기', 'Clear') + '</span><span class="busy-off">' + I.power + L('대화 종료', 'End') + '</span><span>' + I.out + L('터미널 창으로', 'Go to terminal') + '</span><span>' + I.info + L('세션 정보', 'Session') + ' <em>▼</em></span></div></div>' +
      '<div class="stats"><div><small>' + L('작업 시간', 'Worked') + '</small><b data-n="work"></b></div><div><small data-n="whenName"></small><b data-n="when"></b></div><div><small>' + L('출력 토큰', 'Output tokens') + '</small><b data-n="out"></b></div><div><small>' + L('컨텍스트', 'Context') + '</small><b data-n="ctx"></b></div><div><small>' + L('캐시', 'Cache') + ' ▾</small><b data-n="cache"></b></div></div></div>' +
      '<div class="mid"><div class="scroll"><div class="chat view"></div><div class="working" hidden><img draggable="false" alt="" width="28" height="28"><div><div class="w1"><b class="w-on">' + L('작업 중', 'Working') + '</b><b class="w-t"></b><span class="w-r"></span></div><div class="w2"></div></div></div><div class="queue"></div></div></div>' +
      '<div class="compose"><div class="note" hidden></div><div class="row"><div class="field"><div class="ghost"></div></div>' +
        '<span class="ic mini" aria-hidden="true">' + I.list + '</span><span class="ic mini" aria-hidden="true">' + I.clip + '</span>' +
        '<span class="model">' + LOGO + '<span>Opus 5.6<span class="eff"> · ' + L('높음', 'High') + '</span></span><svg viewBox="0 0 9 6" width="9" height="6" aria-hidden="true"><path d="M1 4.500 4.500 1 8 4.500" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
        '<div class="act"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><g data-i="send">' + ACT.send + '</g><g data-i="stop">' + ACT.stop + '</g></svg></div></div></div>' +
    '</div>' +
    '<div class="ezd-steps" role="group" aria-label="' + L('재생할 장면', 'Scenes to play') + '">' + SEG.map(function (s) { return '<button type="button">' + s + '<i></i></button>'; }).join('') + '</div>' +
    '<p class="ezd-cap"></p>' +
    '<p class="ezd-fine">' + L('장면 이름을 누르면 바로 재생됩니다. 내용은 예시입니다.', 'Click a scene name to play it. Sample session.') + '</p></div>');
  root.querySelectorAll('noscript').forEach(function (n) { n.remove(); });
  root.appendChild(stage);

  var $ = function (q) { return stage.querySelector(q); };
  var win = $('.ezd-win'), scroll = $('.scroll'), chat = $('.chat'), queue = $('.queue'), working = $('.working');
  var ghost = $('.ghost'), act = $('.act'), noteEl = $('.note'), cap = $('.ezd-cap'), steps = stage.querySelectorAll('.ezd-steps button');
  var N = {}; stage.querySelectorAll('[data-n]').forEach(function (e) { N[e.getAttribute('data-n')] = e; });
  working.querySelector('img').src = IMG + 'orb-working-chip' + (reduce ? '-still' : '') + '.webp';

  // ───────────── 대화의 줄 ─────────────
  function you(text, opt) {
    opt = opt || {};
    var e = make('<div class="you"><div class="who"><b>' + L('나', 'You') + '</b><time>' + when(opt.at || new Date()) + '</time>' + (opt.added ? '<span>' + L('작업 중에 추가', 'Added while working') + '</span>' : '') + '</div><div class="txt"></div></div>');
    e.querySelector('.txt').textContent = text;
    return e;
  }
  function claude(md) { return make('<div class="claude"><i></i><div class="txt">' + rich(md) + '</div></div>'); }
  function info(text) { var e = make('<div class="info"></div>'); e.textContent = text; return e; }
  function sums(ds) {
    var a = 0, r = 0;
    ds.forEach(function (l) { if (l[0] === '+') a++; else if (l[0] === '-') r++; });
    return (a ? '<span class="add">+' + a + '</span>' : '') + (r ? '<span class="rem">−' + r + '</span>' : '');
  }
  function tool(t) {
    var path = t.path, e = make('<div class="tool"><div class="line"><span class="g"></span><b>' + t.name + '</b><span class="s">' +
      (t.diff ? esc(base(path)) + '<span class="dir">' + esc(path.split('/').slice(0, -1).join('\\')) + '</span>' : esc(path || t.sum)) + '</span><span class="n"></span>' + I.chev + '</div></div>');
    e.paint = function () {
      e.querySelector('.g').className = 'g ' + (t.error ? 'bad' : t.done ? '' : 'on');
      e.querySelector('.g').innerHTML = t.error ? I.warn : t.done ? I.check : I.watch;
      e.querySelector('.n').innerHTML = t.done && !t.error && t.diff ? sums(t.diff) : '';
    };
    e.finish = function (error) { t.done = true; if (error) { t.error = true; delete t.diff; } e.paint(); };
    e.paint();
    return e;
  }
  function group(ts) {
    var bad = ts.filter(function (t) { return t.error; }).length;
    var e = make('<div class="tool group"><div class="line"><span class="g ' + (bad ? 'bad' : '') + '">' + (bad ? I.warn : I.check) + '</span><b>' + L('도구 ' + ts.length + '번', ts.length + ' tool calls') + '</b><span class="s dim">' +
      ts.map(function (t) { return t.name; }).join('&ensp;·&ensp;') + '</span><span class="n bad">' + (bad ? L('오류 ' + bad, bad + ' error' + (bad > 1 ? 's' : '')) : '') + '</span>' + I.chev + '</div></div>');
    ts.filter(function (t) { return t.diff && !t.error; }).forEach(function (t) {
      e.appendChild(make('<div class="file"><div class="line">' + I.pencil + '<span>' + esc(base(t.path)) + '</span><span class="n">' + sums(t.diff) + '</span></div></div>'));
    });
    return e;
  }

  // ───────────── 예시 작업 ─────────────
  function first() {
    return [
      claude(L('가입 화면의 검증 코드를 먼저 확인하겠습니다.', "I'll look at the sign-up validation code first.")),
      group([
        { name: 'Grep', sum: 'confirmPassword  ·  src/auth' },
        { name: 'Read', path: 'src/auth/validate.ts' },
        { name: 'Edit', path: 'src/auth/validate.ts', diff: [' export function validate(form) {', "   if (!form.email) return 'email';", '-  return null;', "+  if (form.password !== form.confirmPassword) return 'confirm';", '+  return null;', ' }'] },
        { name: 'Bash', sum: TESTS, error: true }
      ]),
      claude(L('테스트가 실패했습니다. 테스트 쪽이 **빈 문자열**을 `undefined`로 넘기고 있어서 비교 조건을 보강합니다.\n- 빈 값도 불일치로 본다\n- 테스트 입력을 실제 폼과 같게 맞춘다',
        "The test failed: it passes `undefined` instead of an **empty string**, so I'll tighten the comparison.\n- Treat an empty value as a mismatch\n- Make the test input match the real form")),
      tool({ name: 'Edit', path: 'src/auth/validate.ts', done: true, diff: ["-  if (form.password !== form.confirmPassword) return 'confirm';", "+  if ((form.confirmPassword ?? '') !== form.password) return 'confirm';", '   return null;'] }),
      tool({ name: 'Bash', sum: TESTS, done: true }),
      claude(FIXED),
      info(L('작업 시간 2분 41초', 'Worked for 2m 41s'))
    ];
  }
  var FIXED = L('고쳤습니다. 비밀번호 확인 칸이 비어 있거나 다르면 가입이 거절되고, 테스트 4개가 모두 통과합니다.', 'Fixed. Sign-up is now rejected when the confirmation is empty or different, and all 4 tests pass.');
  function plan(text) {
    if (text === R.i18n) return [
      { t: { name: 'Read', path: 'src/i18n/messages.ts' }, ms: 1500, k: 210 },
      { t: { name: 'Edit', path: 'src/i18n/messages.ts', diff: [' export const messages = {', "-  en: { signUp: 'Sign up' },", "-  ko: { signUp: '가입하기' },", "+  en: { signUp: 'Sign up', confirm: 'Passwords do not match' },", "+  ko: { signUp: '가입하기', confirm: '비밀번호가 서로 다릅니다' },", ' };'] }, ms: 2300, k: 640, gate: 1 },
      { t: { name: 'Bash', sum: TESTS }, ms: 1900, k: 120 },
      { say: L('오류 문구를 `messages.ts`로 옮겼습니다. 이제 브라우저 언어에 맞춰 영어나 한국어로 보이고, 테스트 6개가 모두 통과합니다.', 'The error messages now live in `messages.ts` and follow the browser language, in English or Korean. All 6 tests pass.') }];
    if (text === R.readme) return [
      { t: { name: 'Read', path: 'README.md' }, ms: 1300, k: 160 },
      { t: { name: 'Edit', path: 'README.md', diff: [' ## Setup', ' npm install', '+', '+## Language', '+Error messages follow the browser language (en, ko).'] }, ms: 2600, k: 380, gate: 2 },
      { say: L('README에 언어 설정 방법을 추가했습니다.', 'I added the language setting to the README.') }];
    if (text === R.commit) return [
      { t: { name: 'Bash', sum: L('변경 내용 확인', 'Review the changes') }, ms: 1300, k: 140 },
      { t: { name: 'Bash', sum: L('커밋 만들기', 'Create the commit') }, ms: 1500, k: 190 },
      { say: L('커밋했습니다. 메시지는 `fix: reject an empty password confirmation`입니다.', 'Committed as `fix: reject an empty password confirmation`.') }];
    return [];
  }

  // ───────────── 상태 ─────────────
  var S, turnTok = null, hold = null, status = { until: 0 };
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
    say(null); typed = '';
    paint(); bottom();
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
    who.querySelector('.x').remove();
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
    e.querySelector('.who').appendChild(make('<span class="x"><span>' + L('바로 전송', 'Send now') + '</span>' + I.x + L('취소', 'Cancel') + '</span>'));
    if (!reduce) e.classList.add('in');
    queue.appendChild(e); S.waiting.push(w); toEnd();
  }
  // ───────────── 입력 칸과 단추 ─────────────
  var typed = '', acting = null, held = 0;   // typed 는 입력 칸에 써 보이는 글
  function compose(byHand) {
    var v = typed.trim(), want = !v && S.busy ? 'stop' : 'send';
    if (want !== acting) { held = acting && !byHand ? now + 600 : 0; acting = want; act.setAttribute('data-act', want); }
    act.classList.toggle('rest', want === 'send' && !v);
    if (!status.text) noteEl.hidden = true;
    // 안내: 비어 있을 때만
    var h = '';
    if (typed) h = '<span class="t">' + esc(typed) + '</span><i class="caret"></i>';
    else h = S.busy ? '<span class="h">' + L('작업 중 · 다음 요청을 쓰고 Ctrl+Enter 로 바로 보내기', 'Working · write the next request and press Ctrl+Enter to send it now') + '</span>'
      : S.suggestion ? '<span class="h">' + esc(S.suggestion) + '<span class="k">' + L('→ 키로 채우기', '→ to fill in') + '</span></span>'
      : '<span class="h">' + L('이 세션에 요청 보내기  ·  Enter 보내기, Shift+Enter 줄바꿈', 'Send a request to this session  ·  Enter sends, Shift+Enter adds a line') + '</span>';
    if (ghost.innerHTML !== h) ghost.innerHTML = h;
  }
  function send() {
    var v = typed.trim();
    if (!v) return;
    typed = '';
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
    act.classList.add('down');
    setTimeout(function () { act.classList.remove('down'); }, 150);
    if (acting === 'stop') stop(); else send();
  }
  // ───────────── 그리기 ─────────────
  function paint() {
    var b = S.busy;
    win.setAttribute('data-state', b ? 'working' : 'idle');
    stage.setAttribute('data-state', b ? 'working' : 'idle');
    $('.pill').textContent = b ? L('작업 중', 'Working') : L('대기', 'Idle');
    working.hidden = !b;
    working.querySelector('.w2').textContent = S.step;
    N.whenName.textContent = b ? L('완료 후', 'Finished ago') : L('멈춘 지', 'Stopped ago');
    N.ctx.textContent = S.ctx + '%';
    N.cache.textContent = b ? '—' : L('59분', '59m');
    numbers(); compose();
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
  }
  var tick = 0;
  function frame(dt) {
    if (S.busy && S.goal > S.shown) S.shown = Math.min(S.goal, S.shown + Math.max(.4, (S.goal - S.shown) * dt / 700));
    tick += dt;
    if (tick > 50) { tick = 0; numbers(); }
    if (held && now >= held) held = 0;
    act.classList.toggle('held', held > now);
    if (status.until && now > status.until) { say(null); compose(); }
    var gap = scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop;
    if (gap > .5) scroll.scrollTop += Math.max(1, gap * (1 - Math.exp(-dt / 90)));
  }
  function toEnd() { if (reduce) bottom(); }
  function bottom() { scroll.scrollTop = scroll.scrollHeight; }

  // ───────────── 정해진 차례대로 보여 주기 ─────────────
  function hit(k) {
    cap.querySelectorAll('kbd[data-k="' + k + '"]').forEach(function (e) { e.classList.add('hit'); setTimeout(function () { e.classList.remove('hit'); }, 420); });
  }
  function mark(i, ms) {
    steps.forEach(function (e, n) {
      e.classList.remove('on'); e.removeAttribute('aria-current');
      if (n !== i) return;
      void e.offsetWidth;   // 같은 장면을 다시 눌러도 막대가 처음부터 찬다
      e.style.setProperty('--len', ms + 'ms'); e.classList.add('on'); e.setAttribute('aria-current', 'true');
    });
    cap.innerHTML = CAP[i]; cap.classList.remove('in'); void cap.offsetWidth; cap.classList.add('in');
  }
  async function typeOut(v, tok) {
    for (var i = 1; i <= v.length; i++) {
      typed = v.slice(0, i); compose(true);
      await wait(v[i - 1] === ' ' ? 34 : (ko ? 62 : 30) + (i * 37 % 29), tok);
    }
  }
  function tap(k) { hit(k); held = 0; press(); }
  async function until(ok, most, tok) { var end = now + most; while (!ok() && now < end) await wait(80, tok); }
  /** 처음 모습으로 돌아가 새로 시작한다. */
  function fresh() { reset(); ghost.classList.remove('sweep'); win.classList.remove('swap'); void win.offsetWidth; win.classList.add('swap'); }
  /** 앞 장면에서 이어지지 않고 바로 열 때의 시작 모습. 대기열은 앞의 작업이 도는 중, 중단은 다음 작업이 도는 중이다. */
  function open(i) {
    fresh();
    if (i === 1) { hold = {}; turn(R.i18n); }
    if (i === 2) {
      put(you(R.i18n), true); S.requests.push({ text: R.i18n, at: new Date() });
      plan(R.i18n).forEach(function (s) { if (s.t) s.t.done = true; put(s.t ? tool(s.t) : claude(s.say), true); });
      turn(R.readme);
    }
    bottom();
  }
  var SCENES = [
    // 보내기
    async function (tok) {
      await wait(1100, tok); hold = {};
      await typeOut(R.i18n, tok); await wait(520, tok); tap('enter'); await wait(3300, tok);
    },
    // 대기열: 앞의 작업이 아직 도는 동안 하나 더 보낸다
    async function (tok, on) {
      await wait(on ? 300 : 300 + LEAD, tok);
      await typeOut(R.readme, tok); await wait(480, tok); tap('enter'); await wait(3000, tok);
    },
    // 중단: 대기하던 요청이 받아들여져 그 작업이 도는 동안에 멈춘다
    async function (tok, on) {
      if (on) { hold = null; await until(function () { return !S.waiting.length && S.tool; }, 9000, tok); await wait(1450, tok); }
      else await wait(2500 + LEAD, tok);
      tap('stop'); await wait(2900, tok);
    },
    // 제안 채우기
    async function (tok) {
      await wait(1700, tok);
      hit('fill'); typed = R.commit; compose(true); ghost.classList.add('sweep');
      await wait(1100, tok); ghost.classList.remove('sweep');
      tap('enter'); await until(function () { return !S.busy; }, 12000, tok); await wait(2200, tok);
    }
  ];
  var tale = null;
  /** i 장면부터 차례대로 되풀이한다. 동작 줄이기에서는 고른 장면 하나만 보여 주고 멈춘다. */
  async function play(i) {
    if (tale) tale.dead = true;
    var tok = tale = { dead: false };
    for (var on = false; ; on = i < 2, i = (i + 1) % 4) {
      if (!on) open(i);
      mark(i, LONG[i] + (on || i !== 1 && i !== 2 ? 0 : LEAD));
      await SCENES[i](tok, on);
      if (reduce) return;
    }
  }
  steps.forEach(function (e, i) {
    e.addEventListener('click', function () {
      started = true;
      if (!seen) win.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });   // 창이 거의 가려져 있으면 보이는 만큼만 넘긴다
      play(i); wake();
    });
  });

  // ───────────── 시작: 동작 줄이기를 켠 방문자에게는 멈춘 화면을 보인다 ─────────────
  var started = false;
  reset(); mark(reduce ? 3 : 0, LONG[0]);
  function begin() { if (!started) { started = true; if (!reduce) play(0); } wake(); }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (en) { seen = en.isIntersecting && en.intersectionRatio > .25; });
      stage.classList.toggle('away', !seen);
      if (seen) begin();
    }, { threshold: [0, .26, .6] }).observe(win);
  } else { seen = true; begin(); }
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('resize', bottom);
})();
