"""포트폴리오에 올리는 Ezer 홍보 그림(ToolDeck 그림과 같은 구성)을 만든다.
`python -I _src/promo.py` → ezer/assets/img/promo-{en,ko}[-1280|-1920].webp
ezer/assets/img 의 g-sessions, hero 화면을 쓴다. Microsoft Edge(headless, 창 없음)와 Pillow 가 필요하다."""
import os
import subprocess
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent          # .../ezer
IMG = ROOT / "assets" / "img"
W, H, SCALE = 2560, 1440, 1.5

TEXT = {
    "en": dict(
        lang="en", sub="for Windows", eyebrow="A COMPANION APP FOR CLAUDE CODE",
        head="Every session, <em>at a glance.</em>",
        lead="See what each one is doing, how long it has left, and when it needs you.",
        pill_you="Sessions that need you, first", pill_mini="Mini window"),
    "ko": dict(
        lang="ko", sub="for Windows", eyebrow="CLAUDE CODE 세션 관제 앱",
        head="모든 세션을, <em>한눈에.</em>",
        lead="무엇을 하는지, 얼마나 남았는지, 내 답을 기다리는지 바로 확인합니다.",
        pill_you="응답이 필요한 세션부터", pill_mini="미니 창"),
}

PAGE = """<!doctype html>
<html lang="{lang}"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css">
<style>
*{{margin:0;padding:0;box-sizing:border-box}}
html,body{{width:{w}px;height:{h}px;overflow:hidden}}
body{{position:relative;color:#fff;font-family:"Segoe UI",Pretendard,sans-serif;
  background:radial-gradient(1100px 620px at 0 0,rgba(95,141,255,.17),transparent 70%),
             radial-gradient(1200px 800px at 100% 100%,rgba(95,141,255,.10),transparent 70%),#15161b}}
:lang(ko) body,html:lang(ko) body{{font-family:Pretendard,"Malgun Gothic",sans-serif}}
body:before{{content:"";position:absolute;inset:0;
  background-image:radial-gradient(rgba(255,255,255,.055) 1.6px,transparent 2px);background-size:36px 36px}}
.abs{{position:absolute}}
.brand{{left:118px;top:72px;display:flex;align-items:center;gap:20px}}
.brand img{{width:66px;height:66px;filter:drop-shadow(0 0 18px rgba(95,141,255,.55))}}
.brand b{{font-size:38px;font-weight:700}}
.brand span{{font-size:30px;color:#9a9da6;margin-left:4px;padding-top:4px}}
.center{{left:0;width:100%;text-align:center;white-space:nowrap}}
.eyebrow{{top:118px;font-size:29px;font-weight:700;letter-spacing:.3em;color:#7ea6ff}}
h1{{top:172px;font-size:100px;line-height:1.16;font-weight:900;letter-spacing:-.022em}}
html:lang(ko) h1{{font-weight:800;top:176px;letter-spacing:-.035em}}
h1 em{{font-style:normal;color:#7ea6ff}}
.lead{{top:305px;font-size:39px;line-height:1.5;color:#b6bac4}}
.win{{left:634px;top:412px;width:1292px;height:1007px;border-radius:22px;overflow:hidden;
  border:2px solid rgba(255,255,255,.13);box-shadow:0 40px 110px rgba(0,0,0,.6)}}
.win img{{display:block;width:100%;height:100%}}
/* hero 화면(5440x4160)에서 미니 창만 잘라 쓴다 */
.mini{{left:1762px;top:798px;width:520px;height:613px;transform-origin:0 0;border-radius:24px;overflow:hidden;
  outline:4px solid #7ea6ff;box-shadow:0 0 0 12px rgba(95,141,255,.16),0 0 70px rgba(95,141,255,.55),0 30px 70px rgba(0,0,0,.65)}}
.mini img{{position:absolute;width:{mini_w:.2f}px;left:{mini_x:.2f}px;top:{mini_y:.2f}px}}
.pill{{display:flex;align-items:center;gap:20px;height:78px;padding:0 34px 0 30px;border-radius:39px;
  font-size:33px;font-weight:700;background:rgba(20,22,30,.95);border:2px solid rgba(126,166,255,.6);
  box-shadow:0 14px 40px rgba(0,0,0,.55);white-space:nowrap}}
.pill i{{width:18px;height:18px;border-radius:50%;background:#7ea6ff;box-shadow:0 0 16px 3px rgba(126,166,255,.8)}}
.pill.you{{left:1876px;top:529px;border-color:rgba(214,175,255,.7)}}
.pill.you i{{background:#d6afff;box-shadow:0 0 16px 3px rgba(214,175,255,.8)}}
.pill.m{{left:1970px;top:688px}}
</style></head><body>
<div class="abs brand"><img src="{icon}" alt=""><b>Ezer</b><span>{sub}</span></div>
<div class="abs center eyebrow">{eyebrow}</div>
<h1 class="abs center">{head}</h1>
<div class="abs center lead">{lead}</div>
<div class="abs win"><img src="{win}" alt=""></div>
<div class="abs mini"><img src="{hero}" alt=""></div>
<div class="abs pill you"><i></i>{pill_you}</div>
<div class="abs pill m"><i></i>{pill_mini}</div>
</body></html>
"""

# hero 화면 안에서 미니 창이 있는 자리(원본 화소)
MINI_BOX = (3805, 2183, 5300, 3945)


def edge():
    for base in (os.environ.get("ProgramFiles(x86)"), os.environ.get("ProgramFiles")):
        if base:
            exe = Path(base) / "Microsoft" / "Edge" / "Application" / "msedge.exe"
            if exe.exists():
                return str(exe)
    raise SystemExit("Microsoft Edge 를 찾지 못했습니다.")


def render(lang, tmp):
    k = 520 / (MINI_BOX[2] - MINI_BOX[0])
    with Image.open(IMG / f"hero-{lang}.webp") as hero:
        hero_w = hero.width
    page = tmp / f"{lang}.html"
    page.write_text(PAGE.format(
        w=W, h=H, icon=(ROOT / "assets" / "ezer-icon.svg").as_uri(),
        win=(IMG / f"g-sessions-{lang}.webp").as_uri(), hero=(IMG / f"hero-{lang}.webp").as_uri(),
        mini_w=hero_w * k, mini_x=-MINI_BOX[0] * k, mini_y=-MINI_BOX[1] * k,
        **TEXT[lang]), encoding="utf-8")
    shot = tmp / f"{lang}.png"
    # 창 높이에 여유를 두고 뒤에 자른다(headless 의 보이는 영역이 창보다 작을 수 있다)
    subprocess.run([
        edge(), "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
        "--allow-file-access-from-files", f"--user-data-dir={tmp / 'profile'}",
        f"--force-device-scale-factor={SCALE}", f"--window-size={W},{H + 160}",
        "--virtual-time-budget=10000", f"--screenshot={shot}", page.as_uri()],
        check=True, capture_output=True, timeout=180)
    full = (round(W * SCALE), round(H * SCALE))
    with Image.open(shot) as im:
        if im.width < full[0] or im.height < full[1]:
            raise SystemExit(f"찍힌 그림이 작습니다: {im.size}")
        out = im.convert("RGB").crop((0, 0, *full))
    out.save(IMG / f"promo-{lang}.webp", "WEBP", lossless=True, method=6)
    for width in (1280, 1920):
        small = out.resize((width, round(out.height * width / out.width)), Image.LANCZOS)
        small.save(IMG / f"promo-{lang}-{width}.webp", "WEBP", quality=92, method=6)


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
        for lang in TEXT:
            render(lang, Path(d))
            print("promo", lang)
