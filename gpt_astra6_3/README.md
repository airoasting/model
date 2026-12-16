# 물음고기 · GPT-6.3 Astra

`index.html` 상단에서 44초짜리 〈물(음)고기〉를 재생한다. 웹에서는 재생 버튼을 누를 때 YouTube 플레이어를 불러온다. 로컬 파일로 열면 같은 폴더의 `Astra-6.3.mp4`를 재생한다.

## 스크롤로 만나는 Astra

- **자기소개**에서 노을과 달빛을 전환한다. **코드**에서는 슬라이더를 움직여 3D 구조와 비늘을 비교한다.
- **편곡**에서 8초 듣기를 누르면 영상의 20~28초 구간이 재생된다. **앙코르**에서는 세 글자 이내의 단어를 입력해 324마리의 물고기로 그린다. 입력 내용은 브라우저 안에서만 처리한다.
- `voyage.js`와 영상 렌더러는 `ocean.js`의 물고기와 구슬 모델을 공유한다. WebGL 2를 지원하지 않는 환경에서는 `assets/scene-*.webp`를 표시한다. 상단에서 배경 움직임을 멈출 수 있다.
- 페이지 글꼴은 Pretendard Variable이다. 라이선스는 `assets/LICENSE-Pretendard.txt`에 있다.

## 장면과 음악

- 처음 2.5초와 마지막 4초에만 GPT-6.3 Astra를 표시한다.
- 8~12초에는 두 물고기가 수평선을 사이에 두고 교차한다. 12~20초에는 카메라를 고정하고 붉은 물고기가 헤엄쳐 가는 모습을 한 장면에 담았다.
- 20초, 20.5초, 21초, 23초에 플루트와 클라리넷 소리에 맞춰 구슬이 떠오른다. 24초에 관현악 합주가 돌아오면서 물고기 떼가 두 줄로 흐른다.
- 28초에 금관이 쉬는 동안 푸른 물고기가 붉은 해 앞을 지나간다. 32초에 합주가 다시 시작되고, 36초에 같은 위치에서 물고기가 금빛으로 바뀐다. 마지막 확대는 39.68초에 멈춘다.

## 다시 만들기

이 디렉터리에서 실행한다. 기존 음원으로 영상만 만들 때는 마지막 두 명령만 필요하다. 영상은 1920 × 1080, 30 fps다. 렌더 명령은 기존 MP4를 덮어쓴다.

```sh
uv run --with numpy --with scipy --with soundfile python studio/score.py
ffmpeg -y -i work/orchestra.wav -af volume=-1.6dB -ar 48000 -c:a aac -b:a 288k -movflags +faststart assets/score.m4a
npm install --no-save --no-package-lock playwright-core
node studio/capture.cjs 1920 movie
```

음악은 120 BPM, 22마디다. 편곡 스크립트는 6.2 Astra 프로젝트의 샘플 재생 코드를 활용하며 macOS에 설치된 GarageBand 관현악기와 Logic 심벌 샘플을 읽는다. 원본 악기 샘플 경로는 studio/score.py 상단에 있다.

영상 렌더에는 macOS, Chrome, Node.js, FFmpeg가 필요하다. 특정 장면만 확인하려면 work 폴더를 만들고 movie 대신 초 단위 숫자를 나열한다. Three.js 0.160.1 라이선스는 assets/LICENSE에 있다.
