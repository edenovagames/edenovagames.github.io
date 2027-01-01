#!/usr/bin/env python3
"""Ezer 전용 사이트 생성기. `python -I _src/build.py` 로 ezer/ 안의 정적 HTML 과 검색 색인을 다시 만든다.
호스팅에는 이 폴더(_src)가 필요 없다(밑줄로 시작하는 폴더는 GitHub Pages 가 내보내지 않는다).
글은 _src/content/<ko|en>/*.html 에 있다. 두 언어는 같은 장·같은 h2/h3 id 를 가져야 한다(check.py 가 맞춰 본다)."""
import os, re, sys, html, json, posixpath
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # .../ezer
SRC = os.path.join(ROOT, "_src")
BASE = "https://edenovagames.com/ezer/"
DISCORD = "https://discord.gg/y9m83Y4SRe"
EMAIL = "support@edenovagames.com"

CHAPTERS = ["start", "screens", "session", "work", "time", "create", "settings", "privacy", "help"]

UI = {
    "en": dict(
        lang="en", html_lang="en", name="English", other="ko", other_name="한국어",
        skip="Skip to content", nav_home="Overview", nav_guide="Guide", nav_hl="Highlights", nav_ft="Features", nav_pv="Privacy", read_guide="Read the guide", products="Products", studio_alt="Edenova Games home",
        guide_title="User guide", guide_label="Guide", contents="Contents", search_ph="Search the guide", search_label="Search the guide",
        search_none="No matches. Try a shorter word.", on_page="On this page", prev="Previous", next="Next", guide_home="Guide home",
        tag_note="Note", tag_tip="Tip", tag_warn="Heads-up", tag_limit="Limits", table_label="Table (scrolls sideways on small screens)",
        anchor="Link to this section", chapter="Chapter", crumb_home="Ezer",
        site_desc="Ezer shows every Claude Code session in one Windows app.",
        og_title="Ezer",
        guide_desc="The Ezer user guide: getting started, reading the screens, working in a session, working beside a session, usage and cache, new sessions, settings, privacy and troubleshooting.",
        footer_about="Ezer is made by Edenova Games.",
        footer_disclaimer="Ezer is an unofficial tool and is not affiliated with Anthropic. Claude and Claude Code are trademarks of Anthropic, PBC.",
        f_guide="Guide", f_contact="Contact", f_studio="Edenova Games", f_discord="Discord community", f_email="E-mail", f_studio_home="Studio home", f_products="Products",
        copy="© 2026 Edenova Games", top="Back to top ↑", updated="Screens show sample data.",
        home_title="Ezer: every session, at a glance", guide_page_title="Ezer user guide",
    ),
    "ko": dict(
        lang="ko", html_lang="ko", name="한국어", other="en", other_name="EN",
        skip="본문으로 건너뛰기", nav_home="개요", nav_guide="가이드", nav_hl="하이라이트", nav_ft="기능", nav_pv="개인정보", read_guide="가이드 보기", products="제품", studio_alt="Edenova Games 홈",
        guide_title="사용 가이드", guide_label="가이드", contents="목차", search_ph="가이드 검색", search_label="가이드 검색",
        search_none="찾은 내용이 없습니다. 더 짧은 낱말로 검색합니다.", on_page="이 페이지에서", prev="이전", next="다음", guide_home="가이드 첫 화면",
        tag_note="참고", tag_tip="팁", tag_warn="주의", tag_limit="한계", table_label="표(좁은 화면에서는 옆으로 밀어 봅니다)",
        anchor="이 절로 연결되는 링크", chapter="장", crumb_home="Ezer",
        site_desc="Ezer는 모든 Claude Code 세션을 한 화면에 보여 주는 Windows 앱입니다.",
        og_title="Ezer",
        guide_desc="Ezer 사용 가이드: 시작하기, 화면 읽기, 세션 다루기, 세션 옆에서 작업하기, 사용량·캐시, 새 세션, 설정, 개인정보, 문제 해결.",
        footer_about="Ezer는 Edenova Games가 만듭니다.",
        footer_disclaimer="Ezer는 Anthropic과 관계없는 비공식 도구입니다. Claude와 Claude Code는 Anthropic, PBC의 상표입니다.",
        f_guide="가이드", f_contact="문의", f_studio="Edenova Games", f_discord="Discord 커뮤니티", f_email="이메일", f_studio_home="스튜디오 홈", f_products="제품",
        copy="© 2026 Edenova Games", top="맨 위로 ↑", updated="화면의 내용은 예시 데이터입니다.",
        home_title="Ezer: 모든 세션을 한눈에", guide_page_title="Ezer 사용 가이드",
    ),
}

