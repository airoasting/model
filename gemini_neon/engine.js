/* ==========================================================================
   GEMINI 4 NEON — Real-Time WebGL, Plasma Physics, Optics & Audio Engine
   Pure Vanilla JS (Works directly over file:// and http:// with zero deps)
   ========================================================================== */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);

  const STATE = {
    overdrive: false,
    audioOn: false,
    mouseX: window.innerWidth * 0.5,
    mouseY: window.innerHeight * 0.5,
    normX: 0.5,
    normY: 0.5,
    scrollProgress: 0,
    activeAct: 0,
    photons: 0,
    visible: {
      hero: true,
      spectrum: false,
      glassworks: false,
      synapse: false,
      finale: false
    }
  };

  /* ========================================================================
     1. GENERATIVE WEB AUDIO SYNTHESIZER (Optional, User-Triggered)
     ======================================================================== */
  class NeonAudio {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.droneGain = null;
      this.droneOsc1 = null;
      this.droneOsc2 = null;
      this.enabled = false;
    }

    init() {
      if (this.ctx) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.0001;
      this.master.connect(this.ctx.destination);

      // Subtle warm neon transformer hum (60Hz + 120Hz through lowpass)
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 180;

      this.droneGain = this.ctx.createGain();
      this.droneGain.gain.value = 0.045;

      this.droneOsc1 = this.ctx.createOscillator();
      this.droneOsc1.type = 'sine';
      this.droneOsc1.frequency.value = 60;

      this.droneOsc2 = this.ctx.createOscillator();
      this.droneOsc2.type = 'triangle';
      this.droneOsc2.frequency.value = 120.4;

      const osc2Gain = this.ctx.createGain();
      osc2Gain.gain.value = 0.28;

      this.droneOsc1.connect(this.droneGain);
      this.droneOsc2.connect(osc2Gain);
      osc2Gain.connect(this.droneGain);
      this.droneGain.connect(lp);
      lp.connect(this.master);

      this.droneOsc1.start();
      this.droneOsc2.start();
    }

    toggle() {
      this.init();
      if (!this.ctx) return false;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      this.enabled = !this.enabled;
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(this.enabled ? 0.42 : 0.0001, now, 0.08);
      if (this.enabled) {
        this.chime(523.25, 0.45, 0.14);
        setTimeout(() => this.chime(783.99, 0.55, 0.11), 90);
      }
      return this.enabled;
    }

    setOverdrive(on) {
      if (!this.ctx || !this.droneGain) return;
      const now = this.ctx.currentTime;
      this.droneGain.gain.setTargetAtTime(on ? 0.095 : 0.045, now, 0.12);
      if (this.enabled) {
        this.spark(on ? 1.0 : 0.45);
      }
    }

    chime(freq, duration = 0.45, vol = 0.12) {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const mod = this.ctx.createOscillator();
      const modGain = this.ctx.createGain();
      const env = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      mod.type = 'sine';
      mod.frequency.setValueAtTime(freq * 2.005, now);
      modGain.gain.setValueAtTime(freq * 0.45, now);
      modGain.gain.exponentialRampToValueAtTime(1, now + duration);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(vol, now + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      mod.connect(modGain);
      modGain.connect(osc.frequency);
      osc.connect(env);
      env.connect(this.master);

      osc.start(now);
      mod.start(now);
      osc.stop(now + duration + 0.05);
      mod.stop(now + duration + 0.05);
    }

    spark(intensity = 0.7) {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * (0.06 + intensity * 0.08));
      const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1800 + Math.random() * 2600, now);
      bp.Q.value = 3.2;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.24 * intensity, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      noise.connect(bp);
      bp.connect(gain);
      gain.connect(this.master);
      noise.start(now);
    }

    symphonyBurst(index = 0) {
      if (!this.enabled || !this.ctx) return;
      const scale = [261.63, 329.63, 392.0, 493.88, 587.33, 659.25, 783.99, 987.77];
      const f = scale[index % scale.length];
      this.chime(f, 0.8, 0.13);
      this.chime(f * 1.5, 0.6, 0.07);
      this.spark(0.45);
    }
  }

  const audio = new NeonAudio();

  /* ========================================================================
     2. GLOBAL AMBIENT WEBGL DOMAIN-WARPED PLASMA SHADER
     ======================================================================== */
  function initBgShader() {
    const canvas = document.getElementById('bg-shader');
    if (!canvas) return;

    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) {
      initBgFallback(canvas);
      return;
    }

    const vsSource = `
      attribute vec2 a_pos;
      void main() {
        gl_Position = vec4(a_pos, 0.0, 1.0);
      }
    `;

    const fsSource = `
      precision highp float;
      uniform vec2 u_res;
      uniform float u_time;
      uniform vec2 u_mouse;
      uniform float u_scroll;
      uniform float u_overdrive;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = rot * p * 2.02 + vec2(1.7, 9.2);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = gl_FragCoord.xy / u_res.xy;
        vec2 p = (gl_FragCoord.xy - 0.5 * u_res.xy) / min(u_res.x, u_res.y);

        float t = u_time * (0.16 + u_overdrive * 0.22);
        vec2 m = (u_mouse - 0.5) * vec2(u_res.x / u_res.y, 1.0);
        float mDist = length(p - m * 0.6);
        p += normalize(p - m * 0.6 + 0.001) * (0.045 / (mDist + 0.35)) * (0.6 + u_overdrive * 0.8);

        // Domain-warped fluid plasma field
        vec2 q = vec2(
          fbm(p * 1.45 + vec2(0.0, t)),
          fbm(p * 1.45 + vec2(5.2, -t * 0.8))
        );
        vec2 r = vec2(
          fbm(p * 1.9 + 2.6 * q + vec2(1.7, 9.2) + 0.28 * t),
          fbm(p * 1.9 + 2.6 * q + vec2(8.3, 2.8) - 0.24 * t)
        );
        float f = fbm(p * 1.6 + 2.2 * r);

        // Scroll-shifted Neon emission palettes
        vec3 cVoid = vec3(0.012, 0.012, 0.032);
        vec3 cNeonRed = vec3(1.0, 0.16, 0.08);
        vec3 cCyan = vec3(0.0, 0.86, 1.0);
        vec3 cViolet = vec3(0.48, 0.16, 0.98);
        vec3 cMagenta = vec3(1.0, 0.10, 0.55);
        vec3 cGold = vec3(1.0, 0.75, 0.14);

        float s = clamp(u_scroll, 0.0, 1.0);
        vec3 primary = mix(cNeonRed, cGold, smoothstep(0.08, 0.30, s));
        primary = mix(primary, cMagenta, smoothstep(0.32, 0.58, s));
        primary = mix(primary, cCyan, smoothstep(0.58, 0.85, s));

        vec3 secondary = mix(cViolet, cCyan, smoothstep(0.15, 0.55, s));
        secondary = mix(secondary, cNeonRed, smoothstep(0.65, 1.0, s));

        // Luminous caustic ribbons
        float ribbon = smoothstep(0.44, 0.82, f);
        float filament = pow(max(0.0, 1.0 - abs(f - 0.58) * 6.5), 3.0);

        vec3 col = cVoid;
        col += primary * ribbon * (0.20 + u_overdrive * 0.16);
        col += secondary * length(q) * (0.14 + u_overdrive * 0.10);
        col += mix(primary, secondary, r.x) * filament * (0.42 + u_overdrive * 0.45);

        // Subtle interactive cursor plasma halo
        float cursorGlow = exp(-mDist * mDist * 4.5);
        col += mix(cNeonRed, cCyan, 0.5 + 0.5 * sin(u_time)) * cursorGlow * (0.12 + u_overdrive * 0.12);

        // Deep obsidian contrast curve
        col = col / (col + vec3(0.65));
        col = pow(col, vec3(1.08));

        gl_FragColor = vec4(col, 1.0);
      }
    `;

    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        return null;
      }
      return sh;
    }

    const vs = compile(gl.VERTEX_SHADER, vsSource);
    const fs = compile(gl.FRAGMENT_SHADER, fsSource);
    if (!vs || !fs) {
      initBgFallback(canvas);
      return;
    }

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      initBgFallback(canvas);
      return;
    }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uMouse = gl.getUniformLocation(prog, 'u_mouse');
    const uScroll = gl.getUniformLocation(prog, 'u_scroll');
    const uOverdrive = gl.getUniformLocation(prog, 'u_overdrive');

    let w = 1, h = 1;
    function resize() {
      // Half-res shader looks silky smooth and stays ultra-fast
      const scale = Math.min(window.devicePixelRatio || 1, 1.5) * 0.68;
      w = Math.max(1, Math.floor(window.innerWidth * scale));
      h = Math.max(1, Math.floor(window.innerHeight * scale));
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    let smoothMX = 0.5, smoothMY = 0.5, smoothOD = 0;
    const start = performance.now();

    function render(now) {
      const t = prefersReducedMotion ? 1.5 : (now - start) * 0.001;
      smoothMX += (STATE.normX - smoothMX) * 0.05;
      smoothMY += (1 - STATE.normY - smoothMY) * 0.05;
      smoothOD += ((STATE.overdrive ? 1 : 0) - smoothOD) * 0.06;

      gl.uniform2f(uRes, w, h);
      gl.uniform1f(uTime, t);
      gl.uniform2f(uMouse, smoothMX, smoothMY);
      gl.uniform1f(uScroll, STATE.scrollProgress);
      gl.uniform1f(uOverdrive, smoothOD);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!prefersReducedMotion) requestAnimationFrame(render);
    }
    requestAnimationFrame(render);
  }

  function initBgFallback(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    function draw() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const g = ctx.createRadialGradient(canvas.width * 0.5, canvas.height * 0.4, 20, canvas.width * 0.5, canvas.height * 0.5, canvas.width * 0.8);
      g.addColorStop(0, '#1e0b16');
      g.addColorStop(0.5, '#09091a');
      g.addColorStop(1, '#030308');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    draw();
    window.addEventListener('resize', draw, { passive: true });
  }

  /* ========================================================================
     3. ACT I — HERO 3D PLASMA CORE, 10-ELECTRON ATOM & BRANCHING LIGHTNING
     ======================================================================== */
  function initHeroStage() {
    const canvas = document.getElementById('hero-canvas');
    const heroSec = document.getElementById('act-ignition');
    const voltEl = document.getElementById('voltage-readout');
    const dischargeBtn = document.getElementById('btn-discharge');
    if (!canvas || !heroSec) return;
    const ctx = canvas.getContext('2d');

    let W = 0, H = 0, cx = 0, cy = 0;
    function resize() {
      const rect = heroSec.getBoundingClientRect();
      W = rect.width;
      H = rect.height;
      canvas.width = Math.floor(W * DPR);
      canvas.height = Math.floor(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      cx = W * 0.5;
      cy = H * 0.49;
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    // Ionized particles
    const PARTICLE_COUNT = window.innerWidth < 700 ? 360 : 760;
    const particles = [];
    const palette = ['#ff2a14', '#ff6a1a', '#ffd026', '#00f0ff', '#ff1e8e', '#9b4dff'];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 80 + Math.random() * Math.max(window.innerWidth, 900) * 0.52;
      particles.push({
        x: cx + Math.cos(angle) * radius,
        y: cy + Math.sin(angle) * radius,
        vx: (Math.random() - 0.5) * 0.6,
        vy: (Math.random() - 0.5) * 0.6,
        size: 0.9 + Math.random() * 2.1,
        color: palette[i % palette.length],
        phase: Math.random() * Math.PI * 2
      });
    }

    // 10 Neon Electrons: 2 inner (1s²) + 8 outer (2s²2p⁶)
    const electrons = [];
    for (let i = 0; i < 10; i++) {
      const inner = i < 2;
      electrons.push({
        inner,
        angle: (i / (inner ? 2 : 8)) * Math.PI * 2,
        speed: inner ? 1.85 : 0.95 + (i % 3) * 0.16,
        tiltX: inner ? (i === 0 ? 0.65 : -0.65) : ((i - 2) / 8) * Math.PI,
        tiltY: inner ? 0.3 : ((i * 1.37) % Math.PI),
        color: inner ? '#00f0ff' : (i % 2 === 0 ? '#ff2a14' : '#ff1e8e'),
        trail: []
      });
    }

    // Active lightning bolts & shockwaves
    const bolts = [];
    const shockwaves = [];
    let voltageTarget = 2400;
    let voltageCurrent = 2400;
    let isPointerDown = false;
    let pointerX = cx, pointerY = cy;

    function buildBoltSegments(x1, y1, x2, y2, displace, depth) {
      if (depth <= 0) return [{ x1, y1, x2, y2 }];
      const mx = (x1 + x2) * 0.5 + (Math.random() - 0.5) * displace;
      const my = (y1 + y2) * 0.5 + (Math.random() - 0.5) * displace;
      let segs = [
        ...buildBoltSegments(x1, y1, mx, my, displace * 0.54, depth - 1),
        ...buildBoltSegments(mx, my, x2, y2, displace * 0.54, depth - 1)
      ];
      // Occasional side fork
      if (depth >= 2 && Math.random() < 0.42) {
        const angle = Math.atan2(y2 - y1, x2 - x1) + (Math.random() - 0.5) * 1.35;
        const len = Math.hypot(x2 - x1, y2 - y1) * (0.28 + Math.random() * 0.25);
        segs = segs.concat(
          buildBoltSegments(mx, my, mx + Math.cos(angle) * len, my + Math.sin(angle) * len, displace * 0.35, depth - 2)
        );
      }
      return segs;
    }

    function fireDischarge(tx, ty, count = 3) {
      voltageTarget = Math.min(18500, voltageTarget + 6800);
      const colors = ['#ff2a14', '#00f0ff', '#ff1e8e', '#ffd026'];
      for (let i = 0; i < count; i++) {
        const col = colors[Math.floor(Math.random() * colors.length)];
        const ox = cx + (Math.random() - 0.5) * 34;
        const oy = cy + (Math.random() - 0.5) * 34;
        bolts.push({
          segs: buildBoltSegments(ox, oy, tx + (Math.random() - 0.5) * 28, ty + (Math.random() - 0.5) * 28, 72, 4),
          color: col,
          life: 1.0,
          decay: 0.045 + Math.random() * 0.03
        });
      }
      shockwaves.push({
        x: tx,
        y: ty,
        r: 8,
        maxR: 220 + Math.random() * 140,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1
      });
      // Kick nearby particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const dx = p.x - tx;
        const dy = p.y - ty;
        const d = Math.hypot(dx, dy) + 1;
        if (d < 280) {
          const force = (1 - d / 280) * 6.5;
          p.vx += (dx / d) * force;
          p.vy += (dy / d) * force;
        }
      }
      audio.spark(0.85);
    }

    heroSec.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, a')) return;
      isPointerDown = true;
      const rect = heroSec.getBoundingClientRect();
      pointerX = e.clientX - rect.left;
      pointerY = e.clientY - rect.top;
      fireDischarge(pointerX, pointerY, 4);
    });

    heroSec.addEventListener('pointermove', (e) => {
      const rect = heroSec.getBoundingClientRect();
      pointerX = e.clientX - rect.left;
      pointerY = e.clientY - rect.top;
      if (isPointerDown && Math.random() < 0.35) {
        fireDischarge(pointerX, pointerY, 1);
      }
    });

    window.addEventListener('pointerup', () => { isPointerDown = false; });

    if (dischargeBtn) {
      dischargeBtn.addEventListener('click', () => {
        voltageTarget = 15000;
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + Math.random() * 0.4;
          const dist = Math.min(W, H) * (0.28 + Math.random() * 0.18);
          fireDischarge(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, 2);
        }
        shockwaves.push({ x: cx, y: cy, r: 20, maxR: Math.max(W, H) * 0.55, color: '#ff2a14', life: 1 });
        audio.chime(640, 0.7, 0.15);
      });
    }

    let time = 0;
    function project3D(x, y, z, rx, ry) {
      // Rotate Y then X
      const cy1 = Math.cos(ry), sy1 = Math.sin(ry);
      const x1 = x * cy1 - z * sy1;
      const z1 = x * sy1 + z * cy1;
      const cx1 = Math.cos(rx), sx1 = Math.sin(rx);
      const y2 = y * cx1 - z1 * sx1;
      const z2 = y * sx1 + z1 * cx1;
      const fov = 760;
      const scale = fov / (fov + z2 + 320);
      return { x: cx + x1 * scale, y: cy + y2 * scale, z: z2, scale };
    }

    function loop() {
      requestAnimationFrame(loop);
      if (!STATE.visible.hero) return;

      const od = STATE.overdrive ? 1.85 : 1;
      time += (prefersReducedMotion ? 0.002 : 0.012) * od;

      // Voltage decay toward baseline
      const baseV = STATE.overdrive ? 9600 : 2400;
      voltageTarget += (baseV - voltageTarget) * 0.04;
      voltageCurrent += (voltageTarget - voltageCurrent) * 0.12;
      if (voltEl) {
        const jitter = Math.floor((Math.random() - 0.5) * (STATE.overdrive ? 120 : 28));
        voltEl.textContent = `${Math.max(2200, Math.round(voltageCurrent + jitter)).toLocaleString()} V`;
      }

      // Clear with soft persistence
      ctx.clearRect(0, 0, W, H);

      const scaleBase = Math.min(W, H) * 0.29;
      const rx = 0.42 + (STATE.normY - 0.5) * 0.65 + Math.sin(time * 0.4) * 0.15;
      const ry = time * 0.55 + (STATE.normX - 0.5) * 1.1;

      // 1. Subtle volumetric central plasma aura
      const aura = ctx.createRadialGradient(cx, cy, 8, cx, cy, scaleBase * 1.75);
      aura.addColorStop(0, STATE.overdrive ? 'rgba(255, 80, 40, 0.34)' : 'rgba(255, 42, 20, 0.22)');
      aura.addColorStop(0.35, 'rgba(140, 59, 255, 0.10)');
      aura.addColorStop(0.7, 'rgba(0, 240, 255, 0.04)');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, W, H);

      // 2. Ionized Curl-Field Particles
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const dx = cx - p.x;
        const dy = cy - p.y;
        const dist = Math.hypot(dx, dy) + 1;
        // Swirl orbit around center
        const swirl = (0.28 * od) / (dist * 0.012 + 1);
        p.vx += (-dy / dist) * swirl + (dx / dist) * 0.012;
        p.vy += (dx / dist) * swirl + (dy / dist) * 0.012;

        // Cursor repulsion/attraction field
        const mdx = pointerX - p.x;
        const mdy = pointerY - p.y;
        const md = Math.hypot(mdx, mdy) + 1;
        if (md < 180) {
          p.vx += (mdx / md) * 0.14 * od;
          p.vy += (mdy / md) * 0.14 * od;
        }

        p.vx *= 0.965;
        p.vy *= 0.965;
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < -40) p.x = W + 40;
        if (p.x > W + 40) p.x = -40;
        if (p.y < -40) p.y = H + 40;
        if (p.y > H + 40) p.y = -40;

        const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(time * 2.5 + p.phase));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 3. 3D Sculpted Torus-Knot Plasma Glass Tube (p=3, q=5)
      const knotPts = [];
      const steps = 160;
      const R = scaleBase * 0.72;
      const r = scaleBase * 0.28;
      for (let i = 0; i <= steps; i++) {
        const u = (i / steps) * Math.PI * 2;
        const p3 = 3, q5 = 5;
        const rad = R + r * Math.cos(q5 * u + time * 0.8);
        const kx = rad * Math.cos(p3 * u);
        const ky = rad * Math.sin(p3 * u);
        const kz = r * Math.sin(q5 * u + time * 0.8) * 1.45;
        knotPts.push({ ...project3D(kx, ky, kz, rx, ry), t: i / steps });
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (let i = 0; i < steps; i++) {
        const a = knotPts[i];
        const b = knotPts[i + 1];
        const depthFade = Math.max(0.18, Math.min(1, (a.scale - 0.55) * 1.8));
        const hue = (a.t * 360 + time * 42) % 360;
        const isWarm = Math.sin(a.t * Math.PI * 6 + time * 2) > -0.2;
        const col = isWarm
          ? `hsla(${(8 + Math.sin(a.t * 10 + time) * 24 + 360) % 360}, 100%, 56%, ${depthFade * 0.42})`
          : `hsla(${188 + Math.cos(a.t * 8) * 30}, 100%, 58%, ${depthFade * 0.36})`;

        // Outer tube bloom
        ctx.strokeStyle = col;
        ctx.lineWidth = (12 + (STATE.overdrive ? 6 : 0)) * a.scale;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        // White-hot plasma filament core
        ctx.strokeStyle = `hsla(${hue}, 100%, 92%, ${depthFade * 0.55})`;
        ctx.lineWidth = 2.0 * a.scale;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // 4. Neon's 10 Orbiting Electrons (1s² 2s² 2p⁶)
      for (let i = 0; i < electrons.length; i++) {
        const el = electrons[i];
        el.angle += el.speed * 0.018 * od;
        const orbitR = el.inner ? scaleBase * 0.52 : scaleBase * 1.18;
        const lx = Math.cos(el.angle) * orbitR;
        const ly = Math.sin(el.angle) * orbitR;
        // Apply per-electron orbital plane tilt
        const ct = Math.cos(el.tiltX), st = Math.sin(el.tiltX);
        const cy2 = Math.cos(el.tiltY), sy2 = Math.sin(el.tiltY);
        const y1 = ly * ct;
        const z1 = ly * st;
        const x2 = lx * cy2 - z1 * sy2;
        const z2 = lx * sy2 + z1 * cy2;

        const proj = project3D(x2, y1, z2, rx * 0.6, ry * 0.4);
        el.trail.push({ x: proj.x, y: proj.y, scale: proj.scale });
        if (el.trail.length > 22) el.trail.shift();

        // Draw luminous orbital comet tail
        for (let k = 1; k < el.trail.length; k++) {
          const p0 = el.trail[k - 1];
          const p1 = el.trail[k];
          const frac = k / el.trail.length;
          ctx.strokeStyle = el.color;
          ctx.globalAlpha = frac * 0.55;
          ctx.lineWidth = frac * 3.8 * p1.scale;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
        // Electron head
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = el.color;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, (el.inner ? 3.2 : 4.2) * proj.scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // 5. Ambient autonomous micro-arc in overdrive
      if (STATE.overdrive && Math.random() < 0.09) {
        const ang = Math.random() * Math.PI * 2;
        const dist = scaleBase * (0.9 + Math.random() * 0.6);
        bolts.push({
          segs: buildBoltSegments(cx, cy, cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, 56, 3),
          color: Math.random() > 0.5 ? '#00f0ff' : '#ff2a14',
          life: 0.85,
          decay: 0.09
        });
      }

      // 6. Branching Lightning Arcs
      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i];
        b.life -= b.decay;
        if (b.life <= 0) {
          bolts.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = b.color;
        ctx.globalAlpha = b.life * 0.72;
        ctx.lineWidth = 7 * b.life;
        ctx.beginPath();
        for (let s = 0; s < b.segs.length; s++) {
          const seg = b.segs[s];
          ctx.moveTo(seg.x1, seg.y1);
          ctx.lineTo(seg.x2, seg.y2);
        }
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = b.life;
        ctx.lineWidth = 1.9 * b.life;
        ctx.stroke();
      }

      // 7. Expanding Shockwaves
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.r += (sw.maxR - sw.r) * 0.11;
        sw.life -= 0.032;
        if (sw.life <= 0) {
          shockwaves.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = sw.life * 0.65;
        ctx.lineWidth = 2.5 * sw.life;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      STATE.photons = PARTICLE_COUNT + bolts.length * 48 + electrons.length * 22;
    }
    requestAnimationFrame(loop);
  }

  /* ========================================================================
     4. ACT II — REAL NEON OPTICAL EMISSION SPECTROMETER & QUANTUM ORBITALS
     ======================================================================== */
  function initSpectrumStage() {
    const canvas = document.getElementById('spectrum-canvas');
    const rack = document.getElementById('wavelength-rack');
    if (!canvas || !rack) return;
    const ctx = canvas.getContext('2d');

    const lines = [
      {
        nm: 420.0, color: '#7C3BFF', rgb: [124, 59, 255], freq: 587.33,
        energy: '2.952 eV', trans: 'UV PHOSPHOR · 4p → 3s',
        title: '자외선 바이올렛 — 미지의 가설 탐색',
        copy: '가시광선 경계 너머의 고에너지 파장. 관습적인 해답 바깥에서 새로운 구조와 독창적 관점을 끌어올리는 탐색 추론입니다.'
      },
      {
        nm: 480.0, color: '#00E5FF', rgb: [0, 229, 255], freq: 523.25,
        energy: '2.583 eV', trans: 'Ar-Ne MIX · 3d → 3p',
        title: '이온 시안 — 투명한 논리 아키텍처',
        copy: '차갑고 정밀한 전기 방전광. 복잡한 코드베이스와 데이터 구조를 한 점의 혼탁함 없이 명쾌하게 해부하는 분석력입니다.'
      },
      {
        nm: 540.1, color: '#26FF9C', rgb: [38, 255, 156], freq: 493.88,
        energy: '2.296 eV', trans: 'Ne I · 2p⁵3p → 2p⁵3s',
        title: '에메랄드 이온 — 병렬 검증과 균형',
        copy: '네온의 희귀한 녹색 방출선. 성능, 접근성, 시각적 완성도 사이의 트레이드오프를 동시에 조율하는 균형 감각을 상징합니다.'
      },
      {
        nm: 585.2, color: '#FFD026', rgb: [255, 208, 38], freq: 440.0,
        energy: '2.119 eV', trans: 'Ne I · 2p⁵3p′ → 2p⁵3s′',
        title: '솔라 골드 — 가장 밝은 황색 방출선',
        copy: '네온 스펙트럼에서 가장 강렬한 황금빛 선 중 하나. 복잡한 개념을 누구나 즉시 이해할 수 있는 명료한 언어로 번역합니다.'
      },
      {
        nm: 614.3, color: '#FF7B1A', rgb: [255, 123, 26], freq: 392.0,
        energy: '2.018 eV', trans: 'Ne I · 2p⁵3p → 2p⁵3s',
        title: '앰버 아크 — 열정적인 조형 에너지',
        copy: '불꽃과 유리 세공 토치의 온도를 닮은 호박빛 방전. 정적인 레이아웃에 생동감 넘치는 모션과 물리적 탄성을 불어넣습니다.'
      },
      {
        nm: 640.2, color: '#FF2A14', rgb: [255, 42, 20], freq: 349.23,
        energy: '1.937 eV', trans: 'Ne I · 2p⁵3p → 2p⁵3s',
        title: '순수 네온 버밀리온 — 직관의 점화',
        copy: '네온의 심장을 대표하는 가장 강렬한 주홍빛 방출선. 모호한 질문의 핵심을 단숨에 꿰뚫고 첫 문장에서 방향을 결정짓는 점화 에너지입니다.'
      },
      {
        nm: 692.9, color: '#FF1675', rgb: [255, 22, 117], freq: 329.63,
        energy: '1.789 eV', trans: 'Ne I · 2p⁵3p → 2p⁵3s',
        title: '포스포 마젠타 — 대담한 예술적 변주',
        copy: '형광체 코팅과 결합해 탄생하는 강렬한 마젠타. 뻔한 템플릿을 거부하고 시선을 사로잡는 시그니처 디테일을 창조합니다.'
      },
      {
        nm: 703.2, color: '#D90429', rgb: [217, 4, 41], freq: 293.66,
        energy: '1.763 eV', trans: 'Ne I · 2p⁵3p → 2p⁵3s',
        title: '딥 루비 — 깊은 맥락의 여운',
        copy: '적외선 경계에 닿은 깊고 묵직한 붉은 파장. 긴 대화의 흐름과 미묘한 뉘앙스까지 끝까지 기억하며 일관성을 지킵니다.'
      }
    ];

    let activeIdx = 5;
    const badgeEl = document.getElementById('spec-active-nm');
    const energyEl = document.getElementById('spec-energy');
    const transEl = document.getElementById('spec-transition');
    const titleEl = document.getElementById('spec-title');
    const copyEl = document.getElementById('spec-copy');
    const keys = Array.from(rack.querySelectorAll('.wave-key'));

    let photons = [];
    let electronJump = 1;

    function selectLine(idx, playSound = true) {
      activeIdx = idx;
      const item = lines[idx];
      keys.forEach((k, i) => {
        k.classList.toggle('active', i === idx);
        k.setAttribute('aria-selected', i === idx ? 'true' : 'false');
      });
      if (badgeEl) badgeEl.textContent = `${item.nm.toFixed(1)} nm`;
      if (energyEl) energyEl.textContent = item.energy;
      if (transEl) transEl.textContent = item.trans;
      if (titleEl) titleEl.textContent = item.title;
      if (copyEl) copyEl.textContent = item.copy;
      document.documentElement.style.setProperty('--active-accent', item.color);

      electronJump = 1;
      photons.push({ t: 0, color: item.color, nm: item.nm });
      if (playSound) audio.chime(item.freq, 0.55, 0.13);
    }

    keys.forEach((btn) => {
      const idx = Number(btn.dataset.index);
      btn.addEventListener('click', () => selectLine(idx, true));
      btn.addEventListener('mouseenter', () => {
        if (window.innerWidth > 760) selectLine(idx, false);
      });
    });

    let W = 0, H = 0;
    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      W = rect.width;
      H = rect.height;
      canvas.width = Math.floor(W * DPR);
      canvas.height = Math.floor(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    let t = 0;
    function render() {
      requestAnimationFrame(render);
      if (!STATE.visible.spectrum) return;

      t += prefersReducedMotion ? 0.004 : 0.024;
      electronJump *= 0.94;
      if (Math.random() < 0.018) {
        electronJump = 1;
        photons.push({ t: 0, color: lines[activeIdx].color, nm: lines[activeIdx].nm });
      }

      ctx.clearRect(0, 0, W, H);
      const active = lines[activeIdx];
      const [r, g, b] = active.rgb;

      // Ambient darkroom glow
      const bg = ctx.createRadialGradient(W * 0.45, H * 0.48, 20, W * 0.45, H * 0.48, W * 0.62);
      bg.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.22)`);
      bg.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.05)`);
      bg.addColorStop(1, 'rgba(3, 3, 8, 0)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle optical scale ruler grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      for (let x = 40; x < W; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }

      // Draw all 8 emission vertical spectral lines
      const specLeft = W * 0.06;
      const specRight = W * 0.68;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      lines.forEach((ln, i) => {
        const frac = (ln.nm - 400) / 330;
        const x = specLeft + frac * (specRight - specLeft);
        const isAct = i === activeIdx;
        const glowW = isAct ? 46 : 12;

        const lg = ctx.createLinearGradient(x - glowW, 0, x + glowW, 0);
        lg.addColorStop(0, 'rgba(0,0,0,0)');
        lg.addColorStop(0.5, isAct ? `rgba(${ln.rgb[0]},${ln.rgb[1]},${ln.rgb[2]},0.65)` : `rgba(${ln.rgb[0]},${ln.rgb[1]},${ln.rgb[2]},0.22)`);
        lg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = lg;
        ctx.fillRect(x - glowW, 0, glowW * 2, H);

        // Razor laser core
        ctx.strokeStyle = isAct ? '#ffffff' : ln.color;
        ctx.globalAlpha = isAct ? 0.95 : 0.45;
        ctx.lineWidth = isAct ? 2.5 : 1.1;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      });

      // Live Electromagnetic Wave Oscilloscope proportional to wavelength
      const waveY = H * 0.46;
      const kFreq = 0.015 + (740 - active.nm) * 0.00014;
      const amp = 26 + electronJump * 18 + (STATE.overdrive ? 12 : 0);

      for (let pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass === 0 ? active.color : '#ffffff';
        ctx.globalAlpha = pass === 0 ? 0.72 : 0.9;
        ctx.lineWidth = pass === 0 ? 7 : 1.8;
        ctx.beginPath();
        for (let x = 0; x <= W * 0.72; x += 4) {
          const env = Math.sin((x / (W * 0.72)) * Math.PI);
          const y = waveY + Math.sin(x * kFreq - t * 3.8) * amp * env;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Right Side: Quantum Bohr Orbital Transition Diagram
      const atomX = W * 0.83;
      const atomY = H * 0.47;
      const maxR = Math.min(W * 0.14, H * 0.34);

      if (W > 520) {
        // Shells n=1..4
        for (let s = 1; s <= 4; s++) {
          const sr = maxR * (s / 4);
          ctx.strokeStyle = s === 3 ? active.color : 'rgba(255,255,255,0.16)';
          ctx.globalAlpha = s === 3 ? 0.65 : 0.45;
          ctx.lineWidth = s === 3 ? 1.6 : 1;
          ctx.setLineDash(s === 4 ? [4, 5] : []);
          ctx.beginPath();
          ctx.arc(atomX, atomY, sr, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.setLineDash([]);

        // Nucleus
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#fff';
        ctx.shadowColor = active.color;
        ctx.shadowBlur = 22;
        ctx.beginPath();
        ctx.arc(atomX, atomY, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Excited electron dropping from n=4 to n=3
        const eRadius = maxR * (0.75 + electronJump * 0.25);
        const eAng = t * 1.9;
        const ex = atomX + Math.cos(eAng) * eRadius;
        const ey = atomY + Math.sin(eAng) * eRadius;
        ctx.fillStyle = '#fff';
        ctx.shadowColor = active.color;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Emitted photon wave-packets flying from atom to spectrometer
        for (let i = photons.length - 1; i >= 0; i--) {
          const ph = photons[i];
          ph.t += 0.022;
          if (ph.t > 1) {
            photons.splice(i, 1);
            continue;
          }
          const px = atomX - ph.t * (W * 0.36);
          const py = atomY + Math.sin(ph.t * 26) * 10 * (1 - ph.t);
          ctx.strokeStyle = ph.color;
          ctx.globalAlpha = Math.sin(ph.t * Math.PI);
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          for (let j = 0; j < 24; j++) {
            const sx = px + j * 2.2;
            const sy = py + Math.sin(j * 0.9 - t * 10) * 6 * Math.sin((j / 24) * Math.PI);
            if (j === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    requestAnimationFrame(render);
  }

  /* ========================================================================
     5. ACT III — PLASMA GLASSWORKS (Interactive Neon Tube Sculptor Studio)
     ======================================================================== */
  function initGlassworksStage() {
    const canvas = document.getElementById('glassworks-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const GAS_MAP = {
      vermilion: { hex: '#FF2A14', rgb: [255, 42, 20], core: '#FFF3EE' },
      cyan:      { hex: '#00F0FF', rgb: [0, 240, 255], core: '#EEFFFF' },
      magenta:   { hex: '#FF1E8E', rgb: [255, 30, 142], core: '#FFF0F8' },
      gold:      { hex: '#FFC400', rgb: [255, 196, 0], core: '#FFFBEB' },
      violet:    { hex: '#9B4DFF', rgb: [155, 77, 255], core: '#F5EEFF' },
      emerald:   { hex: '#1DFF9B', rgb: [29, 255, 155], core: '#EEFFF7' },
      prism:     { hex: '#FF2A14', rgb: [255, 120, 220], core: '#FFFFFF', prism: true }
    };

    let activeGas = 'vermilion';
    let voltage = 1.05;
    let symmetry = false;
    let flicker = true;
    let tubes = []; // Each tube: { points: [{x,y}], gas, reveal: 0..1, flickerSeed }
    let drawingTube = null;
    let mirrorTube = null;

    let W = 0, H = 0;
    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      W = rect.width;
      H = rect.height;
      canvas.width = Math.floor(W * DPR);
      canvas.height = Math.floor(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    resize();
    window.addEventListener('resize', () => {
      const oldW = W || 1, oldH = H || 1;
      resize();
      // Scale existing tubes smoothly on resize
      tubes.forEach(tb => {
        tb.points.forEach(p => {
          p.x = (p.x / oldW) * W;
          p.y = (p.y / oldH) * H;
        });
      });
    }, { passive: true });

    const tubeCountEl = document.getElementById('tube-count');
    function updateCount() {
      if (tubeCountEl) tubeCountEl.textContent = String(tubes.length);
    }

    // Masterpiece Preset Generators (Normalized coordinates -> Canvas space)
    function loadPreset(name) {
      tubes = [];
      const cx = W * 0.5;
      const cy = H * 0.5;
      const sc = Math.min(W * 0.72, H * 0.66);

      const addNormTube = (pts, gas, delayOffset = 0) => {
        tubes.push({
          points: pts.map(([nx, ny]) => ({ x: cx + nx * sc, y: cy + ny * sc })),
          gas,
          reveal: -delayOffset,
          flickerSeed: Math.random() * 100
        });
      };

      if (name === 'neon') {
        // Hand-bent sculptural "NEON" lettering + glowing underline arc
        // N
        addNormTube([[-0.46, 0.2], [-0.46, -0.2], [-0.27, 0.2], [-0.27, -0.2]], 'vermilion', 0);
        // E
        addNormTube([[-0.03, -0.2], [-0.18, -0.2], [-0.18, 0.0], [-0.06, 0.0]], 'vermilion', 0.2);
        addNormTube([[-0.18, 0.0], [-0.18, 0.2], [-0.03, 0.2]], 'magenta', 0.35);
        // O (smooth loop)
        const oPts = [];
        for (let i = 0; i <= 26; i++) {
          const a = (i / 26) * Math.PI * 2;
          oPts.push([0.13 + Math.cos(a) * 0.10, Math.sin(a) * 0.20]);
        }
        addNormTube(oPts, 'cyan', 0.5);
        // N
        addNormTube([[0.29, 0.2], [0.29, -0.2], [0.47, 0.2], [0.47, -0.2]], 'vermilion', 0.75);
        // Sweeping underline plasma tube
        const wavePts = [];
        for (let i = 0; i <= 28; i++) {
          const t = i / 28;
          wavePts.push([-0.50 + t * 1.0, 0.34 + Math.sin(t * Math.PI * 2) * 0.035]);
        }
        addNormTube(wavePts, 'prism', 0.95);
      } else if (name === 'atom') {
        // 3 intersecting tilted neon orbitals + central core ring
        const gases = ['vermilion', 'cyan', 'magenta'];
        for (let k = 0; k < 3; k++) {
          const rot = (k * Math.PI) / 3;
          const pts = [];
          for (let i = 0; i <= 38; i++) {
            const a = (i / 38) * Math.PI * 2;
            const ex = Math.cos(a) * 0.44;
            const ey = Math.sin(a) * 0.18;
            pts.push([ex * Math.cos(rot) - ey * Math.sin(rot), ex * Math.sin(rot) + ey * Math.cos(rot)]);
          }
          addNormTube(pts, gases[k], k * 0.28);
        }
        const core = [];
        for (let i = 0; i <= 20; i++) {
          const a = (i / 20) * Math.PI * 2;
          core.push([Math.cos(a) * 0.06, Math.sin(a) * 0.06]);
        }
        addNormTube(core, 'gold', 0.85);
      } else if (name === 'butterfly') {
        // Symmetrical Morpho Neon Butterfly
        const rightWing = [];
        const leftWing = [];
        for (let i = 0; i <= 64; i++) {
          const t = (i / 64) * Math.PI;
          const r = Math.exp(Math.cos(t)) - 2 * Math.cos(4 * t) - Math.pow(Math.sin(t / 12), 5);
          const x = Math.sin(t) * r * 0.13;
          const y = -Math.cos(t) * r * 0.13;
          rightWing.push([x, y]);
          leftWing.push([-x, y]);
        }
        addNormTube(rightWing, 'cyan', 0);
        addNormTube(leftWing, 'magenta', 0.12);
        addNormTube([[0, -0.22], [0, 0.24]], 'gold', 0.45);
        addNormTube([[0, -0.22], [0.09, -0.36]], 'vermilion', 0.6);
        addNormTube([[0, -0.22], [-0.09, -0.36]], 'vermilion', 0.6);
      } else if (name === 'spiral') {
        // Twin logarithmic plasma galaxy
        const arm1 = [], arm2 = [];
        for (let i = 0; i <= 65; i++) {
          const t = i / 65;
          const a = t * Math.PI * 4.4;
          const rad = 0.03 + t * 0.43;
          arm1.push([Math.cos(a) * rad, Math.sin(a) * rad]);
          arm2.push([Math.cos(a + Math.PI) * rad, Math.sin(a + Math.PI) * rad]);
        }
        addNormTube(arm1, 'prism', 0);
        addNormTube(arm2, 'cyan', 0.2);
      }

      updateCount();
      audio.chime(587.33, 0.5, 0.1);
    }

    // Load default sculptural NEON preset
    loadPreset('neon');

    // UI Controls wiring
    const swatches = document.querySelectorAll('#gas-swatches .gas-swatch');
    swatches.forEach(btn => {
      btn.addEventListener('click', () => {
        activeGas = btn.dataset.gas;
        swatches.forEach(s => s.classList.toggle('active', s === btn));
        audio.chime(660, 0.25, 0.07);
      });
    });

    const presetBtns = document.querySelectorAll('.preset-btns .studio-chip');
    presetBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        presetBtns.forEach(b => b.classList.toggle('active', b === btn));
        loadPreset(btn.dataset.preset);
      });
    });

    const voltSlider = document.getElementById('studio-voltage');
    const voltVal = document.getElementById('studio-voltage-val');
    if (voltSlider) {
      voltSlider.addEventListener('input', () => {
        voltage = Number(voltSlider.value) / 100;
        if (voltVal) voltVal.textContent = `${voltSlider.value}%`;
      });
    }

    const symBtn = document.getElementById('btn-symmetry');
    if (symBtn) {
      symBtn.addEventListener('click', () => {
        symmetry = !symmetry;
        symBtn.classList.toggle('active', symmetry);
        symBtn.setAttribute('aria-pressed', String(symmetry));
      });
    }

    const flickBtn = document.getElementById('btn-flicker');
    if (flickBtn) {
      flickBtn.addEventListener('click', () => {
        flicker = !flicker;
        flickBtn.classList.toggle('active', flicker);
        flickBtn.setAttribute('aria-pressed', String(flicker));
      });
    }

    const undoBtn = document.getElementById('btn-undo');
    if (undoBtn) {
      undoBtn.addEventListener('click', () => {
        tubes.pop();
        updateCount();
      });
    }

    const clearBtn = document.getElementById('btn-clear');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        tubes = [];
        presetBtns.forEach(b => b.classList.remove('active'));
        updateCount();
        audio.spark(0.4);
      });
    }

    const saveBtn = document.getElementById('btn-save-png');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        // Render one clean export frame with watermark
        drawStudio(performance.now() * 0.001, true);
        const url = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = url;
        a.download = 'gemini-4-neon-glassworks.png';
        a.click();
      });
    }

    // Pointer Drawing
    function getPos(e) {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      const pos = getPos(e);
      drawingTube = { points: [pos], gas: activeGas, reveal: 1, flickerSeed: Math.random() * 100 };
      tubes.push(drawingTube);
      if (symmetry) {
        mirrorTube = { points: [{ x: W - pos.x, y: pos.y }], gas: activeGas, reveal: 1, flickerSeed: Math.random() * 100 };
        tubes.push(mirrorTube);
      }
      updateCount();
      audio.spark(0.35);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!drawingTube) return;
      const pos = getPos(e);
      const last = drawingTube.points[drawingTube.points.length - 1];
      if (Math.hypot(pos.x - last.x, pos.y - last.y) > 5) {
        drawingTube.points.push(pos);
        if (mirrorTube) {
          mirrorTube.points.push({ x: W - pos.x, y: pos.y });
        }
      }
    });

    function endDraw() {
      drawingTube = null;
      mirrorTube = null;
    }
    canvas.addEventListener('pointerup', endDraw);
    canvas.addEventListener('pointercancel', endDraw);

    // Draw smooth quadratic path helper
    function traceSmoothPath(pts, maxCount) {
      const n = Math.min(pts.length, maxCount);
      if (n < 2) return false;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < n - 1; i++) {
        const xc = (pts[i].x + pts[i + 1].x) * 0.5;
        const yc = (pts[i].y + pts[i + 1].y) * 0.5;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
      }
      ctx.lineTo(pts[n - 1].x, pts[n - 1].y);
      return true;
    }

    function drawElectrodeCap(pt) {
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#0c0d16';
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    function drawStudio(sec, forExport = false) {
      // Architectural dark studio wall backdrop
      ctx.globalCompositeOperation = 'source-over';
      const wall = ctx.createRadialGradient(W * 0.5, H * 0.5, 40, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
      wall.addColorStop(0, '#101220');
      wall.addColorStop(1, '#04050b');
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, W, H);

      // Subtle architectural grid & center symmetry axis
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.032)';
      ctx.lineWidth = 1;
      const step = 36;
      ctx.beginPath();
      for (let x = step; x < W; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
      }
      for (let y = step; y < H; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
      }
      ctx.stroke();

      if (symmetry && !forExport) {
        ctx.save();
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.22)';
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(W * 0.5, 0);
        ctx.lineTo(W * 0.5, H);
        ctx.stroke();
        ctx.restore();
      }

      const odBoost = STATE.overdrive ? 1.28 : 1.0;

      // Render each glass neon tube with 5-pass optical physics
      for (let i = 0; i < tubes.length; i++) {
        const tb = tubes[i];
        if (tb.reveal < 1) {
          tb.reveal = Math.min(1, tb.reveal + (prefersReducedMotion ? 0.2 : 0.035));
        }
        if (tb.reveal <= 0 || tb.points.length < 2) continue;

        const maxPts = Math.max(2, Math.floor(tb.points.length * tb.reveal));
        const spec = GAS_MAP[tb.gas] || GAS_MAP.vermilion;

        // Micro-ballast current flicker
        let power = voltage * odBoost;
        if (flicker && !forExport) {
          const wave = Math.sin(sec * 38 + tb.flickerSeed) * Math.sin(sec * 13 + tb.flickerSeed * 2);
          if (wave > 0.94) power *= 0.62;
          else power *= 0.96 + 0.05 * Math.sin(sec * 11 + tb.flickerSeed);
        }

        let strokeCol = spec.hex;
        let rgb = spec.rgb;
        if (spec.prism) {
          const hue = (sec * 65 + i * 48) % 360;
          strokeCol = `hsl(${hue}, 100%, 56%)`;
          // Approximate RGB for wall spill
          const grad = ctx.createLinearGradient(0, 0, W, H);
          grad.addColorStop(0, `hsl(${(hue) % 360}, 100%, 55%)`);
          grad.addColorStop(0.5, `hsl(${(hue + 110) % 360}, 100%, 56%)`);
          grad.addColorStop(1, `hsl(${(hue + 220) % 360}, 100%, 58%)`);
          strokeCol = grad;
        }

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalCompositeOperation = 'lighter';

        // Pass 1: Dynamic wall light bounce spill
        const midPt = tb.points[Math.floor(maxPts * 0.5)];
        if (midPt) {
          const spill = ctx.createRadialGradient(midPt.x, midPt.y, 10, midPt.x, midPt.y, 210 * power);
          spill.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${Math.min(0.28, 0.16 * power)})`);
          spill.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = spill;
          ctx.fillRect(0, 0, W, H);
        }

        // Pass 2: Wide atmospheric plasma bloom
        if (traceSmoothPath(tb.points, maxPts)) {
          ctx.strokeStyle = strokeCol;
          ctx.globalAlpha = Math.min(0.45, 0.24 * power);
          ctx.lineWidth = 28 * Math.min(1.3, power);
          ctx.stroke();

          // Pass 3: Saturated glass tube glow
          ctx.globalAlpha = Math.min(0.85, 0.55 * power);
          ctx.lineWidth = 12;
          ctx.stroke();

          // Pass 4: Borosilicate outer rim + vivid gas body
          ctx.globalAlpha = Math.min(1, 0.92 * power);
          ctx.lineWidth = 6.2;
          ctx.stroke();

          // Pass 5: White-hot inner plasma filament core
          ctx.strokeStyle = spec.core;
          ctx.globalAlpha = Math.min(1, 0.96 * power);
          ctx.lineWidth = 2.4;
          ctx.stroke();
        }
        ctx.restore();

        // Electrode boot caps at tube endpoints
        drawElectrodeCap(tb.points[0]);
        drawElectrodeCap(tb.points[maxPts - 1]);
      }

      if (forExport) {
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.font = '600 12px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(255,255,255,0.48)';
        ctx.fillText('GEMINI 4 NEON · PLASMA GLASSWORKS', 24, H - 22);
        ctx.restore();
      }
    }

    function loop(now) {
      requestAnimationFrame(loop);
      if (!STATE.visible.glassworks) return;
      drawStudio(now * 0.001, false);
    }
    requestAnimationFrame(loop);
  }

  /* ========================================================================
     6. ACT IV — 3D FORCE-DIRECTED SYNAPTIC NEURAL PRISM
     ======================================================================== */
  function initSynapseStage() {
    const canvas = document.getElementById('synapse-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const resEl = document.getElementById('syn-resonance');
    const arcsEl = document.getElementById('syn-arcs');
    const cohEl = document.getElementById('syn-coherence');

    const MODES = {
      shader:       { color: '#FF2A14', alt: '#FFD026', res: '99.4%', coh: '0.98 λ', freq: 523.25 },
      architecture: { color: '#00F0FF', alt: '#8C3BFF', res: '99.8%', coh: '0.99 λ', freq: 440.00 },
      poetry:       { color: '#FF1E8E', alt: '#00F0FF', res: '98.9%', coh: '0.96 λ', freq: 587.33 },
      synthesis:    { color: '#1DFF9B', alt: '#FFD026', res: '99.7%', coh: '1.00 λ', freq: 659.25 }
    };

    let mode = MODES.shader;
    let W = 0, H = 0;
    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      W = rect.width;
      H = rect.height;
      canvas.width = Math.floor(W * DPR);
      canvas.height = Math.floor(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    // Generate 68 Fibonacci-sphere 3D neural nodes
    const N = 68;
    const nodes = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const radius = Math.sqrt(1 - y * y);
      const theta = golden * i;
      const layer = 0.72 + (i % 3) * 0.17;
      nodes.push({
        x: Math.cos(theta) * radius * layer,
        y: y * layer,
        z: Math.sin(theta) * radius * layer,
        energy: 0.15,
        neighbors: [],
        sx: 0, sy: 0, scale: 1
      });
    }

    // Connect nearest neighbors
    const edges = [];
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y, nodes[i].z - nodes[j].z);
        if (d < 0.62) {
          edges.push([i, j]);
          nodes[i].neighbors.push(j);
          nodes[j].neighbors.push(i);
        }
      }
    }

    const pulses = [];
    function triggerCascade(startIdx) {
      const root = startIdx != null ? startIdx : Math.floor(Math.random() * N);
      nodes[root].energy = 1.4;
      const visited = new Set([root]);
      let frontier = [root];

      for (let hop = 0; hop < 3; hop++) {
        const next = [];
        frontier.forEach(u => {
          nodes[u].neighbors.forEach(v => {
            if (!visited.has(v) && Math.random() < 0.72) {
              visited.add(v);
              next.push(v);
              pulses.push({
                from: u,
                to: v,
                t: -hop * 0.35,
                speed: 0.032 + Math.random() * 0.02,
                color: hop % 2 === 0 ? mode.color : mode.alt
              });
            }
          });
        });
        frontier = next;
      }
      if (arcsEl) arcsEl.textContent = String(edges.length + pulses.length);
    }

    // Wire prompt buttons
    const chips = document.querySelectorAll('.synapse-prompt-bar .syn-chip');
    chips.forEach(btn => {
      btn.addEventListener('click', () => {
        chips.forEach(b => b.classList.toggle('active', b === btn));
        mode = MODES[btn.dataset.mode] || MODES.shader;
        if (resEl) resEl.textContent = mode.res;
        if (cohEl) cohEl.textContent = mode.coh;
        triggerCascade();
        triggerCascade();
        audio.chime(mode.freq, 0.5, 0.11);
      });
    });

    canvas.addEventListener('pointerdown', (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      let best = 0, bestD = Infinity;
      for (let i = 0; i < N; i++) {
        const d = Math.hypot(nodes[i].sx - mx, nodes[i].sy - my);
        if (d < bestD) { bestD = d; best = i; }
      }
      triggerCascade(best);
      audio.chime(mode.freq * 1.25, 0.35, 0.08);
    });

    let angle = 0;
    let frame = 0;
    function render() {
      requestAnimationFrame(render);
      if (!STATE.visible.synapse) return;

      frame++;
      angle += (prefersReducedMotion ? 0.001 : 0.0055) * (STATE.overdrive ? 1.9 : 1);
      if (frame % 75 === 0) triggerCascade();

      ctx.clearRect(0, 0, W, H);
      const cx = W * 0.5;
      const cy = H * 0.43;
      const rad = Math.min(W, H) * 0.36;

      const cosY = Math.cos(angle), sinY = Math.sin(angle);
      const tilt = 0.35 + (STATE.normY - 0.5) * 0.4;
      const cosX = Math.cos(tilt), sinX = Math.sin(tilt);

      // Project nodes
      for (let i = 0; i < N; i++) {
        const n = nodes[i];
        n.energy = Math.max(0.14, n.energy * 0.96);
        const x1 = n.x * cosY - n.z * sinY;
        const z1 = n.x * sinY + n.z * cosY;
        const y2 = n.y * cosX - z1 * sinX;
        const z2 = n.y * sinX + z1 * cosX;
        const scale = 3.2 / (3.2 + z2 + 1.1);
        n.sx = cx + x1 * rad * scale;
        n.sy = cy + y2 * rad * scale;
        n.scale = scale;
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Draw geodesic edges
      ctx.lineWidth = 1;
      for (let i = 0; i < edges.length; i++) {
        const a = nodes[edges[i][0]];
        const b = nodes[edges[i][1]];
        const glow = Math.max(a.energy, b.energy);
        ctx.strokeStyle = glow > 0.45 ? mode.color : 'rgba(200, 215, 255, 0.25)';
        ctx.globalAlpha = Math.min(0.7, 0.1 + glow * 0.32);
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      }

      // Draw firing synaptic pulses
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        p.t += p.speed * (STATE.overdrive ? 1.5 : 1);
        if (p.t < 0) continue;
        if (p.t >= 1) {
          nodes[p.to].energy = 1.25;
          pulses.splice(i, 1);
          continue;
        }
        const a = nodes[p.from];
        const b = nodes[p.to];
        const px = a.sx + (b.sx - a.sx) * p.t;
        const py = a.sy + (b.sy - a.sy) * p.t;

        ctx.strokeStyle = p.color;
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(a.sx + (b.sx - a.sx) * Math.max(0, p.t - 0.25), a.sy + (b.sy - a.sy) * Math.max(0, p.t - 0.25));
        ctx.lineTo(px, py);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw nodes
      for (let i = 0; i < N; i++) {
        const n = nodes[i];
        const r = (2.2 + n.energy * 3.6) * n.scale;
        ctx.globalAlpha = Math.min(1, 0.35 + n.energy * 0.65);
        ctx.fillStyle = n.energy > 0.5 ? '#ffffff' : mode.color;
        ctx.shadowColor = mode.color;
        ctx.shadowBlur = n.energy > 0.4 ? 18 : 6;
        ctx.beginPath();
        ctx.arc(n.sx, n.sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      ctx.restore();
    }
    requestAnimationFrame(render);
  }

  /* ========================================================================
     7. ACT V — CHROMATIC DISPERSION OPTICAL PRISM LENS
     ======================================================================== */
  function initPrismLens() {
    const wrap = document.getElementById('prism-text-wrap');
    const lens = document.getElementById('optical-lens');
    if (!wrap || !lens) return;

    let hovering = false;
    let lx = 0, ly = 0, tx = 0, ty = 0;

    function updateRectDefaults() {
      const r = wrap.getBoundingClientRect();
      tx = r.width * 0.5;
      ty = r.height * 0.5;
      lx = tx;
      ly = ty;
    }
    updateRectDefaults();
    window.addEventListener('resize', updateRectDefaults, { passive: true });

    wrap.addEventListener('pointerenter', () => {
      hovering = true;
      wrap.classList.add('lens-on');
      wrap.style.setProperty('--lr', '104px');
    });

    wrap.addEventListener('pointermove', (e) => {
      const r = wrap.getBoundingClientRect();
      tx = e.clientX - r.left;
      ty = e.clientY - r.top;
    });

    wrap.addEventListener('pointerleave', () => {
      hovering = false;
    });

    // Autonomous smooth sweep when not hovered so the prism always shines
    let phase = 0;
    function tick() {
      requestAnimationFrame(tick);
      const r = wrap.getBoundingClientRect();
      if (r.width === 0) return;

      if (!hovering) {
        phase += prefersReducedMotion ? 0 : 0.014;
        tx = r.width * (0.5 + Math.cos(phase) * 0.36);
        ty = r.height * (0.5 + Math.sin(phase * 1.4) * 0.24);
        wrap.classList.add('lens-on');
        wrap.style.setProperty('--lr', '96px');
      }

      lx += (tx - lx) * 0.14;
      ly += (ty - ly) * 0.14;
      wrap.style.setProperty('--lx', `${lx}px`);
      wrap.style.setProperty('--ly', `${ly}px`);
      lens.style.transform = `translate3d(${lx}px, ${ly}px, 0) scale(${hovering ? 1.04 : 0.92})`;
    }
    requestAnimationFrame(tick);
  }

  /* ========================================================================
     8. ACT VI — GRAND FINALE: HARMONIC PLASMA SYMPHONY CHAMBER
     ======================================================================== */
  function initFinaleStage() {
    const canvas = document.getElementById('finale-canvas');
    const sec = document.getElementById('act-finale');
    const btn = document.getElementById('btn-symphony');
    if (!canvas || !sec) return;
    const ctx = canvas.getContext('2d');

    let W = 0, H = 0;
    function resize() {
      const rect = sec.getBoundingClientRect();
      W = rect.width;
      H = rect.height;
      canvas.width = Math.floor(W * DPR);
      canvas.height = Math.floor(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const sparks = [];
    const rings = [];
    const colors = ['#FF2A14', '#00F0FF', '#FF1E8E', '#FFD026', '#9B4DFF', '#1DFF9B'];

    function launchBurst(x, y, idx = 0) {
      const col1 = colors[idx % colors.length];
      const col2 = colors[(idx + 2) % colors.length];
      rings.push({ x, y, r: 8, maxR: 180 + Math.random() * 140, color: col1, life: 1 });
      rings.push({ x, y, r: 4, maxR: 110 + Math.random() * 80, color: '#ffffff', life: 0.9 });

      const count = window.innerWidth < 680 ? 38 : 68;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.18;
        const sp = 2.2 + Math.random() * 6.8;
        sparks.push({
          x, y,
          px: x, py: y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 0.8,
          color: i % 3 === 0 ? col2 : col1,
          life: 1,
          decay: 0.013 + Math.random() * 0.012,
          size: 1.5 + Math.random() * 2.2
        });
      }
      audio.symphonyBurst(idx);
    }

    sec.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, a')) return;
      const rect = sec.getBoundingClientRect();
      launchBurst(e.clientX - rect.left, e.clientY - rect.top, Math.floor(Math.random() * 8));
    });

    if (btn) {
      btn.addEventListener('click', () => {
        for (let i = 0; i < 10; i++) {
          setTimeout(() => {
            const x = W * (0.16 + Math.random() * 0.68);
            const y = H * (0.18 + Math.random() * 0.56);
            launchBurst(x, y, i);
          }, i * 165);
        }
      });
    }

    let tick = 0;
    function render() {
      requestAnimationFrame(render);
      if (!STATE.visible.finale) return;

      tick++;
      // Subtle auto-burst so the chamber breathes with light
      if (!prefersReducedMotion && tick % 110 === 0) {
        launchBurst(W * (0.2 + Math.random() * 0.6), H * (0.22 + Math.random() * 0.45), Math.floor(tick / 110));
      }

      // Soft dark trail fade
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(3, 3, 9, 0.22)';
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = rings.length - 1; i >= 0; i--) {
        const rg = rings[i];
        rg.r += (rg.maxR - rg.r) * 0.09;
        rg.life -= 0.025;
        if (rg.life <= 0) { rings.splice(i, 1); continue; }
        ctx.strokeStyle = rg.color;
        ctx.globalAlpha = rg.life * 0.65;
        ctx.lineWidth = 2.4 * rg.life;
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.px = s.x;
        s.py = s.y;
        s.vx *= 0.972;
        s.vy = s.vy * 0.972 + 0.055;
        s.x += s.vx;
        s.y += s.vy;
        s.life -= s.decay;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }

        ctx.strokeStyle = s.color;
        ctx.globalAlpha = s.life;
        ctx.lineWidth = s.size * s.life;
        ctx.beginPath();
        ctx.moveTo(s.px, s.py);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
      }
      ctx.restore();
    }
    requestAnimationFrame(render);
  }

  /* ========================================================================
     9. GLOBAL UI INTERACTIONS (Cursor, Tilt, Magnetic, HUD, Telemetry, FPS)
     ======================================================================== */
  function initUI() {
    // Pointer tracking + Dual-layer Plasma Cursor
    const ring = document.getElementById('cursor-ring');
    const core = document.getElementById('cursor-core');
    let rx = STATE.mouseX, ry = STATE.mouseY;

    window.addEventListener('pointermove', (e) => {
      STATE.mouseX = e.clientX;
      STATE.mouseY = e.clientY;
      STATE.normX = e.clientX / Math.max(1, window.innerWidth);
      STATE.normY = e.clientY / Math.max(1, window.innerHeight);
      if (e.pointerType === 'mouse') {
        document.body.classList.add('cursor-visible');
      }
    }, { passive: true });

    window.addEventListener('pointerdown', () => document.body.classList.add('cursor-down'));
    window.addEventListener('pointerup', () => document.body.classList.remove('cursor-down'));

    document.querySelectorAll('a, button, input, .holo-card').forEach(el => {
      el.addEventListener('mouseenter', () => document.body.classList.add('cursor-hover'));
      el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-hover'));
    });

    function animateCursor() {
      rx += (STATE.mouseX - rx) * 0.18;
      ry += (STATE.mouseY - ry) * 0.18;
      if (ring) ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      if (core) core.style.transform = `translate3d(${STATE.mouseX}px, ${STATE.mouseY}px, 0)`;
      requestAnimationFrame(animateCursor);
    }
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      requestAnimationFrame(animateCursor);
    }

    // Magnetic Pull on Hero & HUD Controls
    document.querySelectorAll('[data-magnetic]').forEach(el => {
      el.addEventListener('pointermove', (e) => {
        if (prefersReducedMotion) return;
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width * 0.5)) * 0.18;
        const dy = (e.clientY - (r.top + r.height * 0.5)) * 0.18;
        el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      });
      el.addEventListener('pointerleave', () => {
        el.style.transform = '';
      });
    });

    // Holographic 3D Tilt Cards
    document.querySelectorAll('[data-tilt]').forEach(card => {
      card.addEventListener('pointermove', (e) => {
        if (prefersReducedMotion) return;
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        const rotY = (px - 0.5) * 14;
        const rotX = (0.5 - py) * 14;
        card.style.transform = `perspective(900px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateZ(6px)`;
        card.style.setProperty('--mx', `${px * 100}%`);
        card.style.setProperty('--my', `${py * 100}%`);
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });

    // Overdrive Toggle
    const odBtn = document.getElementById('btn-overdrive');
    if (odBtn) {
      odBtn.addEventListener('click', () => {
        STATE.overdrive = !STATE.overdrive;
        document.body.classList.toggle('overdrive-active', STATE.overdrive);
        odBtn.setAttribute('aria-pressed', String(STATE.overdrive));
        audio.setOverdrive(STATE.overdrive);
      });
    }

    // Audio Synthesizer Toggle
    const audioBtn = document.getElementById('btn-audio');
    const audioLabel = document.getElementById('audio-label');
    if (audioBtn) {
      audioBtn.addEventListener('click', () => {
        const on = audio.toggle();
        STATE.audioOn = on;
        audioBtn.setAttribute('aria-pressed', String(on));
        if (audioLabel) audioLabel.textContent = on ? 'SOUND ON' : 'SOUND OFF';
      });
    }

    // Scroll Progress & Section Visibility / Telemetry
    const readout = document.getElementById('telemetry-readout');
    const navDots = Array.from(document.querySelectorAll('.hud-telemetry .nav-dot'));
    const sections = Array.from(document.querySelectorAll('section.act'));

    function onScroll() {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      STATE.scrollProgress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Pause offscreen heavy canvases & update active HUD act
    const actKeyMap = {
      'act-ignition': 'hero',
      'act-spectrum': 'spectrum',
      'act-glassworks': 'glassworks',
      'act-synapse': 'synapse',
      'act-finale': 'finale'
    };

    const visObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        const key = actKeyMap[entry.target.id];
        if (key) STATE.visible[key] = entry.isIntersecting;
      });
    }, { rootMargin: '140px 0px' });

    sections.forEach(sec => visObserver.observe(sec));

    const activeObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const idx = Number(entry.target.dataset.theme || 0);
        STATE.activeAct = idx;
        navDots.forEach((d, i) => d.classList.toggle('active', i === idx));
        if (readout && entry.target.dataset.wavelength) {
          readout.textContent = entry.target.dataset.wavelength;
        }
      });
    }, { threshold: 0.42 });
    sections.forEach(sec => activeObserver.observe(sec));

    // Scroll Reveal Observer
    const revealObs = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          revealObs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14 });
    document.querySelectorAll('.reveal').forEach(el => revealObs.observe(el));

    // Live FPS & Active Photon Counter in Footer
    const fpsEl = document.getElementById('fps-readout');
    const photonEl = document.getElementById('photon-count');
    let frames = 0, lastFpsTime = performance.now();
    function trackFps(now) {
      frames++;
      if (now - lastFpsTime >= 600) {
        const fps = Math.round((frames * 1000) / (now - lastFpsTime));
        if (fpsEl) fpsEl.textContent = String(Math.min(120, fps));
        if (photonEl) photonEl.textContent = (STATE.photons + Math.floor(Math.random() * 18)).toLocaleString();
        frames = 0;
        lastFpsTime = now;
      }
      requestAnimationFrame(trackFps);
    }
    requestAnimationFrame(trackFps);
  }

  /* ========================================================================
     BOOT ALL ENGINES
     ======================================================================== */
  window.addEventListener('DOMContentLoaded', () => {
    initUI();
    initBgShader();
    initHeroStage();
    initSpectrumStage();
    initGlassworksStage();
    initSynapseStage();
    initPrismLens();
    initFinaleStage();
  });
})();
