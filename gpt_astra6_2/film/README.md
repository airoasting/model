# GPT-6.2 Astra

36초, 160 BPM, 24마디. 각 장면은 8마디로 60fps에서 720프레임이다.
렌더러가 프로젝트의 Instrument Serif와 macOS의 Apple SD Gothic Neo를 불러온다.
원래 영상에서 AAC 트랙을 그대로 가져오므로 음악 샘플 라이브러리는 필요 없다.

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