# ───────────────────────── 쪽 경로 ─────────────────────────
def page_path(lang, slug=None, guide=False):
    """ezer/ 기준 상대 경로."""
    base = "" if lang == "en" else "ko/"
    if not guide:
        return base + "index.html"
    return base + "guide/" + (slug + ".html" if slug else "index.html")

def depth(path):
    return path.count("/")

def rel(frm, to):
    r = posixpath.relpath(to, posixpath.dirname(frm) or ".")
    if posixpath.basename(r) == "index.html":   # 주소에 index.html 이 붙지 않게 폴더 주소로 건다
        r = r[: -len("index.html")] or "./"
    return r.removesuffix(".html")              # .html 없는 주소(GitHub Pages 가 같은 이름의 .html 파일을 내준다)

def abs_url(path):
    if path.endswith("index.html"):
        path = path[: -len("index.html")]
    return BASE + path.removesuffix(".html")

# ───────────────────────── 내용 불러오기 ─────────────────────────
def read_content(lang, name):
    p = os.path.join(SRC, "content", lang, name + ".html")
    with open(p, encoding="utf-8") as f:
        text = f.read()
    meta = {}
    for m in re.finditer(r"<!--\s*(title|summary|intro|desc)\s*:(.*?)-->", text, re.S):
        meta[m.group(1)] = m.group(2).strip()
    body = re.sub(r"<!--\s*(title|summary|intro|desc)\s*:.*?-->\s*", "", text, flags=re.S)
    return meta, body

_dims = {}
def img_dims(name, lang):
    key = (name, lang)
    if key not in _dims:
        p = os.path.join(ROOT, "assets", "img", f"{name}-{lang}.webp")
        with Image.open(p) as im:
            _dims[key] = im.size
    return _dims[key]

# 메인의 움직이는 구슬 GIF 폭(orb-<상태>-anim-<폭>.gif)
ORB_STEPS = (600, 1200)

# 화면 크기에 맞는 해상도를 브라우저가 고른다(원본은 4배율 무손실). 작은 판은 <이름>-<폭>.webp
STEPS = (800, 1600, 3200)
SIZES = {"hero": "(min-width:1450px) 1360px, 94vw", "hl": "(min-width:1908px) 430px, (min-width:1500px) calc(25vw - 47px), (min-width:1050px) 450px, (min-width:760px) 45vw, (min-width:530px) 430px, 82vw",
         "ft": "(min-width:1260px) 1180px, 94vw", "orb": "(min-width:900px) 290px, 46vw",
         "narrow": "340px", "mid": "(min-width:760px) 680px, 94vw", "preset": "(min-width:760px) 420px, 94vw", "shot": "(min-width:1100px) 820px, 94vw"}

def srcset(name, A):
    """name: 언어까지 붙은 이름"""
    base = os.path.join(ROOT, "assets", "img", name)
    with Image.open(base + ".webp") as im:
        full = im.size[0]
    items = [f"{A}img/{name}-{w}.webp {w}w" for w in STEPS if os.path.exists(f"{base}-{w}.webp")]
    return ", ".join(items + [f"{A}img/{name}.webp {full}w"])

