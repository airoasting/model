# GPT-6.2 Astra

36초, 80 BPM, 12마디. 각 장면은 4마디로 60fps에서 720프레임이다.
렌더러가 프로젝트의 Instrument Serif와 macOS의 Helvetica Neue를 불러온다.
영상만 다시 렌더링할 때는 현재 MP4에서 소울 재즈 편곡의 AAC 트랙을 그대로 가져온다.

## 음악과 화면의 타이밍

`groove.js`의 시간은 영상 시작부터 센 초 단위다. `vinyl.py`의 악기별 소리가 실제로
들리기 시작하는 지점과 드럼 녹음의 강세를 기준으로 삼았다. 편곡을 바꾸면 이 값도 다시 확인한다.

| 구간 | 연주와 동작 |
| --- | --- |
| 0–3초 | 0.124초에 바늘이 닿는다. LP는 분당 33⅓회 회전하고, 건반이 울릴 때 홈에 파동이 번진다. |
| 3–12초 | 첫 드럼에 바늘을 가까이 잡는다. 4.875초부터 색소폰이 길게 이어지는 동안 카메라가 레이블 위로 올라간다. 7.5초에는 건반의 네 음이 차례로 울리고 카메라는 홈에서 떠오르는 현을 따라간다. |
| 12–18초 | 클라리넷은 금빛, 플루트는 푸른빛으로 현을 울린다. 두 악기가 겹칠 때는 앞 음의 잔광이 남는다. |
| 18–24초 | 아치가 열리며 안쪽의 나선이 커진다. 21초에 나선이 화면 중앙에 자리 잡는다. 22.5초부터 안쪽 띠가 감기고 23.25초 스네어에 맞춰 관이 열린다. 24초 금관 첫음에 바깥 띠가 트럼펫 테두리가 된다. |
| 24–30초 | 카메라가 트럼펫 안에서 가속해 약 26.85초에 관 끝을 지난다. 27초에도 전진 속도를 유지한 채 원형 무대로 다가간다. 베이스는 안쪽 날개를, 스네어는 바깥 테두리를 움직인다. |
| 30–33초 | 카메라가 정면으로 돌아오고 무대의 금속 날개가 접힌다. 31.5초에 레이블이 드러나고 32.25초에 스네어가 울리면 LP의 홈이 가장자리로 퍼진다. |
| 33–36초 | LP가 오른쪽으로 물러나면 모델명이 나타난다. 34.50초의 마지막 베이스 음에서 레이블이 바로 선다. |

## 조명과 촬영

세 장면의 조명은 영상 전체의 시간을 기준으로 움직인다. `optics.js`에서 위쪽의 따뜻한 빛과 푸른 윤곽광을 조절한다.
깊이에 따라 빛이 번지는 양을 달리해 배경의 빛이 앞쪽 사물을 덮지 않게 했다.
`needle.js`에서는 LP가 반사하는 조명을 넓게 퍼뜨리고 금속에는 또렷한 반사를 남긴다.
`resonance.js`에서는 현과 아치 표면의 반사 방향에 맞춰 두 광원의 색을 더한다.

`finale.js`의 트럼펫은 관 뒤쪽까지 열려 있다. 외부에서 관을 볼 때는 무대로 이어지는 출구를 감춘다. 27초에 카메라의 좌표계를 원형 무대 기준으로 바꾼다.
전환 양쪽의 카메라와 무대 사이 거리는 29, 초당 전진 거리는 약 12.08이다.
`finish.js`는 통과 구간에서 한 프레임마다 카메라 위치 다섯 곳의 노출을 합쳐 고리의 움직임을 부드럽게 표현한다.

## 나선에서 트럼펫으로

두 번째 장면의 끝 1.5초는 세 번째 장면과 같은 트럼펫을 사용한다.
`render.cjs`는 두 번째 장면을 렌더링할 때 `finale.js`를 먼저 읽는다.
`resonance.js`는 나선을 이루는 31가닥을 `bellProfile` 곡선을 따라 고리로 감는다.
`finale.js`의 `formBell`은 같은 공간에서 안쪽부터 황동 표면을 채우고 카메라를 트럼펫의 첫 위치로 옮긴다.
`finish.js`는 띠가 모일 때 한 프레임 안에서 세 시점의 노출을 합친다.

## 다시 렌더링하기

macOS, Chrome, Node.js, FFmpeg(libx264 포함), Playwright Core 1.62.1, Three.js r160을 사용했다.
작업 경로는 `gpt_astra6_2`다. 기존 모듈을 사용할 경우 `PLAYWRIGHT_PATH`에 playwright-core
폴더를, `THREE_PATH`에 three.min.js 파일을 지정한다. 아래 예시는 두 모듈을 작업 폴더에 설치한다.

```sh
npm install --prefix work/tools playwright-core@1.62.1 three@0.160.0
export PLAYWRIGHT_PATH="$PWD/work/tools/node_modules/playwright-core"
export THREE_PATH="$PWD/work/tools/node_modules/three/build/three.min.js"
for act in 0 1 2; do
  node film/render.cjs "$act" work/print render || exit 1
done
sh film/assemble.sh
```

`render` 대신 장면 내 초 단위 시점들을 지정하면 JPG만 만든다.
예를 들어 `node film/render.cjs 2 work/print 8.7 9 10.5`는 32.7초, 33초, 34.5초를 보여준다.
완성 영상과 커버는 `work/print/`에 생성된다. 검수한 두 파일을 프로젝트 폴더로 복사하고
`node build.mjs`를 실행하면 로컬 배포 폴더에도 반영된다.


## 음악 다시 만들기

편곡은 바장조로 마무리한다. 첫 화음은 Dm7이고 마지막 세 화음은 Gm7, C, F다.
`ASTRA_AUDIO_DIR`로 WAV 출력 폴더를 지정할 수 있다. 아래 예시에서는 기본 폴더를 사용한다.

`film/vinyl.py`는 80 BPM으로 편곡한 악보를 연주해 24비트 스테레오 WAV를 만든다.
Mac에 설치된 GarageBand, Logic의 악기와 Apple Loops의 Midnight Break 드럼 루프를 사용한다.
레코드 표면음은 Logic의 Vinyl Noise 7 Long과 Vinyl Noise 1 샘플을 겹쳤다.
바늘이 닿는 소리와 회전에 따른 미세한 음정 변화는 코드로 합성했다.
아래 명령은 기존 MP4의 영상을 그대로 사용해 `work/vinyl/`에 새 버전을 출력한다.

```sh
uv run --no-project --with numpy --with scipy --with soundfile python film/vinyl.py
ffmpeg -i 6.2-Astra.mp4 -i work/vinyl/side-a.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -ar 48000 -metadata genre="Soul Jazz" -movflags +faststart work/vinyl/6.2-Astra.mp4
```
