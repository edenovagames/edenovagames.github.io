// 기본 언어 선택. 방문자가 직접 고른 언어가 있으면 그 언어, 없으면 접속 IP의 국가(한국이면 한국어, 그 밖은 영어).
// 국가를 알아내지 못하면 브라우저 언어를 따른다.
//
// <script> 속성
//   data-ko="ko/..."  영어 페이지: 한국어로 정해지면 이 주소로 옮긴다.
//   data-single       한 페이지에 두 언어가 있는 경우: window.edenovaLang(Promise) 결과를 페이지가 직접 반영한다.
//   둘 다 없으면      한국어 페이지: ?lang= 선택만 기억하고 옮기지 않는다.
(function () {
  var PREF = 'edenova-lang';
  var COUNTRY = 'edenova-country';
  var TIMEOUT = 1200;

  var script = document.currentScript;
  var koUrl = script.getAttribute('data-ko');
  var single = script.hasAttribute('data-single');
  var root = document.documentElement;

  function read(store, key) { try { return window[store].getItem(key); } catch (e) { return null; } }
  function write(store, key, value) { try { window[store].setItem(key, value); } catch (e) {} }
  function valid(lang) { return lang === 'ko' || lang === 'en' ? lang : null; }

  // 주소 끝의 index.html 과 .html 은 지운다(같은 쪽이라 다시 불러오지 않는다). 내 PC 에서 파일로 열 때는 두어야 한다.
  // .html 없는 주소는 GitHub Pages 가 같은 이름의 .html 파일을 내주기 때문에 열리므로, 그 주소에서만 지운다.
  if (/^https?:$/.test(location.protocol)) {
    var path = location.pathname.replace(/\/index\.html$/, '/');
    if (/(^|\.)(edenovagames\.com|github\.io)$/.test(location.hostname)) path = path.replace(/\.html$/, '');
    if (path !== location.pathname) history.replaceState(history.state, '', path + location.search + location.hash);
  }

  // 언어 전환 링크(?lang=ko|en)로 들어오면 그 선택을 기억하고 주소에서는 지운다.
  var params = new URLSearchParams(location.search);
  var chosen = valid(params.get('lang'));
  if (chosen) {
    write('localStorage', PREF, chosen);
    params.delete('lang');
    var query = params.toString();
    history.replaceState(null, '', location.pathname + (query ? '?' + query : '') + location.hash);
  } else {
    chosen = valid(read('localStorage', PREF));
  }
  window.edenovaSetLang = function (lang) { write('localStorage', PREF, lang); };

  if (!koUrl && !single) return;

  function toKorean() { location.replace(koUrl + location.search + location.hash); }

  // 주소의 #ko / #en 은 저장된 선택보다 우선한다.
  if (single && (location.hash === '#ko' || location.hash === '#en')) chosen = location.hash.slice(1);

  var country = read('sessionStorage', COUNTRY);
  var known = chosen || (country && (country === 'KR' ? 'ko' : 'en'));
  if (known) {
    if (koUrl && known === 'ko') toKorean();
    window.edenovaLang = Promise.resolve(known);
    return;
  }

  function lookup(url, parse) {
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, TIMEOUT);
    return fetch(url, { signal: controller.signal, cache: 'no-store' })
      .then(function (response) {
        if (!response.ok) throw new Error(response.status);
        return response.text();
      })
      .then(function (text) {
        var code = parse(text);
        if (!/^[A-Z]{2}$/.test(code) || code === 'XX') throw new Error('unknown country');
        return code;
      })
      .finally(function () { clearTimeout(timer); });
  }

  // 확인하는 동안 영어 화면이 잠깐 비쳤다가 바뀌지 않도록 본문을 가린다.
  var style = document.createElement('style');
  style.textContent = 'html.lang-pending body{visibility:hidden}';
  document.head.appendChild(style);
  root.classList.add('lang-pending');

  window.edenovaLang = lookup('https://www.cloudflare.com/cdn-cgi/trace', function (text) {
    return (text.match(/^loc=(\w+)/m) || [])[1];
  })
    .catch(function () {
      return lookup('https://api.country.is/', function (text) { return JSON.parse(text).country; });
    })
    .then(function (code) {
      write('sessionStorage', COUNTRY, code);
      return code === 'KR' ? 'ko' : 'en';
    })
    .catch(function () {
      return /^ko\b/i.test(navigator.language) ? 'ko' : 'en';
    })
    .then(function (lang) {
      // 옮겨 갈 때는 가린 채로 둔다.
      if (koUrl && lang === 'ko') toKorean();
      else root.classList.remove('lang-pending');
      return lang;
    });

  // 뒤로 가기로 가려진 화면이 복원되는 경우를 대비한다.
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) root.classList.remove('lang-pending');
  });
})();
