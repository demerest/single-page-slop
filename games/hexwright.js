/* HEXWRIGHT — game 08: an occult draw-to-banish rite.
   Load after hexwright.html; standalone, no dependencies. */
(function () {
  "use strict";

  /* ---------- helpers ---------- */

  function $(id) {
    return document.getElementById(id);
  }
  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }
  function rnd(a, b) {
    return a + Math.random() * (b - a);
  }
  function rndi(a, b) {
    return a + Math.floor(Math.random() * (b - a + 1));
  }
  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }
  function dist(x1, y1, x2, y2) {
    var dx = x2 - x1,
      dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
  }
  function segDist(px, py, ax, ay, bx, by) {
    var vx = bx - ax,
      vy = by - ay;
    var wx = px - ax,
      wy = py - ay;
    var len = vx * vx + vy * vy;
    var t = len ? clamp((wx * vx + wy * vy) / len, 0, 1) : 0;
    var dx = px - (ax + vx * t),
      dy = py - (ay + vy * t);
    return Math.sqrt(dx * dx + dy * dy);
  }
  var TAU = Math.PI * 2;

  function store(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  }
  function load(k, d) {
    try {
      var raw = localStorage.getItem(k);
      return raw === null ? d : JSON.parse(raw);
    } catch (e) {
      return d;
    }
  }

  /* ---------- palette ---------- */

  var COL = {
    void: "#0a0508",
    gold: "#e8c46a",
    goldHi: "#ffe9a8",
    blood: "#b3182a",
    bloodHi: "#ff5068",
    bone: "#efe6d2",
    dim: "#9a8a86",
    violet: "#9a5cff",
    ink: "#12080e",
  };

  /* ---------- content ---------- */

  var TYPES = {
    wisp: {
      name: "WISP",
      pts: 45,
      hp: 1,
      r: 10,
      time: 6.4,
      nodes: [3, 4],
      col: "#8ff0c6",
      eye: "#f2fff8",
      aura: "143,240,198",
    },
    shade: {
      name: "SHADE",
      pts: 80,
      hp: 1,
      r: 17,
      time: 7.4,
      nodes: [4, 5],
      col: "#b06bff",
      eye: "#c77dff",
      aura: "176,107,255",
    },
    moth: {
      name: "MOTH",
      pts: 95,
      hp: 1,
      r: 14,
      time: 7.0,
      nodes: [4, 6],
      col: "#e8c46a",
      eye: "#ffd27a",
      aura: "232,196,106",
      weave: true,
    },
    mourner: {
      name: "MOURNER",
      pts: 130,
      hp: 2,
      r: 22,
      time: 9.2,
      nodes: [5, 6],
      col: "#e6dcc6",
      eye: "#c8203a",
      aura: "230,220,198",
    },
    votive: {
      name: "VOTIVE",
      pts: 60,
      hp: 1,
      r: 12,
      time: 8.5,
      nodes: [3, 4],
      col: "#ffc45e",
      eye: "#ffe9a8",
      aura: "255,196,94",
      heal: true,
    },
  };

  var DIFFS = {
    novice: {
      k: "novice",
      wards: 4,
      timeMul: 1.18,
      spawnBase: 3.6,
      spawnMin: 1.0,
      speedWave: 0.97,
      tol: 1.18,
      len: 0,
    },
    adept: {
      k: "adept",
      wards: 3,
      timeMul: 1,
      spawnBase: 2.9,
      spawnMin: 0.68,
      speedWave: 0.95,
      tol: 1,
      len: 0,
    },
    oracle: {
      k: "oracle",
      wards: 2,
      timeMul: 0.86,
      spawnBase: 2.4,
      spawnMin: 0.5,
      speedWave: 0.93,
      tol: 0.9,
      len: 1,
    },
  };

  var RITE_LINES = [
    "THE VEIL THINS",
    "SOMETHING ELSE IS COUNTING",
    "THE CANDLES LEAN IN",
    "THE FLOOR REMEMBERS YOU",
    "THE CHOIR CLEARS ITS THROAT",
    "THE DARK SENDS ITS BETTERS",
    "THE CHALK IS GETTING WARM",
  ];

  var FIZZLE_LINES = [
    "THE NAME RESISTS",
    "WRONG SEAL",
    "THE STROKE BREAKS",
    "IT WILL NOT ANSWER",
  ];

  var RESULT_LEDE = [
    "The dark took its names back.",
    "Three candles, two candles, none. The maths was always going to win.",
    "Somewhere below the floor, a choir is taking attendance.",
    "You wrote until the chalk ran out. It was never going to be enough.",
    "The circle is broken. The visitors are not.",
  ];

  /* ---------- audio (procedural, no assets) ---------- */

  var Snd = {
    ctx: null,
    master: null,
    noiseBuf: null,
    muted: load("hexwright.muted", false) === true,

    unlock: function () {
      if (!this.ctx) {
        try {
          var AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          this.ctx = new AC();
          this.master = this.ctx.createGain();
          this.master.gain.value = this.muted ? 0 : 0.45;
          this.master.connect(this.ctx.destination);
          var len = Math.floor(this.ctx.sampleRate * 1.2);
          this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
          var d = this.noiseBuf.getChannelData(0);
          for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        } catch (e) {
          this.ctx = null;
          return;
        }
      }
      if (this.ctx.state === "suspended") {
        try {
          var p = this.ctx.resume();
          if (p && p.catch) p.catch(function () {});
        } catch (e) {}
      }
    },

    ok: function () {
      return !!this.ctx && !this.muted && this.ctx.state === "running";
    },

    tone: function (f, f2, dur, vol, type, delay, attack) {
      if (!this.ok()) return;
      var t0 = this.ctx.currentTime + (delay || 0);
      var o = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(Math.max(1, f), t0);
      if (f2)
        o.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t0 + dur);
      var atk = attack === undefined ? 0.005 : attack;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + atk);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(this.master);
      o.start(t0);
      o.stop(t0 + dur + 0.04);
    },

    nz: function (dur, vol, f0, f1, type, q, delay) {
      if (!this.ok()) return;
      var t0 = this.ctx.currentTime + (delay || 0);
      var src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;
      var f = this.ctx.createBiquadFilter();
      f.type = type || "bandpass";
      f.frequency.setValueAtTime(Math.max(20, f0), t0);
      if (f1)
        f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
      f.Q.value = q || 1;
      var g = this.ctx.createGain();
      g.gain.setValueAtTime(Math.max(0.0002, vol), t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f);
      f.connect(g);
      g.connect(this.master);
      src.start(t0);
      src.stop(t0 + dur + 0.04);
    },

    ui: function () {
      this.tone(520, 640, 0.06, 0.045, "square");
    },
    mark: function () {
      this.tone(330, 240, 0.09, 0.05, "triangle");
    },
    lock: function (i) {
      this.tone(560 + i * 82, 700 + i * 82, 0.055, 0.045, "triangle");
      this.nz(0.04, 0.02, 2200, 3400, "bandpass", 2);
    },
    softErr: function () {
      this.tone(190, 140, 0.12, 0.05, "sine");
    },
    fizzle: function () {
      this.tone(160, 70, 0.28, 0.13, "sawtooth");
      this.nz(0.22, 0.1, 900, 200, "bandpass", 1);
    },
    complete: function () {
      this.tone(392, 392, 0.14, 0.08, "triangle", 0, 0.01);
      this.tone(466, 466, 0.16, 0.07, "triangle", 0.055, 0.01);
      this.tone(588, 588, 0.2, 0.065, "triangle", 0.11, 0.01);
      this.nz(0.18, 0.045, 2400, 6000, "bandpass", 1.4, 0.02);
    },
    crack: function () {
      this.nz(0.12, 0.11, 2000, 500, "bandpass", 1);
      this.tone(120, 80, 0.18, 0.1, "sine");
    },
    banish: function (type) {
      if (type === "wisp") {
        this.tone(880, 1760, 0.16, 0.08, "sine");
        this.tone(1320, 2340, 0.2, 0.05, "triangle", 0.04);
      } else if (type === "shade") {
        this.tone(196, 98, 0.34, 0.1, "sawtooth");
        this.nz(0.3, 0.07, 700, 180, "bandpass", 1);
      } else if (type === "moth") {
        this.tone(1180, 1800, 0.08, 0.05, "triangle");
        this.tone(1480, 2100, 0.08, 0.05, "triangle", 0.08);
        this.nz(0.2, 0.035, 3000, 5200, "bandpass", 2);
      } else if (type === "mourner") {
        this.nz(0.18, 0.13, 1800, 480, "bandpass", 1);
        this.tone(110, 68, 0.42, 0.13, "sine");
      } else {
        this.tone(392, 523, 0.3, 0.075, "triangle");
        this.tone(523, 659, 0.34, 0.06, "triangle", 0.07);
        this.tone(784, 1046, 0.4, 0.05, "sine", 0.14);
      }
    },
    breach: function () {
      this.tone(76, 38, 0.6, 0.2, "sine");
      this.nz(0.34, 0.15, 800, 90, "lowpass", 0.8);
      this.tone(150, 60, 0.3, 0.09, "sawtooth", 0.02);
    },
    bell: function () {
      this.tone(196, 196, 1.1, 0.08, "sine", 0, 0.02);
      this.tone(98, 98, 1.3, 0.09, "sine", 0, 0.03);
      this.tone(392, 392, 0.7, 0.045, "sine", 0.02, 0.02);
    },
    heal: function () {
      this.tone(392, 0, 0.28, 0.07, "triangle", 0, 0.01);
      this.tone(494, 0, 0.32, 0.06, "triangle", 0.08, 0.01);
      this.tone(587, 0, 0.4, 0.055, "triangle", 0.16, 0.01);
    },
    wave: function () {
      this.tone(261, 261, 0.8, 0.06, "sine", 0, 0.02);
      this.tone(392, 392, 0.65, 0.045, "sine", 0.06, 0.02);
    },
    start: function () {
      this.tone(98, 98, 1.1, 0.1, "sine", 0, 0.02);
      this.tone(147, 147, 0.9, 0.05, "sine", 0.05, 0.02);
      this.nz(0.6, 0.04, 300, 80, "lowpass", 0.7, 0.02);
    },
    over: function () {
      this.tone(196, 185, 0.3, 0.08, "sine");
      this.tone(147, 131, 0.4, 0.08, "sine", 0.18);
      this.tone(98, 74, 0.9, 0.09, "sine", 0.4);
    },
    record: function () {
      this.tone(392, 784, 0.3, 0.08, "triangle");
      this.tone(588, 1176, 0.36, 0.06, "triangle", 0.11);
      this.bell();
    },
    whisper: function () {
      this.nz(0.8, 0.016, 900, 320, "bandpass", 5);
      this.nz(0.5, 0.01, 400, 700, "bandpass", 7, 0.2);
    },
    crackle: function () {
      this.nz(0.05, 0.018, 2600, 1600, "highpass", 1);
    },
  };

  /* ---------- canvas & layout ---------- */

  var canvas = $("board");
  var ctx = canvas.getContext("2d", { alpha: false });
  var stage = $("stage");
  var toastEl = $("toast");
  var riteVal = $("riteVal");
  var scoreVal = $("scoreVal");
  var comboG = $("comboG");
  var comboVal = $("comboVal");
  var wardVal = $("wardVal");
  var bestVal = $("bestVal");
  var btnSound = $("btnSound");
  var btnPause = $("btnPause");
  var btnRestart = $("btnRestart");

  var W = 800,
    H = 520,
    DPR = 1;
  var L = {
    ready: false,
    cx: 400,
    cy: 240,
    r: 120,
    arenaH: 380,
    slate: { x: 100, y: 400, w: 600, h: 108 },
    inner: { x: 120, y: 430, w: 560, h: 60 },
    lockR: 18,
    devR: 30,
  };

  function layout() {
    var r = stage.getBoundingClientRect();
    var nw = Math.max(240, Math.floor(r.width));
    var nh = Math.max(240, Math.floor(r.height));
    var nd = Math.min(2, window.devicePixelRatio || 1);
    if (L.ready && nw === W && nh === H && nd === DPR) return;
    W = nw;
    H = nh;
    DPR = nd;
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    var sw = Math.min(W * 0.88, 560);
    var sh = clamp(H * 0.25, 128, 210);
    var sx = (W - sw) / 2;
    var sy = H - sh - Math.max(10, Math.round(H * 0.025));
    L.slate = { x: sx, y: sy, w: sw, h: sh };
    var padX = Math.max(18, Math.min(34, sw * 0.06));
    var top = sy + Math.max(30, sh * 0.2);
    L.inner = {
      x: sx + padX,
      y: top,
      w: sw - padX * 2,
      h: sy + sh - top - Math.max(12, sh * 0.07),
    };
    L.arenaH = Math.max(110, sy - 8);
    L.cx = W / 2;
    L.cy = L.arenaH * 0.5;
    L.r = Math.min(W * 0.31, L.arenaH * 0.33, 210);
    var tol = DIFFS[G.diffKey] ? DIFFS[G.diffKey].tol : 1;
    L.lockR = clamp(L.inner.h * 0.2, 12, 25) * tol;
    L.devR = L.lockR * 1.7;

    L.ready = true;
    seedAmbient();
    if (G.trace.on) endTrace();
    for (var i = 0; i < G.ents.length; i++) fitSigil(G.ents[i]);
  }

  function fitSigil(e) {
    var pts = e.sigil,
      i;
    var minx = 2,
      miny = 2,
      maxx = -2,
      maxy = -2;
    for (i = 0; i < pts.length; i++) {
      if (pts[i].x < minx) minx = pts[i].x;
      if (pts[i].x > maxx) maxx = pts[i].x;
      if (pts[i].y < miny) miny = pts[i].y;
      if (pts[i].y > maxy) maxy = pts[i].y;
    }
    var bw = Math.max(0.001, maxx - minx);
    var bh = Math.max(0.001, maxy - miny);
    var aw = Math.max(10, L.inner.w - 18);
    var ah = Math.max(10, L.inner.h - 12);
    var s = Math.min(aw / bw, ah / bh);
    var ox = L.inner.x + (L.inner.w - bw * s) / 2 - minx * s;
    var oy = L.inner.y + (L.inner.h - bh * s) / 2 - miny * s;
    e.sxp = [];
    e.syp = [];
    for (i = 0; i < pts.length; i++) {
      e.sxp.push(ox + pts[i].x * s);
      e.syp.push(oy + pts[i].y * s);
    }
  }

  function inSlate(x, y) {
    var s = L.slate;
    return (
      x >= s.x - 4 && x <= s.x + s.w + 4 && y >= s.y - 4 && y <= s.y + s.h + 4
    );
  }

  function hitEnt(x, y) {
    var best = null,
      bd = 1e9;
    for (var i = G.ents.length - 1; i >= 0; i--) {
      var e = G.ents[i];
      var d = dist(x, y, e.x, e.y);
      if (d <= e.r + 18 && d < bd) {
        bd = d;
        best = e;
      }
    }
    return best;
  }

  /* ---------- ambient world ---------- */

  var AMB = {
    smoke: [],
    motes: [],
    parts: [],
    rings: [],
    texts: [],
  };

  function seedAmbient() {
    AMB.smoke = [];
    for (var i = 0; i < 5; i++) {
      AMB.smoke.push({
        x: rnd(-100, W + 100),
        y: rnd(0, L.arenaH + 80),
        r: rnd(90, 230),
        vx: rnd(-8, 8),
        vy: rnd(-4, 4),
        a: rnd(0.022, 0.055),
        col: i % 2 ? "120,40,70" : "70,40,110",
      });
    }
    AMB.motes = [];
    for (var j = 0; j < 26; j++) {
      AMB.motes.push({
        x: rnd(0, W),
        y: rnd(0, L.arenaH),
        vx: rnd(-5, 5),
        vy: rnd(4, 16),
        r: rnd(0.5, 1.7),
        ph: rnd(0, TAU),
        sp: rnd(0.4, 1.4),
        col: Math.random() < 0.25 ? COL.violet : COL.gold,
      });
    }
  }

  function addPart(x, y, vx, vy, r, col, life, grav, kind) {
    if (AMB.parts.length > 280) return;
    AMB.parts.push({
      x: x,
      y: y,
      vx: vx,
      vy: vy,
      r: r,
      col: col,
      life: life || 0.6,
      t: 0,
      grav: grav || 0,
      kind: kind || "dot",
      rot: rnd(0, TAU),
      vr: rnd(-6, 6),
    });
  }

  function addRing(x, y, r, vr, life, col) {
    AMB.rings.push({ x: x, y: y, r: r, vr: vr, life: life, t: 0, col: col });
  }

  function floatText(x, y, txt, col) {
    AMB.texts.push({
      x: x,
      y: y,
      txt: txt,
      col: col,
      t: 0,
      life: 1.1,
      vy: -34,
    });
  }

  function updateAmbient(dt) {
    var i, m;
    for (i = 0; i < AMB.smoke.length; i++) {
      m = AMB.smoke[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x < -m.r) m.x = W + m.r;
      if (m.x > W + m.r) m.x = -m.r;
      if (m.y < -m.r) m.y = L.arenaH + m.r;
      if (m.y > L.arenaH + m.r) m.y = -m.r;
    }
    for (i = 0; i < AMB.motes.length; i++) {
      m = AMB.motes[i];
      m.y -= m.vy * dt;
      m.x += Math.sin(G.at * m.sp + m.ph) * 7 * dt;
      if (m.y < -6) {
        m.y = L.arenaH + 6;
        m.x = rnd(0, W);
      }
      if (m.x < -6) m.x = W + 6;
      if (m.x > W + 6) m.x = -6;
    }
    for (i = AMB.parts.length - 1; i >= 0; i--) {
      m = AMB.parts[i];
      m.t += dt;
      if (m.t >= m.life) {
        AMB.parts.splice(i, 1);
        continue;
      }
      m.vy += m.grav * dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.rot += m.vr * dt;
    }
    for (i = AMB.rings.length - 1; i >= 0; i--) {
      m = AMB.rings[i];
      m.t += dt;
      m.r += m.vr * dt;
      if (m.t >= m.life) AMB.rings.splice(i, 1);
    }
    for (i = AMB.texts.length - 1; i >= 0; i--) {
      m = AMB.texts[i];
      m.t += dt;
      m.y += m.vy * dt;
      if (m.t >= m.life) AMB.texts.splice(i, 1);
    }
    if (G.state === "playing" && !G.dying) {
      G.ambT -= dt;
      if (G.ambT <= 0) {
        G.ambT = rnd(4, 9);
        if (Math.random() < 0.55) Snd.whisper();
        else Snd.crackle();
      }
    }
  }

  /* ---------- game state ---------- */

  var G = {
    state: "menu",
    at: 0,
    dt: 0,
    t: 0,
    rite: 1,
    shownRite: 1,
    score: 0,
    chain: 0,
    bestChain: 0,
    unmade: 0,
    wards: 4,
    wardsMax: 4,
    diffKey: "adept",
    spawnT: 0,
    votiveCd: 0,
    ambT: 4,
    dying: 0,
    hitstop: 0,
    shake: 0,
    flash: 0,
    flashCol: "#ffffff",
    shock: 0,
    circlePulse: 0,
    fizzleT: 0,
    fizzleMsg: "",
    toastT: 0,
    hintT: 0,
    hintText: "",
    hintAlert: false,
    lowWarned: false,
    pid: null,
    ents: [],
    marked: null,
    trace: { on: false, i: 0, pts: [], ent: null },
    pips: [],
    _score: -1,
    _chain: -1,
    _rite: -1,
    _wards: -1,
    _best: "",
  };

  var diffKey = load("hexwright.diff", "adept");
  if (!DIFFS[diffKey]) diffKey = "adept";
  G.diffKey = diffKey;
  var bests = load("hexwright.best", {});
  if (typeof bests !== "object" || bests === null) bests = {};

  /* ---------- sigils ---------- */

  function sigilLen(typeKey) {
    var T = TYPES[typeKey];
    var n = rndi(T.nodes[0], T.nodes[1]);
    n += Math.min(1, Math.floor((G.rite - 1) / 5));
    n += DIFFS[G.diffKey].len;
    return clamp(n, 3, 7);
  }

  function makeSigil(len) {
    len = clamp(len, 3, 7);
    for (var tryN = 0; tryN < 10; tryN++) {
      var grid = [];
      for (var gy = 0; gy < 3; gy++) {
        for (var gx = 0; gx < 3; gx++) {
          grid.push({
            x: gx * 0.5 + rnd(-0.035, 0.035),
            y: gy * 0.5 + rnd(-0.035, 0.035),
          });
        }
      }
      var used = {};
      var start = rndi(0, grid.length - 1);
      var pts = [{ x: grid[start].x, y: grid[start].y }];
      used[start] = 1;
      var last = start;
      while (pts.length < len) {
        var cands = [],
          total = 0;
        for (var i = 0; i < grid.length; i++) {
          if (used[i]) continue;
          var dx = grid[i].x - grid[last].x;
          var dy = grid[i].y - grid[last].y;
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d < 0.3) continue;
          var w = 1 / (0.4 + d);
          cands.push({ i: i, w: w });
          total += w;
        }
        if (!cands.length) break;
        var roll = Math.random() * total;
        var pickI = cands[cands.length - 1].i;
        for (var c = 0; c < cands.length; c++) {
          roll -= cands[c].w;
          if (roll <= 0) {
            pickI = cands[c].i;
            break;
          }
        }
        used[pickI] = 1;
        pts.push({ x: grid[pickI].x, y: grid[pickI].y });
        last = pickI;
      }
      if (pts.length < Math.min(3, len)) continue;
      var minx = 2,
        miny = 2,
        maxx = -2,
        maxy = -2;
      for (var p = 0; p < pts.length; p++) {
        if (pts[p].x < minx) minx = pts[p].x;
        if (pts[p].x > maxx) maxx = pts[p].x;
        if (pts[p].y < miny) miny = pts[p].y;
        if (pts[p].y > maxy) maxy = pts[p].y;
      }
      var bw = maxx - minx,
        bh = maxy - miny;
      if (Math.sqrt(bw * bw + bh * bh) < 0.62) continue;
      var bend = 0;
      for (var q = 1; q < pts.length - 1; q++) {
        var ax = pts[q].x - pts[q - 1].x,
          ay = pts[q].y - pts[q - 1].y;
        var bx = pts[q + 1].x - pts[q].x,
          by = pts[q + 1].y - pts[q].y;
        bend += Math.abs(ax * by - ay * bx);
      }
      if (bend < 0.012) continue;
      return pts;
    }
    return [
      { x: 0.08, y: 0.18 },
      { x: 0.92, y: 0.12 },
      { x: 0.5, y: 0.56 },
      { x: 0.88, y: 0.86 },
      { x: 0.16, y: 0.78 },
      { x: 0.5, y: 0.4 },
      { x: 0.12, y: 0.55 },
    ].slice(0, len);
  }

  /* ---------- entities ---------- */

  var ENT_N = 0;

  function spawnPos() {
    var pad = 24;
    var side = rndi(0, 3);
    if (side === 0) return { x: rnd(-pad, W + pad), y: -pad };
    if (side === 1) return { x: W + pad, y: rnd(-pad, L.arenaH + pad * 0.5) };
    if (side === 2) return { x: rnd(-pad, W + pad), y: L.arenaH + pad * 0.5 };
    return { x: -pad, y: rnd(-pad, L.arenaH + pad * 0.5) };
  }

  function spawn(typeKey) {
    var T = TYPES[typeKey];
    var p = spawnPos();
    var gap = Math.max(50, dist(p.x, p.y, L.cx, L.cy) - L.r);
    var d = DIFFS[G.diffKey];
    var time =
      T.time * d.timeMul * Math.pow(d.speedWave, G.rite - 1) * rnd(0.9, 1.1);
    time = Math.max(2.3, time);
    var e = {
      id: ++ENT_N,
      type: typeKey,
      T: T,
      hp: T.hp,
      x: p.x,
      y: p.y,
      r: T.r,
      speed: clamp(gap / time, 10, 150),
      ph: rnd(0, TAU),
      weave: rnd(0.7, 1.4),
      age: 0,
      alpha: 0,
      stun: 0,
      hitFlash: 0,
      dead: false,
      sigil: makeSigil(sigilLen(typeKey)),
      sxp: [],
      syp: [],
    };
    fitSigil(e);
    G.ents.push(e);
    return e;
  }

  function spawnType() {
    var opts = [{ k: "wisp", w: 5 }];
    if (G.rite >= 2) opts.push({ k: "shade", w: 3.2 });
    if (G.rite >= 3) opts.push({ k: "moth", w: 2.1 });
    if (G.rite >= 4) opts.push({ k: "mourner", w: 2.4 });
    if (G.wards < G.wardsMax && G.votiveCd <= 0)
      opts.push({ k: "votive", w: 3.4 });
    var total = 0,
      i;
    for (i = 0; i < opts.length; i++) total += opts[i].w;
    var roll = Math.random() * total;
    for (i = 0; i < opts.length; i++) {
      roll -= opts[i].w;
      if (roll <= 0) {
        if (opts[i].k === "votive") G.votiveCd = 26;
        return opts[i].k;
      }
    }
    return "wisp";
  }

  function nearestEntity() {
    var best = null,
      bd = 1e9;
    for (var i = 0; i < G.ents.length; i++) {
      var e = G.ents[i];
      var d = dist(e.x, e.y, L.cx, L.cy);
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    return best;
  }

  function setMark(e, silent) {
    if (G.marked === e) return;
    if (G.trace.on) endTrace();
    G.marked = e || null;
    if (e && !silent) {
      Snd.mark();
      addRing(e.x, e.y, e.r + 6, -34, 0.4, COL.gold);
    }
  }

  function removeEnt(e) {
    var i = G.ents.indexOf(e);
    if (i >= 0) G.ents.splice(i, 1);
    if (G.trace.on && G.trace.ent === e) endTrace();
    if (G.marked === e) G.marked = null;
  }

  function updateEnts(dt) {
    for (var i = G.ents.length - 1; i >= 0; i--) {
      var e = G.ents[i];
      e.age += dt;
      e.alpha = Math.min(1, e.alpha + dt * 2.4);
      e.hitFlash = Math.max(0, e.hitFlash - dt * 3);
      if (e.stun > 0) {
        e.stun -= dt;
        continue;
      }
      var dx = L.cx - e.x,
        dy = L.cy - e.y;
      var d0 = Math.sqrt(dx * dx + dy * dy) || 1;
      var vx = dx / d0,
        vy = dy / d0;
      if (e.T.weave) {
        var wig = Math.sin(G.t * 2.6 + e.ph) * e.weave * 0.55;
        var px = -vy,
          py = vx;
        vx += px * wig;
        vy += py * wig;
        var vl = Math.sqrt(vx * vx + vy * vy) || 1;
        vx /= vl;
        vy /= vl;
      }
      e.x += vx * e.speed * dt;
      e.y += vy * e.speed * dt;
      if (dist(e.x, e.y, L.cx, L.cy) <= L.r - e.r * 0.3) breach(e);
    }
  }

  /* ---------- tracing ---------- */

  function startTrace(x, y) {
    if (G.fizzleT > 0) {
      setHint("THE NAME STILL RESISTS", true);
      Snd.softErr();
      return;
    }
    var e = G.marked;
    if (!e || e.dead) {
      setHint("MARK A VISITOR FIRST", false);
      Snd.softErr();
      return;
    }
    if (G.trace.on) return;
    if (dist(x, y, e.sxp[0], e.syp[0]) > L.lockR * 1.6) {
      setHint("START AT THE GLOWING SEAL", false);
      Snd.softErr();
      return;
    }
    G.trace.on = true;
    G.trace.i = 0;
    G.trace.ent = e;
    G.trace.pts = [{ x: x, y: y }];
    Snd.lock(0);
    for (var i = 0; i < 8; i++) {
      var a = rnd(0, TAU),
        sp = rnd(20, 70);
      addPart(
        e.sxp[0],
        e.syp[0],
        Math.cos(a) * sp,
        Math.sin(a) * sp,
        rnd(0.8, 1.8),
        COL.goldHi,
        rnd(0.25, 0.5),
        40,
        "dot",
      );
    }
  }

  function moveTrace(x, y) {
    if (!G.trace.on) return;
    var e = G.trace.ent;
    if (!e || e.dead || e !== G.marked) {
      endTrace();
      return;
    }
    var tr = G.trace;
    var prev = tr.pts[tr.pts.length - 1];
    if (dist(x, y, prev.x, prev.y) > 1.5) tr.pts.push({ x: x, y: y });
    if (tr.pts.length > 220) tr.pts.shift();
    var nx = e.sxp[tr.i + 1],
      ny = e.syp[tr.i + 1];
    if (nx === undefined) {
      completeSigil();
      return;
    }
    var nearNode = dist(x, y, nx, ny) <= L.lockR;
    var crossed = segDist(nx, ny, prev.x, prev.y, x, y) <= L.lockR * 0.85;
    if (nearNode || crossed) {
      tr.i++;
      Snd.lock(tr.i);
      for (var i = 0; i < 7; i++) {
        var a = rnd(0, TAU),
          sp = rnd(16, 60);
        addPart(
          nx,
          ny,
          Math.cos(a) * sp,
          Math.sin(a) * sp,
          rnd(0.7, 1.7),
          COL.goldHi,
          rnd(0.2, 0.45),
          40,
          "dot",
        );
      }
      addRing(nx, ny, 3, 46, 0.32, COL.gold);
      if (tr.i >= e.sxp.length - 1) completeSigil();
      return;
    }
    if (
      segDist(x, y, e.sxp[tr.i], e.syp[tr.i], nx, ny) > L.devR &&
      dist(x, y, nx, ny) > L.devR
    ) {
      fizzle(x, y);
    }
  }

  function endTrace() {
    G.trace.on = false;
    G.trace.i = 0;
    G.trace.pts = [];
    G.trace.ent = null;
  }

  function fizzle(x, y) {
    for (var i = 0; i < 12; i++) {
      var a = rnd(0, TAU),
        sp = rnd(20, 90);
      addPart(
        x,
        y,
        Math.cos(a) * sp,
        Math.sin(a) * sp,
        rnd(0.8, 2),
        COL.bloodHi,
        rnd(0.25, 0.55),
        50,
        "dot",
      );
    }
    endTrace();
    G.fizzleT = 0.62;
    G.fizzleMsg = pick(FIZZLE_LINES);
    G.chain = 0;
    G.flash = 0.25;
    G.flashCol = COL.blood;
    G.shake = Math.max(G.shake, 8);
    G.hitstop = Math.max(G.hitstop, 0.045);
    setHint(G.fizzleMsg, true);
    Snd.fizzle();
  }

  function completeSigil() {
    var e = G.trace.ent;
    endTrace();
    if (!e || e.dead) return;
    var mult = 1 + 0.12 * Math.min(G.chain, 20);
    var pts = Math.round(e.T.pts * mult * (1 + (G.rite - 1) * 0.025));
    G.score += pts;
    G.chain++;
    G.bestChain = Math.max(G.bestChain, G.chain);
    G.circlePulse = 1;
    G.hitstop = 0.055;
    G.flash = 0.28;
    G.flashCol = COL.gold;
    G.shake = Math.max(G.shake, 6);
    Snd.complete();
    burstSeal(e);
    floatText(e.x, e.y - e.r - 14, "+" + pts, COL.goldHi);
    e.hp--;
    if (e.hp <= 0) {
      e.dead = true;
      G.unmade++;
      burstBanish(e);
      if (e.T.heal) healWard();
      Snd.banish(e.type);
      removeEnt(e);
      if (G.chain > 0 && G.chain % 5 === 0) ringBell();
    } else {
      e.hitFlash = 1;
      e.stun = 0.35;
      e.sigil = makeSigil(sigilLen(e.type));
      fitSigil(e);
      G.marked = e;
      Snd.crack();
      burstCrack(e);
    }
    if (!G.marked) setMark(nearestEntity(), true);
  }

  function healWard() {
    if (G.wards < G.wardsMax) {
      G.wards++;
      Snd.heal();
      G.flash = 0.22;
      G.flashCol = COL.gold;
      toast("THE VOTIVE GIVES A FLAME BACK");
      addRing(L.cx, L.cy, L.r, 120, 0.7, COL.gold);
    }
  }

  function ringBell() {
    Snd.bell();
    G.shock = 1;
    G.circlePulse = 1;
    for (var i = 0; i < G.ents.length; i++) {
      var e = G.ents[i];
      var d = dist(e.x, e.y, L.cx, L.cy) || 1;
      e.x += ((e.x - L.cx) / d) * 54;
      e.y += ((e.y - L.cy) / d) * 54;
      e.stun = Math.max(e.stun, 0.9);
    }
    toast("THE BELL ANSWERS · CHAIN " + G.chain);
  }

  function breach(e) {
    if (e.dead) return;
    e.dead = true;
    burstBreach(e);
    removeEnt(e);
    G.wards--;
    G.chain = 0;
    G.shake = 18;
    G.flash = 0.6;
    G.flashCol = COL.blood;
    G.hitstop = 0.12;
    G.circlePulse = 1;
    Snd.breach();
    floatText(e.x, e.y - e.r, "-1 FLAME", COL.bloodHi);
    if (G.wards <= 0) {
      G.wards = 0;
      G.dying = 1;
      G.shake = 24;
      G.flash = 0.85;
      G.hintT = 0;
    }
  }

  /* ---------- effects ---------- */

  function burstSeal(e) {
    for (var i = 0; i < 16; i++) {
      var a = rnd(0, TAU),
        sp = rnd(40, 160);
      addPart(
        e.x,
        e.y,
        Math.cos(a) * sp,
        Math.sin(a) * sp - 20,
        rnd(1, 2.4),
        i % 3 ? COL.gold : COL.goldHi,
        rnd(0.35, 0.7),
        60,
        "dot",
      );
    }
    addRing(e.x, e.y, 4, 96, 0.45, COL.gold);
  }

  function burstBanish(e) {
    var T = e.T,
      i,
      a,
      sp;
    var n = e.type === "mourner" ? 26 : 20;
    for (i = 0; i < n; i++) {
      a = rnd(0, TAU);
      sp = rnd(30, 170);
      addPart(
        e.x,
        e.y,
        Math.cos(a) * sp,
        Math.sin(a) * sp,
        rnd(1, 2.6),
        T.col,
        rnd(0.4, 0.9),
        90,
        "dot",
      );
    }
    if (e.type === "wisp") {
      for (i = 0; i < 10; i++)
        addPart(
          e.x + rnd(-6, 6),
          e.y + rnd(-6, 6),
          rnd(-14, 14),
          rnd(-50, -18),
          rnd(0.7, 1.6),
          T.col,
          rnd(0.6, 1.1),
          -26,
          "mote",
        );
    } else if (e.type === "shade") {
      for (i = 0; i < 8; i++)
        addPart(
          e.x + rnd(-10, 10),
          e.y + rnd(-10, 10),
          rnd(-22, 22),
          rnd(-34, -8),
          rnd(12, 26),
          "176,107,255",
          rnd(0.7, 1.3),
          -8,
          "smoke",
        );
    } else if (e.type === "moth") {
      for (i = 0; i < 12; i++)
        addPart(
          e.x + rnd(-8, 8),
          e.y + rnd(-8, 8),
          rnd(-40, 40),
          rnd(-60, -16),
          rnd(1.5, 3),
          i % 2 ? COL.goldHi : COL.bone,
          rnd(0.5, 1),
          -34,
          "shard",
        );
    } else if (e.type === "mourner") {
      for (i = 0; i < 12; i++)
        addPart(
          e.x + rnd(-8, 8),
          e.y + rnd(-10, 4),
          rnd(-70, 70),
          rnd(-90, -20),
          rnd(1.5, 3.4),
          COL.bone,
          rnd(0.5, 1),
          240,
          "shard",
        );
      for (i = 0; i < 8; i++)
        addPart(
          e.x,
          e.y,
          rnd(-50, 50),
          rnd(-70, 20),
          rnd(1, 2.2),
          COL.bloodHi,
          rnd(0.4, 0.8),
          80,
          "dot",
        );
    } else {
      for (i = 0; i < 18; i++)
        addPart(
          e.x,
          e.y,
          rnd(-40, 40),
          rnd(-70, -10),
          rnd(1, 2.2),
          i % 3 ? COL.gold : COL.goldHi,
          rnd(0.5, 1),
          -14,
          "dot",
        );
    }
    addRing(e.x, e.y, 5, 150, 0.55, T.col);
  }

  function burstCrack(e) {
    for (var i = 0; i < 10; i++)
      addPart(
        e.x,
        e.y,
        rnd(-60, 60),
        rnd(-70, 20),
        rnd(1.2, 2.6),
        COL.bone,
        rnd(0.35, 0.7),
        160,
        "shard",
      );
    addRing(e.x, e.y, e.r * 0.6, 90, 0.4, COL.bone);
  }

  function burstBreach(e) {
    var i;
    for (i = 0; i < 24; i++)
      addPart(
        e.x,
        e.y,
        rnd(-90, 90),
        rnd(-90, 30),
        rnd(1, 3),
        i % 3 ? COL.bloodHi : COL.blood,
        rnd(0.4, 0.9),
        110,
        "dot",
      );
    for (i = 0; i < 7; i++)
      addPart(
        e.x + rnd(-8, 8),
        e.y + rnd(-8, 8),
        rnd(-16, 16),
        rnd(-40, -6),
        rnd(14, 30),
        "60,20,30",
        rnd(0.6, 1.2),
        -6,
        "smoke",
      );
    addRing(e.x, e.y, 6, 200, 0.7, COL.bloodHi);
  }

  /* ---------- run control ---------- */

  function startRun() {
    var d = DIFFS[G.diffKey];
    G.state = "playing";
    G.t = 0;
    G.rite = 1;
    G.shownRite = 1;
    G.score = 0;
    G.chain = 0;
    G.bestChain = 0;
    G.unmade = 0;
    G.wardsMax = d.wards;
    G.wards = d.wards;
    G.ents = [];
    G.marked = null;
    G.pid = null;
    G.trace.on = false;
    G.trace.i = 0;
    G.trace.pts = [];
    G.trace.ent = null;
    G.spawnT = 1.2;
    G.votiveCd = 12;
    G.ambT = rnd(3, 7);
    G.dying = 0;
    G.hitstop = 0;
    G.shake = 0;
    G.flash = 0;
    G.shock = 0;
    G.circlePulse = 0;
    G.fizzleT = 0;
    G.fizzleMsg = "";
    G.lowWarned = false;
    G.toastT = 0;
    G.hintT = 0;
    AMB.parts = [];
    AMB.rings = [];
    AMB.texts = [];
    rebuildWards();
    setState("playing");
    setHint("TRACE THE MARKED NAME — START AT THE GLOWING SEAL", false);
    toast("THE CIRCLE IS DRAWN · RITE I");
    Snd.start();
    syncHud();
  }

  function endRun() {
    if (G.state === "over") return;
    G.state = "over";
    G.dying = 0;
    G.pid = null;
    if (G.trace.on) endTrace();
    var prev = bests[G.diffKey] || 0;
    var rec = G.score > prev;
    if (rec) {
      bests[G.diffKey] = G.score;
      store("hexwright.best", bests);
    }
    $("rScore").textContent = String(G.score);
    $("rRite").textContent = toRoman(Math.max(1, G.rite));
    $("rUnmade").textContent = String(G.unmade);
    $("rChain").textContent = String(G.bestChain);
    $("rBest").textContent = String(bests[G.diffKey] || 0);
    $("rRecord").hidden = !rec;
    $("rLede").textContent = pick(RESULT_LEDE);
    setState("over");
    refreshMenu();
    if (rec) Snd.record();
    else Snd.over();
  }

  function toMenu() {
    G.state = "menu";
    G.dying = 0;
    G.pid = null;
    G.trace.on = false;
    G.trace.i = 0;
    G.trace.pts = [];
    G.trace.ent = null;
    G.ents = [];
    G.marked = null;
    G.rite = 1;
    G.score = 0;
    G.chain = 0;
    G.bestChain = 0;
    G.unmade = 0;
    G.wardsMax = DIFFS[G.diffKey].wards;
    G.wards = G.wardsMax;
    G.hintT = 0;
    G.toastT = 0;
    G.flash = 0;
    G.shake = 0;
    G.shock = 0;
    G.circlePulse = 0;
    G.fizzleT = 0;
    G.hitstop = 0;
    rebuildWards();
    setState("menu");
    refreshMenu();
    Snd.ui();
  }

  function pauseGame() {
    if (G.state !== "playing" || G.dying > 0) return;
    G.state = "paused";
    if (G.trace.on) endTrace();
    G.pid = null;
    $("pScore").textContent = String(G.score);
    $("pRite").textContent = toRoman(Math.max(1, G.rite));
    $("pChain").textContent = String(G.chain);
    $("pUnmade").textContent = String(G.unmade);
    setState("paused");
    Snd.ui();
  }

  function resumeGame() {
    if (G.state !== "paused") return;
    G.state = "playing";
    setState("playing");
    Snd.ui();
  }

  /* ---------- DOM plumbing ---------- */

  function ov(id, on) {
    var el = $(id);
    el.classList.toggle("on", on);
    el.setAttribute("aria-hidden", on ? "false" : "true");
    if (on && document.activeElement && document.activeElement.blur) {
      document.activeElement.blur();
    }
  }

  function setState(s) {
    document.body.setAttribute("data-state", s);
    ov("menu", s === "menu");
    ov("pause", s === "paused");
    ov("result", s === "over");
    btnPause.setAttribute("data-paused", s === "paused" ? "true" : "false");
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("on");
    G.toastT = 2.6;
  }

  function setHint(text, alert) {
    G.hintText = text;
    G.hintT = 2.8;
    G.hintAlert = !!alert;
  }

  function rebuildWards() {
    wardVal.innerHTML = "";
    G.pips = [];
    for (var i = 0; i < G.wardsMax; i++) {
      var el = document.createElement("i");
      wardVal.appendChild(el);
      G.pips.push(el);
    }
    G._wards = -1;
  }

  function toRoman(n) {
    var map = [
      [50, "L"],
      [40, "XL"],
      [10, "X"],
      [9, "IX"],
      [5, "V"],
      [4, "IV"],
      [1, "I"],
    ];
    var s = "";
    for (var i = 0; i < map.length; i++) {
      while (n >= map[i][0]) {
        s += map[i][1];
        n -= map[i][0];
      }
    }
    return s || "I";
  }

  function refreshMenu() {
    var keys = ["novice", "adept", "oracle"];
    for (var i = 0; i < keys.length; i++) {
      var el = document.querySelector('.diff[data-diff="' + keys[i] + '"]');
      if (!el) continue;
      el.setAttribute("aria-pressed", keys[i] === G.diffKey ? "true" : "false");
      var em = el.querySelector("em");
      if (em) {
        var b = bests[keys[i]] || 0;
        em.textContent = b ? "BEST " + b : "NO RITE YET";
      }
    }
    if (G.state === "menu") {
      G.wardsMax = DIFFS[G.diffKey].wards;
      G.wards = G.wardsMax;
      rebuildWards();
    }
  }

  function syncHud() {
    if (G._rite !== G.rite) {
      riteVal.textContent = toRoman(Math.max(1, G.rite));
      G._rite = G.rite;
    }
    if (G._score !== G.score) {
      scoreVal.textContent = String(G.score);
      G._score = G.score;
    }
    if (G._chain !== G.chain) {
      var mult = 1 + 0.12 * Math.min(G.chain, 20);
      comboVal.textContent = "\u00d7" + mult.toFixed(1);
      comboG.classList.toggle("hide", G.chain < 1);
      G._chain = G.chain;
    }
    if (G._wards !== G.wards) {
      for (var i = 0; i < G.pips.length; i++)
        G.pips[i].className = i < G.wards ? "" : "off";
      G._wards = G.wards;
    }
    var bs = bests[G.diffKey] || 0;
    var bkey = G.diffKey + ":" + bs;
    if (G._best !== bkey) {
      bestVal.textContent = String(bs);
      G._best = bkey;
    }
  }

  /* ---------- update ---------- */

  function onRite() {
    toast("RITE " + toRoman(G.rite) + " \u2014 " + pick(RITE_LINES));
    Snd.wave();
  }

  function update(dt) {
    G.dt = dt;
    G.shake = Math.max(0, G.shake - dt * 28);
    G.flash = Math.max(0, G.flash - dt * 2.2);
    G.shock = Math.max(0, G.shock - dt * 1.3);
    G.circlePulse = Math.max(0, G.circlePulse - dt * 2.4);
    if (G.fizzleT > 0) G.fizzleT = Math.max(0, G.fizzleT - dt);
    updateAmbient(dt);
    if (G.toastT > 0) {
      G.toastT -= dt;
      if (G.toastT <= 0) toastEl.classList.remove("on");
    }
    if (G.hintT > 0) G.hintT -= dt;
    if (G.state !== "playing") return;
    if (G.dying > 0) {
      G.dying -= dt;
      if (G.dying <= 0) endRun();
      return;
    }
    if (G.hitstop > 0) {
      G.hitstop -= dt;
      return;
    }
    G.t += dt;
    var rite = 1 + Math.floor(G.t / 20);
    if (rite !== G.shownRite) {
      G.rite = rite;
      G.shownRite = rite;
      onRite();
    }
    G.spawnT -= dt;
    if (G.spawnT <= 0 && G.ents.length < 8) {
      spawn(spawnType());
      var d = DIFFS[G.diffKey];
      G.spawnT =
        Math.max(d.spawnMin, d.spawnBase * Math.pow(0.94, G.rite - 1)) *
        rnd(0.72, 1.28);
    }
    G.votiveCd = Math.max(0, G.votiveCd - dt);
    updateEnts(dt);
    if (!G.marked || G.marked.dead) setMark(nearestEntity(), true);
    if (G.wards === 1 && !G.lowWarned) {
      G.lowWarned = true;
      setHint("ONE FLAME LEFT", true);
    }
    if (G.wards > 1) G.lowWarned = false;
  }

  /* ---------- render ---------- */

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function diamondPath(x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.lineTo(x + s, y);
    ctx.lineTo(x, y + s);
    ctx.lineTo(x - s, y);
    ctx.closePath();
  }

  function drawBg() {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0b0609");
    g.addColorStop(0.55, "#150b13");
    g.addColorStop(1, "#080407");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    var rg = ctx.createRadialGradient(
      L.cx,
      L.cy,
      0,
      L.cx,
      L.cy,
      Math.max(W, L.arenaH) * 0.62,
    );
    rg.addColorStop(0, "rgba(140,36,60,.13)");
    rg.addColorStop(0.45, "rgba(80,24,72,.05)");
    rg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
  }

  function drawSmoke() {
    ctx.save();
    for (var i = 0; i < AMB.smoke.length; i++) {
      var s = AMB.smoke[i];
      var g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
      g.addColorStop(0, "rgba(" + s.col + "," + s.a + ")");
      g.addColorStop(1, "rgba(" + s.col + ",0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawMotes() {
    ctx.save();
    for (var i = 0; i < AMB.motes.length; i++) {
      var m = AMB.motes[i];
      ctx.globalAlpha =
        0.14 + 0.24 * (0.5 + 0.5 * Math.sin(G.at * m.sp + m.ph));
      ctx.fillStyle = m.col;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCircle() {
    var R = L.r;
    ctx.save();
    ctx.translate(L.cx, L.cy);
    ctx.strokeStyle = "rgba(232,196,106,.52)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = "rgba(232,196,106,.16)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, R - 9, 0, TAU);
    ctx.stroke();
    ctx.save();
    ctx.rotate(G.at * 0.06);
    ctx.setLineDash([3, 9]);
    ctx.strokeStyle = "rgba(232,196,106,.26)";
    ctx.beginPath();
    ctx.arc(0, 0, R + 8, 0, TAU);
    ctx.stroke();
    ctx.restore();
    var i, a;
    for (i = 0; i < 24; i++) {
      a = (i * TAU) / 24;
      var len = i % 3 === 0 ? 7 : 3.5;
      ctx.strokeStyle =
        i % 3 === 0 ? "rgba(232,196,106,.4)" : "rgba(232,196,106,.2)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (R - 9), Math.sin(a) * (R - 9));
      ctx.lineTo(Math.cos(a) * (R - 9 - len), Math.sin(a) * (R - 9 - len));
      ctx.stroke();
    }
    ctx.save();
    ctx.rotate(-G.at * 0.03);
    ctx.strokeStyle = "rgba(179,24,42,.22)";
    ctx.lineWidth = 1;
    for (i = 0; i < 6; i++) {
      a = (i * TAU) / 6 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * R * 0.22, Math.sin(a) * R * 0.22);
      ctx.lineTo(
        Math.cos(a + (TAU / 6) * 2) * R * 0.22,
        Math.sin(a + (TAU / 6) * 2) * R * 0.22,
      );
      ctx.stroke();
    }
    ctx.restore();
    var mg = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.34);
    mg.addColorStop(0, "rgba(2,1,3,.96)");
    mg.addColorStop(0.7, "rgba(10,3,8,.86)");
    mg.addColorStop(1, "rgba(20,6,16,0)");
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.34, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgba(232,196,106,.18)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.34, 0, TAU);
    ctx.stroke();
    if (G.circlePulse > 0) {
      ctx.globalAlpha = G.circlePulse * 0.5;
      ctx.strokeStyle = COL.goldHi;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, R - 2 - (1 - G.circlePulse) * 16, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawCandles() {
    var n = Math.max(1, G.wardsMax);
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + (i * TAU) / n;
      var x = L.cx + Math.cos(a) * L.r;
      var y = L.cy + Math.sin(a) * L.r;
      ctx.save();
      ctx.fillStyle = "rgba(239,230,210,.72)";
      ctx.fillRect(x - 2.5, y - 3, 5, 10);
      ctx.fillStyle = "rgba(232,196,106,.75)";
      ctx.fillRect(x - 4.5, y + 6, 9, 2);
      if (i < G.wards) {
        var fg = ctx.createRadialGradient(x, y - 9, 0, x, y - 9, 14);
        fg.addColorStop(0, "rgba(255,233,168,.55)");
        fg.addColorStop(0.45, "rgba(232,160,60,.2)");
        fg.addColorStop(1, "rgba(232,160,60,0)");
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(x, y - 9, 14, 0, TAU);
        ctx.fill();
        var sway = Math.sin(G.at * 8 + i * 1.7) * 1.3;
        ctx.fillStyle = "#ffe9a8";
        ctx.beginPath();
        ctx.moveTo(x + sway * 0.4, y - 16 - Math.sin(G.at * 13 + i) * 0.8);
        ctx.bezierCurveTo(x + 4, y - 10, x + 3.2, y - 5, x, y - 4);
        ctx.bezierCurveTo(
          x - 3.2,
          y - 5,
          x - 4,
          y - 10,
          x + sway * 0.4,
          y - 16,
        );
        ctx.fill();
      } else {
        ctx.strokeStyle = "rgba(160,150,140,.22)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y - 5);
        ctx.bezierCurveTo(
          x + Math.sin(G.at * 2 + i) * 4,
          y - 14,
          x - 3,
          y - 20,
          x + 2,
          y - 27,
        );
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawShock() {
    if (G.shock <= 0) return;
    var p = 1 - G.shock;
    ctx.save();
    ctx.globalAlpha = G.shock * 0.55;
    ctx.strokeStyle = COL.goldHi;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(L.cx, L.cy, L.r + p * Math.max(W, L.arenaH) * 0.55, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  function drawWispEnt(e) {
    var r = e.r;
    var bob = Math.sin(G.at * 3 + e.ph) * 1.6;
    ctx.save();
    ctx.translate(0, bob);
    ctx.strokeStyle = "rgba(143,240,198,.3)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-1, r * 0.6);
    ctx.quadraticCurveTo(-r * 0.7, r * 1.4, -r * 0.1, r * 1.9);
    ctx.stroke();
    ctx.fillStyle = "rgba(16,52,46,.9)";
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r * 0.9, -r * 0.35, r * 0.7, r * 0.55, 0, r * 0.75);
    ctx.bezierCurveTo(-r * 0.7, r * 0.55, -r * 0.9, -r * 0.35, 0, -r);
    ctx.fill();
    ctx.fillStyle = e.T.col;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.05, r * 0.34, r * 0.5, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = e.T.eye;
    ctx.beginPath();
    ctx.arc(0, -r * 0.18, 1.4, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawShadeEnt(e) {
    var r = e.r;
    var sway = Math.sin(G.at * 1.6 + e.ph);
    ctx.save();
    ctx.translate(sway * 1.5, 0);
    ctx.fillStyle = "#160a1e";
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r * 0.82, -r * 0.5, r * 0.72, r * 0.5, r * 0.42, r);
    ctx.lineTo(r * 0.18, r * 0.72);
    ctx.lineTo(0, r * 1.04);
    ctx.lineTo(-r * 0.18, r * 0.72);
    ctx.lineTo(-r * 0.42, r);
    ctx.bezierCurveTo(-r * 0.72, r * 0.5, -r * 0.82, -r * 0.5, 0, -r);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(176,107,255,.32)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, -r * 0.16, r * 0.44, Math.PI * 1.04, Math.PI * 1.96);
    ctx.stroke();
    ctx.fillStyle = e.T.eye;
    ctx.shadowColor = e.T.col;
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.ellipse(-r * 0.18, -r * 0.15, r * 0.11, r * 0.055, -0.2, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(r * 0.18, -r * 0.15, r * 0.11, r * 0.055, 0.2, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawMothEnt(e) {
    var r = e.r;
    var flap = 0.35 + 0.65 * Math.abs(Math.sin(G.at * 7 + e.ph));
    ctx.save();
    ctx.rotate(Math.sin(G.at * 1.5 + e.ph) * 0.08);
    for (var s = -1; s <= 1; s += 2) {
      ctx.save();
      ctx.scale(s, 1);
      ctx.fillStyle = "rgba(216,203,168,.22)";
      ctx.strokeStyle = "rgba(232,196,106,.42)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(r * 0.55, -r * 0.16, r * 0.62, r * 0.34 * flap, -0.5, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(r * 0.42, r * 0.32, r * 0.4, r * 0.24 * flap, 0.3, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = "#241a10";
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.16, r * 0.5, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = e.T.eye;
    ctx.shadowColor = e.T.eye;
    ctx.shadowBlur = 5;
    ctx.beginPath();
    ctx.arc(0, -r * 0.52, r * 0.1, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgba(232,196,106,.5)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-1, -r * 0.6);
    ctx.quadraticCurveTo(-r * 0.3, -r * 0.92, -r * 0.42, -r * 0.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(1, -r * 0.6);
    ctx.quadraticCurveTo(r * 0.3, -r * 0.92, r * 0.42, -r * 0.8);
    ctx.stroke();
    ctx.restore();
  }

  function drawMournerEnt(e) {
    var r = e.r;
    var sway = Math.sin(G.at * 1.1 + e.ph) * 0.8;
    ctx.save();
    ctx.translate(sway, 0);
    ctx.fillStyle = "#1a1114";
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.15);
    ctx.bezierCurveTo(r * 0.8, -r * 0.75, r, r * 0.7, r * 0.55, r * 1.15);
    ctx.quadraticCurveTo(0, r * 0.95, -r * 0.55, r * 1.15);
    ctx.bezierCurveTo(-r, r * 0.7, -r * 0.8, -r * 0.75, 0, -r * 1.15);
    ctx.fill();
    ctx.strokeStyle = "rgba(107,85,96,.7)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, -r * 0.1);
    ctx.quadraticCurveTo(0, r * 0.15, r * 0.45, -r * 0.1);
    ctx.stroke();
    ctx.fillStyle = "#e6dcc6";
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.55, r * 0.3, r * 0.38, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#12080e";
    ctx.beginPath();
    ctx.ellipse(-r * 0.11, -r * 0.6, r * 0.075, r * 0.1, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(r * 0.11, -r * 0.6, r * 0.075, r * 0.1, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#c8203a";
    ctx.shadowColor = "#c8203a";
    ctx.shadowBlur = 5;
    ctx.beginPath();
    ctx.arc(-r * 0.11, -r * 0.6, r * 0.03, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(r * 0.11, -r * 0.6, r * 0.03, 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(18,8,14,.6)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-r * 0.08, -r * 0.4);
    ctx.lineTo(r * 0.08, -r * 0.4);
    ctx.stroke();
    ctx.restore();
  }

  function drawVotiveEnt(e) {
    var r = e.r;
    var bob = Math.sin(G.at * 2 + e.ph) * 1.2;
    ctx.save();
    ctx.translate(0, bob);
    ctx.fillStyle = "#efe6d2";
    ctx.fillRect(-r * 0.22, -r * 0.2, r * 0.44, r * 0.95);
    ctx.fillStyle = "rgba(232,196,106,.9)";
    ctx.fillRect(-r * 0.3, r * 0.7, r * 0.6, r * 0.16);
    var fg = ctx.createRadialGradient(0, -r * 0.55, 0, 0, -r * 0.55, r * 1.15);
    fg.addColorStop(0, "rgba(255,233,168,.75)");
    fg.addColorStop(0.4, "rgba(255,180,61,.26)");
    fg.addColorStop(1, "rgba(255,180,61,0)");
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(0, -r * 0.55, r * 1.15, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#ffe9a8";
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.98);
    ctx.bezierCurveTo(r * 0.3, -r * 0.55, r * 0.22, -r * 0.25, 0, -r * 0.18);
    ctx.bezierCurveTo(-r * 0.22, -r * 0.25, -r * 0.3, -r * 0.55, 0, -r * 0.98);
    ctx.fill();
    ctx.restore();
  }

  function drawEnt(e) {
    var a = e.alpha * (e.stun > 0 ? 0.55 : 1);
    if (a <= 0.01) return;
    var r = e.r;
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.globalAlpha = a;
    if (e === G.marked) {
      ctx.strokeStyle = "rgba(255,233,168,.62)";
      ctx.lineWidth = 1.1;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, r + 11 + Math.sin(G.at * 3) * 1.5, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = "rgba(" + e.T.aura + ",0.075)";
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.3, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(" + e.T.aura + ",0.11)";
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.45, 0, TAU);
    ctx.fill();
    if (e.type === "wisp") drawWispEnt(e);
    else if (e.type === "shade") drawShadeEnt(e);
    else if (e.type === "moth") drawMothEnt(e);
    else if (e.type === "mourner") drawMournerEnt(e);
    else drawVotiveEnt(e);
    if (e.hitFlash > 0) {
      ctx.globalAlpha = a * e.hitFlash * 0.85;
      ctx.fillStyle = "#fff6d8";
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.1, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    if (e.hp > 1) {
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = COL.bone;
      for (var k = 0; k < e.hp; k++) {
        diamondPath(e.x - (e.hp - 1) * 4 + k * 8, e.y - r - 16, 2.4);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawParts() {
    ctx.save();
    for (var i = 0; i < AMB.parts.length; i++) {
      var p = AMB.parts[i];
      var a = clamp(1 - p.t / p.life, 0, 1);
      if (p.kind === "smoke") {
        ctx.globalAlpha = a * 0.32;
        ctx.fillStyle = "rgba(" + p.col + ",1)";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, TAU);
        ctx.fill();
      } else if (p.kind === "shard") {
        ctx.globalAlpha = a;
        ctx.fillStyle = p.col;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillRect(-p.r, -p.r * 0.35, p.r * 2, p.r * 0.7);
        ctx.restore();
      } else if (p.kind === "mote") {
        ctx.globalAlpha = a * 0.9;
        ctx.fillStyle = p.col;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = a * 0.25;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 2.4, 0, TAU);
        ctx.fill();
      } else {
        ctx.globalAlpha = a;
        ctx.fillStyle = p.col;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawRings() {
    ctx.save();
    for (var i = 0; i < AMB.rings.length; i++) {
      var r = AMB.rings[i];
      ctx.globalAlpha = clamp(1 - r.t / r.life, 0, 1) * 0.6;
      ctx.strokeStyle = r.col;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(r.x, r.y, Math.max(1, r.r), 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTexts() {
    ctx.save();
    ctx.font = '600 15px "Cinzel", "Times New Roman", serif';
    ctx.textAlign = "center";
    for (var i = 0; i < AMB.texts.length; i++) {
      var t = AMB.texts[i];
      ctx.globalAlpha = clamp(1 - t.t / t.life, 0, 1);
      ctx.fillStyle = t.col;
      ctx.fillText(t.txt, t.x, t.y);
    }
    ctx.restore();
  }

  function drawVignette() {
    var g = ctx.createRadialGradient(
      W / 2,
      L.arenaH * 0.5,
      Math.min(W, L.arenaH) * 0.34,
      W / 2,
      L.arenaH * 0.5,
      Math.max(W, L.arenaH) * 0.8,
    );
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(3,1,4,.62)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function drawBrackets(x, y, w, h, len) {
    ctx.strokeStyle = "rgba(232,196,106,.45)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y + len);
    ctx.lineTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.moveTo(x + w - len, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + len);
    ctx.moveTo(x + w, y + h - len);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + w - len, y + h);
    ctx.moveTo(x + len, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + h - len);
    ctx.stroke();
  }

  function drawSigil(e) {
    var n = e.sxp.length;
    if (n < 2) return;
    var tracing = G.trace.on && G.trace.ent === e;
    var li = tracing ? G.trace.i : -1;
    var i, k;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (i = 0; i < n - 1; i++) {
      var done = tracing && i < li;
      var current = tracing && i === li;
      if (done) {
        ctx.strokeStyle = "rgba(255,233,168,.95)";
        ctx.lineWidth = 2.6;
        ctx.shadowColor = "rgba(232,196,106,.8)";
        ctx.shadowBlur = 8;
      } else if (current) {
        var pu = 0.52 + 0.36 * Math.sin(G.at * 7);
        ctx.strokeStyle = "rgba(255,233,168," + pu.toFixed(3) + ")";
        ctx.lineWidth = 1.9;
        ctx.shadowColor = "rgba(232,196,106,.6)";
        ctx.shadowBlur = 5;
      } else {
        ctx.strokeStyle = "rgba(232,196,106,.16)";
        ctx.lineWidth = 1.1;
        ctx.shadowBlur = 0;
      }
      ctx.beginPath();
      ctx.moveTo(e.sxp[i], e.syp[i]);
      ctx.lineTo(e.sxp[i + 1], e.syp[i + 1]);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    for (i = 0; i < n; i++) {
      var locked = tracing ? i <= li : i === 0;
      var next = tracing ? i === li + 1 : i === 1;
      var start = i === 0;
      var s = start ? 5.2 : 3.6;
      if (locked) {
        ctx.fillStyle = "rgba(255,233,168,.95)";
        ctx.shadowColor = "rgba(232,196,106,.9)";
        ctx.shadowBlur = 8;
        diamondPath(e.sxp[i], e.syp[i], s);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (next) {
        var pu2 = 0.55 + 0.4 * Math.sin(G.at * 8);
        ctx.strokeStyle = "rgba(232,196,106,.14)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(e.sxp[i], e.syp[i], L.lockR, 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,233,168," + pu2.toFixed(3) + ")";
        ctx.lineWidth = 1.6;
        diamondPath(e.sxp[i], e.syp[i], s + 1.4);
        ctx.stroke();
      } else {
        ctx.strokeStyle = "rgba(232,196,106,.32)";
        ctx.lineWidth = 1;
        diamondPath(e.sxp[i], e.syp[i], s);
        ctx.stroke();
      }
      if (start) {
        ctx.strokeStyle = "rgba(255,233,168,.55)";
        ctx.lineWidth = 1;
        var hr = 11 + Math.sin(G.at * 4) * 1.5;
        ctx.beginPath();
        ctx.arc(e.sxp[i], e.syp[i], hr, 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = "rgba(232,196,106,.25)";
        ctx.beginPath();
        ctx.arc(e.sxp[i], e.syp[i], hr + 4, 0, TAU);
        ctx.stroke();
      }
    }
    var ax = e.sxp[n - 2],
      ay = e.syp[n - 2];
    var bx = e.sxp[n - 1],
      by = e.syp[n - 1];
    var dx = bx - ax,
      dy = by - ay;
    var dl = Math.sqrt(dx * dx + dy * dy) || 1;
    var px = (-dy / dl) * 6,
      py = (dx / dl) * 6;
    ctx.strokeStyle = "rgba(255,233,168,.8)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx + px, by + py);
    ctx.lineTo(bx - px, by - py);
    ctx.stroke();
    if (tracing && G.trace.pts.length > 1) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(L.inner.x - 4, L.inner.y - 4, L.inner.w + 8, L.inner.h + 8);
      ctx.clip();
      ctx.strokeStyle = "rgba(255,233,168,.95)";
      ctx.lineWidth = 2.2;
      ctx.shadowColor = "rgba(232,196,106,.9)";
      ctx.shadowBlur = 9;
      ctx.beginPath();
      ctx.moveTo(G.trace.pts[0].x, G.trace.pts[0].y);
      for (k = 1; k < G.trace.pts.length; k++)
        ctx.lineTo(G.trace.pts[k].x, G.trace.pts[k].y);
      ctx.stroke();
      ctx.restore();
      var lp = G.trace.pts[G.trace.pts.length - 1];
      ctx.strokeStyle = "rgba(255,233,168,.75)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(lp.x, lp.y, 8, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(lp.x - 3, lp.y);
      ctx.lineTo(lp.x + 3, lp.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(lp.x, lp.y - 3);
      ctx.lineTo(lp.x, lp.y + 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSlate() {
    var s = L.slate,
      e = G.marked;
    var sh = 0;
    if (G.fizzleT > 0) sh = Math.sin(G.at * 90) * 3 * (G.fizzleT / 0.62);
    ctx.save();
    ctx.translate(sh, 0);
    ctx.fillStyle = "rgba(10,5,9,.93)";
    roundRect(s.x, s.y, s.w, s.h, 7);
    ctx.fill();
    ctx.strokeStyle =
      G.fizzleT > 0 ? "rgba(255,80,104,.7)" : "rgba(232,196,106,.32)";
    ctx.lineWidth = 1;
    ctx.stroke();
    roundRect(s.x + 3, s.y + 3, s.w - 6, s.h - 6, 5);
    ctx.strokeStyle = "rgba(232,196,106,.08)";
    ctx.stroke();
    drawBrackets(s.x + 9, s.y + 9, s.w - 18, s.h - 18, 11);
    ctx.font = '700 8.5px "Space Mono", ui-monospace, monospace';
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(232,196,106,.7)";
    ctx.fillText("SIGIL OF THE MARKED", s.x + 17, s.y + 19);
    if (e) {
      ctx.textAlign = "right";
      ctx.fillStyle = e.T.col;
      var prog =
        G.trace.on && G.trace.ent === e
          ? G.trace.i + "/" + (e.sxp.length - 1)
          : "0/" + (e.sxp.length - 1);
      ctx.fillText(
        e.T.name + "  \u00b7  SEAL " + prog,
        s.x + s.w - 17,
        s.y + 19,
      );
    }
    if (!e) {
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(239,230,210,.3)";
      ctx.font = '600 13px "Cinzel", "Times New Roman", serif';
      ctx.fillText(
        "NO VISITOR IS MARKED",
        s.x + s.w / 2,
        L.inner.y + L.inner.h / 2 - 2,
      );
      ctx.font = '8.5px "Space Mono", ui-monospace, monospace';
      ctx.fillStyle = "rgba(154,138,134,.55)";
      ctx.fillText(
        "TOUCH A VISITOR IN THE DARK",
        s.x + s.w / 2,
        L.inner.y + L.inner.h / 2 + 16,
      );
    } else {
      drawSigil(e);
    }
    if (G.fizzleT > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(G.fizzleT / 0.62, 0, 1) * 0.8;
      ctx.strokeStyle = "rgba(255,80,104,.7)";
      ctx.lineWidth = 1;
      for (var i = 0; i < 14; i++) {
        var x1 = s.x + 20 + Math.random() * (s.w - 40);
        var y1 = L.inner.y + Math.random() * L.inner.h;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 + rnd(-18, 18), y1 + rnd(-3, 3));
        ctx.stroke();
      }
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = clamp(G.fizzleT / 0.62, 0, 1);
      ctx.textAlign = "center";
      ctx.font = '600 14px "Cinzel", "Times New Roman", serif';
      ctx.fillStyle = COL.bloodHi;
      ctx.fillText(
        G.fizzleMsg || "THE NAME RESISTS",
        s.x + s.w / 2,
        L.inner.y + L.inner.h / 2,
      );
      ctx.restore();
    }
    ctx.restore();
  }

  function drawHint() {
    if (G.hintT <= 0 || G.state !== "playing") return;
    var a = Math.min(1, G.hintT / 0.5);
    var text = G.hintText;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = '700 9.5px "Space Mono", ui-monospace, monospace';
    ctx.textAlign = "center";
    var tw = ctx.measureText(text).width;
    var x = L.slate.x + L.slate.w / 2;
    var y = L.slate.y - 18;
    ctx.fillStyle = "rgba(10,5,8,.9)";
    roundRect(x - tw / 2 - 12, y - 13, tw + 24, 22, 11);
    ctx.fill();
    ctx.strokeStyle = G.hintAlert
      ? "rgba(255,80,104,.4)"
      : "rgba(232,196,106,.22)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = G.hintAlert ? COL.bloodHi : COL.goldHi;
    ctx.fillText(text, x, y + 2);
    ctx.restore();
  }

  function drawFlash() {
    if (G.flash <= 0.004) return;
    ctx.save();
    ctx.globalAlpha = Math.min(0.8, G.flash);
    ctx.fillStyle = G.flashCol;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  function render() {
    ctx.save();
    if (G.shake > 0.2) {
      ctx.translate(rnd(-G.shake, G.shake) * 0.5, rnd(-G.shake, G.shake) * 0.5);
    }
    drawBg();
    drawSmoke();
    drawMotes();
    drawCircle();
    drawCandles();
    for (var i = 0; i < G.ents.length; i++) drawEnt(G.ents[i]);
    drawShock();
    drawRings();
    drawParts();
    drawTexts();
    drawVignette();
    drawHint();
    drawSlate();
    ctx.restore();
    drawFlash();
  }

  /* ---------- main loop ---------- */

  var lastTs = 0;

  function frame(ts) {
    requestAnimationFrame(frame);
    if (!lastTs) lastTs = ts;
    var dt = clamp((ts - lastTs) / 1000, 0, 0.05);
    lastTs = ts;
    if (document.hidden) return;
    if (G.state !== "paused") {
      G.at += dt;
      update(dt);
    }
    syncHud();
    render();
  }

  /* ---------- input ---------- */

  function pt(ev) {
    var r = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - r.left) * (W / r.width),
      y: (ev.clientY - r.top) * (H / r.height),
    };
  }

  function toggleMute() {
    Snd.muted = !Snd.muted;
    store("hexwright.muted", Snd.muted);
    btnSound.setAttribute("data-on", Snd.muted ? "false" : "true");
    btnSound.setAttribute(
      "aria-label",
      Snd.muted ? "Unmute sound" : "Mute sound",
    );
    if (!Snd.muted) {
      Snd.unlock();
      Snd.ui();
    }
  }

  function bind(id, fn) {
    var el = $(id);
    el.addEventListener("click", function (e) {
      e.stopPropagation();
      Snd.unlock();
      fn();
      el.blur();
    });
  }

  window.addEventListener("keydown", function (e) {
    var c = e.code;
    var ae = document.activeElement;
    var onButton = !!(ae && ae.tagName === "BUTTON");
    if (c === "Space" && !onButton) e.preventDefault();
    if (e.repeat) return;
    Snd.unlock();
    if (onButton && (c === "Space" || c === "Enter" || c === "NumpadEnter")) {
      return;
    }
    if (c === "Space" || c === "Enter" || c === "NumpadEnter") {
      if (G.state === "menu" || G.state === "over") {
        startRun();
        return;
      }
      if (G.state === "paused") {
        resumeGame();
        return;
      }
    } else if (c === "KeyP") {
      if (G.state === "playing") pauseGame();
      else if (G.state === "paused") resumeGame();
    } else if (c === "KeyR") {
      if (G.state !== "menu") startRun();
    } else if (c === "KeyM") {
      toggleMute();
    }
  });

  canvas.addEventListener("pointerdown", function (ev) {
    if (G.state !== "playing" || G.dying > 0) return;
    ev.preventDefault();
    Snd.unlock();
    if (G.pid !== null) return;
    G.pid = ev.pointerId;
    try {
      canvas.setPointerCapture(ev.pointerId);
    } catch (e) {}
    var p = pt(ev);
    if (inSlate(p.x, p.y)) startTrace(p.x, p.y);
    else {
      var e = hitEnt(p.x, p.y);
      if (e) setMark(e);
    }
  });

  canvas.addEventListener("pointermove", function (ev) {
    if (ev.pointerId !== G.pid) return;
    if (!G.trace.on) return;
    ev.preventDefault();
    var p = pt(ev);
    moveTrace(p.x, p.y);
  });

  function releasePointer(ev) {
    if (ev && ev.pointerId !== G.pid) return;
    G.pid = null;
    if (G.trace.on) endTrace();
    if (ev) {
      try {
        canvas.releasePointerCapture(ev.pointerId);
      } catch (e) {}
    }
  }
  canvas.addEventListener("pointerup", releasePointer);
  canvas.addEventListener("pointercancel", releasePointer);
  window.addEventListener("pointerup", releasePointer);
  canvas.addEventListener("contextmenu", function (e) {
    e.preventDefault();
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden && G.state === "playing") pauseGame();
  });
  window.addEventListener("blur", function () {
    G.pid = null;
    if (G.trace.on) endTrace();
    if (G.state === "playing" && G.dying <= 0) pauseGame();
  });

  bind("btnStart", startRun);
  bind("btnAgain", startRun);
  bind("btnRMenu", toMenu);
  bind("btnResume", resumeGame);
  bind("btnPRestart", startRun);
  bind("btnPMenu", toMenu);
  bind("btnSound", toggleMute);
  bind("btnPause", function () {
    if (G.state === "playing") pauseGame();
    else if (G.state === "paused") resumeGame();
  });
  bind("btnRestart", function () {
    if (G.state !== "menu") startRun();
  });
  $("mark").addEventListener("click", function (e) {
    e.preventDefault();
    Snd.unlock();
    if (G.state !== "menu") toMenu();
  });

  var diffBtns = document.querySelectorAll("#diffs .diff");
  for (var dbi = 0; dbi < diffBtns.length; dbi++) {
    (function (el) {
      el.addEventListener("click", function () {
        Snd.unlock();
        var k = el.getAttribute("data-diff");
        if (DIFFS[k]) {
          G.diffKey = k;
          store("hexwright.diff", k);
          G._best = "";
          G._wards = -1;
          refreshMenu();
          syncHud();
          Snd.ui();
        }
        el.blur();
      });
    })(diffBtns[dbi]);
  }

  /* ---------- boot ---------- */

  function boot() {
    G.wardsMax = DIFFS[G.diffKey].wards;
    G.wards = G.wardsMax;
    G.rite = 1;
    G.shownRite = 1;
    layout();
    rebuildWards();
    btnSound.setAttribute("data-on", Snd.muted ? "false" : "true");
    btnSound.setAttribute(
      "aria-label",
      Snd.muted ? "Unmute sound" : "Mute sound",
    );
    setState("menu");
    refreshMenu();
    syncHud();
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () {
        layout();
      });
      ro.observe(stage);
    }
    window.addEventListener("resize", layout);
    window.addEventListener("orientationchange", function () {
      setTimeout(layout, 120);
    });
    requestAnimationFrame(frame);
  }

  boot();

  Object.defineProperty(window, "HEXWRIGHT", {
    get: function () {
      return {
        state: G.state,
        rite: G.rite,
        score: G.score,
        wards: G.wards,
        wardsMax: G.wardsMax,
        chain: G.chain,
        entities: G.ents.length,
        marked: G.marked ? G.marked.type : null,
        diff: G.diffKey,
        trace: G.trace.on,
      };
    },
  });
})();
