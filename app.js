(() => {
  'use strict';

  const canvas = document.getElementById('skyCanvas');
  const ctx = canvas.getContext('2d');

  const onboardBanner = document.getElementById('onboardBanner');
  const introHud = document.getElementById('introHud');
  const introEyebrow = document.getElementById('introEyebrow');
  const introPrompt = document.getElementById('introPrompt');
  const autoTraceBtn = document.getElementById('autoTraceBtn');
  const revealHud = document.getElementById('revealHud');
  const sandboxHint = document.getElementById('sandboxHint');
  const metaCode = document.getElementById('metaCode');
  const soundToggle = document.getElementById('soundToggle');
  const saveCardBtn = document.getElementById('saveCardBtn');
  const shareBtn = document.getElementById('shareBtn');
  const replayBtn = document.getElementById('replayBtn');
  const toastEl = document.getElementById('toast');
  const glyphPips = Array.from(document.querySelectorAll('.glyph-pip'));

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // =========================================================================
  // 1. DEFINICIÓN ASTRONÓMICA DE LOS 4 GLIFOS: 2 · 0 · 2 · 7
  // =========================================================================
  const GLYPH_BLUEPRINTS = [
    {
      label: '2',
      code: 'α-II',
      closeLoop: false,
      points: [
        [0.14, 0.22, 1.05],
        [0.52, 0.04, 1.2],
        [0.88, 0.25, 1.1],
        [0.52, 0.57, 1.0],
        [0.10, 0.96, 1.15],
        [0.92, 0.96, 1.1],
      ],
    },
    {
      label: '0',
      code: 'β-O',
      closeLoop: true,
      points: [
        [0.50, 0.04, 1.22],
        [0.88, 0.28, 1.05],
        [0.88, 0.72, 1.05],
        [0.50, 0.96, 1.18],
        [0.12, 0.72, 1.02],
        [0.12, 0.28, 1.08],
      ],
    },
    {
      label: '2',
      code: 'γ-II',
      closeLoop: false,
      points: [
        [0.13, 0.23, 1.08],
        [0.53, 0.04, 1.18],
        [0.88, 0.26, 1.06],
        [0.50, 0.56, 1.02],
        [0.10, 0.96, 1.16],
        [0.92, 0.96, 1.12],
      ],
    },
    {
      label: '7',
      code: 'δ-VII',
      closeLoop: false,
      points: [
        [0.12, 0.06, 1.1],
        [0.90, 0.06, 1.25],
        [0.57, 0.50, 1.06],
        [0.29, 0.96, 1.32],
      ],
    },
  ];

  // Construimos pasos ordenados de conexión para cada glifo
  // Cada glifo tiene star[0] encendida como ancla inicial, y pasos de conexión:
  // para un glifo abierto: (0->1), (1->2), ..., (n-2 -> n-1)
  // para un glifo cerrado ('0'): además cierra (n-1 -> 0)
  const GLYPH_STEPS = GLYPH_BLUEPRINTS.map((g) => {
    const steps = [];
    for (let i = 0; i < g.points.length - 1; i++) {
      steps.push({ from: i, to: i + 1 });
    }
    if (g.closeLoop) {
      steps.push({ from: g.points.length - 1, to: 0 });
    }
    return steps;
  });

  const TOTAL_CONNECTIONS = GLYPH_STEPS.reduce((acc, s) => acc + s.length, 0);

  // =========================================================================
  // 2. MÚSICA NAVIDEÑA (PIANO SUAVE + CELESTA CON REVERB DE SALA) Y ARMONÍA
  // =========================================================================
  class ChristmasAudio {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.reverbNode = null;
      this.enabled = true;
      this.songRunning = false;
      this.schedulerTimer = null;
      this.eventIndex = 0;
      this.nextNoteTime = 0;

      // Frecuencias afinadas en Sol Mayor (cálido, nada estridente)
      const F = {
        E2: 82.41, F2s: 92.50, G2: 98.00, A2: 110.00, B2: 123.47,
        C3: 130.81, D3: 146.83, E3: 164.81, F3s: 185.00, G3: 196.00, A3: 220.00, B3: 246.94,
        C4: 261.63, C4s: 277.18, D4: 293.66, D4s: 311.13, E4: 329.63, F4s: 369.99, G4: 392.00, A4: 440.00, B4: 493.88,
        C5: 523.25, D5: 587.33, E5: 659.25, F5s: 739.99, G5: 783.99,
      };
      this.F = F;

      // Escala suave de arpa en Sol Mayor para armonizar con la canción al unir estrellas
      this.harpScale = [F.D4, F.E4, F.G4, F.A4, F.B4, F.D5, F.E5, F.G5];

      // Arreglo polifónico de "We Wish You a Merry Christmas (and a Happy New Year)" en 3/4
      // Cada evento: [duración_en_negras, nota_melodía (o null), acorde_acompañamiento]
      this.song = [
        // Compás anacrusa
        [1.0, F.D4, []],
        // Compás 1 (G): We wish you a Mer-ry
        [1.0, F.G4, [F.G2, F.D3, F.B3]],
        [0.5, F.G4, []],
        [0.5, F.A4, [F.D3, F.B3]],
        [0.5, F.G4, []],
        [0.5, F.F4s, [F.D3, F.B3]],
        // Compás 2 (C): Christ-mas, we
        [1.0, F.E4, [F.C3, F.G3, F.C4]],
        [1.0, F.E4, [F.G3, F.C4]],
        [1.0, F.E4, [F.G3, F.C4]],
        // Compás 3 (A7): wish you a Mer-ry
        [1.0, F.A4, [F.A2, F.E3, F.C4s]],
        [0.5, F.A4, []],
        [0.5, F.B4, [F.E3, F.C4s]],
        [0.5, F.A4, []],
        [0.5, F.G4, [F.E3, F.C4s]],
        // Compás 4 (D7): Christ-mas, we
        [1.0, F.F4s, [F.D3, F.A3, F.C4]],
        [1.0, F.D4, [F.A3, F.C4]],
        [1.0, F.D4, [F.A3, F.C4]],
        // Compás 5 (B7): wish you a Mer-ry
        [1.0, F.B4, [F.B2, F.F3s, F.D4s]],
        [0.5, F.B4, []],
        [0.5, F.C5, [F.F3s, F.D4s]],
        [0.5, F.B4, []],
        [0.5, F.A4, [F.F3s, F.D4s]],
        // Compás 6 (Em): Christ-mas and a
        [1.0, F.G4, [F.E2, F.B2, F.G3]],
        [1.0, F.E4, [F.B2, F.G3]],
        [0.5, F.D4, []],
        [0.5, F.D4, [F.B2, F.G3]],
        // Compás 7 (C - D7): Hap-py New
        [1.0, F.E4, [F.C3, F.G3, F.C4]],
        [1.0, F.A4, [F.A2, F.E3, F.C4]],
        [1.0, F.F4s, [F.D3, F.A3, F.C4]],
        // Compás 8 (G): Year! / Good
        [2.0, F.G4, [F.G2, F.D3, F.B3]],
        [1.0, F.D4, [F.D3, F.B3]],

        // Sección B: Good ti-dings we bring...
        // Compás 9 (G)
        [1.0, F.G4, [F.G2, F.D3, F.B3]],
        [1.0, F.G4, [F.D3, F.B3]],
        [1.0, F.G4, [F.D3, F.B3]],
        // Compás 10 (D)
        [2.0, F.F4s, [F.D3, F.A3, F.D4]],
        [1.0, F.F4s, [F.A3, F.D4]],
        // Compás 11 (Em)
        [1.0, F.G4, [F.E2, F.B2, F.G3]],
        [1.0, F.F4s, [F.B2, F.G3]],
        [1.0, F.E4, [F.B2, F.G3]],
        // Compás 12 (D)
        [2.0, F.D4, [F.D3, F.A3, F.F3s]],
        [1.0, F.A4, [F.A3, F.D4]],
        // Compás 13 (G)
        [1.0, F.B4, [F.G2, F.D3, F.B3]],
        [1.0, F.A4, [F.D3, F.B3]],
        [1.0, F.G4, [F.D3, F.B3]],
        // Compás 14 (D/F# - Em)
        [1.0, F.D5, [F.F2s, F.D3, F.A3]],
        [1.0, F.D4, [F.E2, F.B2, F.G3]],
        [0.5, F.D4, []],
        [0.5, F.D4, [F.B2, F.G3]],
        // Compás 15 (C - D7)
        [1.0, F.E4, [F.C3, F.G3, F.C4]],
        [1.0, F.A4, [F.A2, F.E3, F.C4]],
        [1.0, F.F4s, [F.D3, F.A3, F.C4]],
        // Compás 16 (G resolución con respiro cálido)
        [3.0, F.G4, [F.G2, F.D3, F.G3, F.B3]],
        [1.5, null, []],
      ];

      this.beatDuration = 0.56; // ~107 BPM, vals navideño sereno y acogedor
    }

    createWarmReverb(ctx) {
      const sampleRate = ctx.sampleRate;
      const length = Math.floor(sampleRate * 2.5);
      const impulse = ctx.createBuffer(2, length, sampleRate);

      for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < length; i++) {
          const t = i / length;
          const decay = Math.pow(1 - t, 2.8);
          const white = (Math.random() * 2 - 1) * decay;
          // Suavizado paso-bajo para cola aterciopelada (nada metálica)
          lp = lp * 0.72 + white * 0.28;
          data[i] = lp * 0.55;
        }
      }

      const convolver = ctx.createConvolver();
      convolver.buffer = impulse;
      return convolver;
    }

    ensureContext() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(0.82, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);

        this.reverbNode = this.createWarmReverb(this.ctx);
        const wetGain = this.ctx.createGain();
        wetGain.gain.setValueAtTime(0.36, this.ctx.currentTime);
        this.reverbNode.connect(wetGain);
        wetGain.connect(this.masterGain);
      }

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    // Piano suave con fieltro + toque de celesta cálida
    playFeltNote(freq, startTime, { duration = 1.6, volume = 0.09, bright = 1750, celesta = 0.16 } = {}) {
      if (!this.ctx || !this.masterGain) return;

      const oscMain = this.ctx.createOscillator();
      const oscWarm = this.ctx.createOscillator();
      const oscBell = this.ctx.createOscillator();

      oscMain.type = 'triangle';
      oscMain.frequency.setValueAtTime(freq, startTime);

      oscWarm.type = 'sine';
      oscWarm.frequency.setValueAtTime(freq * 1.0015, startTime); // ligera calidez estéreo

      oscBell.type = 'sine';
      oscBell.frequency.setValueAtTime(freq * 2, startTime);

      const mainGain = this.ctx.createGain();
      mainGain.gain.setValueAtTime(0.55, startTime);

      const warmGain = this.ctx.createGain();
      warmGain.gain.setValueAtTime(0.65, startTime);

      const bellGain = this.ctx.createGain();
      bellGain.gain.setValueAtTime(celesta, startTime);
      bellGain.gain.exponentialRampToValueAtTime(0.001, startTime + Math.min(0.6, duration * 0.5));

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(bright, startTime);
      filter.frequency.exponentialRampToValueAtTime(Math.max(420, bright * 0.34), startTime + duration);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(volume, startTime + 0.022);
      env.gain.exponentialRampToValueAtTime(volume * 0.42, startTime + Math.min(0.32, duration * 0.35));
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      oscMain.connect(mainGain);
      oscWarm.connect(warmGain);
      oscBell.connect(bellGain);

      mainGain.connect(filter);
      warmGain.connect(filter);
      bellGain.connect(filter);

      filter.connect(env);
      env.connect(this.masterGain);
      if (this.reverbNode) {
        env.connect(this.reverbNode);
      }

      oscMain.start(startTime);
      oscWarm.start(startTime);
      oscBell.start(startTime);

      const stopAt = startTime + duration + 0.08;
      oscMain.stop(stopAt);
      oscWarm.stop(stopAt);
      oscBell.stop(stopAt);
    }

    startSong() {
      const ctx = this.ensureContext();
      if (!ctx || this.songRunning) return;

      this.songRunning = true;
      this.nextNoteTime = ctx.currentTime + 0.14;

      const scheduleAhead = () => {
        if (!this.songRunning || !this.enabled || !this.ctx) return;

        while (this.nextNoteTime < this.ctx.currentTime + 0.35) {
          const [beats, melodyFreq, chord] = this.song[this.eventIndex];
          const durSec = beats * this.beatDuration;

          // Melodía expresiva (piano + celesta)
          if (melodyFreq) {
            this.playFeltNote(melodyFreq, this.nextNoteTime, {
              duration: Math.max(0.75, durSec * 1.65),
              volume: 0.085,
              bright: 1950,
              celesta: 0.2,
            });
          }

          // Acompañamiento suave arpegiado tipo vals
          if (chord && chord.length) {
            chord.forEach((cf, idx) => {
              this.playFeltNote(cf, this.nextNoteTime + idx * 0.018, {
                duration: Math.max(1.15, durSec * 1.9),
                volume: idx === 0 ? 0.05 : 0.032,
                bright: 1100,
                celesta: 0.04,
              });
            });
          }

          this.nextNoteTime += durSec;
          this.eventIndex = (this.eventIndex + 1) % this.song.length;
        }
      };

      scheduleAhead();
      this.schedulerTimer = setInterval(scheduleAhead, 120);
    }

    stopSong() {
      this.songRunning = false;
      if (this.schedulerTimer) {
        clearInterval(this.schedulerTimer);
        this.schedulerTimer = null;
      }
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.0001, now, 0.08);
      }
    }

    resumeSong() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      if (this.masterGain) {
        const now = ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.82, now, 0.08);
      }
      this.startSong();
    }

    // Sin efectos sonoros al unir estrellas ni al interactuar: solo fluye la música navideña
    playStarConnect() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      if (!this.songRunning) this.startSong();
    }

    playGlyphComplete() {}

    playFinale() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      if (!this.songRunning) this.startSong();
    }

    playCustomStar() {}

    playMeteor() {}
  }

  const audio = new ChristmasAudio();

  // =========================================================================
  // 3. ESTADO DEL CIELO Y LA INTERACCIÓN
  // =========================================================================
  const state = {
    width: window.innerWidth,
    height: window.innerHeight,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    isPortrait: window.innerHeight > window.innerWidth * 1.05,
    time: 0,
    phase: 'tracing', // 'tracing' | 'completed'

    // Progreso de la constelación 2027
    glyphIndex: 0,
    stepIndex: 0,
    totalConnected: 0,
    completedSegments: [], // { glyphIdx, fromIdx, toIdx, progress, bornAt }
    glyphCelebrations: [], // { glyphIdx, bornAt }
    completedAt: 0,

    // Coordenadas calculadas en pantalla (dos disposiciones que transicionan suavemente)
    glyphStars: [], // [ [ {x, y, mag, traceX, traceY, doneX, doneY}, ... ], ... ]
    tracingBounds: { cx: 0, cy: 0, radius: 200 },
    completedBounds: { cx: 0, cy: 0, radius: 200 },
    constellationBounds: { cx: 0, cy: 0, radius: 200 },
    revealMix: 0, // 0 = trazado amplio en móvil, 1 = encuadre superior sobre la tarjeta final

    // Puntero / arrastre
    pointer: {
      active: false,
      id: null,
      x: 0,
      y: 0,
      startX: 0,
      startY: 0,
      startTime: 0,
      lastX: 0,
      lastY: 0,
      normX: 0,
      normY: 0,
    },
    parallax: { x: 0, y: 0, targetX: 0, targetY: 0 },

    // Elementos visuales vivos
    bgStars: [],
    sparks: [],
    ripples: [],
    meteors: [],
    trailParticles: [],

    // Acto 3: estrellas libres creadas por el usuario
    customStars: [], // { x, y, r, bornAt, phase, hue }
    customLinks: [], // { a, b, bornAt }
    sandboxInteractions: 0,

    // Auto-trazado
    autoTracing: false,
    nextAutoStepAt: 0,
    nextAmbientMeteorAt: 3.5,
  };

  // =========================================================================
  // 4. GEOMETRÍA RESPONSIVE DE LA CONSTELACIÓN (MÓVIL FIRST + DESKTOP)
  // =========================================================================
  function computeBoxesForRegion(w, topSafe, bottomReserve, portrait) {
    const h = state.height;
    const availH = Math.max(68, h - topSafe - bottomReserve);
    const sidePad = portrait
      ? Math.max(26, w * 0.08)
      : (w < 540 ? 24 : Math.max(48, w * 0.07));
    const availW = Math.max(210, w - sidePad * 2);
    const boxes = [];

    if (portrait) {
      // Disposición 2x2 pensada para pulgar en móvil vertical: "2 0" arriba, "2 7" abajo
      const gapX = Math.max(28, Math.min(54, availW * 0.14));
      const gapY = Math.max(26, Math.min(48, availH * 0.13));
      const maxCellW = (availW - gapX) / 2;
      const maxCellH = (availH - gapY) / 2;

      const aspect = 0.74;
      const cellH = Math.min(maxCellH, maxCellW / aspect, 195);
      const cellW = cellH * aspect;

      const totalW = cellW * 2 + gapX;
      const totalH = cellH * 2 + gapY;
      const startX = (w - totalW) / 2;
      const startY = topSafe + (availH - totalH) / 2;

      boxes.push({ x: startX, y: startY, w: cellW, h: cellH });
      boxes.push({ x: startX + cellW + gapX, y: startY, w: cellW, h: cellH });
      boxes.push({ x: startX, y: startY + cellH + gapY, w: cellW, h: cellH });
      boxes.push({ x: startX + cellW + gapX, y: startY + cellH + gapY, w: cellW, h: cellH });

      return {
        boxes,
        bounds: {
          cx: w / 2,
          cy: startY + totalH / 2,
          radius: Math.max(totalW, totalH) * 0.62,
        },
      };
    }

    // Disposición panorámica horizontal (corona superior en revelación, móvil horizontal y escritorio)
    const gapX = w < 540 ? 16 : Math.max(24, Math.min(64, availW * 0.065));
    const maxCellW = (availW - gapX * 3) / 4;
    const aspect = 0.72;
    const cellH = Math.min(availH * 0.88, maxCellW / aspect, 240);
    const cellW = cellH * aspect;

    const totalW = cellW * 4 + gapX * 3;
    const startX = (w - totalW) / 2;
    const startY = topSafe + (availH - cellH) / 2;

    for (let i = 0; i < 4; i++) {
      boxes.push({
        x: startX + i * (cellW + gapX),
        y: startY,
        w: cellW,
        h: cellH,
      });
    }

    return {
      boxes,
      bounds: {
        cx: w / 2,
        cy: startY + cellH / 2,
        radius: Math.max(totalW * 0.44, cellH * 0.9),
      },
    };
  }

  function computeLayout() {
    const w = state.width;
    const h = state.height;
    const portrait = h > w * 1.02;
    state.isPortrait = portrait;

    // 1) Encuadre durante el trazado: 2x2 amplio en móvil vertical para trazar comodísimo con el pulgar
    const traceTop = portrait
      ? (h < 700 ? 116 : Math.max(134, h * 0.165))
      : (h < 500 ? 58 : Math.max(122, h * 0.16));
    const traceBottom = portrait
      ? (h < 700 ? 116 : Math.max(126, h * 0.155))
      : (h < 500 ? 74 : Math.max(120, h * 0.16));

    // 2) Encuadre tras la revelación: "2 0 2 7" se transforma en una corona horizontal luminosa arriba
    //    para ceder todo el protagonismo y un gran tamaño al mensaje final en el centro de la pantalla
    const doneTop = portrait
      ? (h < 700 ? 58 : 66)
      : (h < 500 ? 36 : 64);
    const doneBottom = portrait
      ? (h < 700 ? Math.max(h * 0.74, h - 152) : Math.max(h * 0.78, h - 172))
      : (h < 500 ? Math.max(h * 0.76, h - 100) : Math.max(h * 0.72, h - 220));

    const traceLayout = computeBoxesForRegion(w, traceTop, traceBottom, portrait);
    // En la revelación final usamos siempre disposición horizontal "2 0 2 7" coronando la pantalla
    const doneLayout = computeBoxesForRegion(w, doneTop, doneBottom, false);

    state.tracingBounds = traceLayout.bounds;
    state.completedBounds = doneLayout.bounds;

    const mix = state.revealMix;
    state.constellationBounds = {
      cx: traceLayout.bounds.cx + (doneLayout.bounds.cx - traceLayout.bounds.cx) * mix,
      cy: traceLayout.bounds.cy + (doneLayout.bounds.cy - traceLayout.bounds.cy) * mix,
      radius: traceLayout.bounds.radius + (doneLayout.bounds.radius - traceLayout.bounds.radius) * mix,
    };

    state.glyphStars = GLYPH_BLUEPRINTS.map((glyph, gi) => {
      const tb = traceLayout.boxes[gi];
      const db = doneLayout.boxes[gi];
      return glyph.points.map(([nx, ny, mag], si) => {
        const tx = tb.x + nx * tb.w;
        const ty = tb.y + ny * tb.h;
        const dx = db.x + nx * db.w;
        const dy = db.y + ny * db.h;
        return {
          traceX: tx,
          traceY: ty,
          doneX: dx,
          doneY: dy,
          x: tx + (dx - tx) * mix,
          y: ty + (dy - ty) * mix,
          mag,
          twinkleOffset: gi * 1.7 + si * 0.93,
        };
      });
    });
  }

  function initBackgroundStars() {
    const area = state.width * state.height;
    const count = Math.max(120, Math.min(260, Math.floor(area / 4200)));
    const palette = [
      '255, 250, 240', // blanco cálido
      '222, 235, 255', // azul estelar
      '245, 218, 162', // champán
      '195, 224, 255', // hielo
    ];

    state.bgStars = Array.from({ length: count }, () => {
      const depth = 0.2 + Math.random() * 0.8;
      return {
        nx: Math.random(),
        ny: Math.random(),
        r: (0.45 + Math.random() * 1.35) * (0.65 + depth * 0.45),
        depth,
        alpha: 0.22 + Math.random() * 0.65,
        speed: 0.6 + Math.random() * 1.8,
        phase: Math.random() * Math.PI * 2,
        color: palette[Math.floor(Math.random() * palette.length)],
      };
    });
  }

  function resize() {
    const vv = window.visualViewport;
    state.width = vv ? Math.round(vv.width) : window.innerWidth;
    state.height = vv ? Math.round(vv.height) : window.innerHeight;
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(state.width * state.dpr);
    canvas.height = Math.round(state.height * state.dpr);
    canvas.style.width = `${state.width}px`;
    canvas.style.height = `${state.height}px`;

    computeLayout();
    initBackgroundStars();
  }

  // =========================================================================
  // 5. EFECTOS VISUALES (PARTÍCULAS, ONDAS, ESTRELLAS FUGACES)
  // =========================================================================
  function spawnBurst(x, y, count = 16, goldTint = true) {
    const actualCount = prefersReducedMotion ? Math.ceil(count * 0.4) : count;
    for (let i = 0; i < actualCount; i++) {
      const angle = (Math.PI * 2 * i) / actualCount + (Math.random() - 0.5) * 0.45;
      const speed = 35 + Math.random() * 115;
      state.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 0.9 + Math.random() * 1.9,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.55,
        color: goldTint
          ? (Math.random() > 0.35 ? '245, 214, 142' : '255, 250, 236')
          : '198, 228, 255',
      });
    }
  }

  function spawnRipple(x, y, maxRadius = 64, color = '240, 207, 133', lineWidth = 1.4) {
    state.ripples.push({
      x,
      y,
      r: 4,
      maxRadius,
      life: 0,
      maxLife: 0.85,
      color,
      lineWidth,
    });
  }

  function spawnMeteor(custom = null) {
    if (custom) {
      state.meteors.push(custom);
      return;
    }

    const startX = state.width * (0.15 + Math.random() * 0.85);
    const startY = state.height * (0.04 + Math.random() * 0.32);
    const angle = Math.PI * (0.68 + Math.random() * 0.14); // diagonal hacia abajo-izq
    const speed = 520 + Math.random() * 340;

    state.meteors.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      length: 95 + Math.random() * 90,
      life: 0,
      maxLife: 0.72 + Math.random() * 0.38,
      width: 1.5 + Math.random() * 0.9,
      gold: Math.random() > 0.45,
    });
  }

  function spawnTrailParticle(x, y) {
    if (prefersReducedMotion) return;
    state.trailParticles.push({
      x: x + (Math.random() - 0.5) * 6,
      y: y + (Math.random() - 0.5) * 6,
      vx: (Math.random() - 0.5) * 18,
      vy: (Math.random() - 0.5) * 18 - 6,
      r: 0.8 + Math.random() * 1.4,
      life: 0,
      maxLife: 0.4 + Math.random() * 0.35,
    });
  }

  // =========================================================================
  // 6. LÓGICA DE PROGRESO DE LA CONSTELACIÓN
  // =========================================================================
  function getCurrentStep() {
    if (state.phase !== 'tracing') return null;
    const steps = GLYPH_STEPS[state.glyphIndex];
    if (!steps || !steps[state.stepIndex]) return null;
    const step = steps[state.stepIndex];
    const stars = state.glyphStars[state.glyphIndex];
    return {
      glyphIndex: state.glyphIndex,
      fromIndex: step.from,
      toIndex: step.to,
      fromStar: stars[step.from],
      toStar: stars[step.to],
    };
  }

  function isStarLit(glyphIdx, starIdx) {
    if (state.phase === 'completed') return true;
    if (glyphIdx < state.glyphIndex) return true;
    if (glyphIdx > state.glyphIndex) return false;
    if (starIdx === 0) return true; // estrella ancla del glifo activo
    return state.completedSegments.some(
      (seg) => seg.glyphIdx === glyphIdx && (seg.fromIdx === starIdx || seg.toIdx === starIdx)
    );
  }

  function updateHudProgress() {
    glyphPips.forEach((pip, idx) => {
      pip.classList.remove('active', 'done');
      if (state.phase === 'completed' || idx < state.glyphIndex) {
        pip.classList.add('done');
      } else if (idx === state.glyphIndex) {
        pip.classList.add('active');
      }
    });

    if (state.phase === 'tracing') {
      const done = String(state.totalConnected).padStart(2, '0');
      const total = String(TOTAL_CONNECTIONS).padStart(2, '0');
      const num = state.glyphIndex + 1;
      introEyebrow.textContent = `${done} / ${total} TRAZOS · CONSTELACIÓN ${num} DE 4`;

      if (state.totalConnected === 0) {
        onboardBanner.classList.remove('is-hidden');
        introPrompt.textContent = 'Sigue los números iluminados para descubrir el cielo de 2027';
      } else {
        onboardBanner.classList.add('is-hidden');
        if (state.glyphIndex === 0) {
          introPrompt.textContent = '¡Bien! Sigue uniendo los números en orden';
        } else if (state.glyphIndex === 1) {
          introPrompt.textContent = 'Siguiente constelación · sigue el trazo dorado hasta cerrar la órbita';
        } else if (state.glyphIndex === 2) {
          introPrompt.textContent = 'Ya casi se dibuja el cielo de 2027';
        } else {
          introPrompt.textContent = 'Últimos trazos para completar 2027';
        }
      }
    } else {
      onboardBanner.classList.add('is-hidden');
    }
  }

  function triggerHaptic(pattern = 10) {
    if (navigator.vibrate) {
      try {
        navigator.vibrate(pattern);
      } catch (_) {}
    }
  }

  function completeCurrentStep() {
    const current = getCurrentStep();
    if (!current) return;

    state.completedSegments.push({
      glyphIdx: current.glyphIndex,
      fromIdx: current.fromIndex,
      toIdx: current.toIndex,
      progress: 0,
      bornAt: state.time,
    });

    state.totalConnected += 1;

    // Feedback visual, táctil y sonoro
    spawnBurst(current.toStar.x, current.toStar.y, 18, true);
    spawnRipple(current.toStar.x, current.toStar.y, 58, '240, 207, 133', 1.5);
    audio.playStarConnect(state.totalConnected - 1);
    triggerHaptic(10);

    // Avanzamos dentro del glifo o al siguiente glifo
    const glyphSteps = GLYPH_STEPS[state.glyphIndex];
    if (state.stepIndex + 1 < glyphSteps.length) {
      state.stepIndex += 1;
    } else {
      // ¡Glifo completado!
      state.glyphCelebrations.push({
        glyphIdx: state.glyphIndex,
        bornAt: state.time,
      });
      audio.playGlyphComplete(state.glyphIndex);
      triggerHaptic([12, 35, 16]);

      if (state.glyphIndex + 1 < GLYPH_BLUEPRINTS.length) {
        state.glyphIndex += 1;
        state.stepIndex = 0;

        // Encendemos con una onda suave la estrella ancla del nuevo glifo
        const nextAnchor = state.glyphStars[state.glyphIndex][0];
        spawnRipple(nextAnchor.x, nextAnchor.y, 52, '195, 224, 255', 1.2);
      } else {
        finishConstellation();
      }
    }

    updateHudProgress();
  }

  function finishConstellation() {
    state.phase = 'completed';
    state.autoTracing = false;
    state.completedAt = state.time;
    state.pointer.active = false;

    const { cx, cy } = state.constellationBounds;
    spawnRipple(cx, cy, Math.max(state.width, state.height) * 0.45, '240, 207, 133', 1.6);
    spawnBurst(cx, cy, 34, true);

    // Pequeña lluvia elegante de estrellas fugaces
    if (!prefersReducedMotion) {
      setTimeout(() => spawnMeteor(), 180);
      setTimeout(() => spawnMeteor(), 560);
      setTimeout(() => spawnMeteor(), 1050);
    }

    audio.playFinale();
    triggerHaptic([16, 40, 24, 40, 32]);

    metaCode.textContent = 'ALINEACIÓN CELESTE · 2027';
    introHud.classList.add('is-hidden');

    revealHud.hidden = false;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        revealHud.classList.add('is-visible');
      });
    });

    updateHudProgress();
  }

  function resetExperience() {
    state.phase = 'tracing';
    state.glyphIndex = 0;
    state.stepIndex = 0;
    state.totalConnected = 0;
    state.completedSegments = [];
    state.glyphCelebrations = [];
    state.customStars = [];
    state.customLinks = [];
    state.sandboxInteractions = 0;
    state.autoTracing = false;
    state.pointer.active = false;

    metaCode.textContent = 'CARTA CELESTE · 2027';
    revealHud.classList.remove('is-visible');
    setTimeout(() => {
      if (state.phase === 'tracing') revealHud.hidden = true;
    }, 350);

    introHud.classList.remove('is-hidden');
    sandboxHint.style.opacity = '1';

    const firstAnchor = state.glyphStars[0][0];
    spawnRipple(firstAnchor.x, firstAnchor.y, 56, '240, 207, 133', 1.4);
    updateHudProgress();
  }

  // =========================================================================
  // 7. ACTO 3: CIELO INTERACTIVO LIBRE (ESTRELLAS PROPIAS Y METEOROS)
  // =========================================================================
  function addCustomStar(x, y) {
    // Limitamos el número máximo para mantener nitidez y rendimiento
    if (state.customStars.length >= 42) {
      const removed = state.customStars.shift();
      state.customLinks = state.customLinks.filter((l) => l.a !== removed && l.b !== removed);
    }

    const star = {
      x,
      y,
      r: 2 + Math.random() * 1.9,
      bornAt: state.time,
      phase: Math.random() * Math.PI * 2,
      gold: Math.random() > 0.42,
    };

    // Conectamos con hasta 2 estrellas cercanas del usuario para formar constelaciones libres
    const maxLinkDist = Math.min(state.width, state.height) * 0.28;
    const neighbors = state.customStars
      .map((other) => ({
        other,
        dist: Math.hypot(other.x - x, other.y - y),
      }))
      .filter((item) => item.dist > 18 && item.dist < maxLinkDist)
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 2);

    state.customStars.push(star);
    neighbors.forEach(({ other }) => {
      state.customLinks.push({ a: other, b: star, bornAt: state.time });
    });

    spawnBurst(x, y, 12, star.gold);
    spawnRipple(x, y, 42, star.gold ? '240, 207, 133' : '185, 225, 255', 1.1);
    audio.playCustomStar();
    triggerHaptic(8);

    state.sandboxInteractions += 1;
    if (state.sandboxInteractions === 3) {
      sandboxHint.textContent = 'Tu cielo de 2027 es único · puedes guardarlo como postal';
    }
  }

  function launchSwipeMeteor(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 28) return false;

    const nx = dx / dist;
    const ny = dy / dist;
    const speed = Math.min(1100, Math.max(580, dist * 4.2));

    spawnMeteor({
      x: x1,
      y: y1,
      vx: nx * speed,
      vy: ny * speed,
      length: Math.min(200, 95 + dist * 0.45),
      life: 0,
      maxLife: 0.78,
      width: 2.2,
      gold: true,
    });

    spawnBurst(x2, y2, 10, true);
    audio.playMeteor();
    triggerHaptic(10);

    state.sandboxInteractions += 1;
    if (state.sandboxInteractions === 3) {
      sandboxHint.textContent = 'Tu cielo de 2027 es único · puedes guardarlo como postal';
    }
    return true;
  }

  // =========================================================================
  // 8. EVENTOS DE PUNTERO (TÁCTIL + RATÓN) Y PARALAJE
  // =========================================================================
  function getCanvasCoords(evt) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: evt.clientX - rect.left,
      y: evt.clientY - rect.top,
    };
  }

  function getSnapRadius() {
    return state.isPortrait ? 50 : 44;
  }

  // Distancia de un punto (px, py) al segmento (x1, y1)-(x2, y2) para que un deslizamiento rápido nunca se salte una estrella
  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function checkStarHit(x, y, prevX = x, prevY = y) {
    const current = getCurrentStep();
    if (!current) return false;

    const dist = distToSegment(current.toStar.x, current.toStar.y, prevX, prevY, x, y);
    if (dist <= getSnapRadius()) {
      completeCurrentStep();
      return true;
    }
    return false;
  }

  canvas.addEventListener('pointerdown', (evt) => {
    audio.ensureContext();
    if (audio.enabled && !audio.songRunning) {
      audio.startSong();
    }
    const { x, y } = getCanvasCoords(evt);

    state.pointer.active = true;
    state.pointer.id = evt.pointerId;
    state.pointer.x = x;
    state.pointer.y = y;
    state.pointer.startX = x;
    state.pointer.startY = y;
    state.pointer.lastX = x;
    state.pointer.lastY = y;
    state.pointer.startTime = performance.now();

    if (canvas.setPointerCapture) {
      try {
        canvas.setPointerCapture(evt.pointerId);
      } catch (_) {}
    }

    if (state.phase === 'tracing') {
      if (state.autoTracing) {
        state.autoTracing = false;
      }

      // Permitimos tanto tocar directamente la estrella objetivo como empezar a deslizar desde la estrella ancla
      const hit = checkStarHit(x, y);
      if (!hit) {
        const current = getCurrentStep();
        if (current) {
          const distFromAnchor = Math.hypot(x - current.fromStar.x, y - current.fromStar.y);
          if (distFromAnchor <= getSnapRadius() * 1.15) {
            spawnRipple(current.fromStar.x, current.fromStar.y, 38, '240, 207, 133', 1.1);
          }
        }
      }
    }
  });

  canvas.addEventListener('pointermove', (evt) => {
    const { x, y } = getCanvasCoords(evt);

    state.pointer.normX = (x / state.width - 0.5) * 2;
    state.pointer.normY = (y / state.height - 0.5) * 2;
    if (!prefersReducedMotion) {
      state.parallax.targetX = state.pointer.normX * 14;
      state.parallax.targetY = state.pointer.normY * 14;
    }

    if (!state.pointer.active || evt.pointerId !== state.pointer.id) return;

    const prevX = state.pointer.x;
    const prevY = state.pointer.y;
    const moved = Math.hypot(x - state.pointer.lastX, y - state.pointer.lastY);
    state.pointer.x = x;
    state.pointer.y = y;

    if (moved > 5) {
      spawnTrailParticle(x, y);
      state.pointer.lastX = x;
      state.pointer.lastY = y;
    }

    if (state.phase === 'tracing') {
      checkStarHit(x, y, prevX, prevY);
    }
  });

  function handlePointerEnd(evt) {
    if (!state.pointer.active || (evt.pointerId !== undefined && evt.pointerId !== state.pointer.id)) {
      return;
    }

    const { x, y } = getCanvasCoords(evt);
    const dt = performance.now() - state.pointer.startTime;
    const dist = Math.hypot(x - state.pointer.startX, y - state.pointer.startY);

    if (state.phase === 'completed') {
      if (dist > 34 && dt < 550) {
        launchSwipeMeteor(state.pointer.startX, state.pointer.startY, x, y);
      } else if (dist <= 34) {
        addCustomStar(x, y);
      }
    }

    state.pointer.active = false;
    state.pointer.id = null;
  }

  canvas.addEventListener('pointerup', handlePointerEnd);
  canvas.addEventListener('pointercancel', handlePointerEnd);

  // Paralaje sutil con giroscopio en móviles compatibles
  window.addEventListener('deviceorientation', (evt) => {
    if (prefersReducedMotion || evt.gamma === null || evt.beta === null) return;
    const gx = Math.max(-25, Math.min(25, evt.gamma)) / 25;
    const gy = Math.max(-25, Math.min(25, evt.beta - 45)) / 25;
    state.parallax.targetX = gx * 16;
    state.parallax.targetY = gy * 16;
  });

  // =========================================================================
  // 9. CONTROLES UI: SONIDO, AUTO-TRAZAR, REPLAY, COMPARTIR Y GUARDAR POSTAL
  // =========================================================================
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 2600);
  }

  soundToggle.addEventListener('click', () => {
    audio.enabled = !audio.enabled;
    soundToggle.setAttribute('aria-pressed', String(audio.enabled));
    if (audio.enabled) {
      audio.resumeSong();
      showToast('Música navideña activada');
    } else {
      audio.stopSong();
      showToast('Música silenciada');
    }
  });

  autoTraceBtn.addEventListener('click', () => {
    if (state.phase !== 'tracing') return;
    audio.ensureContext();
    if (audio.enabled && !audio.songRunning) {
      audio.startSong();
    }
    state.autoTracing = true;
    state.nextAutoStepAt = state.time + 0.05;
  });

  replayBtn.addEventListener('click', () => {
    audio.ensureContext();
    resetExperience();
  });

  shareBtn.addEventListener('click', async () => {
    const shareData = {
      title: 'Constelación 2027 ✨',
      text: 'Une las estrellas para descubrir el mensaje de 2027:',
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }

    // Alternativa elegante: copiar enlace al portapapeles
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(window.location.href);
        showToast('Enlace copiado · listo para pegar en WhatsApp');
        return;
      } catch (_) {}
    }

    showToast('Copia la dirección de la barra para compartir');
  });

  // Exportación de postal PNG de alta resolución (1080x1350 estilo editorial)
  saveCardBtn.addEventListener('click', () => {
    const exportCanvas = document.createElement('canvas');
    const ew = 1080;
    const eh = 1350;
    exportCanvas.width = ew;
    exportCanvas.height = eh;
    const ectx = exportCanvas.getContext('2d');

    // Fondo profundo
    const bgGrad = ectx.createRadialGradient(ew * 0.5, eh * 0.36, 40, ew * 0.5, eh * 0.45, eh * 0.85);
    bgGrad.addColorStop(0, '#102046');
    bgGrad.addColorStop(0.45, '#070e22');
    bgGrad.addColorStop(1, '#03060f');
    ectx.fillStyle = bgGrad;
    ectx.fillRect(0, 0, ew, eh);

    // Aros astronómicos de fondo
    drawAstrolabeToContext(ectx, ew * 0.5, eh * 0.4, 340, 0.4);

    // Estrellas de fondo escaladas
    state.bgStars.forEach((s) => {
      const sx = s.nx * ew;
      const sy = s.ny * eh;
      ectx.fillStyle = `rgba(${s.color}, ${(s.alpha * 0.85).toFixed(3)})`;
      ectx.beginPath();
      ectx.arc(sx, sy, s.r * 1.45, 0, Math.PI * 2);
      ectx.fill();
    });

    // Estrellas personalizadas del usuario mapeadas proporcionalmente
    const scaleX = ew / state.width;
    const scaleY = eh / state.height;

    state.customLinks.forEach((link) => {
      ectx.strokeStyle = 'rgba(186, 224, 255, 0.28)';
      ectx.lineWidth = 1.6;
      ectx.beginPath();
      ectx.moveTo(link.a.x * scaleX, link.a.y * scaleY);
      ectx.lineTo(link.b.x * scaleX, link.b.y * scaleY);
      ectx.stroke();
    });

    state.customStars.forEach((st) => {
      drawStarGlow(ectx, st.x * scaleX, st.y * scaleY, st.r * 1.8, st.gold ? '#f5d996' : '#cfe7ff', 1);
    });

    // Dibujamos la constelación 2027 en composición 2x2 majestuosa en la mitad superior
    const cellH = 235;
    const cellW = cellH * 0.74;
    const gapX = 94;
    const gapY = 76;
    const totalW = cellW * 2 + gapX;
    const startX = (ew - totalW) / 2;
    const startY = 175;

    const exportBoxes = [
      { x: startX, y: startY, w: cellW, h: cellH },
      { x: startX + cellW + gapX, y: startY, w: cellW, h: cellH },
      { x: startX, y: startY + cellH + gapY, w: cellW, h: cellH },
      { x: startX + cellW + gapX, y: startY + cellH + gapY, w: cellW, h: cellH },
    ];

    GLYPH_BLUEPRINTS.forEach((glyph, gi) => {
      const box = exportBoxes[gi];
      const pts = glyph.points.map(([nx, ny, mag]) => ({
        x: box.x + nx * box.w,
        y: box.y + ny * box.h,
        mag,
      }));

      // Líneas
      ectx.save();
      ectx.strokeStyle = 'rgba(242, 210, 138, 0.85)';
      ectx.lineWidth = 2.6;
      ectx.shadowColor = 'rgba(242, 210, 138, 0.55)';
      ectx.shadowBlur = 16;
      ectx.beginPath();
      GLYPH_STEPS[gi].forEach((step) => {
        const a = pts[step.from];
        const b = pts[step.to];
        ectx.moveTo(a.x, a.y);
        ectx.lineTo(b.x, b.y);
      });
      ectx.stroke();
      ectx.restore();

      // Estrellas
      pts.forEach((p) => {
        drawStarGlow(ectx, p.x, p.y, 4.6 * p.mag, '#fff6df', 1.15);
      });
    });

    // Marco fino editorial
    ectx.strokeStyle = 'rgba(240, 207, 133, 0.18)';
    ectx.lineWidth = 1.5;
    ectx.strokeRect(46, 46, ew - 92, eh - 92);

    // Encabezado sutil
    ectx.textAlign = 'center';
    ectx.fillStyle = 'rgba(240, 207, 133, 0.78)';
    ectx.font = '400 18px "JetBrains Mono", monospace';
    ectx.fillText('CARTA CELESTE · 2027', ew / 2, 108);

    // Bloque tipográfico inferior protagonista y de gran tamaño
    ectx.fillStyle = '#f8e6bd';
    ectx.font = '600 104px "Cormorant Garamond", Georgia, serif';
    ectx.fillText('¡Feliz 2027!', ew / 2, 920);

    // Línea divisoria elegante con estrella central
    ectx.strokeStyle = 'rgba(240, 207, 133, 0.45)';
    ectx.lineWidth = 1.6;
    ectx.beginPath();
    ectx.moveTo(ew / 2 - 120, 968);
    ectx.lineTo(ew / 2 - 22, 968);
    ectx.moveTo(ew / 2 + 22, 968);
    ectx.lineTo(ew / 2 + 120, 968);
    ectx.stroke();
    ectx.fillStyle = '#f0cf85';
    ectx.font = '400 26px Georgia, serif';
    ectx.fillText('✦', ew / 2, 976);

    ectx.fillStyle = '#f2f5fd';
    ectx.font = 'italic 400 58px "Cormorant Garamond", Georgia, serif';
    ectx.fillText('Cada estrella la has unido tú.', ew / 2, 1060);
    ectx.fillText('Que 2027 también siga tu trazo.', ew / 2, 1134);

    ectx.fillStyle = 'rgba(186, 205, 238, 0.56)';
    ectx.font = '400 17px "JetBrains Mono", monospace';
    ectx.fillText('CONSTELACIÓN INTERACTIVA · 2027', ew / 2, 1232);

    const triggerDownload = () => {
      try {
        const link = document.createElement('a');
        link.download = 'constelacion-2027.png';
        link.href = exportCanvas.toDataURL('image/png');
        link.click();
        showToast('Postal guardada como imagen');
      } catch (_) {
        showToast('No se pudo exportar la imagen en este navegador');
      }
    };

    if (exportCanvas.toBlob && navigator.canShare && navigator.share) {
      exportCanvas.toBlob(async (blob) => {
        if (!blob) {
          triggerDownload();
          return;
        }
        try {
          const file = new File([blob], 'constelacion-2027.png', { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              files: [file],
              title: 'Constelación 2027',
            });
            return;
          }
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
        triggerDownload();
      }, 'image/png');
    } else {
      triggerDownload();
    }
  });

  // =========================================================================
  // 10. RENDERIZADO DEL LIENZO (60 FPS)
  // =========================================================================
  function drawAstrolabeToContext(targetCtx, cx, cy, baseRadius, rot) {
    targetCtx.save();
    targetCtx.translate(cx, cy);

    const radii = [baseRadius * 0.52, baseRadius * 0.88, baseRadius * 1.22];
    radii.forEach((r, idx) => {
      targetCtx.strokeStyle = `rgba(185, 212, 255, ${idx === 1 ? 0.075 : 0.045})`;
      targetCtx.lineWidth = 1;
      targetCtx.beginPath();
      targetCtx.arc(0, 0, r, 0, Math.PI * 2);
      targetCtx.stroke();
    });

    // Ticks de grado girando lentamente
    targetCtx.save();
    targetCtx.rotate(rot);
    const outerR = radii[1];
    targetCtx.strokeStyle = 'rgba(205, 224, 255, 0.11)';
    targetCtx.lineWidth = 1;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const len = i % 3 === 0 ? 9 : 4;
      targetCtx.beginPath();
      targetCtx.moveTo(Math.cos(a) * (outerR - len), Math.sin(a) * (outerR - len));
      targetCtx.lineTo(Math.cos(a) * outerR, Math.sin(a) * outerR);
      targetCtx.stroke();
    }
    targetCtx.restore();

    // Ejes sutiles
    targetCtx.strokeStyle = 'rgba(185, 212, 255, 0.035)';
    targetCtx.beginPath();
    targetCtx.moveTo(-radii[2], 0);
    targetCtx.lineTo(radii[2], 0);
    targetCtx.moveTo(0, -radii[2]);
    targetCtx.lineTo(0, radii[2]);
    targetCtx.stroke();

    targetCtx.restore();
  }

  function drawStarGlow(targetCtx, x, y, coreRadius, color = '#fff7e4', intensity = 1) {
    // Halo exterior suave
    const haloR = coreRadius * (4.4 + intensity * 1.4);
    const grad = targetCtx.createRadialGradient(x, y, 0, x, y, haloR);
    grad.addColorStop(0, `rgba(255, 252, 242, ${Math.min(1, 0.95 * intensity)})`);
    grad.addColorStop(0.24, `rgba(242, 209, 138, ${Math.min(0.85, 0.52 * intensity)})`);
    grad.addColorStop(0.6, `rgba(175, 210, 255, ${Math.min(0.35, 0.14 * intensity)})`);
    grad.addColorStop(1, 'rgba(10, 18, 40, 0)');

    targetCtx.fillStyle = grad;
    targetCtx.beginPath();
    targetCtx.arc(x, y, haloR, 0, Math.PI * 2);
    targetCtx.fill();

    // Destello en cruz muy fino (estilo telescopio)
    if (intensity > 0.65) {
      const spike = coreRadius * (3.2 + intensity * 1.6);
      targetCtx.save();
      targetCtx.strokeStyle = `rgba(255, 247, 224, ${0.32 * intensity})`;
      targetCtx.lineWidth = 0.9;
      targetCtx.beginPath();
      targetCtx.moveTo(x - spike, y);
      targetCtx.lineTo(x + spike, y);
      targetCtx.moveTo(x, y - spike);
      targetCtx.lineTo(x, y + spike);
      targetCtx.stroke();
      targetCtx.restore();
    }

    // Núcleo nítido
    targetCtx.fillStyle = color;
    targetCtx.beginPath();
    targetCtx.arc(x, y, coreRadius, 0, Math.PI * 2);
    targetCtx.fill();
  }

  function update(dt) {
    state.time += dt;

    // Suavizamos el paralaje
    state.parallax.x += (state.parallax.targetX - state.parallax.x) * Math.min(1, dt * 4.5);
    state.parallax.y += (state.parallax.targetY - state.parallax.y) * Math.min(1, dt * 4.5);

    // Transición suave entre el encuadre amplio de trazado y el encuadre superior sobre la tarjeta final
    const targetMix = state.phase === 'completed' ? 1 : 0;
    const mixStep = prefersReducedMotion ? 1 : Math.min(1, dt * 3.4);
    state.revealMix += (targetMix - state.revealMix) * mixStep;

    state.constellationBounds.cx =
      state.tracingBounds.cx + (state.completedBounds.cx - state.tracingBounds.cx) * state.revealMix;
    state.constellationBounds.cy =
      state.tracingBounds.cy + (state.completedBounds.cy - state.tracingBounds.cy) * state.revealMix;
    state.constellationBounds.radius =
      state.tracingBounds.radius + (state.completedBounds.radius - state.tracingBounds.radius) * state.revealMix;

    // Aplicamos paralaje muy delicado a las estrellas de la constelación
    for (let gi = 0; gi < state.glyphStars.length; gi++) {
      const stars = state.glyphStars[gi];
      for (let si = 0; si < stars.length; si++) {
        const s = stars[si];
        const bx = s.traceX + (s.doneX - s.traceX) * state.revealMix;
        const by = s.traceY + (s.doneY - s.traceY) * state.revealMix;
        s.x = bx + state.parallax.x * 0.45;
        s.y = by + state.parallax.y * 0.45;
      }
    }

    // Auto-trazado si el usuario lo activó
    if (state.autoTracing && state.phase === 'tracing' && state.time >= state.nextAutoStepAt) {
      completeCurrentStep();
      state.nextAutoStepAt = state.time + 0.24;
    }

    // Estrellas fugaces ambientales ocasionales
    if (!prefersReducedMotion && state.time >= state.nextAmbientMeteorAt) {
      spawnMeteor();
      state.nextAmbientMeteorAt = state.time + (state.phase === 'completed' ? 4.5 : 7.5) + Math.random() * 6;
    }

    // Progreso de animación de segmentos conectados
    for (let i = 0; i < state.completedSegments.length; i++) {
      const seg = state.completedSegments[i];
      if (seg.progress < 1) {
        seg.progress = Math.min(1, seg.progress + dt * 5.2);
      }
    }

    // Actualización de chispas
    for (let i = state.sparks.length - 1; i >= 0; i--) {
      const p = state.sparks[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        state.sparks.splice(i, 1);
        continue;
      }
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    // Partículas del rastro del puntero
    for (let i = state.trailParticles.length - 1; i >= 0; i--) {
      const p = state.trailParticles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        state.trailParticles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    // Ondas
    for (let i = state.ripples.length - 1; i >= 0; i--) {
      const r = state.ripples[i];
      r.life += dt;
      if (r.life >= r.maxLife) {
        state.ripples.splice(i, 1);
        continue;
      }
      const ease = 1 - Math.pow(1 - r.life / r.maxLife, 3);
      r.r = 4 + (r.maxRadius - 4) * ease;
    }

    // Estrellas fugaces
    for (let i = state.meteors.length - 1; i >= 0; i--) {
      const m = state.meteors[i];
      m.life += dt;
      if (m.life >= m.maxLife) {
        state.meteors.splice(i, 1);
        continue;
      }
      m.x += m.vx * dt;
      m.y += m.vy * dt;
    }

    // Celebraciones de glifos expiradas
    for (let i = state.glyphCelebrations.length - 1; i >= 0; i--) {
      if (state.time - state.glyphCelebrations[i].bornAt > 1.3) {
        state.glyphCelebrations.splice(i, 1);
      }
    }
  }

  function render() {
    ctx.save();
    ctx.scale(state.dpr, state.dpr);

    const w = state.width;
    const h = state.height;
    const { cx, cy, radius } = state.constellationBounds;

    // 1. Cielo profundo con sutil brillo de nebulosa
    const completedGlow = state.phase === 'completed'
      ? Math.min(1, (state.time - state.completedAt) / 1.8)
      : 0;

    const bgGrad = ctx.createRadialGradient(
      cx + state.parallax.x * 0.8,
      cy + state.parallax.y * 0.8,
      20,
      cx,
      cy,
      Math.max(w, h) * 0.82
    );
    bgGrad.addColorStop(0, completedGlow > 0 ? '#122248' : '#0d1a38');
    bgGrad.addColorStop(0.45, '#070e21');
    bgGrad.addColorStop(1, '#03060f');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Resplandor cálido muy sutil cuando 2027 se completa
    if (completedGlow > 0) {
      const aura = ctx.createRadialGradient(cx, cy, 10, cx, cy, radius * 1.15);
      aura.addColorStop(0, `rgba(240, 207, 133, ${(0.095 * completedGlow).toFixed(4)})`);
      aura.addColorStop(0.55, `rgba(92, 146, 224, ${(0.045 * completedGlow).toFixed(4)})`);
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);
    }

    // 2. Astrolabio / carta estelar de precisión
    drawAstrolabeToContext(
      ctx,
      cx + state.parallax.x * 0.25,
      cy + state.parallax.y * 0.25,
      radius,
      prefersReducedMotion ? 0.25 : state.time * 0.025
    );

    // 3. Campo de estrellas de fondo con paralaje y titileo orgánico
    for (let i = 0; i < state.bgStars.length; i++) {
      const s = state.bgStars[i];
      const sx = s.nx * w + state.parallax.x * s.depth * 1.15;
      const sy = s.ny * h + state.parallax.y * s.depth * 1.15;
      const twinkle = prefersReducedMotion
        ? 0.85
        : 0.62 + 0.38 * Math.sin(state.time * s.speed + s.phase);
      const alpha = s.alpha * twinkle;

      ctx.fillStyle = `rgba(${s.color}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Estrellas fugaces
    for (let i = 0; i < state.meteors.length; i++) {
      const m = state.meteors[i];
      const t = m.life / m.maxLife;
      const fade = Math.sin(t * Math.PI);
      const speed = Math.hypot(m.vx, m.vy) || 1;
      const tailX = m.x - (m.vx / speed) * m.length;
      const tailY = m.y - (m.vy / speed) * m.length;

      const grad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
      if (m.gold) {
        grad.addColorStop(0, `rgba(255, 250, 232, ${(0.95 * fade).toFixed(3)})`);
        grad.addColorStop(0.3, `rgba(242, 209, 138, ${(0.55 * fade).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(242, 209, 138, 0)');
      } else {
        grad.addColorStop(0, `rgba(240, 248, 255, ${(0.9 * fade).toFixed(3)})`);
        grad.addColorStop(0.35, `rgba(166, 212, 255, ${(0.45 * fade).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(166, 212, 255, 0)');
      }

      ctx.strokeStyle = grad;
      ctx.lineWidth = m.width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();
    }

    // 5. Acto 3: Estrellas y constelaciones libres del usuario
    for (let i = 0; i < state.customLinks.length; i++) {
      const link = state.customLinks[i];
      const age = Math.min(1, (state.time - link.bornAt) * 3.5);
      const bx = link.a.x + (link.b.x - link.a.x) * age;
      const by = link.a.y + (link.b.y - link.a.y) * age;

      ctx.strokeStyle = 'rgba(182, 222, 255, 0.34)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(link.a.x, link.a.y);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }

    for (let i = 0; i < state.customStars.length; i++) {
      const st = state.customStars[i];
      const pulse = 0.85 + 0.15 * Math.sin(state.time * 2.4 + st.phase);
      drawStarGlow(ctx, st.x, st.y, st.r, st.gold ? '#fff4d6' : '#e2f1ff', 0.8 * pulse);
    }

    // 6. Guía intuitiva y muy visible del siguiente trazo (durante Acto 1)
    const current = getCurrentStep();
    if (current) {
      const { fromStar, toStar } = current;
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 3.8);
      const isFirstMove = state.totalConnected === 0;

      // Silueta muy sutil de los pasos restantes del glifo activo para que se intuya el recorrido
      const remainingSteps = GLYPH_STEPS[current.glyphIndex];
      ctx.save();
      ctx.setLineDash([2, 8]);
      ctx.strokeStyle = 'rgba(182, 212, 255, 0.14)';
      ctx.lineWidth = 1;
      for (let s = state.stepIndex + 1; s < remainingSteps.length; s++) {
        const st = remainingSteps[s];
        const a = state.glyphStars[current.glyphIndex][st.from];
        const b = state.glyphStars[current.glyphIndex][st.to];
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();

      // Línea guía luminosa animada hacia la estrella objetivo
      ctx.save();
      ctx.setLineDash([6, 7]);
      ctx.lineDashOffset = -state.time * 26;
      ctx.strokeStyle = `rgba(245, 214, 142, ${(isFirstMove ? 0.65 : 0.42) + 0.2 * pulse})`;
      ctx.lineWidth = isFirstMove ? 2 : 1.6;
      ctx.beginPath();
      ctx.moveTo(fromStar.x, fromStar.y);
      ctx.lineTo(toStar.x, toStar.y);
      ctx.stroke();
      ctx.restore();

      // Flecha direccional sutil en el punto medio del segmento
      const angle = Math.atan2(toStar.y - fromStar.y, toStar.x - fromStar.x);
      const midX = (fromStar.x + toStar.x) * 0.5;
      const midY = (fromStar.y + toStar.y) * 0.5;
      ctx.save();
      ctx.translate(midX, midY);
      ctx.rotate(angle);
      ctx.strokeStyle = `rgba(255, 240, 198, ${(0.55 + 0.35 * pulse).toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-5, -5);
      ctx.lineTo(2, 0);
      ctx.lineTo(-5, 5);
      ctx.stroke();
      ctx.restore();

      // Destello fantasma animado viajando de la estrella origen a la destino (indica visualmente "arrastra aquí")
      if (!state.pointer.active && !prefersReducedMotion) {
        const cycleSpeed = isFirstMove ? 0.85 : 0.72;
        const rawT = (state.time * cycleSpeed) % 1.25;
        if (rawT <= 1) {
          const easeT = rawT < 0.5
            ? 2 * rawT * rawT
            : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
          const gx = fromStar.x + (toStar.x - fromStar.x) * easeT;
          const gy = fromStar.y + (toStar.y - fromStar.y) * easeT;
          const fade = Math.sin(rawT * Math.PI);

          // Estela corta del destello guía
          const trailT = Math.max(0, easeT - 0.22);
          const tx = fromStar.x + (toStar.x - fromStar.x) * trailT;
          const ty = fromStar.y + (toStar.y - fromStar.y) * trailT;
          const cueGrad = ctx.createLinearGradient(gx, gy, tx, ty);
          cueGrad.addColorStop(0, `rgba(255, 248, 224, ${(0.9 * fade).toFixed(3)})`);
          cueGrad.addColorStop(1, 'rgba(240, 207, 133, 0)');

          ctx.strokeStyle = cueGrad;
          ctx.lineWidth = isFirstMove ? 3.2 : 2.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(gx, gy);
          ctx.stroke();

          // Punto luminoso viajero
          ctx.fillStyle = `rgba(255, 250, 234, ${(0.95 * fade).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(gx, gy, isFirstMove ? 4.2 : 3.2, 0, Math.PI * 2);
          ctx.fill();

          if (isFirstMove) {
            ctx.strokeStyle = `rgba(245, 214, 142, ${(0.55 * fade).toFixed(3)})`;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(gx, gy, 10 + (1 - fade) * 4, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      // Anillo pulsante llamativo en la estrella objetivo
      const ringR = 14 + pulse * 10;
      ctx.strokeStyle = `rgba(245, 214, 142, ${(0.82 - pulse * 0.36).toFixed(3)})`;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(toStar.x, toStar.y, ringR, 0, Math.PI * 2);
      ctx.stroke();

      // Segundo anillo exterior suave
      ctx.strokeStyle = `rgba(245, 214, 142, ${(0.24 + pulse * 0.16).toFixed(3)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(toStar.x, toStar.y, 26, 0, Math.PI * 2);
      ctx.stroke();

      // Haz de luz vivo siguiendo el dedo/cursor del usuario
      if (state.pointer.active) {
        const beamGrad = ctx.createLinearGradient(
          fromStar.x,
          fromStar.y,
          state.pointer.x,
          state.pointer.y
        );
        beamGrad.addColorStop(0, 'rgba(255, 248, 224, 0.96)');
        beamGrad.addColorStop(1, 'rgba(240, 207, 133, 0.48)');

        ctx.save();
        ctx.strokeStyle = beamGrad;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.shadowColor = 'rgba(240, 207, 133, 0.72)';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(fromStar.x, fromStar.y);
        ctx.lineTo(state.pointer.x, state.pointer.y);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 7. Segmentos ya unidos de la constelación 2027
    for (let i = 0; i < state.completedSegments.length; i++) {
      const seg = state.completedSegments[i];
      const stars = state.glyphStars[seg.glyphIdx];
      const a = stars[seg.fromIdx];
      const b = stars[seg.toIdx];

      const ease = 1 - Math.pow(1 - seg.progress, 3);
      const ex = a.x + (b.x - a.x) * ease;
      const ey = a.y + (b.y - a.y) * ease;

      // Celebración extra cuando el glifo recién se completa
      const celeb = state.glyphCelebrations.find((c) => c.glyphIdx === seg.glyphIdx);
      const boost = celeb ? Math.max(0, 1 - (state.time - celeb.bornAt) / 1.1) : 0;

      ctx.save();
      ctx.strokeStyle = `rgba(244, 214, 146, ${(0.76 + boost * 0.24).toFixed(3)})`;
      ctx.lineWidth = 1.9 + boost * 1.4;
      ctx.lineCap = 'round';
      ctx.shadowColor = `rgba(244, 214, 146, ${(0.45 + boost * 0.45).toFixed(3)})`;
      ctx.shadowBlur = 12 + boost * 12;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Filamento interior blanco-oro nítido
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255, 250, 236, 0.55)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.restore();
    }

    // 8. Estrellas de la constelación 2027 (encendidas, objetivo y latentes)
    for (let gi = 0; gi < state.glyphStars.length; gi++) {
      const stars = state.glyphStars[gi];
      for (let si = 0; si < stars.length; si++) {
        const star = stars[si];
        const lit = isStarLit(gi, si);
        const isTarget = current && current.glyphIndex === gi && current.toIndex === si;
        const isAnchor = current && current.glyphIndex === gi && current.fromIndex === si;
        const twinkle = prefersReducedMotion
          ? 1
          : 0.88 + 0.12 * Math.sin(state.time * 2.5 + star.twinkleOffset);

        if (lit) {
          const core = (isAnchor ? 3.8 : 3.2) * star.mag;
          const intensity = (state.phase === 'completed' ? 1.12 : 1.0) * twinkle;
          drawStarGlow(ctx, star.x, star.y, core, '#fffdf5', intensity);
        } else if (isTarget) {
          const pulse = 0.85 + 0.25 * Math.sin(state.time * 4.2);
          drawStarGlow(ctx, star.x, star.y, 3.2 * star.mag, '#fff2cf', 0.92 * pulse);
        } else {
          // Estrellas aún sin conectar: visibles como constelación latente en azul plata
          const dimAlpha = gi === state.glyphIndex ? 0.72 : 0.28;
          ctx.fillStyle = `rgba(196, 220, 255, ${(dimAlpha * twinkle).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(star.x, star.y, (gi === state.glyphIndex ? 2.6 : 2.1) * star.mag, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(160, 200, 255, ${(dimAlpha * 0.3).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(star.x, star.y, 7.2 * star.mag, 0, Math.PI * 2);
          ctx.fill();
        }

        // Numeración clara de estilo "une los puntos" SOLO en el glifo activo (desaparece al completarse)
        if (state.phase === 'tracing' && gi === state.glyphIndex) {
          const showNum = !lit || isAnchor || isTarget;
          if (showNum) {
            const label = String(si + 1);
            // Colocamos el número ligeramente desplazado hacia fuera para que no tape la estrella
            const glyphBoxCenterX = stars.reduce((a, p) => a + p.x, 0) / stars.length;
            const glyphBoxCenterY = stars.reduce((a, p) => a + p.y, 0) / stars.length;
            let dx = star.x - glyphBoxCenterX;
            let dy = star.y - glyphBoxCenterY;
            const len = Math.hypot(dx, dy) || 1;
            dx /= len;
            dy /= len;

            const offset = isTarget ? 21 : 17;
            const lx = Math.max(16, Math.min(w - 16, star.x + dx * offset));
            const ly = Math.max(58, Math.min(h - 18, star.y + dy * offset));

            ctx.save();
            ctx.font = isTarget || isAnchor
              ? '500 12px "JetBrains Mono", monospace'
              : '400 10.5px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            if (isTarget) {
              // Pastilla dorada sutil alrededor del siguiente número objetivo
              ctx.fillStyle = 'rgba(10, 18, 38, 0.85)';
              ctx.beginPath();
              ctx.arc(lx, ly, 10, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = 'rgba(245, 214, 142, 0.85)';
              ctx.lineWidth = 1.2;
              ctx.stroke();
              ctx.fillStyle = '#fff5d8';
            } else if (isAnchor) {
              ctx.fillStyle = 'rgba(245, 214, 142, 0.92)';
            } else {
              ctx.fillStyle = 'rgba(196, 218, 250, 0.65)';
            }

            ctx.fillText(label, lx, ly + 0.5);
            ctx.restore();
          }
        }
      }
    }

    // 9. Ondas y partículas de polvo estelar
    for (let i = 0; i < state.ripples.length; i++) {
      const r = state.ripples[i];
      const alpha = Math.max(0, 1 - r.life / r.maxLife);
      ctx.strokeStyle = `rgba(${r.color}, ${(alpha * 0.55).toFixed(3)})`;
      ctx.lineWidth = r.lineWidth;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (let i = 0; i < state.trailParticles.length; i++) {
      const p = state.trailParticles[i];
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.fillStyle = `rgba(246, 222, 166, ${(alpha * 0.72).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * alpha, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = 0; i < state.sparks.length; i++) {
      const p = state.sparks[i];
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.fillStyle = `rgba(${p.color}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // =========================================================================
  // 11. BUCLE PRINCIPAL E INICIALIZACIÓN
  // =========================================================================
  let lastFrame = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  window.addEventListener('resize', resize);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', resize);
  }
  resize();
  updateHudProgress();
  requestAnimationFrame(loop);
})();