def sizes(name, cls=""):
    for key in ([cls] if cls in SIZES else []) + [name, name.split("-")[0]]:
        if key in SIZES: return SIZES[key]
    return SIZES["shot"]

def orb(state, size="md"):
    return f'<span class="orb {state} s-{size}" aria-hidden="true"></span>'

def expand(body, lang, ui, depth_assets, chapters_html=""):
    A = depth_assets

    def shot(m):
        parts = [p.strip() for p in m.group(1).split("|")]
        name, alt, cap = parts[0], parts[1], parts[2]
        cls = parts[3] if len(parts) > 3 else ""
        w, h = img_dims(name, lang)
        src = f"{A}img/{name}-{lang}.webp"
        c = f"<figcaption>{cap}</figcaption>" if cap else ""
        return (f'<figure class="shot {cls}"><a href="{src}" target="_blank" rel="noopener" draggable="false">'
                f'<img draggable="false" src="{src}" srcset="{srcset(name + "-" + lang, A)}" sizes="{sizes("shot", cls)}" width="{w}" height="{h}" alt="{html.escape(alt, quote=True)}" loading="lazy" decoding="async"></a>{c}</figure>')

    def pic(m):
        parts = [p.strip() for p in m.group(1).split("|")]
        name, alt = parts[0], parts[1]
        eager = len(parts) > 2 and parts[2] == "eager"
        w, h = img_dims(name, lang)
        extra = ' id="hero-shot" fetchpriority="high"' if eager else ' loading="lazy" decoding="async"'
        return f'<img draggable="false" src="{A}img/{name}-{lang}-1600.webp" srcset="{srcset(name + "-" + lang, A)}" sizes="{sizes(name)}" width="{w}" height="{h}" alt="{html.escape(alt, quote=True)}"{extra}>'

    def pulse(m):
        # 구슬의 빛만 숨 쉬는 그림: 빛이 약한 바탕(<이름>-base) 위에 빛 층(<이름>-glow)을 겹치고 위층의 투명도만 움직인다
        # (ezer.css 의 .pulse). 움직임을 줄인 방문자에게는 두 장이 겹친 채라 가장 밝은 그림이 보인다.
        name, alt = (p.strip() for p in m.group(1).split("|"))
        over = pic(re.match(r"(.*)", f"{name}-glow|"))
        return f'<div class="pulse">{pic(re.match(r"(.*)", f"{name}-base|{alt}"))}{over.replace("<img ", '<img aria-hidden="true" ', 1)}</div>'

    def demo(m):
        # 홈의 재생 데모(assets/demo-<이름>.js 가 채운다). 누를 수 있는 것은 장면 이름뿐이다(map-card 는 움직이는 그림).
        # 스크립트를 끈 방문자에게는 그림이 보인다.
        name, pic_name, alt = (p.strip() for p in m.group(1).split("|"))
        for ext in ("js", "css"):
            if not os.path.exists(os.path.join(ROOT, "assets", f"demo-{name.split('-')[0]}.{ext}")): raise SystemExit(f"데모 파일 없음: demo-{name}.{ext}")
        cls, role = {"reply": ("ezd", "group"), "map": ("ezd ezm", "group"), "map-card": ("ezm-card", "img")}[name]
        return (f'<div class="{cls}" role="{role}" aria-label="{html.escape(alt, quote=True)}" data-img="{A}img/">'
                f'<noscript>{pic(re.match(r"(.*)", f"{pic_name}|{alt}"))}</noscript></div>')

    def ball(m):
        name = f"orb-{m.group(1)}"
        still = f'<img draggable="false" src="{A}img/{name}-800.webp" srcset="{srcset(name, A)}" sizes="{SIZES["orb"]}" width="1539" height="1539" alt="{html.escape(m.group(2).strip(), quote=True)}" loading="lazy" decoding="async">'
        # 물이 흐르는 GIF(바탕색은 .chap.dark 와 같다). 선명도가 더 필요한 화면만 1200 판을 받는다.
        # 동작 줄이기를 켠 방문자에게는 <img> 의 정지 그림이 보인다.
        for w in ORB_STEPS:
            if not os.path.exists(os.path.join(ROOT, "assets", "img", f"{name}-anim-{w}.gif")): raise SystemExit(f"움직이는 그림 없음: {name}-anim-{w}.gif")
        items = ", ".join(f"{A}img/{name}-anim-{w}.gif {w}w" for w in ORB_STEPS)
        # 저장·복사·길게 누르기는 GIF 가 아니라 PNG(<이름>.png, 배경 투명)를 받게 투명한 PNG 를 위에 겹친다(ezer.css 의 .orb-save).
        if not os.path.exists(os.path.join(ROOT, "assets", "img", f"{name}.png")): raise SystemExit(f"저장용 그림 없음: {name}.png")
        save = f'<img class="orb-save" draggable="false" src="{A}img/{name}.png" width="1200" height="1200" alt="" aria-hidden="true" loading="lazy" decoding="async">'
        return f'<span class="orb-shot"><picture><source media="(prefers-reduced-motion: no-preference)" type="image/gif" srcset="{items}" sizes="{SIZES["orb"]}">{still}</picture>{save}</span>'

    def src(m):
        return f"{A}img/{m.group(1)}-{lang}.webp"

    body = re.sub(r"\{\{shot:(.*?)\}\}", shot, body, flags=re.S)
    body = re.sub(r"\{\{pic:(.*?)\}\}", pic, body, flags=re.S)
    body = re.sub(r"\{\{pulse:(.*?)\}\}", pulse, body, flags=re.S)
    body = re.sub(r"\{\{demo:(.*?)\}\}", demo, body, flags=re.S)
    body = re.sub(r"\{\{ball:(\w+)\|(.*?)\}\}", ball, body)
    body = re.sub(r"\{\{srcset:([\w-]+)\}\}", lambda m: srcset(f"{m.group(1)}-{lang}", A), body)
    body = re.sub(r"\{\{src:([\w-]+)\}\}", src, body)
    body = re.sub(r"\{\{orb:(\w+)(?::(\w+))?\}\}", lambda m: orb(m.group(1), m.group(2) or "md"), body)
    for kind, key in (("note", "tag_note"), ("tip", "tag_tip"), ("warn", "tag_warn"), ("limit", "tag_limit")):
        body = re.sub(r"\{\{%s\}\}(.*?)\{\{/%s\}\}" % (kind, kind),
                      lambda m, k=kind, kk=key: f'<div class="callout {k}"><span class="c-label">{ui[kk]}</span>{m.group(1).strip()}</div>', body, flags=re.S)
    body = re.sub(r"\{\{table(?::([\w-]+))?\}\}(.*?)\{\{/table\}\}",
                  lambda m: f'<div class="table-wrap" tabindex="0" role="region" aria-label="{ui["table_label"]}"><table class="{m.group(1) or ""}">{m.group(2).strip()}</table></div>', body, flags=re.S)
    body = body.replace("{A}", A).replace("{{chapters}}", chapters_html)
    body = re.sub(r'href="((?![a-z]+:)[^"?#]*)\.html(?=[?#"])', r'href="\1', body)
    body = body.replace("{{discord}}", DISCORD).replace("{{email}}", EMAIL)
    return body

