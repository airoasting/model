(() => {
  const stage = document.getElementById('stage');
  const video = document.getElementById('film');
  const screenBtn = document.getElementById('screen');
  const playBtn = document.getElementById('play');
  const seek = document.getElementById('seek');
  const nowEl = document.getElementById('now');
  const durEl = document.getElementById('dur');
  const soundBtn = document.getElementById('sound');
  const fullBtn = document.getElementById('full');
  const chapters = Array.from(document.querySelectorAll('#chapters button'));

  if (!stage || !video) return;

  // Use custom theater controls when JS runs
  video.controls = false;

  const PLAY_ICON = '<svg viewBox="0 0 24 24"><path d="M6 3 21 12 6 21Z"/></svg>';
  const PAUSE_ICON = '<svg viewBox="0 0 24 24"><rect x="6" y="4" width="4.5" height="16" rx="1"/><rect x="13.5" y="4" width="4.5" height="16" rx="1"/></svg>';

  let hideTimer = null;
  let dragging = false;

  function fmt(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${r < 10 ? '0' : ''}${r}`;
  }

  function showUI() {
    stage.classList.remove('hide-ui');
    clearTimeout(hideTimer);
    if (!video.paused && !video.ended) {
      hideTimer = setTimeout(() => stage.classList.add('hide-ui'), 2200);
    }
  }

  function updateProgress() {
    const d = video.duration || 50;
    const t = video.currentTime || 0;
    if (!dragging) {
      seek.max = d.toFixed(2);
      seek.value = t.toFixed(2);
    }
    const pct = Math.min(100, Math.max(0, (t / d) * 100));
    seek.style.setProperty('--p', `${pct}%`);
    nowEl.textContent = fmt(t);
    durEl.textContent = fmt(d);

    let activeIdx = 0;
    for (let i = 0; i < chapters.length; i++) {
      const start = parseFloat(chapters[i].dataset.start || '0');
      if (t + 0.08 >= start) activeIdx = i;
    }
    chapters.forEach((btn, i) => btn.classList.toggle('active', i === activeIdx));
  }

  function togglePlay() {
    if (video.paused || video.ended) {
      if (video.ended) video.currentTime = 0;
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }

  function syncPlayState() {
    const playing = !video.paused && !video.ended;
    stage.classList.toggle('playing', playing);
    playBtn.innerHTML = playing ? PAUSE_ICON : PLAY_ICON;
    playBtn.setAttribute('aria-label', playing ? '일시정지' : '재생');
    screenBtn.setAttribute('aria-label', playing ? '일시정지' : '재생');
    showUI();
  }

  function toggleMute() {
    video.muted = !video.muted;
    stage.classList.toggle('muted', video.muted);
    soundBtn.setAttribute('aria-label', video.muted ? '음소거 해제' : '음소거');
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      (stage.requestFullscreen || video.webkitEnterFullscreen || (() => {})).call(stage);
    } else {
      document.exitFullscreen?.();
    }
  }

  screenBtn.addEventListener('click', togglePlay);
  playBtn.addEventListener('click', togglePlay);
  soundBtn.addEventListener('click', toggleMute);
  fullBtn.addEventListener('click', toggleFullscreen);

  video.addEventListener('play', syncPlayState);
  video.addEventListener('pause', syncPlayState);
  video.addEventListener('ended', () => {
    syncPlayState();
    stage.classList.remove('hide-ui');
  });
  video.addEventListener('timeupdate', updateProgress);
  video.addEventListener('loadedmetadata', updateProgress);

  seek.addEventListener('pointerdown', () => { dragging = true; });
  seek.addEventListener('input', () => {
    const val = parseFloat(seek.value);
    const d = video.duration || 50;
    seek.style.setProperty('--p', `${Math.min(100, Math.max(0, (val / d) * 100))}%`);
    nowEl.textContent = fmt(val);
    video.currentTime = val;
  });
  seek.addEventListener('change', () => { dragging = false; showUI(); });
  window.addEventListener('pointerup', () => { dragging = false; });

  stage.addEventListener('pointermove', showUI);
  stage.addEventListener('pointerleave', () => {
    if (!video.paused) stage.classList.add('hide-ui');
  });

  chapters.forEach((btn) => {
    btn.addEventListener('click', () => {
      const start = parseFloat(btn.dataset.start || '0');
      video.currentTime = start;
      video.play().catch(() => {});
      updateProgress();
      showUI();
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.code === 'Space' || e.key === 'k' || e.key === 'K') {
      e.preventDefault();
      togglePlay();
    } else if (e.key === 'ArrowRight') {
      video.currentTime = Math.min(video.duration || 50, video.currentTime + 5);
      showUI();
    } else if (e.key === 'ArrowLeft') {
      video.currentTime = Math.max(0, video.currentTime - 5);
      showUI();
    } else if (e.key === 'm' || e.key === 'M') {
      toggleMute();
    } else if (e.key === 'f' || e.key === 'F') {
      toggleFullscreen();
    } else if (e.key >= '1' && e.key <= '9') {
      const idx = parseInt(e.key, 10) - 1;
      if (chapters[idx]) chapters[idx].click();
    }
  });

  updateProgress();
  syncPlayState();
})();
