/* ==========================================================================
   GEMINI 4 NEON: Element 10 Orchestral Music Video Interactive Companion
   Zero external dependencies · Works cleanly over http:// and file://
   ========================================================================== */

(function () {
  'use strict';

  const YT_ID = 'vOwoNXKOtRI';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);

  /* ========================================================================
     영상 9개 장면 메타데이터
     ======================================================================== */
  const SHOTS = [
    {
      index: 0,
      badge: 'SHOT 01 / 09',
      timeRange: '0:00 ~ 0:07',
      start: 0,
      end: 7,
      short: '01 점등',
      kicker: '라단조 · 도입부',
      name: '흑요석 수면 위의 점등',
      story: '빗방울 파문이 퍼지는 검은 수면 위로 640.2nm 네온의 주홍빛과 이온화 시안 빛이 켜집니다. 수면 위 공간에서 GEMINI 4 NEON 글자가 왼쪽부터 차례로 점등되며, 그 빛이 잔물결에 그대로 비칩니다.',
      shader: '수면 파문 반사, 방사형 빛줄기',
      music: '하프 분산 화음, 셀레스타, 저음 현악기 (라단조)',
      bridge: '화면 중앙으로 줌인하며 유리 방전관 내부로 진입',
      img: 'assets/shot-1.jpg',
      key: '라단조 · 120 BPM · 1~3마디',
      inst: ['cellos', 'harp', 'celesta', 'piano', 'flute']
    },
    {
      index: 1,
      badge: 'SHOT 02 / 09',
      timeRange: '0:07 ~ 0:11',
      start: 7,
      end: 11,
      short: '02 유리관',
      kicker: '유리 방전관 · 640.2nm & 480nm',
      name: '보로실리케이트 네온관 나선',
      story: '카메라가 수면 아래로 빨려 들어가듯 3차원 유리 방전관 통로를 통과합니다. 주홍빛 네온관과 푸른 시안관이 이중 나선으로 회전하면서 고압 방전 에너지를 끌어올립니다.',
      shader: '유리관 굴절 레이마칭, 이중 나선 플라스마 방전',
      music: '짧게 끊어 치는 바이올린 상승, 호른 스타카토',
      bridge: '회전 속도를 유지한 채 원자 중심부로 진입',
      img: 'assets/shot-2.jpg',
      key: '라단조 · 120 BPM · 4~6마디',
      inst: ['violins', 'cellos', 'hornsStac', 'clarinet', 'piano', 'timpani']
    },
    {
      index: 2,
      badge: 'SHOT 03 / 09',
      timeRange: '0:11 ~ 0:16',
      start: 11,
      end: 16,
      short: '03 양자핵',
      kicker: '원소 10번 · [He] 2s² 2p⁶',
      name: '원소 10번의 양자핵과 2+8 전자 궤도',
      story: '유리관 내부에서 네온 원자의 중심부로 시점이 옮겨 갑니다. 빛나는 플라스마 핵을 중심으로 안쪽 K껍질에 전자 2개, 바깥쪽 L껍질에 전자 8개가 입체 궤도를 그리며 회전합니다.',
      shader: '입체 플라스마 핵, 2+8 전자 궤도 시뮬레이션',
      music: '길게 이어지는 호른 선율, 플루트와 클라리넷 화음',
      bridge: '전자에서 방출된 빛이 한 줄기로 모여 프리즘으로 직진',
      img: 'assets/shot-3.jpg',
      key: '라단조 · 120 BPM · 6~8마디',
      inst: ['violins', 'cellos', 'hornsLeg', 'flute', 'clarinet', 'harp', 'celesta']
    },
    {
      index: 3,
      badge: 'SHOT 04 / 09',
      timeRange: '0:16 ~ 0:20',
      start: 16,
      end: 20,
      short: '04 프리즘',
      kicker: '광학 분광 · 640.2nm 스펙트럼',
      name: '크리스털 프리즘과 네온 방출 스펙트럼',
      story: '유리 프리즘을 통과한 백색광이 네온 특유의 방출 스펙트럼 파장(420nm~703nm)으로 갈라집니다. 갈라진 색띠는 아래쪽 검은 광학판 표면에 또렷하게 반사됩니다.',
      shader: '삼각 프리즘 굴절 분산, 검은 광학판 반사',
      music: '셀레스타와 하프의 고음 울림, 현악기 음역 확장',
      bridge: '갈라진 빛줄기가 수직으로 솟아 대성당 기둥을 형성',
      img: 'assets/shot-4.jpg',
      key: '라단조에서 바장조로 이행 · 9~10마디',
      inst: ['violins', 'flute', 'clarinet', 'harp', 'celesta', 'piano']
    },
    {
      index: 4,
      badge: 'SHOT 05 / 09',
      timeRange: '0:20 ~ 0:26',
      start: 20,
      end: 26,
      short: '05 대성당',
      kicker: '무한 공간 레이마칭',
      name: '무한히 이어지는 흑요석 네온 대성당',
      story: '프리즘의 빛줄기가 거대한 회랑으로 바뀝니다. 끝없이 반복되는 검은 기둥과 614.3nm 호박빛 아치 사이를 카메라가 통과하면서 공간의 규모가 크게 넓어집니다.',
      shader: '무한 반복 공간 레이마칭, 거울 바닥 반사',
      music: '트럼펫, 트롬본, 튜바 합류 및 팀파니 리듬 가속',
      bridge: '회랑 끝의 어둠이 주변 빛을 끌어당기며 시공간 왜곡 시작',
      img: 'assets/shot-5.jpg',
      key: '라단조 웅장부 · 11~13마디',
      inst: ['violins', 'cellos', 'hornsLeg', 'hornsStac', 'trumpets', 'trombones', 'tuba', 'timpani', 'perc']
    },
    {
      index: 5,
      badge: 'SHOT 06 / 09',
      timeRange: '0:26 ~ 0:32',
      start: 26,
      end: 32,
      short: '06 특이점',
      kicker: '중력렌즈 · 정적과 고조',
      name: '중력렌즈 아인슈타인 고리와 블랙홀',
      story: '모든 악기가 한순간 멈추며 짧은 정적이 찾아옵니다. 강한 중력이 빛을 휘감아 둥근 아인슈타인 고리를 만들고, 왼쪽의 푸른 청색편이와 오른쪽의 붉은 적색편이 강착원반이 빠르게 회전하며 긴장을 끌어올립니다.',
      shader: '중력렌즈 광선 추적, 도플러 효과 강착원반',
      music: '갑작스러운 정적 뒤 현악기 트레몰로와 팀파니 크레센도',
      bridge: '사건의 지평선 중심에서 장조 초신성 충격파로 전환',
      img: 'assets/shot-6.jpg',
      key: '속칠화음(A7) 긴장부 · 14~16마디',
      inst: ['violins', 'cellos', 'hornsLeg', 'tuba', 'timpani', 'perc']
    },
    {
      index: 6,
      badge: 'SHOT 07 / 09',
      timeRange: '0:32 ~ 0:38',
      start: 32,
      end: 38,
      short: '07 초신성',
      kicker: '라장조 절정 · 10방사 프랙탈',
      name: '라장조 10방사 초신성과 만델벌브',
      story: '32초 지점에서 단조의 긴장이 밝은 라장조로 전환됩니다. 원소번호 10번에 맞춘 열 갈래 충격파가 사방으로 퍼지고, 카메라가 3차원 프랙탈 만델벌브 표면을 스치듯 지나갑니다.',
      shader: '3차원 만델벌브 프랙탈, 10방사 초신성 코로나',
      music: '15파트 관현악 총주, 트럼펫 팡파르, 튜블러 벨',
      bridge: '초신성의 잔광이 밤하늘로 흩어지며 바다 위 오로라로 전환',
      img: 'assets/shot-7.jpg',
      key: '라장조 관현악 총주 · 17~19마디',
      inst: ['violins', 'cellos', 'hornsLeg', 'hornsStac', 'trumpets', 'trombones', 'tuba', 'flute', 'clarinet', 'piano', 'harp', 'timpani', 'perc', 'bells']
    },
    {
      index: 7,
      badge: 'SHOT 08 / 09',
      timeRange: '0:38 ~ 0:43',
      start: 38,
      end: 43,
      short: '08 오로라',
      kicker: '입체 오로라 · 거울 바다',
      name: '거울 바다 위로 펼쳐지는 네온 오로라',
      story: '격렬한 폭발 뒤 에너지가 넓은 밤바다 위의 네온 오로라로 가라앉습니다. 시안과 주홍빛 커튼이 하늘에서 일렁이고, 그 빛이 잔잔한 수면에 겹겹이 비칩니다.',
      shader: '다층 입체 오로라, 프레넬 수면 반사',
      music: '서정적인 현악기 선율, 플루트와 하프, 셀레스타',
      bridge: '수평선 가까이 시점이 내려앉으며 첫 장면의 구도로 회귀',
      img: 'assets/shot-8.jpg',
      key: '라장조 서정부 · 20~21마디',
      inst: ['violins', 'cellos', 'hornsLeg', 'flute', 'clarinet', 'harp', 'celesta', 'bells']
    },
    {
      index: 8,
      badge: 'SHOT 09 / 09',
      timeRange: '0:43 ~ 0:50',
      start: 43,
      end: 50,
      short: '09 수렴',
      kicker: '2+8 옥텟 · 종결부',
      name: '2+8 옥텟 고리와 마지막 점등',
      story: '영상이 처음 시작했던 검은 수면으로 되돌아옵니다. 밤하늘에 네온 원자의 안정된 2+8 고리가 떠오르고, 수면 위 GEMINI 4 NEON 문구가 마지막 종소리와 함께 천천히 꺼집니다.',
      shader: '2+8 옥텟 광륜, 수면 반사 클로징 타이틀',
      music: '튜블러 벨, 피아노와 하프, 현악기 라장조 종지',
      bridge: '50초 지점에서 어둠으로 마무리되며 첫 장면과 순환',
      img: 'assets/shot-9.jpg',
      key: '라장조 종결부 · 22~25마디',
      inst: ['violins', 'cellos', 'hornsLeg', 'piano', 'harp', 'celesta', 'bells']
    }
  ];

  /* ========================================================================
     1. HUD 스크롤 감지 및 등장 효과
     ======================================================================== */
  const hud = document.getElementById('hud');
  const navPills = [...document.querySelectorAll('.nav-pill')];
  const sections = navPills.map(p => document.getElementById(p.dataset.sec)).filter(Boolean);

  window.addEventListener('scroll', () => {
    if (hud) hud.classList.toggle('scrolled', window.scrollY > 36);
  }, { passive: true });

  const revObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        revObs.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(el => revObs.observe(el));

  const secObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      navPills.forEach(p => p.classList.toggle('active', p.dataset.sec === e.target.id));
    });
  }, { rootMargin: '-38% 0px -48% 0px' });
  sections.forEach(s => secObs.observe(s));

  /* ========================================================================
     2. ACT 01: 9개 장면 스토리보드 및 유튜브 타임스탬프 이동
     ======================================================================== */
  let currentShotIdx = 0;
  const ytPlayer = document.getElementById('yt-player');
  const scoreAudio = document.getElementById('score-audio');

  const shotImg = document.getElementById('shot-img');
  const shotBadge = document.getElementById('shot-badge');
  const shotTime = document.getElementById('shot-time');
  const shotKicker = document.getElementById('shot-kicker');
  const shotName = document.getElementById('shot-name');
  const shotStory = document.getElementById('shot-story');
  const shotShader = document.getElementById('shot-shader');
  const shotMusic = document.getElementById('shot-music');
  const shotBridge = document.getElementById('shot-bridge');
  const shotThumbs = [...document.querySelectorAll('.shot-thumb')];
  const shotJumpBtn = document.getElementById('shot-jump-yt');

  function selectShot(idx) {
    const s = SHOTS[idx] || SHOTS[0];
    currentShotIdx = s.index;
    shotImg.style.opacity = '0.35';
    requestAnimationFrame(() => {
      shotImg.src = s.img;
      shotImg.alt = `${s.badge}: ${s.name}`;
      shotImg.style.opacity = '1';
    });
    shotBadge.textContent = s.badge;
    shotTime.textContent = s.timeRange;
    shotKicker.textContent = s.kicker;
    shotName.textContent = s.name;
    shotStory.textContent = s.story;
    shotShader.textContent = s.shader;
    shotMusic.textContent = s.music;
    shotBridge.textContent = s.bridge;

    shotThumbs.forEach((btn, i) => {
      const on = i === s.index;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  shotThumbs.forEach(btn => {
    btn.addEventListener('click', () => selectShot(Number(btn.dataset.shot)));
  });

  function jumpYouTubeTo(sec) {
    if (scoreAudio && !scoreAudio.paused) scoreAudio.pause();
    const filmEl = document.getElementById('film');
    if (filmEl) filmEl.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    if (ytPlayer) {
      ytPlayer.src = `https://www.youtube-nocookie.com/embed/${YT_ID}?rel=0&start=${Math.floor(sec)}&autoplay=1`;
    }
  }

  if (shotJumpBtn) {
    shotJumpBtn.addEventListener('click', () => jumpYouTubeTo(SHOTS[currentShotIdx].start));
  }

  /* ========================================================================
     3. ACT 02: 3차원 파티클 형태 변환 시뮬레이션 (5가지 장면 구조)
     ======================================================================== */
  const morphCanvas = document.getElementById('morph-canvas');
  const morphBadge = document.getElementById('morph-badge');
  const morphName = document.getElementById('morph-name');
  const morphDesc = document.getElementById('morph-desc');
  const morphTabs = [...document.querySelectorAll('#morph-tabs .m-chip')];

  const MORPH_INFO = {
    helix: {
      badge: 'SHOT 02 · 이중 나선 유리 방전관',
      name: '보로실리케이트 유리 방전관 나선',
      desc: '640.2nm 주홍빛 네온관과 480nm 이온화 시안관이 서로를 감싸며 고속으로 회전하는 방전 통로입니다.'
    },
    atom: {
      badge: 'SHOT 03 · [He] 2s² 2p⁶',
      name: '원소 10번의 2+8 전자 궤도',
      desc: '안쪽 K껍질의 전자 2개(시안)와 바깥쪽 L껍질의 전자 8개(640.2nm 주홍빛)가 입체 궤도를 그리며 플라스마 핵을 감쌉니다.'
    },
    blackhole: {
      badge: 'SHOT 06 · 아인슈타인 광자 고리',
      name: '중력렌즈 고리와 도플러 강착원반',
      desc: '가운데 검은 사건의 지평선 주위로 휘어진 광자 고리가 생기고, 왼쪽의 청색편이와 오른쪽의 적색편이 원반이 회전합니다.'
    },
    supernova: {
      badge: 'SHOT 07 · 라장조 10방사 초신성',
      name: '열 갈래 대칭 네온 초신성',
      desc: '원자번호 10번에서 가져온 열 갈래 방사 광선과 고밀도 프랙탈 핵이 32초 라장조 전환에 맞춰 사방으로 퍼집니다.'
    },
    octet: {
      badge: 'SHOT 09 · 2+8 옥텟 수면 반사',
      name: '거울 수면 위로 모이는 옥텟 고리',
      desc: '영상의 모든 장면을 거친 입자들이 다시 네온 본래의 안정된 2+8 고리로 모여들고, 아래 검은 수면에 대칭 반사를 남깁니다.'
    }
  };

  if (morphCanvas) {
    const mCtx = morphCanvas.getContext('2d');
    const COUNT = 1400;
    const pts = [];
    let activeShape = 'atom';
    let yaw = 0.35, pitch = 0.22, targetYaw = 0.35, targetPitch = 0.22;
    let dragging = false, lastX = 0, lastY = 0;
    let morphVisible = false;
    let mW = 800, mH = 500;

    for (let i = 0; i < COUNT; i++) {
      pts.push({
        x: (Math.random() - 0.5) * 2,
        y: (Math.random() - 0.5) * 2,
        z: (Math.random() - 0.5) * 2,
        tx: 0, ty: 0, tz: 0,
        r: 255, g: 80, b: 40,
        tr: 255, tg: 80, tb: 40,
        size: 1.1 + Math.random() * 1.9,
        seed: Math.random() * Math.PI * 2
      });
    }

    function setFormation(shape) {
      activeShape = shape;
      const info = MORPH_INFO[shape];
      if (info) {
        morphBadge.textContent = info.badge;
        morphName.textContent = info.name;
        morphDesc.textContent = info.desc;
      }
      morphTabs.forEach(t => t.classList.toggle('active', t.dataset.shape === shape));

      for (let i = 0; i < COUNT; i++) {
        const p = pts[i];
        const u = i / COUNT;
        if (shape === 'helix') {
          const strand = i % 2;
          const t = (u - 0.5) * 2.8;
          const ang = t * 4.2 + strand * Math.PI;
          const rad = 0.62 + (Math.random() - 0.5) * 0.10;
          p.tx = Math.cos(ang) * rad;
          p.ty = Math.sin(ang) * rad;
          p.tz = t * 0.95;
          if (strand === 0) { p.tr = 255; p.tg = 58; p.tb = 28; }
          else { p.tr = 0; p.tg = 229; p.tb = 255; }
        } else if (shape === 'atom') {
          if (i < 340) {
            const phi = Math.acos(1 - 2 * Math.random());
            const th = Math.random() * Math.PI * 2;
            const rad = 0.24 * Math.cbrt(Math.random());
            p.tx = rad * Math.sin(phi) * Math.cos(th);
            p.ty = rad * Math.sin(phi) * Math.sin(th);
            p.tz = rad * Math.cos(phi);
            p.tr = 255; p.tg = 198; p.tb = 120;
          } else if (i < 600) {
            const ring = i % 2;
            const ang = Math.random() * Math.PI * 2;
            const r = 0.56 + (Math.random() - 0.5) * 0.03;
            const tilt = ring === 0 ? 0.45 : -0.45;
            const x0 = Math.cos(ang) * r, y0 = Math.sin(ang) * r;
            p.tx = x0;
            p.ty = y0 * Math.cos(tilt);
            p.tz = y0 * Math.sin(tilt);
            p.tr = 0; p.tg = 229; p.tb = 255;
          } else {
            const plane = i % 8;
            const ang = Math.random() * Math.PI * 2;
            const r = 1.02 + (Math.random() - 0.5) * 0.04;
            const inc = (plane / 8) * Math.PI;
            const az = (plane * 2.39996);
            const x0 = Math.cos(ang) * r;
            const y0 = Math.sin(ang) * r;
            const y1 = y0 * Math.cos(inc);
            const z1 = y0 * Math.sin(inc);
            p.tx = x0 * Math.cos(az) - z1 * Math.sin(az);
            p.ty = y1;
            p.tz = x0 * Math.sin(az) + z1 * Math.cos(az);
            const hot = plane % 2 === 0;
            p.tr = 255; p.tg = hot ? 54 : 185; p.tb = hot ? 26 : 42;
          }
        } else if (shape === 'blackhole') {
          if (i < 440) {
            const ang = Math.random() * Math.PI * 2;
            const r = 0.68 + (Math.random() - 0.5) * 0.045;
            p.tx = Math.cos(ang) * r;
            p.ty = Math.sin(ang) * r;
            p.tz = (Math.random() - 0.5) * 0.05;
            p.tr = 255; p.tg = 224; p.tb = 148;
          } else {
            const ang = Math.random() * Math.PI * 2;
            const r = 0.72 + Math.pow(Math.random(), 1.35) * 0.92;
            const x = Math.cos(ang) * r;
            const z = Math.sin(ang) * r;
            p.tx = x;
            p.ty = (Math.random() - 0.5) * 0.07 + 0.06 * Math.sin(ang * 2);
            p.tz = z;
            const doppler = (x / 1.55 + 1) * 0.5;
            p.tr = Math.round(60 + doppler * 195);
            p.tg = Math.round(230 - doppler * 170);
            p.tb = Math.round(255 - doppler * 230);
          }
        } else if (shape === 'supernova') {
          if (i < 550) {
            const phi = Math.acos(1 - 2 * Math.random());
            const th = Math.random() * Math.PI * 2;
            const lobe = 1 + 0.34 * Math.cos(th * 10) * Math.sin(phi * 5);
            const r = 0.52 * lobe * (0.7 + 0.3 * Math.random());
            p.tx = r * Math.sin(phi) * Math.cos(th);
            p.ty = r * Math.sin(phi) * Math.sin(th);
            p.tz = r * Math.cos(phi);
            p.tr = 255; p.tg = 205; p.tb = 60;
          } else {
            const ray = i % 10;
            const baseAng = (ray / 10) * Math.PI * 2;
            const spread = (Math.random() - 0.5) * 0.14;
            const dist = 0.45 + Math.pow(Math.random(), 0.75) * 1.15;
            p.tx = Math.cos(baseAng + spread) * dist;
            p.ty = Math.sin(baseAng + spread) * dist;
            p.tz = (Math.random() - 0.5) * 0.38 * dist;
            const isGold = dist < 0.95;
            p.tr = 255; p.tg = isGold ? 165 : 44; p.tb = isGold ? 46 : 24;
          }
        } else if (shape === 'octet') {
          if (i < 750) {
            const isInner = i < 200;
            const ang = Math.random() * Math.PI * 2;
            const r = isInner ? 0.34 + (Math.random() - 0.5) * 0.03 : 0.76 + (Math.random() - 0.5) * 0.04;
            p.tx = Math.cos(ang) * r;
            p.ty = -0.34 + Math.sin(ang) * r * 0.72;
            p.tz = (Math.random() - 0.5) * 0.06;
            if (isInner) { p.tr = 0; p.tg = 229; p.tb = 255; }
            else { p.tr = 255; p.tg = 90; p.tb = 38; }
          } else {
            const rx = (Math.random() - 0.5) * 2.4;
            const rz = (Math.random() - 0.5) * 1.4;
            p.tx = rx;
            p.ty = 0.42 + Math.sin(rx * 6 + rz * 4) * 0.035;
            p.tz = rz;
            const mix = (rx / 2.4 + 0.5);
            p.tr = Math.round(255 * (1 - mix));
            p.tg = Math.round(70 + mix * 155);
            p.tb = Math.round(40 + mix * 215);
          }
        }
      }
    }

    function resizeMorph() {
      const rect = morphCanvas.parentElement.getBoundingClientRect();
      mW = Math.max(300, rect.width);
      mH = Math.max(340, rect.height);
      morphCanvas.width = Math.round(mW * DPR);
      morphCanvas.height = Math.round(mH * DPR);
      mCtx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }

    morphTabs.forEach(btn => {
      btn.addEventListener('click', () => setFormation(btn.dataset.shape));
    });

    morphCanvas.addEventListener('pointerdown', e => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      morphCanvas.setPointerCapture(e.pointerId);
    });
    morphCanvas.addEventListener('pointermove', e => {
      if (!dragging) return;
      targetYaw += (e.clientX - lastX) * 0.008;
      targetPitch = Math.max(-1.1, Math.min(1.1, targetPitch + (e.clientY - lastY) * 0.006));
      lastX = e.clientX;
      lastY = e.clientY;
    });
    morphCanvas.addEventListener('pointerup', () => { dragging = false; });
    morphCanvas.addEventListener('pointercancel', () => { dragging = false; });

    resizeMorph();
    window.addEventListener('resize', resizeMorph);
    setFormation('atom');

    const mObs = new IntersectionObserver(es => {
      morphVisible = es[0].isIntersecting;
    }, { threshold: 0.05 });
    mObs.observe(morphCanvas);

    let tMorph = 0;
    function tickMorph() {
      requestAnimationFrame(tickMorph);
      if (!morphVisible) return;
      tMorph += 0.014;
      if (!dragging && !prefersReducedMotion) targetYaw += 0.0036;
      yaw += (targetYaw - yaw) * 0.08;
      pitch += (targetPitch - pitch) * 0.08;

      mCtx.fillStyle = '#05050d';
      mCtx.fillRect(0, 0, mW, mH);

      const cx = mW * 0.5;
      const cy = mH * 0.42;
      const scale = Math.min(mW, mH) * 0.34;

      const bgGrad = mCtx.createRadialGradient(cx, cy, 4, cx, cy, scale * 1.45);
      if (activeShape === 'blackhole') {
        bgGrad.addColorStop(0, 'rgba(0,0,0,1)');
        bgGrad.addColorStop(0.42, 'rgba(255, 110, 40, 0.16)');
        bgGrad.addColorStop(1, 'rgba(5, 5, 13, 0)');
      } else {
        bgGrad.addColorStop(0, 'rgba(255, 70, 30, 0.16)');
        bgGrad.addColorStop(0.55, 'rgba(0, 229, 255, 0.06)');
        bgGrad.addColorStop(1, 'rgba(5, 5, 13, 0)');
      }
      mCtx.fillStyle = bgGrad;
      mCtx.fillRect(0, 0, mW, mH);

      const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch), sinP = Math.sin(pitch);

      mCtx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < COUNT; i++) {
        const p = pts[i];
        p.x += (p.tx - p.x) * 0.065;
        p.y += (p.ty - p.y) * 0.065;
        p.z += (p.tz - p.z) * 0.065;
        p.r += (p.tr - p.r) * 0.08;
        p.g += (p.tg - p.g) * 0.08;
        p.b += (p.tb - p.b) * 0.08;

        const drift = prefersReducedMotion ? 0 : Math.sin(tMorph * 2.1 + p.seed) * 0.014;
        const px = p.x + drift;
        const py = p.y + drift * 0.6;
        const pz = p.z;

        const x1 = px * cosY - pz * sinY;
        const z1 = px * sinY + pz * cosY;
        const y2 = py * cosP - z1 * sinP;
        const z2 = py * sinP + z1 * cosP;

        const persp = 3.2 / (3.2 + z2);
        const sx = cx + x1 * scale * persp;
        const sy = cy + y2 * scale * persp;
        const rad = Math.max(0.6, p.size * persp);
        const alpha = Math.max(0.12, Math.min(0.95, 0.35 + persp * 0.45));

        mCtx.fillStyle = `rgba(${p.r | 0}, ${p.g | 0}, ${p.b | 0}, ${alpha.toFixed(2)})`;
        mCtx.beginPath();
        mCtx.arc(sx, sy, rad, 0, Math.PI * 2);
        mCtx.fill();
      }
      mCtx.globalCompositeOperation = 'source-over';

      if (activeShape === 'blackhole') {
        mCtx.fillStyle = '#030308';
        mCtx.beginPath();
        mCtx.arc(cx, cy, scale * 0.56, 0, Math.PI * 2);
        mCtx.fill();
      }
    }
    requestAnimationFrame(tickMorph);
  }

  /* ========================================================================
     4. ACT 03: 실제 네온 방출 스펙트럼 시각화
     ======================================================================== */
  const SPECTRA = [
    {
      nm: '420.0 nm', energy: '2.952 eV', trans: '2p⁵4p → 2p⁵3s', color: '#7C3BFF',
      sceneTag: 'SHOT 04 프리즘 · 심우주 배경', shotIdx: 3,
      title: '자외 경계 보라빛',
      copy: '0:16 프리즘 분광의 짧은 파장 끝부분입니다. 어두운 심우주 배경에 은은한 깊이감을 더해 줍니다.'
    },
    {
      nm: '480.0 nm', energy: '2.583 eV', trans: 'Ne⁺ II 이온 방출선', color: '#00E5FF',
      sceneTag: 'SHOT 02 유리관 · 03 K껍질 · 06 청색편이', shotIdx: 5,
      title: '이온화 시안',
      copy: '네온이 높은 전압에 전리될 때나 블랙홀 강착원반이 관측자 쪽으로 다가올 때(청색편이) 나타나는 차가운 푸른빛입니다.'
    },
    {
      nm: '540.1 nm', energy: '2.296 eV', trans: '2p⁵3p′ → 2p⁵3s', color: '#26FF9C',
      sceneTag: 'SHOT 04 프리즘 · 08 거울 바다 오로라', shotIdx: 7,
      title: '에메랄드 녹색빛',
      copy: '0:38 초신성 이후 밤바다 위로 번지는 네온 오로라와 프리즘 스펙트럼의 중간 영역을 채우는 빛입니다.'
    },
    {
      nm: '585.2 nm', energy: '2.119 eV', trans: '2p⁵3p → 2p⁵3s (강방출)', color: '#FFD026',
      sceneTag: 'SHOT 06 아인슈타인 고리 · 07 라장조 초신성', shotIdx: 6,
      title: '황금 방출선',
      copy: '네온 스펙트럼에서 유독 밝게 빛나는 노란 황금빛입니다. 0:26 아인슈타인 고리의 테두리와 0:32 라장조 초신성에 쓰였습니다.'
    },
    {
      nm: '614.3 nm', energy: '2.018 eV', trans: '2p⁵3p → 2p⁵3s', color: '#FF7B1A',
      sceneTag: 'SHOT 05 흑요석 대성당 · 06 강착원반', shotIdx: 4,
      title: '호박빛 주황',
      copy: '0:20 무한히 펼쳐진 흑요석 대성당의 기둥과 아치를 따라 흐르는 따뜻한 주황빛입니다.'
    },
    {
      nm: '640.2 nm', energy: '1.937 eV', trans: '2p⁵3p → 2p⁵3s (주방출선)', color: '#FF2A14',
      sceneTag: 'SHOT 01 · 02 · 04 · 07 중심 색', shotIdx: 0,
      title: '순수 네온 주홍빛',
      copy: '원소번호 10번 네온을 대표하는 640.225nm 주홍 방출선입니다. 수면 점등과 유리 방전관, 바깥쪽 전자 8개, 초신성까지 영상 전체의 중심 색으로 쓰였습니다.'
    },
    {
      nm: '692.9 nm', energy: '1.789 eV', trans: '2p⁵3p → 2p⁵3s', color: '#FF1675',
      sceneTag: 'SHOT 03 양자핵 · 07 프랙탈 코로나', shotIdx: 2,
      title: '고밀도 마젠타',
      copy: '0:11 양자핵 내부와 0:32 프랙탈 틈새에서 붉은빛과 푸른빛이 강하게 겹칠 때 나타나는 진분홍빛입니다.'
    },
    {
      nm: '703.2 nm', energy: '1.763 eV', trans: '2p⁵3p → 2p⁵3s (장파장)', color: '#D90429',
      sceneTag: 'SHOT 05 대성당 그늘 · 07 초신성 심부', shotIdx: 6,
      title: '깊은 루비 적색',
      copy: '가시광선 적색 끝자락의 짙은 붉은빛입니다. 대성당의 그늘과 초신성 프랙탈의 어두운 굴곡을 받쳐 줍니다.'
    }
  ];

  const specCanvas = document.getElementById('spectrum-canvas');
  const specNm = document.getElementById('spec-active-nm');
  const specEnergy = document.getElementById('spec-energy');
  const specTrans = document.getElementById('spec-transition');
  const specSceneTag = document.getElementById('spec-scene-tag');
  const specTitle = document.getElementById('spec-title');
  const specCopy = document.getElementById('spec-copy');
  const specJumpBtn = document.getElementById('spec-jump-btn');
  const waveKeys = [...document.querySelectorAll('#wavelength-rack .wave-key')];

  let activeSpecIdx = 5;
  let specVisible = false;

  function selectSpectrum(idx) {
    activeSpecIdx = idx;
    const sp = SPECTRA[idx];
    specNm.textContent = sp.nm;
    specNm.style.borderColor = sp.color;
    specEnergy.textContent = sp.energy;
    specTrans.textContent = sp.trans;
    specSceneTag.textContent = sp.sceneTag;
    specTitle.textContent = sp.title;
    specCopy.textContent = sp.copy;

    waveKeys.forEach((btn, i) => {
      const on = i === idx;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  waveKeys.forEach(btn => {
    btn.addEventListener('click', () => selectSpectrum(Number(btn.dataset.index)));
  });

  if (specJumpBtn) {
    specJumpBtn.addEventListener('click', () => {
      const targetShot = SPECTRA[activeSpecIdx].shotIdx;
      selectShot(targetShot);
      const el = document.getElementById('act-shots');
      if (el) el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    });
  }

  if (specCanvas) {
    const sCtx = specCanvas.getContext('2d');
    let sW = 800, sH = 360;
    function resizeSpec() {
      const r = specCanvas.parentElement.getBoundingClientRect();
      sW = Math.max(300, r.width);
      sH = Math.max(260, r.height);
      specCanvas.width = Math.round(sW * DPR);
      specCanvas.height = Math.round(sH * DPR);
      sCtx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    resizeSpec();
    window.addEventListener('resize', resizeSpec);

    const sObs = new IntersectionObserver(es => { specVisible = es[0].isIntersecting; }, { threshold: 0.05 });
    sObs.observe(specCanvas);

    let tSpec = 0;
    function tickSpec() {
      requestAnimationFrame(tickSpec);
      if (!specVisible) return;
      tSpec += 0.02;

      const sp = SPECTRA[activeSpecIdx];
      sCtx.fillStyle = '#05050d';
      sCtx.fillRect(0, 0, sW, sH);

      const px = sW * 0.34;
      const py = sH * 0.42;

      const inGrad = sCtx.createLinearGradient(0, py + 12, px - 18, py);
      inGrad.addColorStop(0, 'rgba(255,255,255,0.08)');
      inGrad.addColorStop(1, 'rgba(255,250,240,0.85)');
      sCtx.strokeStyle = inGrad;
      sCtx.lineWidth = 3;
      sCtx.beginPath();
      sCtx.moveTo(0, py + 18);
      sCtx.lineTo(px - 16, py);
      sCtx.stroke();

      sCtx.globalCompositeOperation = 'lighter';
      SPECTRA.forEach((item, i) => {
        const isAct = i === activeSpecIdx;
        const spread = (i - 3.5) * 16;
        const endY = py + spread * 1.45;
        const grad = sCtx.createLinearGradient(px + 12, py, sW, endY);
        grad.addColorStop(0, item.color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');

        sCtx.strokeStyle = grad;
        sCtx.globalAlpha = isAct ? 0.92 : 0.22;
        sCtx.lineWidth = isAct ? 14 : 3.5;
        sCtx.beginPath();
        sCtx.moveTo(px + 10, py + (i - 3.5) * 2.2);
        sCtx.lineTo(sW, endY);
        sCtx.stroke();

        if (isAct) {
          const frac = (tSpec * 0.55) % 1;
          const bx = px + 16 + (sW - px - 16) * frac;
          const by = py + (endY - py) * frac;
          const pg = sCtx.createRadialGradient(bx, by, 1, bx, by, 26);
          pg.addColorStop(0, '#ffffff');
          pg.addColorStop(0.35, item.color);
          pg.addColorStop(1, 'rgba(0,0,0,0)');
          sCtx.fillStyle = pg;
          sCtx.beginPath();
          sCtx.arc(bx, by, 26, 0, Math.PI * 2);
          sCtx.fill();
        }
      });
      sCtx.globalAlpha = 1;
      sCtx.globalCompositeOperation = 'source-over';

      sCtx.save();
      sCtx.translate(px, py);
      sCtx.fillStyle = 'rgba(180, 225, 255, 0.08)';
      sCtx.strokeStyle = 'rgba(220, 240, 255, 0.55)';
      sCtx.lineWidth = 1.6;
      sCtx.beginPath();
      sCtx.moveTo(0, -48);
      sCtx.lineTo(46, 36);
      sCtx.lineTo(-46, 36);
      sCtx.closePath();
      sCtx.fill();
      sCtx.stroke();
      sCtx.restore();

      const ax = sW * 0.80;
      const ay = sH * 0.40;
      if (sW > 560) {
        sCtx.strokeStyle = 'rgba(255,255,255,0.12)';
        sCtx.lineWidth = 1;
        [24, 48, 72].forEach(rad => {
          sCtx.beginPath();
          sCtx.arc(ax, ay, rad, 0, Math.PI * 2);
          sCtx.stroke();
        });
        sCtx.fillStyle = sp.color;
        sCtx.beginPath();
        sCtx.arc(ax, ay, 7, 0, Math.PI * 2);
        sCtx.fill();

        for (let k = 0; k < 2; k++) {
          const a = tSpec * 1.4 + k * Math.PI;
          sCtx.fillStyle = '#00e5ff';
          sCtx.beginPath();
          sCtx.arc(ax + Math.cos(a) * 24, ay + Math.sin(a) * 24, 3, 0, Math.PI * 2);
          sCtx.fill();
        }
        for (let l = 0; l < 8; l++) {
          const a = -tSpec * 0.75 + (l / 8) * Math.PI * 2;
          const jumping = l === 0;
          const r = jumping ? 48 + Math.max(0, Math.sin(tSpec * 2.2)) * 24 : 48;
          sCtx.fillStyle = jumping ? '#ffffff' : sp.color;
          sCtx.beginPath();
          sCtx.arc(ax + Math.cos(a) * r, ay + Math.sin(a) * r, jumping ? 4.2 : 2.8, 0, Math.PI * 2);
          sCtx.fill();
        }
      }
    }
    requestAnimationFrame(tickSpec);
  }

  /* ========================================================================
     5. ACT 04: 15파트 관현악 플레이어 및 오디오 대역 동기화
     ======================================================================== */
  const playBtn = document.getElementById('orch-play');
  const playIcon = document.getElementById('orch-play-icon');
  const playLabel = document.getElementById('orch-play-label');
  const orchCur = document.getElementById('orch-cur');
  const orchFill = document.getElementById('orch-fill');
  const orchHead = document.getElementById('orch-head');
  const orchScrubber = document.getElementById('orch-scrubber');
  const orchMarkers = document.getElementById('orch-markers');
  const orchActiveShot = document.getElementById('orch-active-shot');
  const orchActiveKey = document.getElementById('orch-active-key');
  const mvBtns = [...document.querySelectorAll('.mv-btn')];
  const instPills = [...document.querySelectorAll('.inst-pill')];

  const meters = {
    subBass: document.getElementById('m-subBass'),
    lowMid: document.getElementById('m-lowMid'),
    highMid: document.getElementById('m-highMid'),
    brilliance: document.getElementById('m-brilliance'),
    onset: document.getElementById('m-onset')
  };

  if (orchMarkers) {
    SHOTS.forEach(s => {
      const m = document.createElement('span');
      m.className = 'orch-mark';
      m.style.left = `${(s.start / 50) * 100}%`;
      m.textContent = s.short;
      orchMarkers.appendChild(m);
    });
  }

  let audioCtx = null;
  let analyser = null;
  let freqData = null;
  let prevEnergy = 0;

  function ensureAudioAnalyser() {
    if (analyser || !scoreAudio) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
      const src = audioCtx.createMediaElementSource(scoreAudio);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      freqData = new Uint8Array(analyser.frequencyBinCount);
      src.connect(analyser);
      analyser.connect(audioCtx.destination);
    } catch (_) {
      analyser = null;
    }
  }

  function getShotAt(t) {
    for (let i = SHOTS.length - 1; i >= 0; i--) {
      if (t >= SHOTS[i].start) return SHOTS[i];
    }
    return SHOTS[0];
  }

  function updateOrchestraUI(t) {
    const clamped = Math.max(0, Math.min(50, t));
    const pct = (clamped / 50) * 100;
    if (orchCur) orchCur.textContent = `0:${clamped < 10 ? '0' : ''}${clamped.toFixed(1)}`;
    if (orchFill) orchFill.style.width = `${pct}%`;
    if (orchHead) orchHead.style.left = `${pct}%`;
    if (orchScrubber) orchScrubber.setAttribute('aria-valuenow', clamped.toFixed(1));

    const shot = getShotAt(clamped);
    if (orchActiveShot) orchActiveShot.textContent = `${shot.badge.replace(' / 09', '')} · ${shot.name}`;
    if (orchActiveKey) orchActiveKey.textContent = shot.key;

    const activeSet = new Set(shot.inst);
    instPills.forEach(p => p.classList.toggle('active', activeSet.has(p.dataset.inst)));

    let mvIdx = 0;
    if (clamped >= 43) mvIdx = 3;
    else if (clamped >= 32) mvIdx = 2;
    else if (clamped >= 26) mvIdx = 1;
    mvBtns.forEach((b, i) => b.classList.toggle('active', i === mvIdx));
  }

  function togglePlay() {
    if (!scoreAudio) return;
    ensureAudioAnalyser();
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    if (scoreAudio.paused) {
      scoreAudio.play().catch(() => {});
    } else {
      scoreAudio.pause();
    }
  }

  if (playBtn) playBtn.addEventListener('click', togglePlay);

  if (scoreAudio) {
    scoreAudio.addEventListener('play', () => {
      playIcon.textContent = '❚❚';
      playLabel.textContent = '일시정지';
    });
    scoreAudio.addEventListener('pause', () => {
      playIcon.textContent = '▶';
      playLabel.textContent = '50초 관현악 듣기';
    });
    scoreAudio.addEventListener('ended', () => {
      playIcon.textContent = '▶';
      playLabel.textContent = '처음부터 다시 듣기';
    });
  }

  function seekAudio(target, autoplay) {
    updateOrchestraUI(target);
    if (!scoreAudio) return;
    ensureAudioAnalyser();
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();

    const applySeek = () => {
      try { scoreAudio.currentTime = target; } catch (_) {}
      updateOrchestraUI(target);
    };

    if (scoreAudio.readyState >= 1) {
      applySeek();
      if (autoplay) {
        const p = scoreAudio.play();
        if (p && p.then) {
          p.then(() => {
            if (Math.abs(scoreAudio.currentTime - target) > 0.8) applySeek();
          }).catch(() => {});
        }
      }
    } else {
      scoreAudio.addEventListener('loadedmetadata', () => {
        applySeek();
        if (autoplay) {
          const p = scoreAudio.play();
          if (p && p.then) {
            p.then(() => {
              if (Math.abs(scoreAudio.currentTime - target) > 0.8) applySeek();
            }).catch(() => {});
          }
        }
      }, { once: true });
      scoreAudio.load();
    }
  }

  mvBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      seekAudio(Number(btn.dataset.t), true);
    });
  });

  if (orchScrubber) {
    const seekFromEvent = e => {
      const r = orchScrubber.getBoundingClientRect();
      const frac = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      seekAudio(frac * 50, false);
    };
    let scrubbing = false;
    orchScrubber.addEventListener('pointerdown', e => {
      scrubbing = true;
      orchScrubber.setPointerCapture(e.pointerId);
      seekFromEvent(e);
    });
    orchScrubber.addEventListener('pointermove', e => {
      if (scrubbing) seekFromEvent(e);
    });
    orchScrubber.addEventListener('pointerup', () => { scrubbing = false; });
  }

  let orchClock = 0;
  function tickOrchestra() {
    requestAnimationFrame(tickOrchestra);
    orchClock += 0.04;

    const playing = scoreAudio && !scoreAudio.paused;
    if (playing) {
      updateOrchestraUI(scoreAudio.currentTime);
    }

    if (playing && analyser && freqData) {
      analyser.getByteFrequencyData(freqData);
      const avg = (a, b) => {
        let sum = 0;
        for (let i = a; i < b; i++) sum += freqData[i];
        return sum / ((b - a) * 255);
      };
      const sb = avg(0, 6);
      const lm = avg(6, 18);
      const hm = avg(18, 42);
      const br = avg(42, 85);
      const eNow = sb * 0.4 + lm * 0.3 + hm * 0.3;
      const ons = Math.max(0, Math.min(1, (eNow - prevEnergy) * 5.5 + sb * 0.35));
      prevEnergy = eNow * 0.7 + prevEnergy * 0.3;

      meters.subBass.style.width = `${Math.round(Math.max(8, sb * 100))}%`;
      meters.lowMid.style.width = `${Math.round(Math.max(8, lm * 100))}%`;
      meters.highMid.style.width = `${Math.round(Math.max(8, hm * 100))}%`;
      meters.brilliance.style.width = `${Math.round(Math.max(8, br * 100))}%`;
      meters.onset.style.width = `${Math.round(Math.max(6, ons * 100))}%`;
    } else if (!prefersReducedMotion) {
      const tNow = scoreAudio ? scoreAudio.currentTime : 0;
      const energy = (tNow >= 32 && tNow < 38.5) ? 0.78 : (tNow >= 26 && tNow < 28) ? 0.16 : 0.34;
      meters.subBass.style.width = `${Math.round((energy + 0.12 * Math.sin(orchClock * 1.2)) * 85)}%`;
      meters.lowMid.style.width = `${Math.round((energy + 0.10 * Math.cos(orchClock * 1.5)) * 78)}%`;
      meters.highMid.style.width = `${Math.round((energy + 0.11 * Math.sin(orchClock * 1.9 + 1)) * 72)}%`;
      meters.brilliance.style.width = `${Math.round((energy + 0.12 * Math.cos(orchClock * 2.2)) * 66)}%`;
      meters.onset.style.width = `${Math.round((energy * 0.7 + 0.14 * Math.abs(Math.sin(orchClock * 2.6))) * 60)}%`;
    }
  }
  updateOrchestraUI(0);
  requestAnimationFrame(tickOrchestra);

  /* ========================================================================
     6. ACT 05: 보로실리케이트 유리관 공방 (Shot 2 체험)
     ======================================================================== */
  const gCanvas = document.getElementById('glassworks-canvas');
  const GAS_COLORS = {
    vermilion: { hex: '#FF2A14', core: '#FFF2EB' },
    cyan:      { hex: '#00E5FF', core: '#ECFDFF' },
    gold:      { hex: '#FFD026', core: '#FFFBE8' },
    magenta:   { hex: '#FF1E8E', core: '#FFEAF5' },
    violet:    { hex: '#7C3BFF', core: '#F3EBFF' },
    prism:     { hex: '#FF2A14', core: '#FFFFFF', prism: true }
  };

  if (gCanvas) {
    const gCtx = gCanvas.getContext('2d');
    let gW = 900, gH = 400;
    let tubes = [];
    let currentTube = null;
    let activeGas = 'vermilion';
    let voltage = 1.05;
    let symmetry = false;
    let flickerOn = true;
    let gVisible = false;

    const tubeCountEl = document.getElementById('tube-count');
    const voltageSlider = document.getElementById('studio-voltage');
    const voltageVal = document.getElementById('studio-voltage-val');
    const swatches = [...document.querySelectorAll('#gas-swatches .gas-swatch')];
    const presetBtns = [...document.querySelectorAll('.preset-btns .studio-chip')];
    const btnSym = document.getElementById('btn-symmetry');
    const btnFlicker = document.getElementById('btn-flicker');
    const btnUndo = document.getElementById('btn-undo');
    const btnClear = document.getElementById('btn-clear');
    const btnSave = document.getElementById('btn-save-png');

    function updateCount() {
      if (tubeCountEl) tubeCountEl.textContent = String(tubes.length);
    }

    function resizeGlass() {
      const r = gCanvas.parentElement.getBoundingClientRect();
      gW = Math.max(300, r.width);
      gH = Math.max(260, r.height);
      gCanvas.width = Math.round(gW * DPR);
      gCanvas.height = Math.round(gH * DPR);
      gCtx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }

    function makeNormalizedStroke(normPts, gas) {
      return {
        gas,
        phase: Math.random() * 100,
        pts: normPts.map(([nx, ny]) => ({ x: nx * gW, y: ny * gH }))
      };
    }

    function loadPreset(name) {
      presetBtns.forEach(b => b.classList.toggle('active', b.dataset.preset === name));
      tubes = [];
      if (name === 'neon') {
        tubes.push(makeNormalizedStroke([[0.18,0.72],[0.18,0.28],[0.31,0.72],[0.31,0.28]], 'vermilion'));
        tubes.push(makeNormalizedStroke([[0.48,0.28],[0.37,0.28],[0.37,0.72],[0.48,0.72]], 'vermilion'));
        tubes.push(makeNormalizedStroke([[0.37,0.50],[0.46,0.50]], 'gold'));
        const oPts = [];
        for (let i = 0; i <= 28; i++) {
          const a = (i / 28) * Math.PI * 2;
          oPts.push([0.60 + Math.cos(a) * 0.068, 0.50 + Math.sin(a) * 0.22]);
        }
        tubes.push(makeNormalizedStroke(oPts, 'cyan'));
        tubes.push(makeNormalizedStroke([[0.72,0.72],[0.72,0.28],[0.84,0.72],[0.84,0.28]], 'vermilion'));
      } else if (name === 'atom') {
        const r1 = [], r2 = [];
        for (let i = 0; i <= 36; i++) {
          const a = (i / 36) * Math.PI * 2;
          r1.push([0.5 + Math.cos(a) * 0.13, 0.5 + Math.sin(a) * 0.24]);
          r2.push([0.5 + Math.cos(a) * 0.26, 0.5 + Math.sin(a) * 0.40]);
        }
        tubes.push(makeNormalizedStroke(r1, 'cyan'));
        tubes.push(makeNormalizedStroke(r2, 'vermilion'));
        tubes.push(makeNormalizedStroke([[0.46,0.40],[0.46,0.60]], 'gold'));
        const z = [];
        for (let i = 0; i <= 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          z.push([0.53 + Math.cos(a) * 0.032, 0.5 + Math.sin(a) * 0.10]);
        }
        tubes.push(makeNormalizedStroke(z, 'gold'));
      } else if (name === 'helix') {
        const h1 = [], h2 = [];
        for (let i = 0; i <= 48; i++) {
          const u = i / 48;
          const x = 0.12 + u * 0.76;
          h1.push([x, 0.5 + Math.sin(u * Math.PI * 4) * 0.28]);
          h2.push([x, 0.5 - Math.sin(u * Math.PI * 4) * 0.28]);
        }
        tubes.push(makeNormalizedStroke(h1, 'vermilion'));
        tubes.push(makeNormalizedStroke(h2, 'cyan'));
      } else if (name === 'ring') {
        const ring = [];
        for (let i = 0; i <= 44; i++) {
          const a = (i / 44) * Math.PI * 2;
          ring.push([0.5 + Math.cos(a) * 0.15, 0.48 + Math.sin(a) * 0.34]);
        }
        tubes.push(makeNormalizedStroke(ring, 'gold'));
        tubes.push(makeNormalizedStroke([[0.12,0.56],[0.30,0.53],[0.50,0.52]], 'cyan'));
        tubes.push(makeNormalizedStroke([[0.50,0.52],[0.70,0.53],[0.88,0.56]], 'vermilion'));
      }
      updateCount();
    }

    function getPos(e) {
      const r = gCanvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }

    gCanvas.addEventListener('pointerdown', e => {
      const p = getPos(e);
      currentTube = { gas: activeGas, phase: Math.random() * 100, pts: [p] };
      tubes.push(currentTube);
      if (symmetry) {
        currentTube.mirror = { gas: activeGas, phase: currentTube.phase + 1.3, pts: [{ x: gW - p.x, y: p.y }] };
        tubes.push(currentTube.mirror);
      }
      gCanvas.setPointerCapture(e.pointerId);
      updateCount();
    });
    gCanvas.addEventListener('pointermove', e => {
      if (!currentTube) return;
      const p = getPos(e);
      const prev = currentTube.pts[currentTube.pts.length - 1];
      if (Math.hypot(p.x - prev.x, p.y - prev.y) < 4) return;
      currentTube.pts.push(p);
      if (currentTube.mirror) currentTube.mirror.pts.push({ x: gW - p.x, y: p.y });
    });
    const endDraw = () => { currentTube = null; };
    gCanvas.addEventListener('pointerup', endDraw);
    gCanvas.addEventListener('pointercancel', endDraw);

    swatches.forEach(s => {
      s.addEventListener('click', () => {
        activeGas = s.dataset.gas;
        swatches.forEach(el => el.classList.toggle('active', el === s));
      });
    });
    presetBtns.forEach(b => b.addEventListener('click', () => loadPreset(b.dataset.preset)));
    if (voltageSlider) {
      voltageSlider.addEventListener('input', () => {
        voltage = Number(voltageSlider.value) / 100;
        if (voltageVal) voltageVal.textContent = `${voltageSlider.value}%`;
      });
    }
    if (btnSym) {
      btnSym.addEventListener('click', () => {
        symmetry = !symmetry;
        btnSym.classList.toggle('active', symmetry);
        btnSym.setAttribute('aria-pressed', String(symmetry));
      });
    }
    if (btnFlicker) {
      btnFlicker.addEventListener('click', () => {
        flickerOn = !flickerOn;
        btnFlicker.classList.toggle('active', flickerOn);
        btnFlicker.setAttribute('aria-pressed', String(flickerOn));
      });
    }
    if (btnUndo) {
      btnUndo.addEventListener('click', () => {
        tubes.pop();
        updateCount();
      });
    }
    if (btnClear) {
      btnClear.addEventListener('click', () => {
        tubes = [];
        updateCount();
      });
    }
    if (btnSave) {
      btnSave.addEventListener('click', () => {
        const a = document.createElement('a');
        a.download = 'gemini-4-neon-glassworks.png';
        a.href = gCanvas.toDataURL('image/png');
        a.click();
      });
    }

    function drawSmoothPath(pts) {
      if (pts.length < 2) return;
      gCtx.beginPath();
      gCtx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) * 0.5;
        const my = (pts[i].y + pts[i + 1].y) * 0.5;
        gCtx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
      }
      const last = pts[pts.length - 1];
      gCtx.lineTo(last.x, last.y);
      gCtx.stroke();
    }

    resizeGlass();
    window.addEventListener('resize', () => {
      const activePresetBtn = presetBtns.find(b => b.classList.contains('active'));
      resizeGlass();
      if (activePresetBtn && tubes.length <= 5) loadPreset(activePresetBtn.dataset.preset);
    });
    loadPreset('neon');

    const gObs = new IntersectionObserver(es => { gVisible = es[0].isIntersecting; }, { threshold: 0.05 });
    gObs.observe(gCanvas);

    let gTime = 0;
    function tickGlass() {
      requestAnimationFrame(tickGlass);
      if (!gVisible) return;
      gTime += 0.05;

      gCtx.clearRect(0, 0, gW, gH);

      gCtx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
      gCtx.lineWidth = 1;
      for (let x = 40; x < gW; x += 40) {
        gCtx.beginPath(); gCtx.moveTo(x, 0); gCtx.lineTo(x, gH); gCtx.stroke();
      }
      for (let y = 40; y < gH; y += 40) {
        gCtx.beginPath(); gCtx.moveTo(0, y); gCtx.lineTo(gW, y); gCtx.stroke();
      }

      if (symmetry) {
        gCtx.strokeStyle = 'rgba(0, 229, 255, 0.16)';
        gCtx.setLineDash([4, 6]);
        gCtx.beginPath(); gCtx.moveTo(gW * 0.5, 0); gCtx.lineTo(gW * 0.5, gH); gCtx.stroke();
        gCtx.setLineDash([]);
      }

      gCtx.lineCap = 'round';
      gCtx.lineJoin = 'round';

      tubes.forEach(t => {
        if (t.pts.length < 2) return;
        const cfg = GAS_COLORS[t.gas] || GAS_COLORS.vermilion;
        const color = cfg.prism
          ? `hsl(${(gTime * 35 + t.phase * 12) % 360}, 95%, 56%)`
          : cfg.hex;
        const flick = (flickerOn && !prefersReducedMotion)
          ? (0.94 + 0.06 * Math.sin(gTime * 7.5 + t.phase) * Math.cos(gTime * 19.3 + t.phase))
          : 1.0;
        const pwr = voltage * flick;

        gCtx.shadowBlur = 0;
        gCtx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
        gCtx.lineWidth = 10;
        drawSmoothPath(t.pts);

        gCtx.globalCompositeOperation = 'lighter';
        gCtx.strokeStyle = color;
        gCtx.shadowColor = color;
        gCtx.shadowBlur = 32 * pwr;
        gCtx.globalAlpha = Math.min(1, 0.42 * pwr);
        gCtx.lineWidth = 12;
        drawSmoothPath(t.pts);

        gCtx.shadowBlur = 14 * pwr;
        gCtx.globalAlpha = Math.min(1, 0.85 * pwr);
        gCtx.lineWidth = 5.5;
        drawSmoothPath(t.pts);

        gCtx.shadowBlur = 4;
        gCtx.strokeStyle = cfg.core;
        gCtx.globalAlpha = Math.min(1, 0.96 * pwr);
        gCtx.lineWidth = 2.1;
        drawSmoothPath(t.pts);

        gCtx.globalCompositeOperation = 'source-over';
        gCtx.globalAlpha = 1;
        gCtx.shadowBlur = 0;
        [t.pts[0], t.pts[t.pts.length - 1]].forEach(pt => {
          gCtx.fillStyle = '#2d2f3a';
          gCtx.beginPath();
          gCtx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
          gCtx.fill();
        });
      });
    }
    requestAnimationFrame(tickGlass);
  }
})();
