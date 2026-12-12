(function () {
  "use strict";

  /* ============ helpers ============ */
  var $ = function (id) {
    return document.getElementById(id);
  };
  var clamp = function (v, a, b) {
    return v < a ? a : v > b ? b : v;
  };
  var rnd = function (a, b) {
    return a + Math.random() * (b - a);
  };
  var mod = function (a, n) {
    return ((a % n) + n) % n;
  };
  var fmt = function (n) {
    return Math.round(n).toLocaleString("en-US");
  };
  function hex2rgb(h) {
    h = h.replace("#", "");
    return [
      parseInt(h.substr(0, 2), 16),
      parseInt(h.substr(2, 2), 16),
      parseInt(h.substr(4, 2), 16),
    ];
  }
  function rgbStr(c, a) {
    return (
      "rgba(" +
      (c[0] | 0) +
      "," +
      (c[1] | 0) +
      "," +
      (c[2] | 0) +
      "," +
      (a === undefined ? 1 : a) +
      ")"
    );
  }
  function lerpArr(cur, tgt, k) {
    cur[0] += (tgt[0] - cur[0]) * k;
    cur[1] += (tgt[1] - cur[1]) * k;
    cur[2] += (tgt[2] - cur[2]) * k;
  }
  function hsl(h, s, l, a) {
    return (
      "hsla(" +
      (((h % 360) + 360) % 360) +
      "," +
      s +
      "%," +
      l +
      "%," +
      (a === undefined ? 1 : a) +
      ")"
    );
  }
  function sgnOf(v) {
    return v < 0 ? -1 : 1;
  }
  function store(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  }
  function load(k, d) {
    try {
      var v = localStorage.getItem(k);
      return v === null ? d : JSON.parse(v);
    } catch (e) {
      return d;
    }
  }

  /* ============ content ============ */
  var BIOMES = [
    {
      name: "NEON DOCKS",
      hue: 272,
      sky: ["#150733", "#3a1170", "#7d1f9c"],
      glow: "#c04bff",
      accent: "#ff2fb9",
    },
    {
      name: "COBALT DRIFT",
      hue: 202,
      sky: ["#03102c", "#0a2f6b", "#1279bd"],
      glow: "#37d6ff",
      accent: "#22e6ff",
    },
    {
      name: "MAGENTA BLOOM",
      hue: 326,
      sky: ["#280524", "#6d0f46", "#c22a72"],
      glow: "#ff5ec4",
      accent: "#ff2fb9",
    },
    {
      name: "ACID CANOPY",
      hue: 86,
      sky: ["#04211b", "#0e4a31", "#57a52c"],
      glow: "#b6ff3c",
      accent: "#b6ff3c",
    },
    {
      name: "AMBER EXPANSE",
      hue: 34,
      sky: ["#2a0f05", "#6f2c08", "#cd7c1c"],
      glow: "#ffb020",
      accent: "#ffb020",
    },
    {
      name: "AURORA VERTEX",
      hue: 162,
      sky: ["#04091e", "#123a52", "#25d3a4"],
      glow: "#3ce88a",
      accent: "#3ce88a",
    },
  ];
  for (var bmi = 0; bmi < BIOMES.length; bmi++) {
    var bb = BIOMES[bmi];
    bb.rgb = [hex2rgb(bb.sky[0]), hex2rgb(bb.sky[1]), hex2rgb(bb.sky[2])];
    bb.rgbGlow = hex2rgb(bb.glow);
  }
  var DIFFS = {
    chill: {
      key: "chill",
      label: "CHILL",
      speed: 96,
      accel: 0.9,
      max: 230,
      tol: 11,
      regain: 8,
      amp: 146,
    },
    standard: {
      key: "standard",
      label: "STANDARD",
      speed: 128,
      accel: 1.6,
      max: 320,
      tol: 7.5,
      regain: 5.5,
      amp: 150,
    },
    rush: {
      key: "rush",
      label: "RUSH",
      speed: 172,
      accel: 2.4,
      max: 400,
      tol: 5.5,
      regain: 4,
      amp: 156,
    },
  };
  var RANKS = [
    [0, "GROUND CREW"],
    [300, "SKY WALKER"],
    [800, "CLOUD BREAKER"],
    [1500, "STRATOS PILOT"],
    [3000, "VERTEX LEGEND"],
  ];
  function rankFor(s) {
    var r = RANKS[0][1];
    for (var i = 0; i < RANKS.length; i++) {
      if (s >= RANKS[i][0]) r = RANKS[i][1];
    }
    return r;
  }

  var BASE = 100,
    BH = 26,
    PED = 178,
    PEDH = 42,
    BIOME_STEP = 12;

  /* ============ sound ============ */
  var Sound = {
    ctx: null,
    master: null,
    padGain: null,
    padFilter: null,
    noiseBuf: null,
    muted: false,
    unlock: function () {
      if (!this.ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        try {
          this.ctx = new AC();
        } catch (e) {
          return;
        }
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.85;
        this.master.connect(this.ctx.destination);
        var len = Math.floor(this.ctx.sampleRate * 1.2);
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        var d = this.noiseBuf.getChannelData(0);
        for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        this.pad();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume();
      }
    },
    pad: function () {
      var c = this.ctx,
        t = c.currentTime;
      var g = c.createGain();
      g.gain.value = 0.0001;
      var f = c.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 520;
      f.Q.value = 3;
      f.connect(g);
      g.connect(this.master);
      var freqs = [110, 164.81, 220.5],
        types = ["sine", "sine", "triangle"],
        vols = [0.5, 0.34, 0.14];
      for (var i = 0; i < 3; i++) {
        var o = c.createOscillator();
        o.type = types[i];
        o.frequency.value = freqs[i];
        o.detune.value = (i - 1) * 7;
        var og = c.createGain();
        og.gain.value = vols[i];
        o.connect(og);
        og.connect(f);
        o.start(t);
      }
      var lfo = c.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.055;
      var lg = c.createGain();
      lg.gain.value = 170;
      lfo.connect(lg);
      lg.connect(f.frequency);
      lfo.start(t);
      var n = c.createBufferSource();
      n.buffer = this.noiseBuf;
      n.loop = true;
      var nf = c.createBiquadFilter();
      nf.type = "bandpass";
      nf.frequency.value = 760;
      nf.Q.value = 0.7;
      var ng = c.createGain();
      ng.gain.value = 0.05;
      n.connect(nf);
      nf.connect(ng);
      ng.connect(this.master);
      n.start(t);
      var nl = c.createOscillator();
      nl.type = "sine";
      nl.frequency.value = 0.08;
      var nlg = c.createGain();
      nlg.gain.value = 0.03;
      nl.connect(nlg);
      nlg.connect(ng.gain);
      nl.start(t);
      g.gain.setTargetAtTime(0.075, t, 2.5);
      this.padGain = g;
      this.padFilter = f;
    },
    intensity: function (h) {
      if (!this.ctx || !this.padGain) return;
      var t = this.ctx.currentTime;
      this.padGain.gain.setTargetAtTime(
        0.07 + Math.min(0.05, h * 0.0009),
        t,
        1.2,
      );
      this.padFilter.frequency.setTargetAtTime(
        500 + Math.min(900, h * 9),
        t,
        1.2,
      );
    },
    tone: function (o) {
      if (!this.ctx || this.muted) return;
      var c = this.ctx,
        t = c.currentTime + (o.delay || 0);
      var osc = c.createOscillator();
      osc.type = o.type || "sine";
      osc.frequency.setValueAtTime(o.freq, t);
      if (o.freq2)
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(24, o.freq2),
          t + (o.dur || 0.2),
        );
      var g = c.createGain();
      var v = Math.max(0.0002, o.vol || 0.15),
        dur = o.dur || 0.2,
        at = o.attack || 0.006;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + at);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.06);
    },
    noise: function (dur, vol, f0, f1) {
      if (!this.ctx || this.muted || !this.noiseBuf) return;
      var c = this.ctx,
        t = c.currentTime;
      var s = c.createBufferSource();
      s.buffer = this.noiseBuf;
      var f = c.createBiquadFilter();
      f.type = "bandpass";
      f.Q.value = 1.1;
      f.frequency.setValueAtTime(f0, t);
      f.frequency.exponentialRampToValueAtTime(Math.max(60, f1), t + dur);
      var g = c.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f);
      f.connect(g);
      g.connect(this.master);
      s.start(t);
      s.stop(t + dur + 0.02);
    },
    place: function () {
      this.tone({ freq: 158, freq2: 88, type: "sine", dur: 0.17, vol: 0.24 });
      this.noise(0.07, 0.06, 1800, 600);
    },
    perfect: function (combo) {
      var sc = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
      var semi = sc[Math.min(combo - 1, sc.length - 1)];
      var f = 329.63 * Math.pow(2, semi / 12);
      this.tone({ freq: f, type: "triangle", dur: 0.34, vol: 0.15 });
      this.tone({
        freq: f * 2,
        type: "sine",
        dur: 0.5,
        vol: 0.075,
        delay: 0.012,
      });
      this.tone({
        freq: f * 3,
        type: "sine",
        dur: 0.22,
        vol: 0.03,
        delay: 0.02,
      });
    },
    slice: function (frac) {
      this.noise(0.22, 0.05 + 0.14 * frac, 2600, 320);
      this.tone({
        freq: 120,
        freq2: 60,
        type: "triangle",
        dur: 0.2,
        vol: 0.13,
      });
    },
    milestone: function () {
      var s = [0, 4, 7, 12];
      for (var i = 0; i < 4; i++)
        this.tone({
          freq: 440 * Math.pow(2, s[i] / 12),
          type: "triangle",
          dur: 0.4,
          vol: 0.11,
          delay: i * 0.075,
        });
    },
    rush: function () {
      var s = [0, 3, 7, 10, 14, 19];
      for (var i = 0; i < 6; i++)
        this.tone({
          freq: 523.25 * Math.pow(2, s[i] / 12),
          type: "sine",
          dur: 0.3,
          vol: 0.08,
          delay: i * 0.045,
        });
    },
    over: function () {
      this.tone({
        freq: 240,
        freq2: 52,
        type: "sawtooth",
        dur: 1.0,
        vol: 0.16,
      });
      this.noise(0.7, 0.13, 900, 90);
      if (this.padGain && this.ctx)
        this.padGain.gain.setTargetAtTime(0.03, this.ctx.currentTime, 0.4);
    },
    ui: function () {
      this.tone({ freq: 680, type: "square", dur: 0.05, vol: 0.045 });
    },
    setMuted: function (m) {
      this.muted = m;
      if (this.ctx && this.master)
        this.master.gain.setTargetAtTime(
          m ? 0 : 0.85,
          this.ctx.currentTime,
          0.05,
        );
    },
  };

  /* ============ canvas / camera ============ */
  var canvas = $("scene"),
    ctx = canvas.getContext("2d", { alpha: false });
  var W = 0,
    H = 0,
    S = 1,
    DPR = 1,
    anchorY = 0,
    curScale = 1;
  var camX = 0,
    camY = BH,
    camZ = 0,
    zoom = 1,
    zoomT = 1,
    viewOff = 0;
  var T = 0,
    shakeMag = 0,
    shakeX = 0,
    shakeY = 0,
    flashA = 0,
    flashCol = "#ffffff";

  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(300, window.innerWidth);
    H = Math.max(340, window.innerHeight);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    S = Math.min(clamp(W / 720, 0.72, 1.6), H / 460);
    anchorY = H * (W < 640 ? 0.4 : 0.42);
    if (state === "menu") {
      viewOff = W >= 1000 ? W * 0.22 : 0;
      anchorY = H * (W >= 1000 ? 0.44 : 0.26);
    }
  }
  function px(x, z) {
    return W * 0.5 + viewOff + (x - camX - (z - camZ)) * 0.866 * curScale;
  }
  function py(x, y, z) {
    return (
      anchorY + (x - camX + (z - camZ)) * 0.5 * curScale - (y - camY) * curScale
    );
  }

  /* ============ world state ============ */
  var state = "menu",
    diffKey = load("skyward.diff", "standard");
  if (!DIFFS[diffKey]) diffKey = "standard";
  var bests = load("skyward.best", { chill: 0, standard: 0, rush: 0 });
  if (!bests || typeof bests !== "object")
    bests = { chill: 0, standard: 0, rush: 0 };
  Sound.muted = load("skyward.muted", false) === true;

  var run = null,
    particles = [],
    debris = [],
    popups = [],
    rings = [];
  var overShown = false,
    overDelay = 0,
    newBestFlag = false;
  var skyA = hex2rgb(BIOMES[0].sky[0]),
    skyB = hex2rgb(BIOMES[0].sky[1]),
    skyC = hex2rgb(BIOMES[0].sky[2]),
    glowC = hex2rgb(BIOMES[0].glow);
  var accentHex = BIOMES[0].accent,
    glowHex = BIOMES[0].glow,
    curBiome = -1;

  var stars = [],
    islands = [];
  (function initBackdrop() {
    for (var i = 0; i < 150; i++) {
      stars.push({
        x: Math.random(),
        y: Math.random(),
        d: rnd(0.25, 1),
        r: rnd(1, 2.4),
        a: rnd(0.25, 0.85),
        s: rnd(0.6, 2.2),
        p: rnd(0, 6.28),
        c: ["#ffffff", "#bfe9ff", "#ffc9f2", "#d8ffe0"][i % 4],
      });
    }
    for (var j = 0; j < 5; j++) {
      islands.push({
        fx: rnd(0.08, 0.92),
        fy: Math.random(),
        d: rnd(0.3, 1),
        s: rnd(34, 78),
        ph: rnd(0, 6.28),
      });
    }
  })();
  var aurora = [
    { sp: 0.22, ph: 0.4, amp: 34, w: 88, alpha: 0.05, use: 0 },
    { sp: 0.16, ph: 2.1, amp: 46, w: 120, alpha: 0.04, use: 1 },
    { sp: 0.29, ph: 4.4, amp: 26, w: 60, alpha: 0.045, use: 2 },
  ];

  function hueFor(h) {
    var b = BIOMES[Math.floor(h / BIOME_STEP) % BIOMES.length];
    return (b.hue + ((h % BIOME_STEP) / BIOME_STEP) * 54 - 12 + 360) % 360;
  }
  function mkBlock(x, z, w, d, y, hue, perfect) {
    return {
      x: x,
      z: z,
      w: w,
      d: d,
      y: y,
      hue: hue,
      perfect: !!perfect,
      ox: 0,
      oy: 0,
      oz: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rot: 0,
      rv: 0,
      alpha: 1,
      flash: 0,
      fallDelay: 0,
      axis: "x",
      pos: 0,
      dir: 1,
      speed: 0,
    };
  }
  function makeRun(key, attract) {
    var d = DIFFS[key];
    return {
      diff: d,
      attract: !!attract,
      blocks: [mkBlock(0, 0, BASE, BASE, 0, hueFor(0), false)],
      height: 0,
      score: 0,
      combo: 0,
      bestCombo: 0,
      perfects: 0,
      placements: 0,
      moving: null,
      collapsing: false,
      collapseT: 0,
      failY: BH,
      rushLeft: 0,
      side: 1,
      spawnDelay: 0.25,
      attractTarget: 0,
    };
  }
  function spawnMoving(r) {
    var prev = r.blocks[r.blocks.length - 1];
    var axis = r.blocks.length % 2 === 1 ? "x" : "z";
    r.side = -r.side;
    var m = mkBlock(
      prev.x,
      prev.z,
      prev.w,
      prev.d,
      r.blocks.length * BH,
      hueFor(r.height + 1),
      false,
    );
    m.axis = axis;
    m.speed = Math.min(r.diff.max, r.diff.speed + r.height * r.diff.accel);
    m.pos = prev[axis] + r.diff.amp * r.side;
    m.dir = -r.side;
    m[axis] = m.pos;
    r.moving = m;
    if (r.attract) {
      var c = prev[axis];
      if (r.height >= 26)
        r.attractTarget = c + 128 * (Math.random() < 0.5 ? 1 : -1);
      else if (Math.random() < 0.6)
        r.attractTarget = c + rnd(-1, 1) * r.diff.tol * 0.65;
      else r.attractTarget = c + rnd(-1, 1) * 19;
    }
  }

  /* ============ effects ============ */
  function shake(m) {
    shakeMag = Math.max(shakeMag, m);
  }
  function flash(col, a) {
    flashCol = col;
    flashA = Math.max(flashA, a);
  }
  function burst(x, y, z, n, hue, pow, spread) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2,
        sp = rnd(0.3, 1) * pow;
      particles.push({
        x: x + rnd(-spread, spread),
        y: y,
        z: z + rnd(-spread, spread),
        vx: Math.cos(a) * sp,
        vy: rnd(0.3, 1.3) * pow,
        vz: Math.sin(a) * sp,
        life: rnd(0.5, 1.1),
        max: 1.1,
        hue: hue + rnd(-18, 18),
        size: rnd(1.6, 4),
      });
    }
    if (particles.length > 460) particles.splice(0, particles.length - 460);
  }
  function ring(x, y, z, hue, r1) {
    rings.push({
      x: x,
      y: y,
      z: z,
      r0: 14,
      r1: r1,
      life: 0.62,
      max: 0.62,
      hue: hue,
    });
  }
  function popup(x, y, z, text, color, size) {
    popups.push({
      x: x,
      y: y,
      z: z,
      text: text,
      color: color,
      size: size || 16,
      life: 1.0,
      max: 1.0,
    });
  }

  function updateEffects(dt) {
    var i, p;
    for (i = particles.length - 1; i >= 0; i--) {
      p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy -= 430 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vx *= 0.985;
      p.vz *= 0.985;
    }
    for (i = rings.length - 1; i >= 0; i--) {
      rings[i].life -= dt;
      if (rings[i].life <= 0) rings.splice(i, 1);
    }
    for (i = popups.length - 1; i >= 0; i--) {
      p = popups[i];
      p.life -= dt;
      p.y += 46 * dt;
      if (p.life <= 0) popups.splice(i, 1);
    }
    for (i = debris.length - 1; i >= 0; i--) {
      p = debris[i];
      p.vy -= 560 * dt;
      p.ox += p.vx * dt;
      p.oy += p.vy * dt;
      p.oz += p.vz * dt;
      p.rot += p.rv * dt;
      p.alpha -= dt * 0.62;
      if (p.alpha <= 0) debris.splice(i, 1);
    }
    var bl = run ? run.blocks : null;
    if (bl) {
      for (i = Math.max(0, bl.length - 8); i < bl.length; i++) {
        if (bl[i].flash > 0) bl[i].flash = Math.max(0, bl[i].flash - dt * 3.2);
      }
    }
    shakeMag *= Math.exp(-dt * 8.5);
    if (shakeMag < 0.05) shakeMag = 0;
    shakeX = (Math.random() - 0.5) * shakeMag;
    shakeY = (Math.random() - 0.5) * shakeMag;
    flashA *= Math.exp(-dt * 4.2);
  }

  /* ============ simulation ============ */
  function pushDebris(b) {
    debris.push(b);
    if (debris.length > 60) debris.splice(0, debris.length - 60);
  }

  function failRun(r, missBlock) {
    if (r.collapsing) return;
    r.collapsing = true;
    r.collapseT = 0;
    r.combo = 0;
    r.rushLeft = 0;
    r.failY = r.blocks.length * BH;
    if (missBlock) pushDebris(missBlock);
    var n = r.blocks.length;
    for (var i = n - 1; i >= 0; i--) {
      var b = r.blocks[i];
      b.fallDelay = (n - 1 - i) * 0.018;
      b.vx = rnd(-70, 70);
      b.vz = rnd(-70, 70);
      b.vy = rnd(20, 90);
      b.rv = rnd(-2.2, 2.2);
    }
    shake(17);
    flash("#ff4d5e", 0.2);
    burst(
      r.blocks[n - 1].x,
      r.failY,
      r.blocks[n - 1].z,
      26,
      r.blocks[n - 1].hue,
      150,
      26,
    );
    zoomT = 0.9;
    if (!r.attract) {
      Sound.over();
      var sc = r.score;
      newBestFlag = sc > (bests[r.diff.key] || 0);
      if (newBestFlag) {
        bests[r.diff.key] = sc;
        store("skyward.best", bests);
      }
      setState("over");
      overShown = false;
      overDelay = 0.95;
      fillOverPanel(r);
    }
  }

  function dropBlock(r) {
    var m = r.moving;
    if (!m || r.collapsing) return;
    var prev = r.blocks[r.blocks.length - 1];
    var axis = m.axis,
      s = axis === "x" ? m.w : m.d;
    var delta = m.pos - prev[axis],
      ad = Math.abs(delta),
      overlap = s - ad;
    r.moving = null;
    r.placements++;

    if (overlap <= 1.2) {
      failRun(r, m);
      return;
    }

    var perfect = ad <= r.diff.tol;
    var nx = prev.x,
      nz = prev.z,
      nw = m.w,
      nd = m.d;
    var y = r.blocks.length * BH;

    if (perfect) {
      r.combo++;
      r.perfects++;
      if (r.combo > r.bestCombo) r.bestCombo = r.combo;
      var reg = r.combo >= 2 ? r.diff.regain : 0;
      if (axis === "x") nw = Math.min(BASE, m.w + reg);
      else nd = Math.min(BASE, m.d + reg);
    } else {
      r.combo = 0;
      var mid = (m.pos + prev[axis]) / 2,
        sgn = sgnOf(delta);
      var cutC = mid + (sgn * s) / 2;
      var db = mkBlock(
        axis === "x" ? cutC : prev.x,
        axis === "z" ? cutC : prev.z,
        axis === "x" ? ad : m.w,
        axis === "z" ? ad : m.d,
        y,
        m.hue,
        false,
      );
      db.vx = axis === "x" ? sgn * 72 : rnd(-14, 14);
      db.vz = axis === "z" ? sgn * 72 : rnd(-14, 14);
      db.vy = rnd(10, 40);
      db.rv = rnd(-2.4, 2.4);
      pushDebris(db);
      if (axis === "x") {
        nw = overlap;
        nx = mid;
      } else {
        nd = overlap;
        nz = mid;
      }
    }

    var nb = mkBlock(nx, nz, nw, nd, y, hueFor(r.height + 1), perfect);
    nb.flash = 1;
    r.blocks.push(nb);
    r.height++;

    var gain = 10;
    if (perfect) gain += 20 + 10 * Math.min(r.combo, 10);
    var doubled = false;
    if (r.rushLeft > 0) {
      gain *= 2;
      r.rushLeft--;
      doubled = true;
    }
    r.score += gain;

    if (perfect) {
      Sound.perfect(r.combo);
      ring(nx, y + BH, nz, nb.hue, Math.max(nw, nd) * 1.5 + 30);
      burst(
        nx,
        y + BH,
        nz,
        10 + Math.min(14, r.combo * 2),
        nb.hue,
        120,
        Math.max(nw, nd) * 0.4,
      );
      popup(
        nx,
        y + BH + 16,
        nz,
        "PERFECT +" + gain,
        r.combo >= 6 ? "#b6ff3c" : "#3ce88a",
        r.combo >= 6 ? 19 : 16,
      );
      shake(2.6 + Math.min(4, r.combo * 0.4));
      zoom = 1.028;
      flash("#ffffff", 0.05);
      if (r.combo % 6 === 0) {
        r.rushLeft = 5;
        Sound.rush();
        if (!r.attract) toast("PRISM RUSH", "DOUBLE POINTS FOR 5 SLABS");
        burst(nx, y + BH, nz, 30, rnd(0, 360), 190, 30);
        flash("#22e6ff", 0.1);
      }
    } else {
      Sound.place();
      Sound.slice(clamp(ad / s, 0, 1));
      shake(3 + clamp(ad / s, 0, 1) * 9);
      popup(
        nx,
        y + BH + 14,
        nz,
        "+" + gain,
        doubled ? "#ffb020" : "#a99fc4",
        14,
      );
      burst(
        axis === "x" ? nx + (sgnOf(delta) * nw) / 2 : nx,
        y + BH,
        axis === "z" ? nz + (sgnOf(delta) * nd) / 2 : nz,
        8,
        nb.hue,
        70,
        10,
      );
    }
    Sound.intensity(r.height);

    if (r.height % BIOME_STEP === 0) {
      r.score += 100;
      var bio = BIOMES[Math.floor(r.height / BIOME_STEP) % BIOMES.length];
      if (!r.attract) {
        toast(bio.name, "ALTITUDE " + r.height * 4 + "M · +100 BONUS");
        Sound.milestone();
      }
      burst(nx, y + BH, nz, 34, hueFor(r.height), 200, 40);
      ring(nx, y + BH, nz, hueFor(r.height), 260);
      flash(bio.glow, 0.12);
      shake(6);
    }
    r.spawnDelay = 0.12;
  }

  function updateCollapse(r, dt) {
    r.collapseT += dt;
    for (var i = 0; i < r.blocks.length; i++) {
      var b = r.blocks[i];
      if (r.collapseT < b.fallDelay) continue;
      b.vy -= 520 * dt;
      b.ox += b.vx * dt;
      b.oy += b.vy * dt;
      b.oz += b.vz * dt;
      b.rot += b.rv * dt;
      b.alpha -= dt * 0.3;
      if (b.alpha < 0) b.alpha = 0;
    }
    if (r.attract && r.collapseT > 1.6) {
      run = makeRun(diffKey, true);
      zoomT = 1;
      debris.length = 0;
    }
  }

  function updateRun(r, dt) {
    if (r.collapsing) {
      updateCollapse(r, dt);
      return;
    }
    if (!r.moving) {
      r.spawnDelay -= dt;
      if (r.spawnDelay <= 0) spawnMoving(r);
      return;
    }
    var m = r.moving,
      prev = r.blocks[r.blocks.length - 1],
      c = prev[m.axis];
    var before = m.pos - r.attractTarget;
    m.pos += m.dir * m.speed * dt;
    if (m.pos > c + r.diff.amp) {
      m.pos = c + r.diff.amp;
      m.dir = -1;
    } else if (m.pos < c - r.diff.amp) {
      m.pos = c - r.diff.amp;
      m.dir = 1;
    }
    m[m.axis] = m.pos;
    if (r.attract) {
      var after = m.pos - r.attractTarget;
      if (before * after <= 0 && before !== after) dropBlock(r);
    }
  }

  function updateCamera(dt) {
    var lastB = run.blocks[run.blocks.length - 1];
    var ty = run.collapsing
      ? run.failY - Math.min(150, run.collapseT * 78)
      : run.blocks.length * BH;
    var k = 1 - Math.exp(-dt * 6);
    camX += (lastB.x - camX) * k;
    camZ += (lastB.z - camZ) * k;
    camY += (ty - camY) * k;
    zoom += (zoomT - zoom) * (1 - Math.exp(-dt * 7));
    var wide = W >= 1000;
    var offT = state === "menu" && wide ? W * 0.22 : 0;
    var aT =
      H * (state === "menu" ? (wide ? 0.44 : 0.26) : W < 640 ? 0.4 : 0.42);
    var k2 = 1 - Math.exp(-dt * 4.5);
    viewOff += (offT - viewOff) * k2;
    anchorY += (aT - anchorY) * k2;
    var bi = Math.floor(run.height / BIOME_STEP) % BIOMES.length;
    var b = BIOMES[bi],
      ck = 1 - Math.exp(-dt * 1.8);
    lerpArr(skyA, b.rgb[0], ck);
    lerpArr(skyB, b.rgb[1], ck);
    lerpArr(skyC, b.rgb[2], ck);
    lerpArr(glowC, b.rgbGlow, ck);
    if (bi !== curBiome) {
      curBiome = bi;
      accentHex = b.accent;
      glowHex = b.glow;
      document.documentElement.style.setProperty("--accent", b.accent);
      document.documentElement.style.setProperty("--glow", b.glow);
    }
  }

  /* ============ drawing ============ */
  function facePath(a, b, c, d) {
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.lineTo(c[0], c[1]);
    ctx.lineTo(d[0], d[1]);
    ctx.closePath();
  }
  function drawBox(b, hueOverride, glowOn) {
    var h =
      hueOverride === undefined || hueOverride === null ? b.hue : hueOverride;
    var x = b.x + b.ox,
      y = b.y + b.oy,
      z = b.z + b.oz;
    var x0 = x - b.w / 2,
      x1 = x + b.w / 2,
      z0 = z - b.d / 2,
      z1 = z + b.d / 2,
      yt = y + BH,
      yb = y;
    var N = [px(x0, z0), py(x0, yt, z0)],
      E = [px(x1, z0), py(x1, yt, z0)];
    var Sp = [px(x1, z1), py(x1, yt, z1)],
      Wp = [px(x0, z1), py(x0, yt, z1)];
    var Eb = [px(x1, z0), py(x1, yb, z0)],
      Sb = [px(x1, z1), py(x1, yb, z1)],
      Wb = [px(x0, z1), py(x0, yb, z1)];
    ctx.save();
    ctx.globalAlpha = clamp(b.alpha, 0, 1);
    if (b.rot) {
      var cx = (N[0] + Sp[0]) / 2,
        cy = (N[1] + Sb[1]) / 2;
      ctx.translate(cx, cy);
      ctx.rotate(b.rot);
      ctx.translate(-cx, -cy);
    }
    var lift = b.flash * 16;
    facePath(Wp, Sp, Sb, Wb);
    ctx.fillStyle = hsl(h, 66, 20 + lift * 0.4);
    ctx.fill();
    facePath(E, Sp, Sb, Eb);
    ctx.fillStyle = hsl(h, 70, 33 + lift * 0.6);
    ctx.fill();
    var g = ctx.createLinearGradient(N[0], N[1], Sp[0], Sp[1]);
    g.addColorStop(0, hsl(h, 92, 68 + lift));
    g.addColorStop(1, hsl(h, 86, 52 + lift));
    if (glowOn) {
      ctx.shadowColor = hsl(h, 100, 62, 0.9);
      ctx.shadowBlur = 20 * curScale;
    }
    facePath(N, E, Sp, Wp);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = hsl(h, 100, 82, 0.55);
    ctx.stroke();
    if (b.perfect) {
      ctx.strokeStyle = "rgba(255,255,255,.35)";
      ctx.lineWidth = 1;
      var ix = b.w * 0.34,
        iz = b.d * 0.34;
      facePath(
        [px(x - ix, z - iz), py(x - ix, yt, z - iz)],
        [px(x + ix, z - iz), py(x + ix, yt, z - iz)],
        [px(x + ix, z + iz), py(x + ix, yt, z + iz)],
        [px(x - ix, z + iz), py(x - ix, yt, z + iz)],
      );
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(Sp[0], Sp[1]);
    ctx.lineTo(Sb[0], Sb[1]);
    ctx.strokeStyle = hsl(h, 100, 76, 0.4);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }
  function rhombus(x, z, w, d, y) {
    var x0 = x - w / 2,
      x1 = x + w / 2,
      z0 = z - d / 2,
      z1 = z + d / 2;
    ctx.beginPath();
    ctx.moveTo(px(x0, z0), py(x0, y, z0));
    ctx.lineTo(px(x1, z0), py(x1, y, z0));
    ctx.lineTo(px(x1, z1), py(x1, y, z1));
    ctx.lineTo(px(x0, z1), py(x0, y, z1));
    ctx.closePath();
  }
  function drawPedestal() {
    var yTop = py(camX, 0, camZ);
    if (yTop < -300 || yTop > H + 700) return;
    var x0 = -PED / 2,
      x1 = PED / 2,
      z0 = -PED / 2,
      z1 = PED / 2,
      yb = -PEDH;
    var N = [px(x0, z0), py(x0, 0, z0)],
      E = [px(x1, z0), py(x1, 0, z0)],
      Sp = [px(x1, z1), py(x1, 0, z1)],
      Wp = [px(x0, z1), py(x0, 0, z1)];
    var Eb = [px(x1, z0), py(x1, yb, z0)],
      Sb = [px(x1, z1), py(x1, yb, z1)],
      Wb = [px(x0, z1), py(x0, yb, z1)];
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(Wb[0], Wb[1]);
    ctx.lineTo(Sb[0], Sb[1]);
    ctx.lineTo(Eb[0], Eb[1]);
    ctx.lineTo(Eb[0] - 18 * curScale, Eb[1] + 96 * curScale);
    ctx.lineTo(Sb[0], Sb[1] + 168 * curScale);
    ctx.lineTo(Wb[0] + 16 * curScale, Wb[1] + 88 * curScale);
    ctx.closePath();
    var rg = ctx.createLinearGradient(0, Sb[1], 0, Sb[1] + 170 * curScale);
    rg.addColorStop(0, "rgba(24,10,44,.95)");
    rg.addColorStop(1, "rgba(10,4,22,0)");
    ctx.fillStyle = rg;
    ctx.fill();
    facePath(Wp, Sp, Sb, Wb);
    ctx.fillStyle = "#170a2c";
    ctx.fill();
    facePath(E, Sp, Sb, Eb);
    ctx.fillStyle = "#22103f";
    ctx.fill();
    facePath(N, E, Sp, Wp);
    ctx.fillStyle = "#2c1550";
    ctx.fill();
    ctx.strokeStyle = rgbStr(glowC, 0.5);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = rgbStr(glowC, 0.16);
    ctx.lineWidth = 1;
    for (var i = -3; i <= 3; i++) {
      var t = i * (PED / 7);
      ctx.beginPath();
      ctx.moveTo(px(t, z0), py(t, 0, z0));
      ctx.lineTo(px(t, z1), py(t, 0, z1));
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px(x0, t), py(x0, 0, t));
      ctx.lineTo(px(x1, t), py(x1, 0, t));
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }
  function drawStars() {
    for (var i = 0; i < stars.length; i++) {
      var st = stars[i];
      var y =
        mod(st.y * (H + 120) + camY * curScale * 0.045 * st.d, H + 120) - 60;
      var tw = 0.45 + 0.55 * Math.sin(T * st.s + st.p);
      ctx.globalAlpha = st.a * tw;
      ctx.fillStyle = st.c;
      ctx.fillRect(st.x * W, y, st.r, st.r);
    }
    ctx.globalAlpha = 1;
  }
  function drawAurora() {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    var cols = [rgbStr(glowC, 1), accentHex, "rgba(34,230,255,1)"];
    for (var i = 0; i < aurora.length; i++) {
      var a = aurora[i],
        yb = H * (0.15 + 0.13 * i) + Math.sin(T * 0.13 + i) * 18;
      ctx.beginPath();
      for (var k = 0; k <= 18; k++) {
        var x = (k / 18) * W;
        var y =
          yb +
          Math.sin(k * 0.55 + T * a.sp + a.ph) * a.amp +
          Math.sin(k * 0.21 - T * a.sp * 0.6) * a.amp * 0.5;
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = cols[a.use];
      ctx.globalAlpha = a.alpha * 0.55;
      ctx.lineWidth = a.w;
      ctx.stroke();
      ctx.globalAlpha = a.alpha * 0.8;
      ctx.lineWidth = a.w * 0.5;
      ctx.stroke();
      ctx.globalAlpha = a.alpha * 1.3;
      ctx.lineWidth = a.w * 0.16;
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawIslands() {
    ctx.save();
    for (var i = 0; i < islands.length; i++) {
      var it = islands[i];
      var y =
        mod(it.fy * (H + 420) + camY * curScale * 0.1 * it.d, H + 420) - 210;
      var x = it.fx * W + Math.sin(T * 0.07 + it.ph) * 14;
      var w = it.s * curScale,
        hh = w * 0.28;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.moveTo(x - w, y);
      ctx.lineTo(x, y + hh);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w * 0.34, y + hh * 1.7);
      ctx.lineTo(x, y + hh * 3.4);
      ctx.lineTo(x - w * 0.4, y + hh * 1.5);
      ctx.closePath();
      ctx.fillStyle = "rgba(9,4,20,.75)";
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, y - hh);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x, y + hh);
      ctx.lineTo(x - w, y);
      ctx.closePath();
      ctx.fillStyle = "rgba(28,13,50,.85)";
      ctx.fill();
      ctx.strokeStyle = rgbStr(glowC, 0.22);
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawRuler() {
    if (W < 900) return;
    var step = BH * 4;
    var k0 = Math.max(0, Math.floor((camY + (anchorY - H) / curScale) / step));
    var k1 = Math.ceil((camY + anchorY / curScale) / step);
    ctx.save();
    ctx.font = '400 10px "JetBrains Mono", monospace';
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (var k = k0; k <= k1; k++) {
      var y = anchorY - (k * step - camY) * curScale;
      if (y < 86 || y > H - 90) continue;
      var major = k % 2 === 0;
      ctx.globalAlpha = major ? 0.34 : 0.16;
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(W - 18, y);
      ctx.lineTo(W - (major ? 36 : 27), y);
      ctx.stroke();
      if (major) {
        ctx.globalAlpha = 0.42;
        ctx.fillStyle = "#a99fc4";
        ctx.fillText(k * 16 + "m", W - 42, y);
      }
    }
    ctx.restore();
  }
  function render() {
    curScale = S * zoom;
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, rgbStr(skyA));
    g.addColorStop(0.52, rgbStr(skyB));
    g.addColorStop(1, rgbStr(skyC));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    var gx = W * 0.5 + viewOff * 0.6;
    var rg = ctx.createRadialGradient(
      gx,
      H * 0.74,
      0,
      gx,
      H * 0.74,
      Math.max(W, H) * 0.72,
    );
    rg.addColorStop(0, rgbStr(glowC, 0.26));
    rg.addColorStop(0.55, rgbStr(glowC, 0.07));
    rg.addColorStop(1, rgbStr(glowC, 0));
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
    drawStars();
    drawAurora();
    drawIslands();

    ctx.save();
    ctx.translate(shakeX, shakeY);
    drawPedestal();

    var bl = run.blocks,
      i,
      b;
    for (i = 0; i < bl.length; i++) {
      b = bl[i];
      if (b.alpha <= 0) continue;
      var sy = py(b.x + b.ox, b.y + b.oy, b.z + b.oz);
      if (sy < -320 || sy > H + 420) continue;
      var ho = null;
      if (run.rushLeft > 0 && i > bl.length - 7) ho = (T * 150 + i * 26) % 360;
      drawBox(b, ho, (b.perfect && i > bl.length - 9) || i === bl.length - 1);
    }

    var topY = bl.length * BH,
      prev = bl[bl.length - 1],
      m = run.moving;
    if (m && !run.collapsing) {
      var dd = Math.abs(m.pos - prev[m.axis]);
      var near = dd <= run.diff.tol;
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = near ? 2 : 1.2;
      ctx.strokeStyle = near ? "rgba(182,255,60,.95)" : rgbStr(glowC, 0.42);
      if (near) {
        ctx.shadowColor = "rgba(182,255,60,.8)";
        ctx.shadowBlur = 14;
      }
      rhombus(m.x, m.z, m.w, m.d, topY);
      ctx.stroke();
      ctx.restore();
      var sTop = [
        px(m.x + m.w / 2, m.z + m.d / 2),
        py(m.x + m.w / 2, m.y + BH, m.z + m.d / 2),
      ];
      var sBot = [
        px(m.x + m.w / 2, m.z + m.d / 2),
        py(m.x + m.w / 2, topY, m.z + m.d / 2),
      ];
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(sTop[0], sTop[1]);
      ctx.lineTo(sBot[0], sBot[1]);
      ctx.stroke();
      ctx.restore();
      drawBox(m, run.rushLeft > 0 ? (T * 150) % 360 : m.hue, true);
    }

    for (i = 0; i < debris.length; i++) drawBox(debris[i], null, false);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (i = 0; i < rings.length; i++) {
      var r = rings[i],
        t = 1 - r.life / r.max,
        rr = r.r0 + (r.r1 - r.r0) * t;
      ctx.globalAlpha = (1 - t) * 0.8;
      ctx.lineWidth = 2.6 * (1 - t) + 0.6;
      ctx.strokeStyle = hsl(r.hue, 100, 72);
      rhombus(r.x, r.z, rr * 2, rr * 2, r.y);
      ctx.stroke();
    }
    for (i = 0; i < particles.length; i++) {
      var p = particles[i],
        a = clamp(p.life / p.max, 0, 1);
      var sx = px(p.x, p.z),
        sy2 = py(p.x, p.y, p.z);
      if (sx < -40 || sx > W + 40 || sy2 < -40 || sy2 > H + 40) continue;
      ctx.globalAlpha = a;
      ctx.fillStyle = hsl(p.hue, 100, 66);
      var sz = p.size * curScale * a;
      ctx.fillRect(sx - sz / 2, sy2 - sz / 2, sz, sz);
    }
    ctx.restore();

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (i = 0; i < popups.length; i++) {
      var pp = popups[i],
        a2 = clamp(pp.life / pp.max, 0, 1);
      var tx = px(pp.x, pp.z),
        ty2 = py(pp.x, pp.y, pp.z);
      ctx.globalAlpha = a2;
      ctx.font =
        "700 " +
        pp.size * Math.min(1.25, curScale) +
        'px "Space Grotesk", system-ui, sans-serif';
      ctx.shadowColor = pp.color;
      ctx.shadowBlur = 16;
      ctx.fillStyle = pp.color;
      ctx.fillText(pp.text, tx, ty2);
    }
    ctx.restore();
    ctx.restore();

    drawRuler();

    if (flashA > 0.003) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = Math.min(0.5, flashA);
      ctx.fillStyle = flashCol;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  /* ============ HUD ============ */
  var elScore = $("scoreVal"),
    elBest = $("bestVal"),
    elDiff = $("diffChip"),
    elBiome = $("biomeName"),
    elBar = $("biomeBar"),
    elNext = $("biomeNext"),
    elComboW = $("comboWrap"),
    elCombo = $("comboNum"),
    elPips = $("pips"),
    elRush = $("rushChip"),
    elRushLeft = $("rushLeft"),
    elHint = $("hint"),
    elToast = $("toast"),
    elToastT = $("toastT"),
    elToastS = $("toastS");
  var pipEls = [];
  for (var pi = 0; pi < 10; pi++) {
    var pe = document.createElement("i");
    elPips.appendChild(pe);
    pipEls.push(pe);
  }
  var shownScore = -1,
    shownBest = -1,
    shownCombo = -1,
    shownBiome = "",
    shownRush = -1,
    scoreDisplay = 0,
    toastTimer = 0;
  var shownBar = -1,
    shownNext = "",
    shownHint = -1;

  function toast(t, s) {
    elToastT.textContent = t;
    elToastS.textContent = s;
    elToast.classList.remove("on");
    void elToast.offsetWidth;
    elToast.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      elToast.classList.remove("on");
    }, 2100);
  }
  function syncHud(dt) {
    scoreDisplay += (run.score - scoreDisplay) * (1 - Math.exp(-dt * 11));
    if (Math.abs(run.score - scoreDisplay) < 0.6) scoreDisplay = run.score;
    var sv = Math.round(scoreDisplay);
    if (sv !== shownScore) {
      shownScore = sv;
      elScore.textContent = fmt(sv);
    }
    var bv = bests[diffKey] || 0;
    if (bv !== shownBest) {
      shownBest = bv;
      elBest.textContent = fmt(bv);
      $("menuBest").textContent = fmt(bv);
      $("menuRank").textContent = rankFor(bv);
    }
    if (run.combo !== shownCombo) {
      shownCombo = run.combo;
      elCombo.textContent = "×" + run.combo;
      elComboW.classList.toggle("on", run.combo > 0);
      if (run.combo > 0) {
        elCombo.classList.remove("pop");
        void elCombo.offsetWidth;
        elCombo.classList.add("pop");
      }
      for (var i = 0; i < 10; i++)
        pipEls[i].classList.toggle("on", i < Math.min(10, run.combo));
    }
    var bio = BIOMES[Math.floor(run.height / BIOME_STEP) % BIOMES.length];
    if (bio.name !== shownBiome) {
      shownBiome = bio.name;
      elBiome.textContent = bio.name;
    }
    var prog = Math.round(((run.height % BIOME_STEP) / BIOME_STEP) * 1000) / 10;
    if (prog !== shownBar) {
      shownBar = prog;
      elBar.style.width = prog + "%";
    }
    var left = BIOME_STEP - (run.height % BIOME_STEP);
    var nxt = "NEXT IN " + left + " BLOCK" + (left === 1 ? "" : "S");
    if (nxt !== shownNext) {
      shownNext = nxt;
      elNext.textContent = nxt;
    }
    if (run.rushLeft !== shownRush) {
      shownRush = run.rushLeft;
      elRush.classList.toggle("on", run.rushLeft > 0);
      elRushLeft.textContent = run.rushLeft;
    }
    var hv = state === "playing" && run.placements < 3 ? 1 : 0;
    if (hv !== shownHint) {
      shownHint = hv;
      elHint.style.opacity = hv;
    }
  }

  /* ============ flow ============ */
  function setState(s) {
    state = s;
    document.body.dataset.state = s;
  }
  function showOverlay(id) {
    ["menu", "pause", "over"].forEach(function (k) {
      var e = $(k);
      if (k === id) {
        e.classList.add("show");
        e.setAttribute("aria-hidden", "false");
      } else {
        e.classList.remove("show");
        e.setAttribute("aria-hidden", "true");
      }
    });
  }
  function hideOverlays() {
    showOverlay("");
  }
  function resetWorld() {
    particles.length = 0;
    debris.length = 0;
    popups.length = 0;
    rings.length = 0;
    shakeMag = 0;
    flashA = 0;
    zoom = 1;
    zoomT = 1;
    scoreDisplay = 0;
    shownScore = -1;
    shownCombo = -1;
    shownRush = -1;
    shownBiome = "";
    shownBar = -1;
    shownNext = "";
    shownHint = -1;
  }
  function startGame() {
    Sound.unlock();
    Sound.ui();
    resetWorld();
    run = makeRun(diffKey, false);
    camX = 0;
    camZ = 0;
    camY = BH;
    setState("playing");
    hideOverlays();
    $("btnPause").dataset.paused = "false";
    elDiff.textContent = DIFFS[diffKey].label;
    Sound.intensity(0);
    toast(BIOMES[0].name, "CLIMB BEGINS · " + DIFFS[diffKey].label);
  }
  function pauseGame() {
    if (state !== "playing") return;
    setState("paused");
    $("pauseScore").textContent = fmt(run.score);
    $("pauseHeight").textContent = run.height;
    $("pauseCombo").textContent = run.bestCombo;
    $("btnPause").dataset.paused = "true";
    showOverlay("pause");
    Sound.ui();
  }
  function resumeGame() {
    if (state !== "paused") return;
    setState("playing");
    $("btnPause").dataset.paused = "false";
    hideOverlays();
    Sound.ui();
  }
  function toMenu() {
    resetWorld();
    run = makeRun(diffKey, true);
    setState("menu");
    showOverlay("menu");
    $("btnPause").dataset.paused = "false";
    Sound.ui();
  }
  function fillOverPanel(r) {
    $("overScore").textContent = fmt(r.score);
    $("overHeight").textContent = r.height;
    $("overPerfect").textContent = r.perfects;
    $("overChain").textContent = r.bestCombo;
    $("overRank").textContent = rankFor(r.score);
    $("overSub").textContent =
      r.height === 0
        ? "The very first slab slipped past the pedestal. Reset and find the rhythm."
        : "The slab drifted wide at " +
          r.height +
          " block" +
          (r.height === 1 ? "" : "s") +
          " — " +
          r.height * 4 +
          " metres of tower came down.";
    $("newBest").style.display = newBestFlag ? "block" : "none";
  }
  function setDiff(k) {
    if (!DIFFS[k]) return;
    diffKey = k;
    store("skyward.diff", k);
    var btns = $("diffSeg").querySelectorAll("button");
    for (var i = 0; i < btns.length; i++)
      btns[i].setAttribute(
        "aria-pressed",
        btns[i].dataset.diff === k ? "true" : "false",
      );
    elDiff.textContent = DIFFS[k].label;
    shownBest = -1;
    if (state === "menu") {
      run = makeRun(k, true);
      resetWorld();
    }
    Sound.ui();
  }
  function toggleMute() {
    Sound.unlock();
    Sound.setMuted(!Sound.muted);
    store("skyward.muted", Sound.muted);
    var b = $("btnSound");
    b.dataset.on = Sound.muted ? "false" : "true";
    b.setAttribute("aria-label", Sound.muted ? "Unmute sound" : "Mute sound");
    $("soundTxt").textContent = Sound.muted ? "MUTED" : "SOUND";
    if (!Sound.muted) Sound.ui();
  }
  function primary() {
    Sound.unlock();
    if (state === "playing") dropBlock(run);
    else if (state === "menu") startGame();
    else if (state === "over" && overShown) startGame();
    else if (state === "paused") resumeGame();
  }

  /* ============ input ============ */
  window.addEventListener(
    "pointerdown",
    function (e) {
      if (e.isPrimary === false) return;
      var t = e.target;
      if (t && t.closest && t.closest("button, .panel, a, kbd")) return;
      primary();
    },
    { passive: true },
  );
  window.addEventListener("keydown", function (e) {
    var k = e.key;
    if (k === " " || k === "Spacebar" || k === "Enter") {
      var ae = document.activeElement;
      if (ae && ae.tagName === "BUTTON") return;
      e.preventDefault();
      if (!e.repeat) primary();
    } else if (k === "p" || k === "P" || k === "Escape") {
      if (state === "playing") pauseGame();
      else if (state === "paused") resumeGame();
    } else if (k === "r" || k === "R") {
      if (state !== "menu") startGame();
    } else if (k === "m" || k === "M") {
      toggleMute();
    }
  });
  function bind(id, fn) {
    var el = $(id);
    el.addEventListener("click", function (ev) {
      ev.stopPropagation();
      fn();
      el.blur();
    });
  }
  bind("btnPlay", startGame);
  bind("btnRetry", startGame);
  bind("btnRestart", function () {
    if (state !== "menu") startGame();
  });
  bind("btnPause", function () {
    if (state === "playing") pauseGame();
    else if (state === "paused") resumeGame();
  });
  bind("btnResume", resumeGame);
  bind("btnPauseRestart", startGame);
  bind("btnPauseMenu", toMenu);
  bind("btnOverMenu", toMenu);
  bind("btnSound", toggleMute);
  (function () {
    var btns = $("diffSeg").querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) {
      (function (btn) {
        btn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          setDiff(btn.dataset.diff);
          btn.blur();
        });
      })(btns[i]);
    }
  })();
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && state === "playing") pauseGame();
  });
  window.addEventListener("resize", resize);
  window.addEventListener("orientationchange", function () {
    setTimeout(resize, 180);
  });
  window.addEventListener("contextmenu", function (e) {
    if (e.target === canvas) e.preventDefault();
  });

  /* ============ boot ============ */
  resize();
  setDiff(diffKey);
  run = makeRun(diffKey, true);
  $("btnSound").dataset.on = Sound.muted ? "false" : "true";
  $("soundTxt").textContent = Sound.muted ? "MUTED" : "SOUND";
  elBest.textContent = fmt(bests[diffKey] || 0);
  showOverlay("menu");

  var last = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    if (!last) last = ts;
    var dt = (ts - last) / 1000;
    last = ts;
    if (!(dt > 0)) dt = 0.016;
    if (dt > 0.05) dt = 0.05;
    T += dt;
    if (state !== "paused") {
      updateRun(run, dt);
      updateEffects(dt);
      updateCamera(dt);
    }
    render();
    syncHud(dt);
    if (state === "over" && !overShown) {
      overDelay -= dt;
      if (overDelay <= 0) {
        overShown = true;
        showOverlay("over");
      }
    }
  }
  requestAnimationFrame(loop);
})();
