"""구운 webp와 로고를 index.html 안에 넣는다. 서버 없이 파일 하나만 열어도 그림이 보이게 하기 위해서다.

사용법: python3 assets/plates/embed.py   (bake.sh가 끝에 자동으로 실행한다)
img의 data-file에 적힌 파일을 읽어 src를 바꾼다. 여러 번 실행해도 결과가 같다.
"""
import base64, mimetypes, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
page = ROOT / "index.html"
mimetypes.add_type("image/webp", ".webp")

def data(m):
    f = m.group(1)
    b = base64.b64encode((ROOT / f).read_bytes()).decode()
    return f'data-file="{f}" src="data:{mimetypes.guess_type(f)[0]};base64,{b}"'

html, n = re.subn(r'data-file="([^"]+)" src="[^"]*"', data, page.read_text(encoding="utf-8"))
page.write_text(html, encoding="utf-8")
print(f"그림 {n}개, index.html {len(html) // 1024}KB")
