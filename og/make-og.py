"""assets/plates의 세밀화 다섯 장으로 1200x630 소셜 공유 이미지(og-image.png)를 만든다.

사용법: python3 og/make-og.py   (Chrome, ffmpeg 필요)
갱신 기준: 제목이나 PICKS의 그림이 바뀌면 다시 실행하고, index.html의 og:image 주소 끝 v 값과 og:image:alt를 함께 고친다.
"""
import os, pathlib, subprocess, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "og-image.png"
CHROME = os.environ.get("CHROME", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
PICKS = [("fable51", "Claude Fable 5.1"), ("opus55", "Claude Opus 5.5"), ("sol6", "GPT-6 Sol"),
         ("astra63", "GPT-6.3 Astra"), ("carbon4", "Gemini 4 Carbon")]

cells = "".join(f'<li><img src="{(ROOT / "assets/plates" / (f + ".svg")).as_uri()}"><b>{n}</b></li>' for f, n in PICKS)
HTML = f"""<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/static/pretendard.css">
<style>
* {{ box-sizing: border-box; margin: 0; }}
body {{ width: 1200px; height: 630px; padding: 84px 56px 0; background: #fff; color: #16181c; font-family: Pretendard, 'Apple SD Gothic Neo', sans-serif; }}
p {{ font-size: 24px; color: #50555d; }}
h1 {{ margin-top: 10px; font-size: 54px; font-weight: 700; line-height: 1.2; letter-spacing: -.02em; white-space: nowrap; }}
.ruler {{ height: 9px; margin-top: 40px; border-top: 2px solid #16181c; background: repeating-linear-gradient(90deg, #50555d 0 1px, transparent 1px 8px); }}
ul {{ list-style: none; padding: 0; margin: 26px -46px 0; display: grid; grid-template-columns: repeat(5, 1fr); }}
li {{ padding: 6px 8px 0; text-align: center; }}
li + li {{ border-left: 1px solid #cfd2d7; }}
img {{ display: block; width: 100%; aspect-ratio: 1; }}
b {{ display: block; margin-top: 24px; font-size: 25px; letter-spacing: -.02em; white-space: nowrap; }}
</style>
<p>모델의 자기소개</p><h1>“너를 소개하는 가장 화려한 웹사이트를 만들어 줘”</h1>
<div class="ruler"></div><ul>{cells}</ul>"""

with tempfile.TemporaryDirectory() as t:
    page = pathlib.Path(t) / "og.html"
    page.write_text(HTML, encoding="utf-8")
    subprocess.run([CHROME, "--headless", f"--user-data-dir={t}/profile", "--no-first-run", "--hide-scrollbars",
                    "--force-device-scale-factor=3", "--window-size=1200,630", "--virtual-time-budget=8000",
                    f"--screenshot={t}/og.png", page.as_uri()], check=True, stderr=subprocess.DEVNULL, timeout=60)
    # 가는 선이 뭉개지지 않게 세 배로 그린 뒤 줄인다
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{t}/og.png", "-vf", "scale=1200:630:flags=area", "-pix_fmt", "rgb24", str(OUT)], check=True)
print(OUT)