def strip_tags(s):
    s = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", s, flags=re.S)
    s = re.sub(r"<[^>]+>", " ", s)
    return re.sub(r"\s+", " ", html.unescape(s)).strip()

def add_anchors(body, ui):
    heads = []
    def sub(m):
        tag, hid, inner = m.group(1), m.group(2), m.group(3)
        heads.append((tag, hid, strip_tags(inner)))
        return f'<{tag} id="{hid}">{inner}<a class="anchor" href="#{hid}" aria-label="{ui["anchor"]}">#</a></{tag}>'
    body = re.sub(r"<(h[23]) id=\"([\w-]+)\">(.*?)</\1>", sub, body, flags=re.S)
    return body, heads

def search_sections(body, chapter_title, page_url):
    """h2/h3 마다 그 아래 글을 한 항목으로 만든다."""
    items = []
    pat = re.compile(r"<(h[23]) id=\"([\w-]+)\">(.*?)</\1>", re.S)
    marks = list(pat.finditer(body))
    for i, m in enumerate(marks):
        end = marks[i + 1].start() if i + 1 < len(marks) else len(body)
        text = strip_tags(body[m.end():end])
        title = strip_tags(re.sub(r'<a class="anchor".*?</a>', "", m.group(3)))
        items.append({"u": f"{page_url}#{m.group(2)}", "c": chapter_title, "t": title, "x": text[:900]})
    return items

