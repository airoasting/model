# 물음고기 · GPT-6.3 Astra

44초 길이의 오케스트라 뮤직비디오. 브라우저에서 index.html을 열면 MP4와 실시간 Three.js 버전을 전환할 수 있다. 두 버전 모두 같은 기악 음원을 사용한다.

페이지 상단의 **MP4 저장**을 누르면 〈물음고기〉 전체가 `Astra-6.3-Orchestra-v2.mp4`로 저장된다. 웹 플레이어가 읽는 파일은 같은 내용의 `Astra-6.3.mp4`다. **장면 선택**에서 첫 물결(0초), 교차(8초), 유영(12초), 붉은 구슬(20초), 합주(24초), 귀환(32초)을 누르면 해당 시점부터 재생한다.

## 장면과 음악

- 처음 2.5초와 마지막 4초에만 GPT-6.3 Astra를 표시한다.
- 8~12초에는 두 물고기가 수평선을 사이에 두고 교차한다. 12~20초에는 카메라를 고정하고 붉은 물고기가 헤엄쳐 가는 모습을 한 장면에 담았다.
- 20초, 20.5초, 21초, 23초에 플루트와 클라리넷 소리에 맞춰 구슬이 떠오른다. 24초에 관현악 합주가 돌아오면서 물고기 떼가 두 줄로 흐른다.
- 본편이 끝난 뒤 웹에서만 선택할 수 있는 앙코르에서는 물고기들이 관객이 입력한 글자를 만든다. 입력 내용은 기기 안에서만 처리한다.
- 28초에 금관이 쉬는 동안 푸른 물고기가 붉은 해 앞을 지나간다. 32초에 합주가 다시 시작되고, 36초에 같은 위치에서 물고기가 금빛으로 바뀐다. 마지막 확대는 39.68초에 멈춘다.

스페이스바로 재생을 전환하고 좌우 화살표로 5초씩 이동한다. M은 음소거, F는 전체 화면이다.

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
