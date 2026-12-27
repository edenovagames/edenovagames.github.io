#!/usr/bin/env python3
"""Ezer 사이트 정적 점검. `python -I _src/check.py` — 브라우저 없이 링크·앵커·그림·언어 대응·금지어를 본다."""
import os, re, sys, posixpath
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ALLOWED_EXT = ("https://fonts.googleapis.com", "https://fonts.gstatic.com", "https://cdn.jsdelivr.net", "https://discord.gg/y9m83Y4SRe",
               "https://edenovagames.com/", "mailto:support@edenovagames.com")
errors, warns = [], []

def err(m): errors.append(m)

class P(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids, self.links, self.imgs, self.scripts, self.heads, self.metas, self.alts = set(), [], [], [], [], {}, []
        self.cur = None; self.text = []; self.lang = None; self.title = ""; self._t = False; self.h1 = 0; self.main = 0
    def handle_starttag(self, tag, a):
        a = dict(a)
        if "id" in a:
            if a["id"] in self.ids: err(f"{self.path}: 중복 id {a['id']}")
            self.ids.add(a["id"])
        if tag == "html": self.lang = a.get("lang")
        if tag == "a" and "href" in a: self.links.append(a["href"])
        if tag == "link" and "href" in a: self.links.append(a["href"])
        if tag == "img": self.imgs.append(a)
        if tag == "script": self.scripts.append(a)
        if tag in ("h2", "h3") and "id" in a: self.cur = (tag, a["id"]); self.text = []
        if tag == "h1": self.h1 += 1
        if tag == "main": self.main += 1
        if tag == "meta":
            k = a.get("name") or a.get("property")
            if k: self.metas[k] = a.get("content", "")
        if tag == "title": self._t = True
        if tag == "link" and a.get("rel") == "alternate": self.metas["hreflang:" + a.get("hreflang", "")] = a.get("href")
    def handle_endtag(self, tag):
        if tag == "title": self._t = False
        if self.cur and tag == self.cur[0]:
            self.heads.append(self.cur); self.cur = None
    def handle_data(self, d):
        if self._t: self.title += d

pages = {}
for dp, dn, fn in os.walk(ROOT):
    dn[:] = [d for d in dn if not d.startswith("_")]
    for f in fn:
        if f.endswith(".html"):
            full = os.path.join(dp, f); rel = os.path.relpath(full, ROOT).replace("\\", "/")
            p = P(); p.path = rel
            raw = open(full, encoding="utf-8").read()
            p.feed(raw); p.raw = raw
            pages[rel] = p

def target(frm, href):
    href = href.split("?")[0] if not href.startswith("#") else href
    path, _, frag = href.partition("#")
    if not path: return frm, frag
    t = posixpath.normpath(posixpath.join(posixpath.dirname(frm), path))
    if t.endswith("/") or os.path.isdir(os.path.join(ROOT, t)): t = posixpath.normpath(posixpath.join(t, "index.html"))
    if not os.path.exists(os.path.join(ROOT, t)) and os.path.isfile(os.path.join(ROOT, t + ".html")): t += ".html"
    return t, frag

for rel, p in pages.items():
    if p.h1 != 1: err(f"{rel}: h1 이 {p.h1}개")
    if p.main != 1: err(f"{rel}: main 이 {p.main}개")
    if not p.lang: err(f"{rel}: html lang 없음")
    for k in ("description", "og:title", "og:description", "og:image", "og:url", "hreflang:en", "hreflang:ko"):
        if not p.metas.get(k): err(f"{rel}: meta {k} 없음")
    img = p.metas.get("og:image", "")
    if img.startswith("https://edenovagames.com/ezer/") and not os.path.exists(os.path.join(ROOT, img[len("https://edenovagames.com/ezer/"):])): err(f"{rel}: og 그림 없음 {img}")
    for a in p.imgs:
        if "alt" not in a: err(f"{rel}: alt 속성 없음 {a.get('src')}")
        elif a["alt"] == "" and a.get("aria-hidden") != "true" and "mark" not in a.get("src", "") and "logo" not in a.get("src", ""): err(f"{rel}: 빈 alt {a.get('src')}")
        if not a.get("width") or not a.get("height"): warns.append(f"{rel}: 그림에 width/height 없음 {a.get('src')}")
        src = a.get("src", "")
        if src and not src.startswith(("http", "data:")) and not os.path.exists(os.path.join(ROOT, posixpath.normpath(posixpath.join(posixpath.dirname(rel), src)))): err(f"{rel}: 그림 파일 없음 {src}")
        for part in filter(None, (v.strip().split(" ")[0] for v in a.get("srcset", "").split(","))):
            if not os.path.exists(os.path.join(ROOT, posixpath.normpath(posixpath.join(posixpath.dirname(rel), part)))): err(f"{rel}: srcset 그림 파일 없음 {part}")
    for s in p.scripts:
        src = s.get("src")
        if src and src.startswith("http"): err(f"{rel}: 바깥 스크립트 {src}")
    for href in p.links:
        if href.startswith(("mailto:", "http")):
            if not href.startswith(ALLOWED_EXT): err(f"{rel}: 허용 목록 밖 바깥 주소 {href}")
            continue
        t, frag = target(rel, href)
        if t.startswith(".."):  # 스튜디오 쪽(읽기 전용) 파일: 있는지만
            if not os.path.exists(os.path.normpath(os.path.join(ROOT, t))): err(f"{rel}: 링크 대상 없음 {href}")
            continue
        if t not in pages and not os.path.exists(os.path.join(ROOT, t)): err(f"{rel}: 링크 대상 없음 {href}"); continue
        if frag and t in pages and frag not in pages[t].ids: err(f"{rel}: 앵커 없음 {href}")
        if frag and t not in pages and t.endswith(".html"): pass
    if "{{" in p.raw or "}}" in re.sub(r"<style.*?</style>|<script.*?</script>", "", p.raw, flags=re.S): err(f"{rel}: 풀리지 않은 {{{{ }}}} 표시")
    # 금지어·개인 정보
    low = re.sub(r"<script.*?</script>", "", p.raw, flags=re.S)
    plain = re.sub(r"<[^>]+>", " ", low)
    for pat, why in [(re.escape(os.environ.get("USERNAME") or os.environ.get("USER") or "\0"), "개인 이름(실행한 PC 의 사용자 이름)"), (r"C:\\Users\\(?!you\b)", "개인 경로"), (r"AppData\\Local\\Temp", "임시 경로"),
                     (r"[\w.+-]+@[\w-]+\.[\w.]+", None)]:
        for m in re.finditer(pat, plain):
            if why is None:
                if m.group(0) != "support@edenovagames.com": err(f"{rel}: 다른 이메일 {m.group(0)}")
            else: err(f"{rel}: {why} {m.group(0)}")
    if not rel.endswith("usage.html"):
        for m in re.finditer(r"\$\s?\d|₩|\d\s?원\b|USD|\bEUR\b|\bprice\b|\bpricing\b|\bbuy\b|\bpurchase\b|\border now\b|가격|구매하|할인|\bdiscount\b", plain, re.I):
            ctx = plain[max(0, m.start() - 50): m.end() + 40].replace("\n", " ")
            warns.append(f"{rel}: 가격·판매 낱말 확인 필요: …{ctx}…")
    if re.search(r"\b\d[\d,]*\s?(users|reviews|downloads|stars|명 이상|개의 리뷰)\b", plain, re.I): err(f"{rel}: 사용자 수·후기 같은 숫자 의심")
    if "Anthropic" not in plain and (rel.endswith("index.html")): err(f"{rel}: 면책 문구 없음")

# 영어·한국어 대응
for rel in list(pages):
    if rel.startswith("ko/"): continue
    ko = "ko/" + rel
    if ko not in pages: err(f"{rel}: 한국어 쪽 없음"); continue
    a, b = pages[rel], pages[ko]
    if [h[1] for h in a.heads] != [h[1] for h in b.heads]: err(f"{rel}: h2/h3 id 가 한국어와 다름\n  en={[h[1] for h in a.heads]}\n  ko={[h[1] for h in b.heads]}")
    if [h[0] for h in a.heads] != [h[0] for h in b.heads]: err(f"{rel}: h2/h3 종류가 한국어와 다름")
    ca = re.findall(r'<figure class="shot', a.raw); cb = re.findall(r'<figure class="shot', b.raw)
    if len(ca) != len(cb): err(f"{rel}: 그림 수 다름 en={len(ca)} ko={len(cb)}")
    for tag in ("<table", "callout", "<li>", "<kbd>"):
        na, nb = a.raw.count(tag), b.raw.count(tag)
        if tag in ("<table", "callout") and na != nb: err(f"{rel}: {tag} 수 다름 en={na} ko={nb}")
        elif tag in ("<li>", "<kbd>") and abs(na - nb) > max(3, na * 0.15): warns.append(f"{rel}: {tag} 수 차이 en={na} ko={nb}")
for rel in pages:
    if rel.startswith("ko/") and rel[3:] not in pages: err(f"{rel}: 영어 쪽 없음")

print(f"pages={len(pages)} errors={len(errors)} warnings={len(warns)}")
for e in errors: print("ERR ", e)
for w in warns: print("WARN", w)
sys.exit(1 if errors else 0)
