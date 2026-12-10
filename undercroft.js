(function () {
  "use strict";
  var $ = function (id) {
    return document.getElementById(id);
  };
  var clamp = function (v, a, b) {
    return v < a ? a : v > b ? b : v;
  };
  var rnd = function (a, b) {
    return a + Math.random() * (b - a);
  };
  var rint = function (a, b) {
    return Math.floor(rnd(a, b + 1));
  };
  var fmt = function (n) {
    return Math.round(n).toLocaleString("en-US");
  };
  var TAU = Math.PI * 2;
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
  var ROMAN = [
    "",
    "I",
    "II",
    "III",
    "IV",
    "V",
    "VI",
    "VII",
    "VIII",
    "IX",
    "X",
    "XI",
    "XII",
    "XIII",
    "XIV",
    "XV",
    "XVI",
    "XVII",
    "XVIII",
    "XIX",
    "XX",
  ];
  function roman(n) {
    return n < ROMAN.length ? ROMAN[n] : "D" + n;
  }

  /* ============ content ============ */
  var DIFF = {
    pilgrim: {
      key: "pilgrim",
      label: "PILGRIM",
      vigor: 4,
      drain: 0.82,
      mino: 1.2,
      scent: 0.75,
      score: 0.85,
    },
    warden: {
      key: "warden",
      label: "WARDEN",
      vigor: 3,
      drain: 1,
      mino: 1,
      scent: 1,
      score: 1,
    },
    penitent: {
      key: "penitent",
      label: "PENITENT",
      vigor: 2,
      drain: 1.18,
      mino: 0.86,
      scent: 1.35,
      score: 1.4,
    },
  };
  var FLOORS = [
    "The Outer Warren",
    "Cellarer's Stores",
    "The Bone Gallery",
    "Drowned Cloister",
    "The Salt Crypt",
    "Chapel of Ash",
    "The Iron Larder",
    "Warden's Run",
    "The Black Vault",
    "The Great Undercroft",
  ];
  function floorName(n) {
    return n <= FLOORS.length
      ? FLOORS[n - 1]
      : "Deep Warren " + roman(n - FLOORS.length);
  }
  var VICTORY = 10;
  var RELICS = [
    {
      id: "wick",
      n: "Wick of Saint Lucia",
      d: "The flame burns 18% slower.",
      c: "#e8b23a",
      g: "W",
    },
    {
      id: "lantern",
      n: "Brass Lantern",
      d: "Your light reaches 0.9 tiles further.",
      c: "#ffb545",
      g: "L",
    },
    {
      id: "boots",
      n: "Pilgrim's Boots",
      d: "You walk 12% faster.",
      c: "#3fa88a",
      g: "B",
    },
    {
      id: "heart",
      n: "Iron Heart",
      d: "+1 vigour, and one wound mended.",
      c: "#d8402c",
      g: "H",
    },
    {
      id: "tallow",
      n: "Tallow Cake",
      d: "+25 tallow capacity, refilled.",
      c: "#f0d79a",
      g: "T",
    },
    {
      id: "reliquary",
      n: "Reliquary of Gold",
      d: "Gold is worth 50% more.",
      c: "#e8b23a",
      g: "R",
    },
    {
      id: "ash",
      n: "Ash of Silence",
      d: "The beast scents you 25% closer.",
      c: "#8b95a3",
      g: "A",
    },
    {
      id: "lodestone",
      n: "Lodestone",
      d: "Nearby gold and oil drift to you.",
      c: "#3a63c8",
      g: "M",
    },
    {
      id: "bane",
      n: "Warden's Bane",
      d: "Minotaurs move 12% slower.",
      c: "#3fa88a",
      g: "X",
    },
    {
      id: "ember",
      n: "Ember Sigil",
      d: "Raising the torch costs 35% less.",
      c: "#ff6a2a",
      g: "E",
    },
  ];
  var RMAP = {};
  for (var ri = 0; ri < RELICS.length; ri++) RMAP[RELICS[ri].id] = RELICS[ri];
  function rankFor(s) {
    if (s >= 26000) return "Minotaur's Bane";
    if (s >= 16000) return "Warden of the Deep";
    if (s >= 9000) return "Crypt Walker";
    if (s >= 4500) return "Lantern Bearer";
    if (s >= 1800) return "Cellarer's Hand";
    return "Novice Pilgrim";
  }

  /* ============ audio ============ */
  var Snd = {
    ctx: null,
    master: null,
    amb: null,
    noise: null,
    muted: false,
    dripT: 3,
    heartT: 0,
    crackT: 0,
    lastStep: 0,
    init: function () {
      if (this.ctx) return;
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
      var len = Math.floor(this.ctx.sampleRate * 1.4);
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      var d = this.noise.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.ambience();
    },
    unlock: function () {
      this.init();
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    },
    set: function (m) {
      this.muted = m;
      store("undercroft.muted", m);
      if (this.master)
        this.master.gain.setTargetAtTime(
          m ? 0 : 0.85,
          this.ctx.currentTime,
          0.05,
        );
    },
    ambience: function () {
      var c = this.ctx,
        t = c.currentTime;
      var g = c.createGain();
      g.gain.value = 0.0001;
      g.connect(this.master);
      var f = c.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 240;
      f.Q.value = 1.2;
      f.connect(g);
      var n = c.createBufferSource();
      n.buffer = this.noise;
      n.loop = true;
      n.connect(f);
      n.start(t);
      var o = c.createOscillator();
      o.type = "sine";
      o.frequency.value = 54;
      var og = c.createGain();
      og.gain.value = 0.5;
      o.connect(og);
      og.connect(g);
      o.start(t);
      var lfo = c.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.07;
      var lg = c.createGain();
      lg.gain.value = 90;
      lfo.connect(lg);
      lg.connect(f.frequency);
      lfo.start(t);
      g.gain.setTargetAtTime(0.09, t, 3);
      this.amb = g;
    },
    tone: function (f, f2, dur, vol, type, delay, attack) {
      if (!this.ctx || this.muted) return;
      var c = this.ctx,
        t = c.currentTime + (delay || 0);
      var o = c.createOscillator();
      o.type = type || "sine";
      o.frequency.setValueAtTime(f, t);
      if (f2)
        o.frequency.exponentialRampToValueAtTime(Math.max(24, f2), t + dur);
      var g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(
        Math.max(0.0002, vol),
        t + (attack || 0.006),
      );
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + dur + 0.05);
    },
    nz: function (dur, vol, f0, f1, type, q) {
      if (!this.ctx || this.muted || !this.noise) return;
      var c = this.ctx,
        t = c.currentTime;
      var s = c.createBufferSource();
      s.buffer = this.noise;
      var f = c.createBiquadFilter();
      f.type = type || "bandpass";
      f.Q.value = q || 1;
      f.frequency.setValueAtTime(f0, t);
      f.frequency.exponentialRampToValueAtTime(Math.max(50, f1), t + dur);
      var g = c.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f);
      f.connect(g);
      g.connect(this.master);
      s.start(t);
      s.stop(t + dur + 0.03);
    },
    step: function () {
      var n = performance.now();
      if (n - this.lastStep < 70) return;
      this.lastStep = n;
      this.nz(0.07, 0.055, rnd(700, 1100), 260, "bandpass", 1.4);
      this.tone(rnd(95, 125), 60, 0.07, 0.05, "sine");
    },
    coin: function () {
      this.tone(1320, 1980, 0.16, 0.075, "sine");
      this.tone(1980, 2640, 0.12, 0.035, "sine", 0.02);
    },
    flask: function () {
      this.tone(680, 1180, 0.13, 0.07, "triangle");
      this.nz(0.09, 0.05, 2600, 1400);
    },
    key: function () {
      this.tone(240, 180, 0.22, 0.09, "square");
      this.nz(0.24, 0.07, 3200, 700, "bandpass", 3);
    },
    relic: function () {
      var s = [392, 523.25, 659.25, 784];
      for (var i = 0; i < 4; i++)
        this.tone(s[i], 0, 1.1, 0.055, "sine", i * 0.07, 0.09);
      this.nz(0.7, 0.03, 4200, 1200);
    },
    raise: function () {
      this.nz(0.3, 0.07, 320, 2400, "bandpass", 0.8);
    },
    crackle: function () {
      this.nz(0.05, 0.028, rnd(1400, 3200), 600);
    },
    denied: function () {
      this.tone(160, 110, 0.16, 0.07, "square");
    },
    hit: function () {
      this.tone(190, 52, 0.5, 0.16, "sawtooth");
      this.nz(0.4, 0.14, 1800, 180);
    },
    roar: function () {
      this.tone(120, 70, 0.7, 0.1, "sawtooth");
      this.nz(0.6, 0.07, 600, 140);
    },
    descend: function () {
      this.nz(0.9, 0.11, 900, 70, "lowpass", 0.7);
      this.tone(96, 44, 1.0, 0.12, "sine");
      this.tone(196, 196, 1.4, 0.06, "sine", 0.15, 0.02);
    },
    death: function () {
      for (var i = 0; i < 3; i++)
        this.tone(196 * Math.pow(0.82, i), 0, 1.5, 0.1, "sine", i * 0.42, 0.02);
      this.nz(1.1, 0.07, 700, 90);
    },
    win: function () {
      var s = [392, 494, 587, 784, 988];
      for (var i = 0; i < 5; i++)
        this.tone(s[i], 0, 1.3, 0.07, "triangle", i * 0.13, 0.05);
    },
    heart: function (v) {
      this.tone(62, 34, 0.13, 0.14 * v, "sine");
      this.tone(58, 30, 0.11, 0.1 * v, "sine", 0.17);
    },
    drip: function () {
      this.tone(rnd(760, 1180), rnd(320, 460), 0.14, 0.05, "sine");
      this.tone(rnd(700, 1000), 300, 0.12, 0.02, "sine", 0.19);
    },
    ui: function () {
      this.tone(520, 380, 0.06, 0.05, "triangle");
    },
  };

  /* ============ canvas ============ */
  var canvas = $("game"),
    ctx = canvas.getContext("2d", { alpha: false });
  var frame = $("frame"),
    stage = $("stage"),
    hud = $("hud");
  var W = 0,
    H = 0,
    DPR = 1,
    CELL = 40,
    lastW = 0,
    lastH = 0,
    lastDPR = 0;
  function layout() {
    var hh = hud.offsetHeight || 96;
    document.documentElement.style.setProperty("--hudh", hh + "px");
    var r = frame.getBoundingClientRect();
    var w = Math.max(200, Math.round(r.width)),
      h = Math.max(200, Math.round(r.height));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (w === lastW && h === lastH && dpr === lastDPR) return;
    lastW = w;
    lastH = h;
    lastDPR = dpr;
    W = w;
    H = h;
    DPR = dpr;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    CELL = Math.round(clamp(Math.min(w, h) / 11.5, 26, 46));
  }

  /* ============ maze ============ */
  function genMaze(cols, rows, braid) {
    var w = cols * 2 + 1,
      h = rows * 2 + 1,
      t = new Uint8Array(w * h);
    var vis = new Uint8Array(cols * rows),
      stack = [[0, 0]];
    t[w + 1] = 1;
    vis[0] = 1;
    while (stack.length) {
      var c = stack[stack.length - 1],
        cx = c[0],
        cy = c[1],
        nb = [];
      if (cx > 0 && !vis[cy * cols + cx - 1]) nb.push([-1, 0]);
      if (cx < cols - 1 && !vis[cy * cols + cx + 1]) nb.push([1, 0]);
      if (cy > 0 && !vis[(cy - 1) * cols + cx]) nb.push([0, -1]);
      if (cy < rows - 1 && !vis[(cy + 1) * cols + cx]) nb.push([0, 1]);
      if (!nb.length) {
        stack.pop();
        continue;
      }
      var d = nb[(Math.random() * nb.length) | 0],
        nx = cx + d[0],
        ny = cy + d[1];
      vis[ny * cols + nx] = 1;
      t[(2 * ny + 1) * w + (2 * nx + 1)] = 1;
      t[(2 * cy + 1 + d[1]) * w + (2 * cx + 1 + d[0])] = 1;
      stack.push([nx, ny]);
    }
    for (var y = 0; y < rows; y++)
      for (var x = 0; x < cols; x++) {
        var tx = 2 * x + 1,
          ty = 2 * y + 1,
          closed = [],
          open = 0;
        var dirs = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ];
        for (var k = 0; k < 4; k++) {
          var ddx = dirs[k][0],
            ddy = dirs[k][1],
            nnx = x + ddx,
            nny = y + ddy;
          if (nnx < 0 || nny < 0 || nnx >= cols || nny >= rows) continue;
          if (t[(ty + ddy) * w + (tx + ddx)] === 1) open++;
          else closed.push((ty + ddy) * w + (tx + ddx));
        }
        if (open === 1 && closed.length && Math.random() < braid)
          t[closed[(Math.random() * closed.length) | 0]] = 1;
      }
    var variant = new Uint8Array(w * h);
    for (var i = 0; i < w * h; i++) variant[i] = (Math.random() * 255) | 0;
    return {
      w: w,
      h: h,
      t: t,
      seen: new Uint8Array(w * h),
      lit: new Float32Array(w * h),
      variant: variant,
      cols: cols,
      rows: rows,
    };
  }
  function bfs(m, start, out) {
    out.fill(-1);
    out[start] = 0;
    var q = [start],
      w = m.w,
      h = m.h,
      t = m.t;
    for (var i = 0; i < q.length; i++) {
      var p = q[i],
        x = p % w,
        y = (p / w) | 0,
        d = out[p] + 1;
      if (x > 0 && t[p - 1] && out[p - 1] < 0) {
        out[p - 1] = d;
        q.push(p - 1);
      }
      if (x < w - 1 && t[p + 1] && out[p + 1] < 0) {
        out[p + 1] = d;
        q.push(p + 1);
      }
      if (y > 0 && t[p - w] && out[p - w] < 0) {
        out[p - w] = d;
        q.push(p - w);
      }
      if (y < h - 1 && t[p + w] && out[p + w] < 0) {
        out[p + w] = d;
        q.push(p + w);
      }
    }
    return out;
  }

  /* ============ state ============ */
  var diffKey = load("undercroft.diff", "warden");
  if (!DIFF[diffKey]) diffKey = "warden";
  var bests = load("undercroft.best", { pilgrim: 0, warden: 0, penitent: 0 });
  if (!bests || typeof bests !== "object")
    bests = { pilgrim: 0, warden: 0, penitent: 0 };
  Snd.muted = load("undercroft.muted", false) === true;
  var G = null;

  function newRun(attract) {
    var d = DIFF[diffKey];
    return {
      state: attract ? "menu" : "playing",
      attract: !!attract,
      diff: diffKey,
      d: d,
      floor: 1,
      endless: false,
      m: null,
      dist: null,
      tmp: null,
      p: {
        tx: 1,
        ty: 1,
        x: 0,
        y: 0,
        fx: 0,
        fy: 0,
        tt: 1,
        face: [0, 1],
        inv: 0,
      },
      minos: [],
      items: [],
      imap: {},
      parts: [],
      oil: 100,
      maxOil: 100,
      vigor: d.vigor,
      maxVigor: d.vigor,
      hasKey: false,
      score: 0,
      disp: 0,
      gold: 0,
      chain: 0,
      chainT: 0,
      mult: 1,
      steps: 0,
      time: 0,
      relics: [],
      boon: {
        burn: 1,
        vision: 0,
        speed: 1,
        goldMul: 1,
        scent: 1,
        magnet: 0,
        mino: 1,
        raise: 1,
      },
      raise: false,
      noiseT: 0,
      exit: 0,
      keyTile: 0,
      cam: { x: 0, y: 0 },
      shake: 0,
      sx: 0,
      sy: 0,
      flash: 0,
      flashCol: "#ff6a2a",
      zoom: 1,
      zoomT: 1,
      path: [],
      hover: -1,
      transT: 0,
      ended: false,
      deniedT: 0,
      t: 0,
      attractT: 0,
      cause: "",
    };
  }
  function visionTiles() {
    var f = G.oil / G.maxOil;
    var v = 2.5 + 3.3 * f + G.boon.vision;
    if (G.raise) v *= 1.8;
    return v;
  }
  function stepDur() {
    return 0.115 * G.boon.speed;
  }
  function burnRate() {
    return (
      (1.65 + Math.min(G.floor, 12) * 0.06) *
      G.d.drain *
      G.boon.burn *
      (G.raise ? 4.2 * G.boon.raise : 1)
    );
  }
  function scentRange() {
    return Math.round((8 + Math.floor(G.floor / 4)) * G.d.scent * G.boon.scent);
  }

  function buildFloor() {
    var n = G.floor;
    var cols = Math.min(22, 8 + Math.floor(n * 1.5)),
      rows = Math.min(16, 6 + Math.floor(n * 1.1));
    var braid = Math.min(0.45, 0.12 + n * 0.03);
    var m = genMaze(cols, rows, braid);
    G.m = m;
    G.dist = new Int32Array(m.w * m.h);
    G.tmp = new Int32Array(m.w * m.h);
    var start = m.w + 1;
    bfs(m, start, G.dist);
    var open = [],
      i;
    for (i = 0; i < m.w * m.h; i++)
      if (m.t[i] === 1 && G.dist[i] >= 0) open.push(i);
    var mx = 0;
    for (i = 0; i < open.length; i++)
      if (G.dist[open[i]] > mx) mx = G.dist[open[i]];
    var exit = open[0];
    for (i = 0; i < open.length; i++)
      if (G.dist[open[i]] === mx) {
        exit = open[i];
        break;
      }
    G.exit = exit;
    var band = [];
    for (i = 0; i < open.length; i++) {
      var dd = G.dist[open[i]];
      if (dd >= mx * 0.55 && dd <= mx * 0.82 && open[i] !== exit)
        band.push(open[i]);
    }
    if (!band.length) band = [exit];
    var keyTile = band[(Math.random() * band.length) | 0];
    G.keyTile = keyTile;
    G.items = [];
    G.imap = {};
    addItem(keyTile, "key");
    var pool = [];
    for (i = 0; i < open.length; i++)
      if (G.dist[open[i]] >= 4 && open[i] !== exit && open[i] !== keyTile)
        pool.push(open[i]);
    shuffle(pool);
    var pi = 0;
    var flasks = Math.min(10, 4 + Math.ceil(n / 2)),
      gold = Math.min(26, 10 + n * 2),
      relics = 1 + (n % 3 === 0 ? 1 : 0);
    var deadEnds = [];
    for (i = 0; i < pool.length; i++) {
      if (degree(m, pool[i]) === 1) deadEnds.push(pool[i]);
    }
    shuffle(deadEnds);
    var used = {};
    for (i = 0; i < relics && i < deadEnds.length; i++) {
      addItem(deadEnds[i], "relic");
      used[deadEnds[i]] = 1;
    }
    var placed = 0;
    for (i = 0; i < deadEnds.length && placed < Math.ceil(flasks / 2); i++) {
      if (!used[deadEnds[i]]) {
        addItem(deadEnds[i], "flask");
        used[deadEnds[i]] = 1;
        placed++;
      }
    }
    while (placed < flasks && pi < pool.length) {
      if (!used[pool[pi]]) {
        addItem(pool[pi], "flask");
        used[pool[pi]] = 1;
        placed++;
      }
      pi++;
    }
    var gc = 0;
    while (gc < gold && pi < pool.length) {
      if (!used[pool[pi]]) {
        addItem(pool[pi], "gold");
        used[pool[pi]] = 1;
        gc++;
      }
      pi++;
    }
    G.p.tx = 1;
    G.p.ty = 1;
    G.p.x = 1.5 * CELL;
    G.p.y = 1.5 * CELL;
    G.p.fx = G.p.x;
    G.p.fy = G.p.y;
    G.p.tt = 1;
    G.p.face = [0, 1];
    G.path = [];
    G.hover = -1;
    bfs(m, m.w + 1, G.dist);
    G.minos = [];
    var count = Math.min(3, 1 + Math.floor((n - 1) / 3));
    var far = [];
    for (i = 0; i < open.length; i++)
      if (G.dist[open[i]] > Math.max(10, mx * 0.45)) far.push(open[i]);
    shuffle(far);
    for (i = 0; i < count && i < far.length; i++) {
      var ti = far[i];
      G.minos.push({
        tx: ti % m.w,
        ty: (ti / m.w) | 0,
        x: ((ti % m.w) + 0.5) * CELL,
        y: (((ti / m.w) | 0) + 0.5) * CELL,
        fx: 0,
        fy: 0,
        tt: 1,
        timer: rnd(0, 0.3),
        stun: 0,
        hunt: false,
        dir: [0, 1],
        breath: rnd(0, 2),
      });
      var mm = G.minos[G.minos.length - 1];
      mm.fx = mm.x;
      mm.fy = mm.y;
    }
    G.cam.x = G.p.x;
    G.cam.y = G.p.y;
    G.hasKey = false;
    G.oil = G.maxOil;
    revealLight();
    syncHud(true);
  }
  function degree(m, i) {
    var c = 0,
      x = i % m.w,
      y = (i / m.w) | 0;
    if (x > 0 && m.t[i - 1]) c++;
    if (x < m.w - 1 && m.t[i + 1]) c++;
    if (y > 0 && m.t[i - m.w]) c++;
    if (y < m.h - 1 && m.t[i + m.w]) c++;
    return c;
  }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = (Math.random() * (i + 1)) | 0,
        t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
  }
  function addItem(tile, type) {
    var it = {
      tile: tile,
      type: type,
      x: ((tile % G.m.w) + 0.5) * CELL,
      y: (((tile / G.m.w) | 0) + 0.5) * CELL,
      ph: rnd(0, TAU),
      taken: false,
    };
    G.items.push(it);
    G.imap[tile] = it;
  }
  function removeItem(it) {
    it.taken = true;
    delete G.imap[it.tile];
    var k = G.items.indexOf(it);
    if (k >= 0) G.items.splice(k, 1);
  }

  /* ============ light ============ */
  function los(x0, y0, x1, y1) {
    var m = G.m,
      dx = x1 - x0,
      dy = y1 - y0,
      len = Math.sqrt(dx * dx + dy * dy);
    var steps = Math.ceil(len / (CELL * 0.42));
    for (var i = 1; i < steps; i++) {
      var t = i / steps,
        x = ((x0 + dx * t) / CELL) | 0,
        y = ((y0 + dy * t) / CELL) | 0;
      if (x < 0 || y < 0 || x >= m.w || y >= m.h) return false;
      if (m.t[y * m.w + x] === 0) return false;
    }
    return true;
  }
  function revealLight() {
    var m = G.m;
    if (!m) return;
    m.lit.fill(0);
    var pr = visionTiles() * CELL,
      p = G.p;
    var r = Math.ceil(pr / CELL) + 1;
    for (var y = p.ty - r; y <= p.ty + r; y++) {
      if (y < 0 || y >= m.h) continue;
      for (var x = p.tx - r; x <= p.tx + r; x++) {
        if (x < 0 || x >= m.w) continue;
        var wx = (x + 0.5) * CELL,
          wy = (y + 0.5) * CELL;
        var dx = wx - p.x,
          dy = wy - p.y,
          d = Math.sqrt(dx * dx + dy * dy);
        if (d > pr) continue;
        var f = 1 - d / pr;
        f = f * f * (3 - 2 * f);
        if (!los(p.x, p.y, wx, wy)) continue;
        var i = y * m.w + x;
        m.lit[i] = f;
        if (f > 0.03) m.seen[i] = 1;
      }
    }
  }

  /* ============ particles ============ */
  function part(x, y, col, n, pow, grav, life) {
    for (var i = 0; i < n; i++) {
      var a = rnd(0, TAU),
        s = rnd(0.2, 1) * pow;
      G.parts.push({
        x: x,
        y: y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        r: rnd(1.2, 3.4),
        life: rnd(0.3, 1) * (life || 1),
        max: life || 1,
        col: col,
        g: grav || 0,
      });
    }
    if (G.parts.length > 340) G.parts.splice(0, G.parts.length - 340);
  }
  function ember(x, y) {
    G.parts.push({
      x: x + rnd(-2, 2),
      y: y,
      vx: rnd(-8, 8),
      vy: rnd(-34, -16),
      r: rnd(0.8, 2.1),
      life: rnd(0.4, 0.9),
      max: 0.9,
      col: "#ffb545",
      g: -14,
    });
  }

  /* ============ movement ============ */
  function tryStep(dx, dy) {
    var p = G.p,
      m = G.m;
    if (p.tt < 1) return false;
    var nx = p.tx + dx,
      ny = p.ty + dy;
    if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) return false;
    if (m.t[ny * m.w + nx] !== 1) return false;
    p.fx = p.x;
    p.fy = p.y;
    p.tx = nx;
    p.ty = ny;
    p.tt = 0;
    p.face = [dx, dy];
    G.steps++;
    G.oil -= 0.32;
    bfs(m, ny * m.w + nx, G.dist);
    Snd.step();
    part(p.x, p.y + CELL * 0.22, "#5a5346", 2, 26, 40, 0.5);
    arrive();
    return true;
  }
  function arrive() {
    var p = G.p,
      ti = p.ty * G.m.w + p.tx,
      it = G.imap[ti];
    if (it) pickup(it);
    if (ti === G.exit) {
      if (G.hasKey) descend();
      else if (G.deniedT <= 0) {
        G.deniedT = 1.6;
        Snd.denied();
        banner("THE GATE IS BARRED", "Find the iron key first");
      }
    }
  }
  function pickup(it) {
    var p = G.p;
    if (it.type === "gold") {
      G.chain++;
      G.chainT = 4;
      G.mult = Math.min(5, 1 + Math.floor(G.chain / 4));
      G.gold++;
      G.score += Math.round(10 * G.mult * G.boon.goldMul * G.d.score);
      removeItem(it);
      Snd.coin();
      part(it.x, it.y, "#e8b23a", 9, 90, 30, 0.7);
    } else if (it.type === "flask") {
      G.oil = Math.min(G.maxOil, G.oil + 32);
      removeItem(it);
      Snd.flask();
      part(it.x, it.y, "#ffb545", 12, 80, -20, 0.8);
      banner("TALLOW REPLENISHED", "+32 oil");
    } else if (it.type === "key") {
      G.hasKey = true;
      removeItem(it);
      Snd.key();
      part(it.x, it.y, "#cfc6b4", 16, 110, 20, 0.9);
      G.flash = 0.28;
      G.flashCol = "#e8b23a";
      banner("THE IRON KEY", "The down stair will open for you");
    } else if (it.type === "relic") {
      removeItem(it);
      grantRelic(it);
    }
    syncHud();
  }
  function grantRelic(it) {
    var avail = [];
    for (var i = 0; i < RELICS.length; i++) {
      var r = RELICS[i];
      var count = 0;
      for (var j = 0; j < G.relics.length; j++)
        if (G.relics[j] === r.id) count++;
      if (count < 3) avail.push(r);
    }
    if (!avail.length) avail = [RMAP.reliquary];
    var r = avail[(Math.random() * avail.length) | 0];
    G.relics.push(r.id);
    if (r.id === "wick") G.boon.burn *= 0.82;
    else if (r.id === "lantern") G.boon.vision += 0.9;
    else if (r.id === "boots") G.boon.speed *= 0.88;
    else if (r.id === "heart") {
      G.maxVigor++;
      G.vigor = Math.min(G.maxVigor, G.vigor + 1);
    } else if (r.id === "tallow") {
      G.maxOil += 25;
      G.oil = Math.min(G.maxOil, G.oil + 25);
    } else if (r.id === "reliquary") G.boon.goldMul += 0.5;
    else if (r.id === "ash") G.boon.scent *= 0.75;
    else if (r.id === "lodestone") G.boon.magnet = Math.max(G.boon.magnet, 1.7);
    else if (r.id === "bane") G.boon.mino *= 1.12;
    else if (r.id === "ember") G.boon.raise *= 0.65;
    G.score += Math.round(250 * G.d.score);
    Snd.relic();
    part(it.x, it.y, r.c, 26, 130, -30, 1.2);
    G.flash = 0.4;
    G.flashCol = "#e8b23a";
    G.shake = Math.max(G.shake, 7);
    G.zoom = 1.05;
    banner(r.n.toUpperCase(), r.d);
    buildRelicRow();
  }
  function walkTo(tile) {
    var m = G.m;
    if (tile < 0 || tile >= m.w * m.h || !m.t[tile] || !m.seen[tile]) {
      Snd.denied();
      return;
    }
    if (G.dist[tile] < 0) {
      Snd.denied();
      return;
    }
    var path = [],
      cur = tile,
      guard = 0;
    while (G.dist[cur] > 0 && guard++ < 4000) {
      var x = cur % m.w,
        y = (cur / m.w) | 0,
        nxt = -1;
      if (x > 0 && m.t[cur - 1] && G.dist[cur - 1] === G.dist[cur] - 1)
        nxt = cur - 1;
      else if (
        x < m.w - 1 &&
        m.t[cur + 1] &&
        G.dist[cur + 1] === G.dist[cur] - 1
      )
        nxt = cur + 1;
      else if (y > 0 && m.t[cur - m.w] && G.dist[cur - m.w] === G.dist[cur] - 1)
        nxt = cur - m.w;
      else if (
        y < m.h - 1 &&
        m.t[cur + m.w] &&
        G.dist[cur + m.w] === G.dist[cur] - 1
      )
        nxt = cur + m.w;
      if (nxt < 0) break;
      path.push(nxt);
      cur = nxt;
    }
    path.reverse();
    G.path = path;
  }

  /* ============ minotaurs ============ */
  function updateMinos(dt) {
    var m = G.m,
      p = G.p;
    var scent = scentRange();
    for (var i = 0; i < G.minos.length; i++) {
      var b = G.minos[i];
      if (b.tt < 1) {
        b.tt = Math.min(1, b.tt + dt / (minoStep(b) * 0.8));
        b.x = b.fx + (b.tx * CELL + CELL * 0.5 - b.fx) * ease(b.tt);
        b.y = b.fy + (b.ty * CELL + CELL * 0.5 - b.fy) * ease(b.tt);
      }
      if (b.stun > 0) {
        b.stun -= dt;
        continue;
      }
      b.breath -= dt;
      if (b.breath <= 0) {
        b.breath = rnd(1.6, 3.4);
        if (m.lit[b.ty * m.w + b.tx] > 0.1)
          part(b.x, b.y - CELL * 0.2, "#6a7482", 3, 20, -12, 0.9);
      }
      b.timer -= dt;
      if (b.timer > 0 || b.tt < 1) continue;
      b.timer = minoStep(b);
      var ti = b.ty * m.w + b.tx,
        dd = G.dist[ti];
      b.hunt = (dd >= 0 && dd <= scent) || (G.noiseT > 0 && dd >= 0);
      var nx = b.tx,
        ny = b.ty;
      if (b.hunt) {
        var best = dd,
          bx = -1,
          by = -1;
        var dirs = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ];
        for (var k = 0; k < 4; k++) {
          var cx = b.tx + dirs[k][0],
            cy = b.ty + dirs[k][1];
          if (cx < 0 || cy < 0 || cx >= m.w || cy >= m.h) continue;
          var ni = cy * m.w + cx;
          if (m.t[ni] !== 1 || G.dist[ni] < 0) continue;
          if (G.dist[ni] < best) {
            best = G.dist[ni];
            bx = cx;
            by = cy;
          }
        }
        if (bx >= 0) {
          nx = bx;
          ny = by;
        }
      } else {
        var opts = [],
          dirs2 = [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ];
        for (var k2 = 0; k2 < 4; k2++) {
          var cx2 = b.tx + dirs2[k2][0],
            cy2 = b.ty + dirs2[k2][1];
          if (cx2 < 0 || cy2 < 0 || cx2 >= m.w || cy2 >= m.h) continue;
          if (m.t[cy2 * m.w + cx2] !== 1) continue;
          opts.push([cx2, cy2, dirs2[k2]]);
        }
        if (opts.length) {
          var pick = null;
          for (var o = 0; o < opts.length; o++)
            if (opts[o][2][0] === b.dir[0] && opts[o][2][1] === b.dir[1])
              pick = opts[o];
          if (!pick || Math.random() < 0.32)
            pick = opts[(Math.random() * opts.length) | 0];
          nx = pick[0];
          ny = pick[1];
          b.dir = pick[2];
        }
      }
      if (nx !== b.tx || ny !== b.ty) {
        b.dir = [nx - b.tx, ny - b.ty];
        b.fx = b.x;
        b.fy = b.y;
        b.tx = nx;
        b.ty = ny;
        b.tt = 0;
        if (m.lit[ny * m.w + nx] > 0.15)
          Snd.nz(0.09, 0.03, 320, 140, "lowpass", 1);
      }
    }
  }
  function minoStep(b) {
    return Math.max(0.175, 0.315 - G.floor * 0.012) * G.d.mino * G.boon.mino;
  }
  function ease(t) {
    return t * t * (3 - 2 * t);
  }

  /* ============ damage ============ */
  function hurt(b) {
    var p = G.p;
    if (p.inv > 0 || G.attract) {
      if (G.attract && b) b.stun = 1.4;
      return;
    }
    G.vigor--;
    p.inv = 1.7;
    if (b) b.stun = 2.4;
    G.chain = 0;
    G.mult = 1;
    G.path = [];
    G.shake = 20;
    G.flash = 0.55;
    G.flashCol = "#d8402c";
    part(p.x, p.y, "#d8402c", 26, 150, 60, 0.9);
    Snd.hit();
    Snd.roar();
    banner(
      "THE BEAST FINDS YOU",
      G.vigor > 0 ? G.vigor + " vigour remains" : "",
    );
    syncHud();
    if (G.vigor <= 0) gameOver("caught");
  }
  function gameOver(cause) {
    if (G.ended) return;
    G.ended = true;
    G.cause = cause;
    setState("over");
    G.shake = 22;
    G.flash = 0.6;
    G.flashCol = cause === "dark" ? "#0b0e13" : "#d8402c";
    part(
      G.p.x,
      G.p.y,
      cause === "dark" ? "#3a4453" : "#d8402c",
      40,
      180,
      50,
      1.2,
    );
    Snd.death();
    var sc = Math.round(G.score);
    var isBest = sc > (bests[G.diff] || 0);
    if (isBest) {
      bests[G.diff] = sc;
      store("undercroft.best", bests);
    }
    fillChronicle(false, isBest);
    setTimeout(function () {
      if (G.state === "over") ov("over", true);
    }, 760);
  }
  function victory() {
    if (G.ended) return;
    G.ended = true;
    setState("win");
    Snd.win();
    var sc = Math.round(G.score);
    var isBest = sc > (bests[G.diff] || 0);
    if (isBest) {
      bests[G.diff] = sc;
      store("undercroft.best", bests);
    }
    fillChronicle(true, isBest);
    setTimeout(function () {
      if (G.state === "win") ov("over", true);
    }, 620);
  }
  function descend() {
    var bonus = Math.round((200 + G.floor * 60 + G.oil * 3) * G.d.score);
    G.score += bonus;
    Snd.descend();
    part(G.p.x, G.p.y, "#e8b23a", 24, 120, -20, 1);
    G.floor++;
    if (G.floor > VICTORY && !G.endless) {
      victory();
      return;
    }
    setState("descend");
    G.transT = 1.3;
    $("dcNum").textContent = roman(G.floor);
    $("dcName").textContent = floorName(G.floor);
    $("depthCard").classList.add("on");
    banner(
      "DEPTH " + roman(G.floor - 1) + " CLEARED",
      "+" + fmt(bonus) + " purse",
    );
  }

  /* ============ update ============ */
  var keys = { up: false, down: false, left: false, right: false };
  function update(dt) {
    var p = G.p,
      m = G.m,
      i;
    G.t += dt;
    if (G.deniedT > 0) G.deniedT -= dt;
    if (G.chainT > 0) {
      G.chainT -= dt;
      if (G.chainT <= 0) {
        G.chain = 0;
        G.mult = 1;
      }
    }
    if (G.noiseT > 0) G.noiseT -= dt;
    if (p.inv > 0) p.inv -= dt;

    if (p.tt < 1) {
      p.tt = Math.min(1, p.tt + dt / stepDur());
      p.x = p.fx + (p.tx * CELL + CELL * 0.5 - p.fx) * ease(p.tt);
      p.y = p.fy + (p.ty * CELL + CELL * 0.5 - p.fy) * ease(p.tt);
    }

    if (G.attract) {
      attractBrain(dt);
    } else {
      var dx = 0,
        dy = 0;
      if (keys.up) dy = -1;
      else if (keys.down) dy = 1;
      else if (keys.left) dx = -1;
      else if (keys.right) dx = 1;
      if (dx || dy) {
        G.path = [];
        tryStep(dx, dy);
      } else if (G.path.length && p.tt >= 1) {
        var nt = G.path[0],
          nx = nt % m.w,
          ny = (nt / m.w) | 0;
        if (Math.abs(nx - p.tx) + Math.abs(ny - p.ty) === 1) {
          if (tryStep(nx - p.tx, ny - p.ty)) G.path.shift();
          else G.path = [];
        } else G.path = [];
      }
    }

    if (!G.attract) {
      G.oil -= burnRate() * dt;
      G.time += dt;
      if (G.oil <= 0) {
        G.oil = 0;
        gameOver("dark");
      }
    } else if (G.oil < 45) G.oil = 45;

    if (G.raise) {
      G.noiseT = 3;
      Snd.crackT -= dt;
      if (Snd.crackT <= 0) {
        Snd.crackT = rnd(0.08, 0.2);
        Snd.crackle();
      }
    }

    updateMinos(dt);
    for (i = 0; i < G.minos.length; i++) {
      var b = G.minos[i];
      var ddx = b.x - p.x,
        ddy = b.y - p.y;
      if (ddx * ddx + ddy * ddy < CELL * 0.6 * (CELL * 0.6)) hurt(b);
    }

    if (G.boon.magnet > 0) {
      var mr = G.boon.magnet * CELL;
      for (i = G.items.length - 1; i >= 0; i--) {
        var it = G.items[i];
        if (it.type !== "gold" && it.type !== "flask") continue;
        var mx = it.x - p.x,
          my = it.y - p.y,
          md = Math.sqrt(mx * mx + my * my);
        if (md < mr && md > 1) {
          var pull = (1 - md / mr) * 300 * dt;
          it.x -= (mx / md) * pull;
          it.y -= (my / md) * pull;
          if (md < CELL * 0.42) pickup(it);
        }
      }
    }

    revealLight();

    var fx = p.x + p.face[0] * CELL * 0.34,
      fy = p.y - CELL * 0.34 + p.face[1] * CELL * 0.16;
    if (Math.random() < (G.raise ? 0.85 : 0.4)) ember(fx, fy);
    for (i = G.parts.length - 1; i >= 0; i--) {
      var q = G.parts[i];
      q.life -= dt;
      if (q.life <= 0) {
        G.parts.splice(i, 1);
        continue;
      }
      q.vy += q.g * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.vx *= 0.96;
      q.vy *= 0.96;
    }

    var near = 1e9;
    for (i = 0; i < G.minos.length; i++) {
      var b2 = G.minos[i],
        dd = G.dist[b2.ty * m.w + b2.tx];
      if (dd >= 0 && dd < near) near = dd;
    }
    if (!G.attract && near < 9) {
      Snd.heartT -= dt;
      if (Snd.heartT <= 0) {
        var f = 1 - near / 9;
        Snd.heartT = 1.5 - f * 1.05;
        Snd.heart(0.35 + f * 0.75);
      }
    }
    Snd.dripT -= dt;
    if (Snd.dripT <= 0) {
      Snd.dripT = rnd(4, 10);
      Snd.drip();
    }

    var k = 1 - Math.exp(-dt * 7);
    G.cam.x += (p.x - G.cam.x) * k;
    G.cam.y += (p.y - G.cam.y) * k;
    G.zoom += (G.zoomT - G.zoom) * (1 - Math.exp(-dt * 6));
    G.shake *= Math.exp(-dt * 7.5);
    if (G.shake < 0.05) G.shake = 0;
    G.sx = (Math.random() - 0.5) * G.shake;
    G.sy = (Math.random() - 0.5) * G.shake;
    if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 1.9);
  }
  function attractBrain(dt) {
    var p = G.p,
      m = G.m;
    G.attractT -= dt;
    if (p.tt >= 1 && (!G.path.length || G.attractT <= 0)) {
      G.attractT = rnd(2.5, 5);
      var best = -1,
        bestScore = -1e9;
      for (var i = 0; i < 40; i++) {
        var ti = (Math.random() * m.w * m.h) | 0;
        if (!m.t[ti] || G.dist[ti] < 3) continue;
        var s = (m.seen[ti] ? 0 : 26) - Math.abs(G.dist[ti] - 11);
        if (s > bestScore) {
          bestScore = s;
          best = ti;
        }
      }
      if (best >= 0) walkTo(best);
    }
    if (p.tt >= 1 && G.path.length) {
      var nt = G.path[0],
        nx = nt % m.w,
        ny = (nt / m.w) | 0;
      if (Math.abs(nx - p.tx) + Math.abs(ny - p.ty) === 1) {
        if (tryStep(nx - p.tx, ny - p.ty)) G.path.shift();
        else G.path = [];
      } else G.path = [];
    }
    if (G.attractT < 1.2 && !G.raise && Math.random() < 0.01) {
      G.raise = true;
      Snd.raise();
    } else if (G.raise && Math.random() < 0.02) G.raise = false;
    if (G.hasKey && p.ty * m.w + p.tx === G.exit) {
      G.floor = G.floor >= 6 ? 1 : G.floor + 1;
      buildFloor();
    }
  }

  /* ============ render ============ */
  var COLD_FLOOR = "#141b24",
    COLD_TOP = "#1d2734",
    COLD_FRONT = "#0f151d";
  var WARM_FLOOR = "#6d5943",
    WARM_TOP = "#96795a",
    WARM_FRONT = "#413528";
  function render() {
    var m = G.m;
    ctx.fillStyle = "#07090d";
    ctx.fillRect(0, 0, W, H);
    if (!m) return;
    var sc = CELL * G.zoom;
    var ox = W / 2 - G.cam.x * G.zoom + G.sx,
      oy = H / 2 - G.cam.y * G.zoom + G.sy;
    function SX(wx) {
      return wx * G.zoom + ox;
    }
    function SY(wy) {
      return wy * G.zoom + oy;
    }
    var x0 = Math.max(0, Math.floor((G.cam.x - W / 2 / G.zoom) / CELL) - 1);
    var x1 = Math.min(
      m.w - 1,
      Math.ceil((G.cam.x + W / 2 / G.zoom) / CELL) + 1,
    );
    var y0 = Math.max(0, Math.floor((G.cam.y - H / 2 / G.zoom) / CELL) - 2);
    var y1 = Math.min(
      m.h - 1,
      Math.ceil((G.cam.y + H / 2 / G.zoom) / CELL) + 2,
    );
    var wallH = Math.round(sc * 0.2),
      x,
      y,
      i,
      L;

    ctx.beginPath();
    for (y = y0; y <= y1; y++)
      for (x = x0; x <= x1; x++) {
        i = y * m.w + x;
        if (!m.seen[i] || m.t[i] !== 1) continue;
        ctx.rect(SX(x * CELL), SY(y * CELL), sc + 0.6, sc + 0.6);
      }
    ctx.fillStyle = COLD_FLOOR;
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,.35)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    for (y = y0; y <= y1; y++)
      for (x = x0; x <= x1; x++) {
        i = y * m.w + x;
        if (!m.seen[i] || m.t[i] !== 0) continue;
        ctx.rect(SX(x * CELL), SY(y * CELL) - wallH, sc + 0.6, sc + 0.6);
      }
    ctx.fillStyle = COLD_TOP;
    ctx.fill();
    ctx.beginPath();
    for (y = y0; y <= y1; y++)
      for (x = x0; x <= x1; x++) {
        i = y * m.w + x;
        if (!m.seen[i] || m.t[i] !== 0) continue;
        ctx.rect(
          SX(x * CELL),
          SY(y * CELL) + sc - wallH,
          sc + 0.6,
          wallH + 0.6,
        );
      }
    ctx.fillStyle = COLD_FRONT;
    ctx.fill();

    var buckets = [[], [], [], [], [], []];
    for (y = y0; y <= y1; y++)
      for (x = x0; x <= x1; x++) {
        i = y * m.w + x;
        L = m.lit[i];
        if (L <= 0.02) continue;
        var b = Math.min(5, Math.floor(L * 6));
        buckets[b].push(x, y);
      }
    for (var bi = 0; bi < 6; bi++) {
      var arr = buckets[bi];
      if (!arr.length) continue;
      var a = (bi + 1) / 6;
      ctx.globalAlpha = a * 0.95;
      ctx.beginPath();
      for (var q = 0; q < arr.length; q += 2) {
        x = arr[q];
        y = arr[q + 1];
        if (m.t[y * m.w + x] === 1)
          ctx.rect(SX(x * CELL), SY(y * CELL), sc + 0.6, sc + 0.6);
      }
      ctx.fillStyle = WARM_FLOOR;
      ctx.fill();
      ctx.beginPath();
      for (var q2 = 0; q2 < arr.length; q2 += 2) {
        x = arr[q2];
        y = arr[q2 + 1];
        if (m.t[y * m.w + x] === 0)
          ctx.rect(SX(x * CELL), SY(y * CELL) - wallH, sc + 0.6, sc + 0.6);
      }
      ctx.fillStyle = WARM_TOP;
      ctx.fill();
      ctx.beginPath();
      for (var q3 = 0; q3 < arr.length; q3 += 2) {
        x = arr[q3];
        y = arr[q3 + 1];
        if (m.t[y * m.w + x] === 0)
          ctx.rect(
            SX(x * CELL),
            SY(y * CELL) + sc - wallH,
            sc + 0.6,
            wallH + 0.6,
          );
      }
      ctx.fillStyle = WARM_FRONT;
      ctx.fill();
      ctx.globalAlpha = a * 0.5;
      ctx.beginPath();
      for (var q4 = 0; q4 < arr.length; q4 += 2) {
        x = arr[q4];
        y = arr[q4 + 1];
        if (m.t[y * m.w + x] !== 0) continue;
        var sxp = SX(x * CELL),
          syp = SY(y * CELL) - wallH;
        ctx.moveTo(sxp + 2, syp + 1.5);
        ctx.lineTo(sxp + sc - 2, syp + 1.5);
      }
      ctx.strokeStyle = "rgba(255,225,180,.5)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.globalAlpha = 0.5;
    for (y = y0; y <= y1; y++)
      for (x = x0; x <= x1; x++) {
        i = y * m.w + x;
        if (m.t[i] !== 1 || m.lit[i] < 0.3) continue;
        var v = m.variant[i];
        if (v < 26) {
          ctx.fillStyle = "rgba(63,168,138,.16)";
          ctx.fillRect(
            SX(x * CELL) + sc * 0.18,
            SY(y * CELL) + sc * 0.62,
            sc * 0.3,
            sc * 0.18,
          );
        } else if (v > 236) {
          ctx.strokeStyle = "rgba(0,0,0,.35)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(SX(x * CELL) + sc * 0.2, SY(y * CELL) + sc * 0.3);
          ctx.lineTo(SX(x * CELL) + sc * 0.55, SY(y * CELL) + sc * 0.68);
          ctx.stroke();
        }
      }
    ctx.globalAlpha = 1;

    drawExit(SX, SY, sc);
    for (i = 0; i < G.items.length; i++) {
      var it = G.items[i];
      var ti = it.tile;
      if (!m.seen[ti]) continue;
      var lit = Math.max(m.lit[ti], 0.16);
      drawItem(it, SX(it.x), SY(it.y), sc, lit);
    }

    if (
      G.hover >= 0 &&
      m.seen[G.hover] &&
      m.t[G.hover] === 1 &&
      G.state === "playing"
    ) {
      var hx = G.hover % m.w,
        hy = (G.hover / m.w) | 0;
      ctx.strokeStyle = "rgba(232,178,58,.7)";
      ctx.lineWidth = 2;
      ctx.strokeRect(SX(hx * CELL) + 3, SY(hy * CELL) + 3, sc - 6, sc - 6);
    }
    if (G.path.length && G.state === "playing") {
      ctx.fillStyle = "rgba(232,178,58,.55)";
      for (i = 0; i < G.path.length; i++) {
        var pt = G.path[i],
          px2 = pt % m.w,
          py2 = (pt / m.w) | 0;
        ctx.beginPath();
        ctx.arc(SX((px2 + 0.5) * CELL), SY((py2 + 0.5) * CELL), 2.4, 0, TAU);
        ctx.fill();
      }
    }

    for (i = 0; i < G.minos.length; i++) drawMino(G.minos[i], SX, SY, sc);
    drawPlayer(SX, SY, sc);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (i = 0; i < G.parts.length; i++) {
      var pp = G.parts[i],
        al = clamp(pp.life / pp.max, 0, 1);
      ctx.globalAlpha = al * 0.9;
      ctx.fillStyle = pp.col;
      ctx.beginPath();
      ctx.arc(SX(pp.x), SY(pp.y), pp.r * al * G.zoom, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    var pr = visionTiles() * sc;
    var pxs = SX(G.p.x),
      pys = SY(G.p.y);
    var flick = 0.86 + Math.sin(G.t * 13) * 0.06 + Math.sin(G.t * 29) * 0.04;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var lg = ctx.createRadialGradient(pxs, pys, 0, pxs, pys, pr * flick);
    var inten = G.raise ? 0.3 : 0.2;
    lg.addColorStop(0, "rgba(255,196,110," + inten + ")");
    lg.addColorStop(0.42, "rgba(255,140,60," + inten * 0.45 + ")");
    lg.addColorStop(1, "rgba(255,110,40,0)");
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    var vg = ctx.createRadialGradient(
      W / 2,
      H / 2,
      Math.min(W, H) * 0.34,
      W / 2,
      H / 2,
      Math.max(W, H) * 0.78,
    );
    vg.addColorStop(0, "rgba(4,6,9,0)");
    vg.addColorStop(1, "rgba(4,6,9,.85)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    drawMinimap();

    if (G.flash > 0.003) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.62, G.flash);
      ctx.fillStyle = G.flashCol;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    if (!G.attract && G.oil < 22 && G.state === "playing") {
      var a2 = (1 - G.oil / 22) * 0.3 * (0.6 + 0.4 * Math.sin(G.t * 7));
      ctx.save();
      ctx.globalAlpha = a2;
      ctx.fillStyle = "#0b0e13";
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }
  function drawExit(SX, SY, sc) {
    var m = G.m,
      ti = G.exit;
    if (!m.seen[ti]) return;
    var ex = ((ti % m.w) + 0.5) * CELL,
      ey = (((ti / m.w) | 0) + 0.5) * CELL;
    var x = SX(ex),
      y = SY(ey),
      L = Math.max(m.lit[ti], 0.2);
    ctx.save();
    ctx.globalAlpha = Math.max(0.42, L);
    ctx.fillStyle = "#0a0c11";
    ctx.fillRect(x - sc * 0.36, y - sc * 0.36, sc * 0.72, sc * 0.72);
    if (G.hasKey) {
      for (var s = 0; s < 3; s++) {
        ctx.fillStyle =
          "rgba(" +
          (60 - s * 14) +
          "," +
          (48 - s * 12) +
          "," +
          (34 - s * 8) +
          ",1)";
        ctx.fillRect(
          x - sc * 0.3 + s * sc * 0.06,
          y - sc * 0.26 + s * sc * 0.14,
          sc * 0.6 - s * sc * 0.12,
          sc * 0.12,
        );
      }
      ctx.strokeStyle = "#e8b23a";
      ctx.lineWidth = 2;
      ctx.strokeRect(x - sc * 0.36, y - sc * 0.36, sc * 0.72, sc * 0.72);
      var pulse = 0.5 + 0.5 * Math.sin(G.t * 3);
      ctx.globalAlpha = (0.3 + pulse * 0.4) * Math.max(0.4, L);
      ctx.strokeStyle = "#ffb545";
      ctx.lineWidth = 1.5;
      for (var c = 0; c < 2; c++) {
        var yy = y - sc * 0.1 + c * sc * 0.18 + ((G.t * 22) % (sc * 0.18));
        ctx.beginPath();
        ctx.moveTo(x - sc * 0.14, yy);
        ctx.lineTo(x, yy + sc * 0.1);
        ctx.lineTo(x + sc * 0.14, yy);
        ctx.stroke();
      }
    } else {
      ctx.strokeStyle = "#5d6472";
      ctx.lineWidth = 2.4;
      for (var b = 0; b < 4; b++) {
        var bx = x - sc * 0.26 + b * sc * 0.174;
        ctx.beginPath();
        ctx.moveTo(bx, y - sc * 0.34);
        ctx.lineTo(bx, y + sc * 0.34);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(x - sc * 0.34, y - sc * 0.1);
      ctx.lineTo(x + sc * 0.34, y - sc * 0.1);
      ctx.stroke();
      ctx.fillStyle = "#8b95a3";
      ctx.fillRect(x - sc * 0.08, y - sc * 0.02, sc * 0.16, sc * 0.16);
    }
    ctx.restore();
  }
  function drawItem(it, x, y, sc, L) {
    ctx.save();
    ctx.globalAlpha = Math.max(0.34, L);
    var bob = Math.sin(G.t * 2.4 + it.ph) * sc * 0.05;
    y += bob;
    if (it.type === "gold") {
      ctx.fillStyle = "#8a6a1c";
      ctx.beginPath();
      ctx.ellipse(x, y + sc * 0.1, sc * 0.19, sc * 0.09, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#e8b23a";
      ctx.beginPath();
      ctx.ellipse(x, y + sc * 0.04, sc * 0.17, sc * 0.08, 0, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(
        x - sc * 0.05,
        y - sc * 0.04,
        sc * 0.13,
        sc * 0.065,
        -0.2,
        0,
        TAU,
      );
      ctx.fill();
      ctx.fillStyle = "#fff0c4";
      ctx.beginPath();
      ctx.ellipse(
        x - sc * 0.07,
        y - sc * 0.06,
        sc * 0.05,
        sc * 0.025,
        -0.2,
        0,
        TAU,
      );
      ctx.fill();
      if (L > 0.4) {
        ctx.globalCompositeOperation = "lighter";
        var sp = 0.5 + 0.5 * Math.sin(G.t * 4 + it.ph);
        ctx.globalAlpha = sp * 0.5;
        ctx.fillStyle = "#ffe9a8";
        ctx.fillRect(x - sc * 0.02, y - sc * 0.22, sc * 0.04, sc * 0.2);
        ctx.fillRect(x - sc * 0.11, y - sc * 0.14, sc * 0.22, sc * 0.035);
      }
    } else if (it.type === "flask") {
      ctx.fillStyle = "#2b3340";
      ctx.fillRect(x - sc * 0.05, y - sc * 0.24, sc * 0.1, sc * 0.1);
      ctx.fillStyle = "#c9a227";
      ctx.beginPath();
      ctx.moveTo(x - sc * 0.11, y - sc * 0.14);
      ctx.lineTo(x + sc * 0.11, y - sc * 0.14);
      ctx.lineTo(x + sc * 0.14, y + sc * 0.16);
      ctx.lineTo(x - sc * 0.14, y + sc * 0.16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffb545";
      ctx.beginPath();
      ctx.moveTo(x - sc * 0.09, y - sc * 0.02);
      ctx.lineTo(x + sc * 0.09, y - sc * 0.02);
      ctx.lineTo(x + sc * 0.12, y + sc * 0.13);
      ctx.lineTo(x - sc * 0.12, y + sc * 0.13);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#14100d";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x - sc * 0.11, y - sc * 0.14);
      ctx.lineTo(x + sc * 0.11, y - sc * 0.14);
      ctx.lineTo(x + sc * 0.14, y + sc * 0.16);
      ctx.lineTo(x - sc * 0.14, y + sc * 0.16);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.55)";
      ctx.fillRect(x - sc * 0.08, y - sc * 0.06, sc * 0.025, sc * 0.14);
    } else if (it.type === "key") {
      ctx.globalCompositeOperation = "lighter";
      var g = ctx.createRadialGradient(x, y, 0, x, y, sc * 0.6);
      g.addColorStop(0, "rgba(232,178,58,.4)");
      g.addColorStop(1, "rgba(232,178,58,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - sc * 0.6, y - sc * 0.6, sc * 1.2, sc * 1.2);
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = "#e4dcc8";
      ctx.lineWidth = Math.max(2, sc * 0.07);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(x - sc * 0.12, y - sc * 0.1, sc * 0.11, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - sc * 0.03, y - sc * 0.02);
      ctx.lineTo(x + sc * 0.18, y + sc * 0.18);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + sc * 0.1, y + sc * 0.1);
      ctx.lineTo(x + sc * 0.16, y + sc * 0.04);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + sc * 0.16, y + sc * 0.16);
      ctx.lineTo(x + sc * 0.22, y + sc * 0.1);
      ctx.stroke();
    } else if (it.type === "relic") {
      ctx.globalCompositeOperation = "lighter";
      var pulse = 0.45 + 0.35 * Math.sin(G.t * 2.2 + it.ph);
      var g2 = ctx.createRadialGradient(x, y, 0, x, y, sc * 0.75);
      g2.addColorStop(0, "rgba(232,178,58," + pulse * 0.5 + ")");
      g2.addColorStop(1, "rgba(232,178,58,0)");
      ctx.fillStyle = g2;
      ctx.fillRect(x - sc * 0.75, y - sc * 0.75, sc * 1.5, sc * 1.5);
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#2c47a0";
      ctx.fillRect(x - sc * 0.2, y - sc * 0.16, sc * 0.4, sc * 0.32);
      ctx.strokeStyle = "#e8b23a";
      ctx.lineWidth = 2;
      ctx.strokeRect(x - sc * 0.2, y - sc * 0.16, sc * 0.4, sc * 0.32);
      ctx.beginPath();
      ctx.moveTo(x, y - sc * 0.16);
      ctx.lineTo(x, y + sc * 0.16);
      ctx.moveTo(x - sc * 0.2, y);
      ctx.lineTo(x + sc * 0.2, y);
      ctx.stroke();
      ctx.fillStyle = "#d8402c";
      ctx.beginPath();
      ctx.arc(x, y, sc * 0.055, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
  function drawPlayer(SX, SY, sc) {
    var p = G.p,
      x = SX(p.x),
      y = SY(p.y);
    if (p.inv > 0 && Math.floor(G.t * 20) % 2 === 0) return;
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,.45)";
    ctx.beginPath();
    ctx.ellipse(x, y + sc * 0.26, sc * 0.24, sc * 0.1, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#2b3a52";
    ctx.beginPath();
    ctx.moveTo(x, y - sc * 0.26);
    ctx.quadraticCurveTo(
      x + sc * 0.24,
      y - sc * 0.05,
      x + sc * 0.2,
      y + sc * 0.24,
    );
    ctx.lineTo(x - sc * 0.2, y + sc * 0.24);
    ctx.quadraticCurveTo(x - sc * 0.24, y - sc * 0.05, x, y - sc * 0.26);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#0f151d";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = "#3d5170";
    ctx.beginPath();
    ctx.arc(x, y - sc * 0.2, sc * 0.12, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#0f151d";
    ctx.stroke();
    ctx.fillStyle = "rgba(255,181,69,.5)";
    ctx.beginPath();
    ctx.arc(x + sc * 0.05, y - sc * 0.2, sc * 0.06, 0, TAU);
    ctx.fill();
    var fx = x + p.face[0] * sc * 0.34,
      fy = y - sc * 0.34 + p.face[1] * sc * 0.16;
    ctx.strokeStyle = "#6b4a2a";
    ctx.lineWidth = Math.max(2, sc * 0.07);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x + p.face[0] * sc * 0.1, y - sc * 0.04);
    ctx.lineTo(fx, fy + sc * 0.08);
    ctx.stroke();
    ctx.globalCompositeOperation = "lighter";
    var fl =
      (G.raise ? 1.5 : 1) *
      (0.86 + Math.sin(G.t * 17) * 0.1 + Math.sin(G.t * 31) * 0.06);
    var g = ctx.createRadialGradient(fx, fy, 0, fx, fy, sc * 0.36 * fl);
    g.addColorStop(0, "rgba(255,240,200,.95)");
    g.addColorStop(0.35, "rgba(255,181,69,.7)");
    g.addColorStop(1, "rgba(255,106,42,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(fx, fy, sc * 0.36 * fl, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(255,247,222,.95)";
    ctx.beginPath();
    ctx.ellipse(
      fx,
      fy - sc * 0.02 * fl,
      sc * 0.055 * fl,
      sc * 0.1 * fl,
      0,
      0,
      TAU,
    );
    ctx.fill();
    ctx.restore();
  }
  function drawMino(b, SX, SY, sc) {
    var m = G.m,
      ti = b.ty * m.w + b.tx,
      L = m.lit[ti] || 0;
    var x = SX(b.x),
      y = SY(b.y);
    var pd =
      Math.sqrt((b.x - G.p.x) * (b.x - G.p.x) + (b.y - G.p.y) * (b.y - G.p.y)) /
      CELL;
    if (L > 0.06) {
      ctx.save();
      ctx.globalAlpha = clamp(0.35 + L, 0, 1);
      ctx.fillStyle = "rgba(0,0,0,.5)";
      ctx.beginPath();
      ctx.ellipse(x, y + sc * 0.3, sc * 0.3, sc * 0.12, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = b.stun > 0 ? "#3a2a2e" : "#1c1518";
      ctx.beginPath();
      ctx.moveTo(x - sc * 0.3, y + sc * 0.28);
      ctx.quadraticCurveTo(
        x - sc * 0.36,
        y - sc * 0.16,
        x - sc * 0.16,
        y - sc * 0.26,
      );
      ctx.quadraticCurveTo(x, y - sc * 0.4, x + sc * 0.16, y - sc * 0.26);
      ctx.quadraticCurveTo(
        x + sc * 0.36,
        y - sc * 0.16,
        x + sc * 0.3,
        y + sc * 0.28,
      );
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#0a0709";
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.strokeStyle = "#c9b48a";
      ctx.lineWidth = Math.max(2, sc * 0.075);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x - sc * 0.16, y - sc * 0.24);
      ctx.quadraticCurveTo(
        x - sc * 0.36,
        y - sc * 0.4,
        x - sc * 0.28,
        y - sc * 0.5,
      );
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + sc * 0.16, y - sc * 0.24);
      ctx.quadraticCurveTo(
        x + sc * 0.36,
        y - sc * 0.4,
        x + sc * 0.28,
        y - sc * 0.5,
      );
      ctx.stroke();
      ctx.fillStyle = "#4a3a2c";
      ctx.fillRect(x - sc * 0.12, y + sc * 0.02, sc * 0.24, sc * 0.1);
      ctx.restore();
    }
    if (pd < 9.5) {
      var a = clamp(1 - pd / 9.5, 0.18, 1) * (b.stun > 0 ? 0.4 : 1);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = a;
      var pulse = 0.75 + 0.25 * Math.sin(G.t * 5 + b.tx);
      for (var s = -1; s <= 1; s += 2) {
        var ex = x + s * sc * 0.1,
          ey = y - sc * 0.19;
        var g = ctx.createRadialGradient(ex, ey, 0, ex, ey, sc * 0.2 * pulse);
        g.addColorStop(0, "rgba(255,120,50,.95)");
        g.addColorStop(1, "rgba(255,60,20,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ex, ey, sc * 0.2 * pulse, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "#ffd9a0";
        ctx.beginPath();
        ctx.arc(ex, ey, sc * 0.035, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
    if (b.stun > 0 && L > 0.06) {
      ctx.save();
      ctx.strokeStyle = "rgba(232,178,58,.8)";
      ctx.lineWidth = 1.6;
      for (var k = 0; k < 3; k++) {
        var a2 = G.t * 4 + (k * TAU) / 3;
        ctx.beginPath();
        ctx.arc(
          x + Math.cos(a2) * sc * 0.26,
          y - sc * 0.46 + Math.sin(a2) * sc * 0.08,
          sc * 0.04,
          0,
          TAU,
        );
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  function drawMinimap() {
    var m = G.m;
    var mc = clamp(140 / m.w, 1.3, 3.2);
    var mw = m.w * mc,
      mh = m.h * mc;
    var pad = 12,
      x = W - mw - pad,
      y = H - mh - pad;
    if (mw > W * 0.42 || mh > H * 0.42) return;
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = "#e9dcbe";
    ctx.fillRect(x - 6, y - 14, mw + 12, mh + 20);
    ctx.strokeStyle = "#2a2118";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 6, y - 14, mw + 12, mh + 20);
    ctx.fillStyle = "#5a4c3a";
    ctx.font = '700 7px "Cinzel", serif';
    ctx.fillText("MAPPA", x - 2, y - 5);
    for (var ty = 0; ty < m.h; ty++)
      for (var tx = 0; tx < m.w; tx++) {
        var i = ty * m.w + tx;
        if (!m.seen[i]) continue;
        ctx.fillStyle = m.t[i] === 1 ? "#c3b28c" : "#4a3f30";
        ctx.fillRect(x + tx * mc, y + ty * mc, mc + 0.4, mc + 0.4);
      }
    if (m.seen[G.exit]) {
      ctx.fillStyle = G.hasKey ? "#3fa88a" : "#d8402c";
      ctx.fillRect(
        x + (G.exit % m.w) * mc - 1,
        y + ((G.exit / m.w) | 0) * mc - 1,
        mc + 2,
        mc + 2,
      );
    }
    if (G.keyTile >= 0 && m.seen[G.keyTile] && !G.hasKey) {
      ctx.fillStyle = "#3a63c8";
      ctx.fillRect(
        x + (G.keyTile % m.w) * mc - 1,
        y + ((G.keyTile / m.w) | 0) * mc - 1,
        mc + 2,
        mc + 2,
      );
    }
    var px = x + (G.p.x / CELL) * mc,
      py = y + (G.p.y / CELL) * mc;
    ctx.fillStyle = "#ffb545";
    ctx.beginPath();
    ctx.arc(px, py, Math.max(2, mc * 0.9), 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#2a2118";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  /* ============ hud ============ */
  var shown = {
    score: -1,
    best: -1,
    oil: -1,
    vigor: -1,
    maxV: -1,
    key: null,
    floor: -1,
    mult: -1,
    raise: null,
  };
  function buildShields() {
    var host = $("shields");
    host.innerHTML = "";
    for (var i = 0; i < G.maxVigor; i++) {
      var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      s.setAttribute("viewBox", "0 0 24 28");
      s.innerHTML =
        '<path d="M12 1 23 5v10c0 7-5 10-11 12C6 25 1 22 1 15V5z" fill="' +
        (i < G.vigor ? "#d8402c" : "#2a333f") +
        '" stroke="' +
        (i < G.vigor ? "#e8b23a" : "#3b4756") +
        '" stroke-width="1.6"/>' +
        (i < G.vigor
          ? '<path d="M12 7v12M7 12h10" stroke="#e8b23a" stroke-width="1.6"/>'
          : "");
      if (i >= G.vigor) s.setAttribute("class", "gone");
      host.appendChild(s);
    }
  }
  function buildRelicRow() {
    var host = $("relicRow");
    host.innerHTML = "";
    for (var i = 0; i < G.relics.length; i++) {
      var r = RMAP[G.relics[i]];
      var d = document.createElement("span");
      d.className = "rseal";
      d.style.background = r.c;
      d.style.color = r.c;
      d.title = r.n + " — " + r.d;
      d.textContent = r.g;
      host.appendChild(d);
    }
    var lists = [
      ["pRelics", true],
      ["oRelicList", true],
    ];
    for (var L = 0; L < lists.length; L++) {
      var h2 = $(lists[L][0]);
      if (!h2) continue;
      h2.innerHTML = "";
      if (!G.relics.length) {
        h2.innerHTML = '<span class="rchip">No relics taken.</span>';
        continue;
      }
      for (var j = 0; j < G.relics.length; j++) {
        var rr = RMAP[G.relics[j]];
        var c = document.createElement("span");
        c.className = "rchip";
        c.innerHTML = '<i style="background:' + rr.c + '"></i>' + rr.n;
        h2.appendChild(c);
      }
    }
  }
  function syncHud(force) {
    G.disp += (G.score - G.disp) * 0.18;
    if (Math.abs(G.score - G.disp) < 1) G.disp = G.score;
    var sv = Math.round(G.disp);
    if (sv !== shown.score) {
      shown.score = sv;
      $("scoreVal").textContent = fmt(sv);
    }
    var bv = bests[diffKey] || 0;
    if (bv !== shown.best) {
      shown.best = bv;
      $("bestVal").textContent = fmt(bv);
      $("menuBest").textContent = fmt(bv);
      $("menuRank").textContent = bv ? rankFor(bv) : "Unrecorded";
    }
    var ov2 = Math.round((G.oil / G.maxOil) * 100);
    if (ov2 !== shown.oil || force) {
      shown.oil = ov2;
      $("oilVal").textContent = ov2 + "%";
      var f = $("oilFill");
      f.style.width = clamp(ov2, 0, 100) + "%";
      f.classList.toggle("low", ov2 < 22);
    }
    if (G.vigor !== shown.vigor || G.maxVigor !== shown.maxV || force) {
      shown.vigor = G.vigor;
      shown.maxV = G.maxVigor;
      buildShields();
    }
    if (G.hasKey !== shown.key || force) {
      shown.key = G.hasKey;
      $("objKey").classList.toggle("done", G.hasKey);
      $("objGate").classList.toggle("ready", G.hasKey);
    }
    if (G.floor !== shown.floor || force) {
      shown.floor = G.floor;
      $("depthNum").textContent = roman(G.floor);
      $("depthName").textContent = floorName(G.floor);
    }
    if (G.mult !== shown.mult || force) {
      shown.mult = G.mult;
      var mc = $("multChip");
      mc.textContent = "×" + G.mult;
      mc.classList.toggle("on", G.mult > 1);
    }
    if (G.raise !== shown.raise || force) {
      shown.raise = G.raise;
      $("btnRaise").classList.toggle("act", G.raise);
      $("warnChip").classList.toggle("on", G.raise && G.state === "playing");
    }
  }
  var bannerTimer = 0,
    toastTimer = 0;
  function banner(t, s) {
    $("bannerT").textContent = t;
    $("bannerS").textContent = s || "";
    var el = $("banner");
    el.classList.remove("on");
    void el.offsetWidth;
    el.classList.add("on");
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(function () {
      el.classList.remove("on");
    }, 2100);
  }
  function toast(t) {
    var el = $("toast");
    el.textContent = t;
    el.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove("on");
    }, 1800);
  }
  function setState(s) {
    G.state = s;
    document.body.dataset.state = s;
  }
  function ov(id, on) {
    var e = $(id);
    e.classList.toggle("on", on);
    e.setAttribute("aria-hidden", on ? "false" : "true");
  }
  function closeOv() {
    ov("menu", false);
    ov("pause", false);
    ov("over", false);
  }

  function fillChronicle(won, isBest) {
    $("oEyebrow").textContent = won
      ? "THE CHRONICLE · FOLIO COMPLETE"
      : "THE CHRONICLE · FOLIO ENDED";
    $("oTitle").textContent = won
      ? "THE UNDERCROFT IS EMPTY"
      : G.cause === "dark"
        ? "THE DARK TOOK YOU"
        : "THE BEAST TOOK YOU";
    $("oLede").textContent = won
      ? "Ten depths walked, every vault opened, the great undercroft stripped bare. You may go deeper still — the warren digs itself anew below."
      : G.cause === "dark"
        ? "Your tallow burned to nothing in " +
          floorName(G.floor) +
          ". The warren closed around the last of the light."
        : "It counted your steps in " +
          floorName(G.floor) +
          ", and it was patient enough.";
    $("oScore").textContent = fmt(G.score);
    $("oBest").textContent = fmt(bests[G.diff] || 0);
    $("oDepth").textContent =
      roman(Math.min(G.floor, won ? VICTORY : G.floor)) +
      (G.endless ? " +" : "");
    $("oGold").textContent = fmt(G.gold);
    $("oRelics").textContent = G.relics.length;
    $("oSteps").textContent = fmt(G.steps);
    $("oTime").textContent =
      Math.floor(G.time / 60) + ":" + ("0" + Math.floor(G.time % 60)).slice(-2);
    $("oRank").textContent = rankFor(G.score);
    $("oNew").style.display = isBest ? "block" : "none";
    $("btnDeeper").style.display = won ? "inline-flex" : "none";
    $("oSeal").textContent = won ? "EMPTIED" : "SEALED";
    buildRelicRow();
  }
  function startRun() {
    Snd.unlock();
    Snd.ui();
    G = newRun(false);
    shown = {
      score: -1,
      best: -1,
      oil: -1,
      vigor: -1,
      maxV: -1,
      key: null,
      floor: -1,
      mult: -1,
      raise: null,
    };
    closeOv();
    $("depthCard").classList.remove("on");
    $("btnPause").dataset.paused = "false";
    buildFloor();
    buildRelicRow();
    setState("playing");
    layout();
    banner("DEPTH I", floorName(1));
  }
  function toMenu() {
    Snd.ui();
    closeOv();
    G = newRun(true);
    buildFloor();
    buildRelicRow();
    setState("menu");
    ov("menu", true);
    $("btnPause").dataset.paused = "false";
  }
  function pauseGame() {
    if (G.state !== "playing") return;
    setState("paused");
    $("pDepth").textContent = roman(G.floor);
    $("pScore").textContent = fmt(G.score);
    $("pOil").textContent = Math.round((G.oil / G.maxOil) * 100) + "%";
    buildRelicRow();
    $("btnPause").dataset.paused = "true";
    ov("pause", true);
    Snd.ui();
  }
  function resumeGame() {
    if (G.state !== "paused") return;
    setState("playing");
    $("btnPause").dataset.paused = "false";
    ov("pause", false);
    Snd.ui();
  }
  function setDiff(k) {
    if (!DIFF[k]) return;
    diffKey = k;
    store("undercroft.diff", k);
    var b = $("diffSeals").querySelectorAll(".seal");
    for (var i = 0; i < b.length; i++)
      b[i].setAttribute(
        "aria-pressed",
        b[i].dataset.diff === k ? "true" : "false",
      );
    shown.best = -1;
    if (G && G.state === "menu") {
      G.diff = k;
      G.d = DIFF[k];
    }
    Snd.ui();
  }
  function toggleMute() {
    Snd.unlock();
    Snd.set(!Snd.muted);
    var b = $("btnSound");
    b.dataset.on = Snd.muted ? "false" : "true";
    b.setAttribute("aria-label", Snd.muted ? "Unmute sound" : "Mute sound");
    if (!Snd.muted) Snd.ui();
  }
  function setRaise(v) {
    if (G.raise === v) return;
    G.raise = v;
    if (v && G.state === "playing") Snd.raise();
    syncHud();
  }

  /* ============ input ============ */
  function tileAt(ev) {
    var r = canvas.getBoundingClientRect();
    var sx = ev.clientX - r.left,
      sy = ev.clientY - r.top;
    var wx = (sx - (W / 2 - G.cam.x * G.zoom)) / G.zoom,
      wy = (sy - (H / 2 - G.cam.y * G.zoom)) / G.zoom;
    var tx = Math.floor(wx / CELL),
      ty = Math.floor(wy / CELL);
    if (!G.m || tx < 0 || ty < 0 || tx >= G.m.w || ty >= G.m.h) return -1;
    return ty * G.m.w + tx;
  }
  canvas.addEventListener("pointermove", function (ev) {
    if (!G || G.state !== "playing" || ev.pointerType === "touch") return;
    G.hover = tileAt(ev);
  });
  canvas.addEventListener("pointerleave", function () {
    if (G) G.hover = -1;
  });
  canvas.addEventListener("pointerdown", function (ev) {
    Snd.unlock();
    if (!G || G.state !== "playing") return;
    ev.preventDefault();
    var t = tileAt(ev);
    if (t >= 0) {
      if (t === G.p.ty * G.m.w + G.p.tx) {
        G.path = [];
      } else walkTo(t);
    }
  });
  canvas.addEventListener("contextmenu", function (ev) {
    ev.preventDefault();
  });
  window.addEventListener("keydown", function (ev) {
    var k = ev.key;
    if (k === " " || k === "Spacebar") {
      ev.preventDefault();
      if (G.state === "menu") {
        startRun();
        return;
      }
      if (G.state === "over" || G.state === "win") {
        startRun();
        return;
      }
      if (G.state === "playing") setRaise(true);
      return;
    }
    if (k === "ArrowUp" || k === "w" || k === "W") {
      keys.up = true;
      ev.preventDefault();
    }
    if (k === "ArrowDown" || k === "s" || k === "S") {
      keys.down = true;
      ev.preventDefault();
    }
    if (k === "ArrowLeft" || k === "a" || k === "A") {
      keys.left = true;
      ev.preventDefault();
    }
    if (k === "ArrowRight" || k === "d" || k === "D") {
      keys.right = true;
      ev.preventDefault();
    }
    if (k === "p" || k === "P" || k === "Escape") {
      if (G.state === "playing") pauseGame();
      else if (G.state === "paused") resumeGame();
    }
    if (k === "r" || k === "R") {
      if (G.state !== "menu") startRun();
    }
    if (k === "m" || k === "M") toggleMute();
    if (k === "Enter" && G.state === "menu") startRun();
  });
  window.addEventListener("keyup", function (ev) {
    var k = ev.key;
    if (k === " " || k === "Spacebar") setRaise(false);
    if (k === "ArrowUp" || k === "w" || k === "W") keys.up = false;
    if (k === "ArrowDown" || k === "s" || k === "S") keys.down = false;
    if (k === "ArrowLeft" || k === "a" || k === "A") keys.left = false;
    if (k === "ArrowRight" || k === "d" || k === "D") keys.right = false;
  });
  window.addEventListener("blur", function () {
    keys = { up: false, down: false, left: false, right: false };
    if (G) setRaise(false);
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && G && G.state === "playing") pauseGame();
  });
  function bind(id, fn) {
    var e = $(id);
    e.addEventListener("click", function (ev) {
      ev.stopPropagation();
      Snd.unlock();
      fn();
      e.blur();
    });
  }
  bind("btnDescend", startRun);
  bind("btnAgain", startRun);
  bind("btnRestart", function () {
    if (G.state !== "menu") startRun();
  });
  bind("btnPause", function () {
    if (G.state === "playing") pauseGame();
    else if (G.state === "paused") resumeGame();
  });
  bind("btnResume", resumeGame);
  bind("btnPauseRestart", startRun);
  bind("btnPauseMenu", toMenu);
  bind("btnOverMenu", toMenu);
  bind("btnSound", toggleMute);
  bind("btnDeeper", function () {
    if (G.state !== "win") return;
    G.endless = true;
    G.ended = false;
    ov("over", false);
    setState("descend");
    G.transT = 1.1;
    $("dcNum").textContent = roman(G.floor);
    $("dcName").textContent = floorName(G.floor);
    $("depthCard").classList.add("on");
    Snd.descend();
  });
  $("crest").addEventListener("click", function (ev) {
    ev.preventDefault();
    if (G.state !== "menu") toMenu();
  });
  (function () {
    var rb = $("btnRaise");
    var on = function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      Snd.unlock();
      if (G.state === "playing") setRaise(true);
    };
    var off = function () {
      setRaise(false);
    };
    rb.addEventListener("pointerdown", on);
    rb.addEventListener("pointerup", off);
    rb.addEventListener("pointerleave", off);
    rb.addEventListener("pointercancel", off);
    var seals = $("diffSeals").querySelectorAll(".seal");
    for (var i = 0; i < seals.length; i++) {
      (function (b) {
        b.addEventListener("click", function (ev) {
          ev.stopPropagation();
          Snd.unlock();
          setDiff(b.dataset.diff);
          b.blur();
        });
      })(seals[i]);
    }
    var dp = document.querySelectorAll(".dpad button[data-dir]");
    for (var j = 0; j < dp.length; j++) {
      (function (btn) {
        var dir = btn.dataset.dir;
        var down = function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          Snd.unlock();
          keys[dir] = true;
          btn.classList.add("held");
        };
        var up = function () {
          keys[dir] = false;
          btn.classList.remove("held");
        };
        btn.addEventListener("pointerdown", down);
        btn.addEventListener("pointerup", up);
        btn.addEventListener("pointerleave", up);
        btn.addEventListener("pointercancel", up);
      })(dp[j]);
    }
  })();
  window.addEventListener(
    "pointerdown",
    function () {
      Snd.unlock();
    },
    { once: true },
  );

  /* ============ boot & loop ============ */
  G = newRun(true);
  setDiff(diffKey);
  $("btnSound").dataset.on = Snd.muted ? "false" : "true";
  layout();
  buildFloor();
  buildRelicRow();
  syncHud(true);
  ov("menu", true);
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function () {
      layout();
    });
    ro.observe(stage);
    ro.observe(hud);
  }
  window.addEventListener("resize", layout);
  window.addEventListener("orientationchange", function () {
    setTimeout(layout, 220);
  });

  var last = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    var dt = (ts - last) / 1000;
    last = ts;
    if (!(dt > 0)) dt = 0.016;
    if (dt > 0.05) dt = 0.05;
    if (!document.hidden) {
      if (G.state === "playing" || G.state === "menu") update(dt);
      else if (G.state === "descend") {
        G.t += dt;
        G.transT -= dt;
        G.shake *= Math.exp(-dt * 7);
        if (G.transT <= 0) {
          buildFloor();
          $("depthCard").classList.remove("on");
          setState("playing");
          banner("DEPTH " + roman(G.floor), floorName(G.floor));
        }
      } else {
        G.t += dt;
        for (var i = G.parts.length - 1; i >= 0; i--) {
          var q = G.parts[i];
          q.life -= dt;
          if (q.life <= 0) {
            G.parts.splice(i, 1);
            continue;
          }
          q.vy += q.g * dt;
          q.x += q.vx * dt;
          q.y += q.vy * dt;
          q.vx *= 0.96;
          q.vy *= 0.96;
        }
        G.shake *= Math.exp(-dt * 7);
        G.sx = (Math.random() - 0.5) * G.shake;
        G.sy = (Math.random() - 0.5) * G.shake;
        if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 1.9);
      }
      render();
      syncHud();
    }
  }
  requestAnimationFrame(loop);
})();