# ───────────────────────── 공통 머리·바닥 ─────────────────────────
PRETENDARD = "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"

def head(lang, ui, path, title, desc, og_image, extra_alt=True, extra=""):
    A = "../" * depth(path) + "assets/"
    S = "../" * (depth(path) + 1)             # 스튜디오 루트
    en_path, ko_path = page_path_alt(path)
    lang_js = f'<script src="{S}lang.js?v=3" data-ko="{rel(path, ko_path)}"></script>' if lang == "en" else f'<script src="{S}lang.js?v=3"></script>'
    og_img = BASE + "assets/" + og_image
    loc = "ko_KR" if lang == "ko" else "en_US"
    return f'''<!doctype html>
<html lang="{ui["html_lang"]}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  {lang_js}
  <script>document.documentElement.className+=' js'</script>
  <meta name="theme-color" content="#0e1013">
  <title>{html.escape(title)}</title>
  <meta name="description" content="{html.escape(desc, quote=True)}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="{loc}">
  <meta property="og:site_name" content="Ezer">
  <meta property="og:title" content="{html.escape(title, quote=True)}">
  <meta property="og:description" content="{html.escape(desc, quote=True)}">
  <meta property="og:image" content="{og_img}">
  <meta property="og:url" content="{abs_url(path)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="alternate" hreflang="en" href="{abs_url(en_path)}">
  <link rel="alternate" hreflang="ko" href="{abs_url(ko_path)}">
  <link rel="alternate" hreflang="x-default" href="{abs_url(en_path)}">
  <link rel="icon" href="{A}ezer-favicon.ico" sizes="any">
  <link rel="icon" type="image/png" sizes="32x32" href="{A}ezer-favicon-32.png">
  <link rel="icon" type="image/png" sizes="16x16" href="{A}ezer-favicon-16.png">
  <link rel="apple-touch-icon" href="{A}ezer-apple-touch.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  {'<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>' if lang == "ko" else ''}
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@500;600;700;800&display=swap" rel="stylesheet">
  {f'<link rel="stylesheet" href="{PRETENDARD}">' if lang == "ko" else ''}
  <link rel="stylesheet" href="{A}ezer.css?v=11">{extra}
</head>
'''

def page_path_alt(path):
    """이 쪽의 영어·한국어 경로 쌍."""
    if path.startswith("ko/"):
        return path[3:], path
    return path, "ko/" + path

def site_header(lang, ui, path, current):
    A = "../" * depth(path) + "assets/"
    S = "../" * (depth(path) + 1)
    home = rel(path, page_path(lang))
    guide = rel(path, page_path(lang, guide=True))
    other_path = page_path_alt(path)[1] if lang == "en" else page_path_alt(path)[0]
    other = rel(path, other_path) + f"?lang={ui['other']}"
    studio = S + ("" if lang == "en" else "ko/")
    products = S + ("products" if lang == "en" else "ko/products")
    on_home = current == "home"
    pre = "" if on_home else home
    def sec(i, label):
        return f'<a href="{pre}#{i}" data-section="{i}">{label}</a>' if on_home else f'<a href="{pre}#{i}">{label}</a>'
    gcur = ' aria-current="page"' if current == "guide" else ""
    gsec = f'<a href="#guide" data-section="guide">{ui["nav_guide"]}</a>' if on_home else f'<a href="{guide}"{gcur}>{ui["nav_guide"]}</a>'
    return f'''<body>
<a class="skip" href="#main">{ui["skip"]}</a>
<header class="lnav" id="top">
  <a class="wordmark" draggable="false" href="{home}" aria-label="Ezer"><img draggable="false" src="{A}ezer-wordmark.svg" width="72" height="26" alt="Ezer"></a>
  <nav class="lnav-links" aria-label="Ezer">
    {sec("overview", ui["nav_home"])}{sec("highlights", ui["nav_hl"])}{sec("features", ui["nav_ft"])}{sec("privacy", ui["nav_pv"])}{gsec}
  </nav>
  <div class="lnav-actions"><a class="lang" href="{other}" hreflang="{ui["other"]}" lang="{ui["other"]}">{ui["other_name"]}</a><a class="btn primary" href="{guide}">{ui["read_guide"]}</a></div>
</header>
'''

def site_footer(lang, ui, path, chapters=True):
    """chapters=False: 옆에 목차가 있는 가이드 쪽. 바닥글에서 가이드 장 목록을 뺀다."""
    S = "../" * (depth(path) + 1)
    guide = rel(path, page_path(lang, guide=True))
    studio = S + ("" if lang == "en" else "ko/")
    products = S + ("products" if lang == "en" else "ko/products")
    links = "".join(
        f'<li><a href="{rel(path, page_path(lang, s, True))}">{CHAPTER_TITLES[lang][s]}</a></li>' for s in CHAPTERS)
    column = f'''
    <div>
      <h2>{ui["f_guide"]}</h2>
      <ul><li><a href="{guide}">{ui["guide_home"]}</a></li>{links}</ul>
    </div>''' if chapters else ""
    return f'''<footer class="site-footer">
  <div class="footer-grid{"" if chapters else " no-guide"}">
    <div>
      <h2>Ezer</h2>
      <p>{ui["footer_about"]}</p>
      <p>{ui["footer_disclaimer"]}</p>
    </div>{column}
    <div>
      <h2>{ui["f_contact"]}</h2>
      <ul>
        <li><a href="mailto:{EMAIL}">{EMAIL}</a></li>
        <li><a href="{DISCORD}" target="_blank" rel="noopener noreferrer">{ui["f_discord"]}</a></li>
        <li><a href="{studio}">{ui["f_studio_home"]}</a></li>
        <li><a href="{products}">{ui["f_products"]}</a></li>
      </ul>
    </div>
  </div>
  <div class="footer-bottom"><span>{ui["copy"]}</span><a href="#top">{ui["top"]}</a></div>
</footer>
'''

# ───────────────────────── 쪽 만들기 ─────────────────────────
CHAPTER_TITLES = {"en": {}, "ko": {}}
CHAPTER_META = {"en": {}, "ko": {}}
for _l in ("en", "ko"):
    for _s in CHAPTERS:
        _m, _ = read_content(_l, _s)
        CHAPTER_TITLES[_l][_s] = _m["title"]
        CHAPTER_META[_l][_s] = _m

def write(path, text):
    full = os.path.join(ROOT, *path.split("/"))
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)

SEARCH = {"en": [], "ko": []}

def guide_nav(lang, ui, path, current_slug):
    items = []
    for i, s in enumerate(CHAPTERS):
        cur = ' aria-current="page"' if s == current_slug else ""
        items.append(f'<li><a href="{rel(path, page_path(lang, s, True))}"{cur}>{CHAPTER_TITLES[lang][s]}</a></li>')
    home_cur = ' aria-current="page"' if current_slug is None else ""
    home = rel(path, page_path(lang, guide=True))
    return f'''<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="guide-nav">{ui["contents"]}</button>
    <nav class="guide-nav" id="guide-nav" aria-label="{ui["guide_title"]}">
      <div class="search" role="search">
        <label class="visually-hidden" for="guide-search">{ui["search_label"]}</label>
        <input id="guide-search" type="search" placeholder="{ui["search_ph"]}" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="search-results" aria-autocomplete="list">
        <kbd class="slash" aria-hidden="true">/</kbd>
        <ul id="search-results" class="search-results" role="listbox" hidden></ul>
      </div>
      <h2>{ui["guide_label"]}</h2>
      <a class="nav-home" href="{home}"{home_cur}>{ui["guide_home"]}</a>
      <ol>{"".join(items)}</ol>
    </nav>'''

def build_guide_page(lang, slug):
    ui = UI[lang]
    path = page_path(lang, slug, True)
    A = "../" * depth(path) + "assets/"
    if slug is None:
        meta, body = read_content(lang, "index")
        title_h1 = meta["title"]
        order_idx = None
    else:
        meta, body = read_content(lang, slug)
        title_h1 = meta["title"]
        order_idx = CHAPTERS.index(slug)
    # 장 카드
    cards = "".join(
        f'<a href="{rel(path, page_path(lang, s, True))}"><b><i>{i + 1:02d}</i>{CHAPTER_TITLES[lang][s]}</b><span>{CHAPTER_META[lang][s]["summary"]}</span></a>'
        for i, s in enumerate(CHAPTERS))
    chapters_html = f'<div class="chapter-cards">{cards}</div>'
    body = expand(body, lang, ui, A, chapters_html)
    body, heads = add_anchors(body, ui)
    # 이 페이지에서
    toc_items = "".join(f'<li class="{"l3" if t == "h3" else "l2"}"><a href="#{i}">{html.escape(tx)}</a></li>' for t, i, tx in heads)
    toc = f'<aside class="toc" aria-label="{ui["on_page"]}"><h2>{ui["on_page"]}</h2><ul>{toc_items}</ul></aside>' if heads else '<aside class="toc"></aside>'
    inline_toc = f'<details class="inline-toc"><summary>{ui["on_page"]}</summary><ul>{toc_items}</ul></details>' if heads else ""
    # 이전/다음
    prev_html = next_html = ""
    if slug is None:
        nxt = CHAPTERS[0]
        next_html = f'<a class="next" href="{rel(path, page_path(lang, nxt, True))}" rel="next"><small>{ui["next"]}</small>{CHAPTER_TITLES[lang][nxt]} →</a>'
    else:
        i = order_idx
        if i == 0:
            prev_html = f'<a class="prev" href="{rel(path, page_path(lang, guide=True))}" rel="prev"><small>{ui["prev"]}</small>← {ui["guide_home"]}</a>'
        else:
            p = CHAPTERS[i - 1]
            prev_html = f'<a class="prev" href="{rel(path, page_path(lang, p, True))}" rel="prev"><small>{ui["prev"]}</small>← {CHAPTER_TITLES[lang][p]}</a>'
        if i + 1 < len(CHAPTERS):
            n = CHAPTERS[i + 1]
            next_html = f'<a class="next" href="{rel(path, page_path(lang, n, True))}" rel="next"><small>{ui["next"]}</small>{CHAPTER_TITLES[lang][n]} →</a>'
    pager = f'<nav class="pager" aria-label="{ui["guide_title"]}">{prev_html}{next_html}</nav>'
    num = f'{ui["chapter"]} {order_idx + 1}' if order_idx is not None else ui["guide_title"]
    crumbs = (f'<nav class="crumbs" aria-label="breadcrumb"><a href="{rel(path, page_path(lang))}">{ui["crumb_home"]}</a> / '
              f'<a href="{rel(path, page_path(lang, guide=True))}">{ui["guide_label"]}</a>' + (f' / {num}' if order_idx is not None else '') + '</nav>')
    desc = meta.get("desc") or meta["intro"]
    page_title = f'{title_h1} — {ui["guide_page_title"]}' if slug else f'{ui["guide_page_title"]}'
    og = f"og-ezer-{lang}.png"
    out = head(lang, ui, path, page_title, strip_tags(desc), og)
    out += site_header(lang, ui, path, "guide")
    out += f'''<div class="guide">
  <div class="guide-side">
    {guide_nav(lang, ui, path, slug)}
  </div>
  <main class="article" id="main">
    {crumbs}
    <h1>{title_h1}</h1>
    <p class="intro">{meta["intro"]}</p>
    {inline_toc}
    <div class="article-body">
{body}
    </div>
    {pager}
    <p class="updated">{ui["updated"]}</p>
  </main>
  {toc}
</div>
'''
    out += site_footer(lang, ui, path, chapters=False)
    out += f'<script src="{A}search-{lang}.js?v=6"></script>\n<script src="{A}ezer.js?v=3" defer></script>\n</body>\n</html>\n'
    write(path, out)
    SEARCH[lang].extend(search_sections(body, title_h1 if slug else ui["guide_label"], rel(path, path)))
    return heads

def build_home(lang):
    ui = UI[lang]
    path = page_path(lang)
    A = "../" * depth(path) + "assets/"
    meta, body = read_content(lang, "home")
    guide = rel(path, page_path(lang, guide=True))
    body = body.replace("{{guide}}", guide)
    door = "".join(f'<a href="{rel(path, page_path(lang, s, True))}"><b>{i + 1:02d}</b>{CHAPTER_TITLES[lang][s]}</a>' for i, s in enumerate(CHAPTERS))
    body = body.replace("{{door}}", door)
    # 장 링크: {{ch:slug}} → 쪽 주소
    body = re.sub(r"\{\{ch:([\w-]+)(#[\w-]+)?\}\}", lambda m: rel(path, page_path(lang, m.group(1), True)) + (m.group(2) or ""), body)
    body = expand(body, lang, ui, A)
    desc = meta["desc"]
    # 데모는 앱의 글꼴(Pretendard)을 쓴다. 영어 쪽에는 이 글꼴이 없으므로 여기서만 더한다.
    extra = f'\n  <link rel="stylesheet" href="{A}demo-reply.css?v=6">\n  <link rel="stylesheet" href="{A}demo-map.css?v=4">'
    if lang == "en":
        extra = f'\n  <link rel="stylesheet" href="{PRETENDARD}">' + extra
    out = head(lang, ui, path, ui["home_title"], desc, f"og-ezer-{lang}.png", extra=extra)
    out += site_header(lang, ui, path, "home")
    out += f'<main id="main">\n{body}\n</main>\n'
    out += site_footer(lang, ui, path)
    out += f'<script src="{A}ezer.js?v=3" defer></script>\n<script src="{A}demo-reply.js?v=6" defer></script>\n<script src="{A}demo-map.js?v=4" defer></script>\n</body>\n</html>\n'
    write(path, out)

def clean():
    import glob
    for pat in ("guide/*.html", "ko/guide/*.html", "index.html", "ko/index.html"):
        for f in glob.glob(os.path.join(ROOT, *pat.split("/"))):
            os.remove(f)

def main():
    clean()
    # 장 쪽의 {{ch:...}} 같은 장 교차 링크는 일반 상대 링크(slug.html#id)로 쓴다.
    for lang in ("en", "ko"):
        build_guide_page(lang, None)
        for s in CHAPTERS:
            build_guide_page(lang, s)
        build_home(lang)
        ui = UI[lang]
        labels = {"none": ui["search_none"]}
        write(f"assets/search-{lang}.js",
              "window.EZER_SEARCH=" + json.dumps(SEARCH[lang], ensure_ascii=False, separators=(",", ":")) + ";\n" +
              "window.EZER_SEARCH_LABELS=" + json.dumps(labels, ensure_ascii=False) + ";\n")
    print("built", len(CHAPTERS) * 2 + 4, "pages")

if __name__ == "__main__":
    main()
