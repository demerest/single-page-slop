/* COLD FRONT — game 09. Isometric knockback brawler on a cracking ice lake.
   Save as games/coldfront.js, reference it from games/coldfront.html, then
   register a preview and add the catalogue entry (see GAME-GUIDE.md). */
(function () {
  "use strict";
  var $ = function (id) {
    return document.getElementById(id);
  };
  var clamp = function (v, a, b) {
    return v < a ? a : v > b ? b : v;
  };
  var TAU = Math.PI * 2;
  var rnd = function (a, b) {
    return a + Math.random() * (b - a);
  };
  var randi = function (n) {
    return (Math.random() * n) | 0;
  };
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

  /* ================= constants ================= */
  var GRID = 15,
    CTR = 7.5,
    RAD = 7.0;
  var IX = 40,
    IY = 20,
    ZS = 26,
    DEPTH = 16; /* iso px per grid unit, z px, cliff depth px */
  var PSPD = 4.3,
    PDASH = 15.5,
    PDASHT = 0.16,
    PCD = 0.8,
    PR = 0.36;
  var DIFF = {
    thaw: {
      k: "thaw",
      label: "THAW",
      hearts: 4,
      front: 24,
      spawn: 3.4,
      cap: 8,
      gustCrack: 2,
      speed: 0.9,
      spireFrom: 3,
    },
    blue: {
      k: "blue",
      label: "BLUE HOUR",
      hearts: 3,
      front: 20,
      spawn: 2.7,
      cap: 10,
      gustCrack: 3,
      speed: 1.0,
      spireFrom: 3,
    },
    whiteout: {
      k: "whiteout",
      label: "WHITEOUT",
      hearts: 3,
      front: 16,
      spawn: 2.2,
      cap: 13,
      gustCrack: 4,
      speed: 1.12,
      spireFrom: 2,
    },
  };
  var ENEMY = {
    rime: { hp: 2, speed: 2.3, res: 1.25, r: 0.42, val: 100, seam: "#ff5470" },
    lance: {
      hp: 1,
      speed: 4.6,
      res: 0.75,
      r: 0.34,
      val: 130,
      seam: "#7cffb2",
    },
    spire: { hp: 1, speed: 1.9, res: 1.0, r: 0.38, val: 160, seam: "#b388ff" },
  };
  var diffKey = load("coldfront.diff", "blue");
  if (!DIFF[diffKey]) diffKey = "blue";
  var bests = load("coldfront.best", {});
  if (!bests || typeof bests !== "object") bests = {};

  /* ================= audio ================= */
  var Snd = {
    ctx: null,
    master: null,
    noise: null,
    muted: false,
    wind: null,
    windGain: null,
    windFilter: null,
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
      var len = Math.floor(this.ctx.sampleRate * 1.2);
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      var d = this.noise.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      /* ambient wind bed */
      var n = this.ctx.createBufferSource();
      n.buffer = this.noise;
      n.loop = true;
      var f = this.ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = 380;
      f.Q.value = 0.6;
      var g = this.ctx.createGain();
      g.gain.value = 0.016;
      n.connect(f);
      f.connect(g);
      g.connect(this.master);
      n.start();
      this.wind = n;
      this.windFilter = f;
      this.windGain = g;
    },
    unlock: function () {
      this.init();
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    },
    set: function (m) {
      this.muted = m;
      store("coldfront.muted", m);
      if (this.master)
        this.master.gain.setTargetAtTime(
          m ? 0 : 0.85,
          this.ctx.currentTime,
          0.05,
        );
    },
    windTo: function (v, tau) {
      if (!this.windGain || !this.ctx) return;
      this.windGain.gain.setTargetAtTime(v, this.ctx.currentTime, tau || 0.4);
    },
    tone: function (f, f2, dur, vol, type, delay) {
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
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + dur + 0.05);
    },
    nz: function (dur, vol, f0, f1, type, q, delay) {
      if (!this.ctx || this.muted || !this.noise) return;
      var c = this.ctx,
        t = c.currentTime + (delay || 0);
      var s = c.createBufferSource();
      s.buffer = this.noise;
      s.loop = true;
      var f = c.createBiquadFilter();
      f.type = type || "bandpass";
      f.Q.value = q || 1;
      f.frequency.setValueAtTime(Math.max(40, f0), t);
      f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
      var g = c.createGain();
      g.gain.setValueAtTime(Math.max(0.0002, vol), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f);
      f.connect(g);
      g.connect(this.master);
      s.start(t);
      s.stop(t + dur + 0.05);
    },
    dash: function () {
      this.nz(0.18, 0.1, 500, 2800, "bandpass", 1.3);
      this.tone(240, 130, 0.1, 0.04, "sine");
    },
    crackHit: function () {
      this.nz(0.09, 0.17, 2600, 900, "highpass", 1);
      this.tone(150, 62, 0.13, 0.11, "sine");
      this.tone(rnd(900, 1100), 500, 0.05, 0.05, "triangle");
    },
    shatter: function () {
      var p = rnd(0.88, 1.16);
      this.nz(0.26, 0.13, 3200, 700, "highpass", 0.8);
      var s = [1318, 1760, 2637, 3520];
      for (var i = 0; i < 4; i++)
        this.tone(s[i] * p, s[i] * p * 0.7, 0.16, 0.05, "triangle", i * 0.02);
      this.tone(180 * p, 90, 0.14, 0.08, "square");
    },
    fall: function () {
      this.tone(880, 160, 0.55, 0.055, "sine");
      this.nz(0.34, 0.15, 900, 140, "lowpass", 0.8, 0.42);
      this.tone(95, 48, 0.3, 0.1, "sine", 0.44);
    },
    hurt: function () {
      this.tone(110, 52, 0.4, 0.15, "sawtooth");
      this.nz(0.22, 0.1, 600, 120, "lowpass", 0.9);
      this.tone(233, 219, 0.32, 0.05, "square", 0.02);
    },
    gust: function () {
      this.nz(0.9, 0.13, 240, 1300, "bandpass", 0.7);
      this.nz(1.0, 0.12, 1300, 260, "bandpass", 0.7, 0.9);
      this.windTo(0.085, 0.5);
    },
    horn: function () {
      this.tone(146.8, 146.8, 0.95, 0.085, "sawtooth");
      this.tone(220, 220, 0.95, 0.055, "sawtooth", 0.14);
      this.tone(73.4, 73.4, 1.1, 0.06, "sine", 0.05);
    },
    combo: function (n) {
      var s = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      var k = clamp(n, 1, 5);
      for (var i = 0; i < k; i++)
        this.tone(s[i], 0, 0.22, 0.055, "triangle", i * 0.055);
    },
    creak: function () {
      this.tone(rnd(105, 135), rnd(58, 74), 0.75, 0.028, "sawtooth");
      this.nz(0.5, 0.018, 1300, 420, "bandpass", 7);
    },
    spawn: function () {
      this.tone(72, 50, 0.32, 0.05, "sine");
      this.nz(0.14, 0.03, 1800, 700, "highpass", 1, 0.05);
    },
    spit: function () {
      this.tone(1900, 2600, 0.09, 0.04, "triangle");
      this.nz(0.1, 0.04, 3400, 1600, "bandpass", 2);
    },
    ui: function () {
      this.tone(1400, 900, 0.05, 0.04, "triangle");
    },
    best: function () {
      var s = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      for (var i = 0; i < 5; i++)
        this.tone(s[i], 0, 0.5, 0.06, "triangle", i * 0.09);
    },
    over: function () {
      var s = [329.6, 261.6, 196, 146.8];
      for (var i = 0; i < 4; i++)
        this.tone(s[i], s[i] * 0.94, 0.6, 0.07, "sawtooth", i * 0.19);
      this.nz(0.8, 0.05, 500, 100, "lowpass", 0.8, 0.1);
    },
  };
  Snd.muted = load("coldfront.muted", false) === true;

  /* ================= canvas ================= */
  var canvas = $("board"),
    ctx = canvas.getContext("2d", { alpha: false });
  var stage = $("stage"),
    topEl = $("top");
  var W = 0,
    H = 0,
    DPR = 1;
  var CAM = { z: 1, ox: 0, oy: 0 };
  function layout() {
    document.documentElement.style.setProperty(
      "--top",
      (topEl.offsetHeight || 52) + "px",
    );
    var r = stage.getBoundingClientRect();
    var w = Math.max(120, Math.round(r.width)),
      h = Math.max(120, Math.round(r.height));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    W = w;
    H = h;
    DPR = dpr;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fitCamera();
  }
  function fitCamera() {
    if (!W || !H) return;
    var z = clamp(Math.min(W / 1360, H / 860), 0.24, 1.5);
    CAM.z = z;
    CAM.ox = W / 2;
    CAM.oy = H / 2 - GRID * IY * z * 0.5;
  }
  function proj(gx, gy, gz) {
    return {
      x: (gx - gy) * IX * CAM.z + CAM.ox,
      y: ((gx + gy) * IY - (gz || 0) * ZS) * CAM.z + CAM.oy,
    };
  }
  function unproj(sx, sy) {
    var px = (sx - CAM.ox) / CAM.z;
    var py = (sy - CAM.oy) / CAM.z + GRID * IY * 0.5;
    return {
      x: (px / IX + py / IY) / 2,
      y: (py / IY - px / IX) / 2,
    };
  }

  /* ================= world ================= */
  var G = null;
  function key(x, y) {
    return x + "," + y;
  }
  function buildTiles() {
    var tiles = {},
      rim = [];
    for (var x = 0; x < GRID; x++)
      for (var y = 0; y < GRID; y++) {
        var dx = x + 0.5 - CTR,
          dy = y + 0.5 - CTR;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d > RAD) continue;
        tiles[key(x, y)] = {
          x: x,
          y: y,
          hp: 2,
          shade: Math.random(),
          cracks: null,
          under: 0,
          d: d,
        };
        if (d > RAD - 1.7) rim.push(tiles[key(x, y)]);
      }
    return { tiles: tiles, rim: rim };
  }
  function tileAt(gx, gy) {
    var x = Math.floor(gx),
      y = Math.floor(gy);
    if (x < 0 || y < 0 || x >= GRID || y >= GRID) return null;
    return G.tiles[key(x, y)] || null;
  }
  function onIce(gx, gy) {
    var t = tileAt(gx, gy);
    if (t && t.hp > 0) return true;
    var dx = gx + 0.0001 - CTR,
      dy = gy - CTR;
    return Math.sqrt(dx * dx + dy * dy) <= RAD + 0.3;
  }
  function genCracks(t) {
    var n = 4 + randi(3),
      segs = [];
    for (var i = 0; i < n; i++) {
      var a = rnd(0, TAU),
        r0 = rnd(0.05, 0.2),
        r1 = rnd(0.35, 0.52);
      var mx = Math.cos(a) * (r0 + r1) * 0.5 + rnd(-0.08, 0.08),
        my = Math.sin(a) * (r0 + r1) * 0.5 + rnd(-0.08, 0.08);
      segs.push([
        Math.cos(a) * r0,
        Math.sin(a) * r0,
        mx,
        my,
        Math.cos(a + rnd(-0.3, 0.3)) * r1,
        Math.sin(a + rnd(-0.3, 0.3)) * r1,
      ]);
    }
    t.cracks = segs;
  }
  function newGame(dk) {
    var d = DIFF[dk],
      w = buildTiles();
    var g = {
      state: "playing",
      diff: dk,
      d: d,
      tiles: w.tiles,
      rim: w.rim,
      t: 0,
      score: 0,
      disp: 0,
      combo: 0,
      bestCombo: 0,
      ringouts: 0,
      shattered: 0,
      front: 1,
      frontT: d.front,
      spawnT: 2.2,
      gustT: 0,
      gustX: 0,
      gustY: 0,
      creakT: rnd(3, 7),
      hitstop: 0,
      shake: 0,
      sx: 0,
      sy: 0,
      flash: 0,
      flashCol: "#cfeeff",
      enemies: [],
      marks: [],
      projs: [],
      parts: [],
      texts: [],
      snow: [],
      ended: false,
      deathCause: "",
      p: {
        x: CTR,
        y: CTR,
        vx: 0,
        vy: 0,
        z: 0,
        vz: 0,
        hp: d.hearts,
        maxHp: d.hearts,
        face: { x: 1, y: 0 },
        dashT: 0,
        cd: 0,
        inv: 0,
        falling: false,
        trail: [],
        trailT: 0,
      },
    };
    for (var i = 0; i < 90; i++)
      g.snow.push({
        x: Math.random() * 1600,
        y: Math.random() * 900,
        r: rnd(0.6, 2.1),
        vx: rnd(-14, -4),
        vy: rnd(10, 34),
        a: rnd(0.12, 0.5),
        ph: rnd(0, TAU),
      });
    for (var s = 0; s < 3; s++) spawnMark(g, "rime");
    return g;
  }
  /* ================= gameplay ================= */
  function spawnMark(g, type) {
    var t = g.rim[randi(g.rim.length)];
    if (!t || t.hp <= 0) return;
    g.marks.push({ x: t.x + 0.5, y: t.y + 0.5, t: 0.9, type: type });
  }
  function pickType(g) {
    var f = g.front,
      sf = g.d.spireFrom;
    var r = Math.random();
    if (f >= sf && r < 0.18) return "spire";
    if (f >= 2 && r < 0.48) return "lance";
    return "rime";
  }
  function spawnEnemy(g, type, x, y) {
    var e = ENEMY[type];
    g.enemies.push({
      type: type,
      x: x,
      y: y,
      vx: 0,
      vy: 0,
      z: 0.7,
      hp: e.hp,
      r: e.r,
      st: "seek",
      stT: rnd(0.6, 1.4),
      ang: rnd(0, TAU),
      hitCd: 0,
      lastHit: 0,
      lastHitBy: null,
      falling: false,
      trail: [],
      trailT: 0,
      bob: rnd(0, TAU),
      flash: 0,
    });
  }
  function addText(g, x, y, txt, c) {
    g.texts.push({ x: x, y: y, txt: txt, c: c || "#dff4ff", life: 1.15 });
    if (g.texts.length > 14) g.texts.shift();
  }
  function burst(g, x, y, z, n, cols, spd, up) {
    for (var i = 0; i < n; i++) {
      var a = rnd(0, TAU),
        s = rnd(spd * 0.3, spd);
      g.parts.push({
        x: x,
        y: y,
        z: z,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        vz: rnd(up * 0.3, up),
        r: rnd(1.2, 3.4),
        life: rnd(0.4, 0.9),
        max: 0.9,
        c: cols[randi(cols.length)],
        grav: 15,
      });
    }
    if (g.parts.length > 340) g.parts.splice(0, g.parts.length - 340);
  }
  function ripple(g, x, y, c) {
    g.parts.push({
      x: x,
      y: y,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      r: 6,
      life: 0.7,
      max: 0.7,
      c: c,
      grav: 0,
      ring: true,
    });
  }
  function crackTile(g, t, silent) {
    if (!t || t.hp <= 0) return;
    t.hp--;
    t.under = 0;
    if (t.hp === 1) {
      genCracks(t);
      if (!silent) {
        Snd.creak();
        burst(g, t.x + 0.5, t.y + 0.5, 0, 4, ["#9fd4ee", "#dff4ff"], 2, 3);
      }
    } else {
      t.cracks = null;
      if (!silent) {
        Snd.crackHit();
        burst(
          g,
          t.x + 0.5,
          t.y + 0.5,
          0,
          12,
          ["#bfe9ff", "#7fb9d8", "#31597e"],
          4,
          6,
        );
        ripple(g, t.x + 0.5, t.y + 0.5, "rgba(127,184,216,.6)");
      }
      g.shake = Math.max(g.shake, 5);
    }
  }
  function damagePlayer(g, cause) {
    var p = g.p;
    if (p.inv > 0 || p.falling || g.state !== "playing") return;
    p.hp--;
    p.inv = 1.3;
    g.combo = 0;
    g.shake = Math.max(g.shake, 15);
    g.flash = 0.4;
    g.flashCol = "#ff5470";
    g.hitstop = Math.max(g.hitstop, 0.07);
    Snd.hurt();
    burst(g, p.x, p.y, 0.3, 14, ["#ff5470", "#ffd9e0", "#dff4ff"], 5, 7);
    if (p.hp <= 0) finish(g, "hearts");
    else if (cause) addText(g, p.x, p.y, cause, "#ff9db0");
  }
  function killEnemy(g, e, ringout) {
    var val = ENEMY[e.type].val;
    if (ringout) {
      g.ringouts++;
      g.combo++;
      if (g.combo > g.bestCombo) g.bestCombo = g.combo;
      var mult = clamp(1 + (g.combo - 1) * 0.5, 1, 5);
      var sc = Math.round(val * 3 * mult);
      g.score += sc;
      addText(
        g,
        e.x,
        e.y,
        "RING-OUT +" + sc + (mult > 1 ? " ×" + mult : ""),
        "#ffd166",
      );
      Snd.combo(g.combo);
      g.flash = Math.max(g.flash, 0.16);
      g.flashCol = "#cfeeff";
      g.shake = Math.max(g.shake, 7);
    } else {
      g.shattered++;
      g.combo++;
      if (g.combo > g.bestCombo) g.bestCombo = g.combo;
      g.score += Math.round(val * clamp(1 + (g.combo - 1) * 0.25, 1, 3));
      addText(g, e.x, e.y, "SHATTERED", "#dff4ff");
      Snd.shatter();
      crackTile(g, tileAt(e.x, e.y));
      burst(
        g,
        e.x,
        e.y,
        0.25,
        16,
        ["#bfe9ff", "#7fb9d8", ENEMY[e.type].seam, "#ffffff"],
        6,
        8,
      );
      g.shake = Math.max(g.shake, 6);
      g.hitstop = Math.max(g.hitstop, 0.05);
    }
    var i = g.enemies.indexOf(e);
    if (i >= 0) g.enemies.splice(i, 1);
  }
  function splash(g, e) {
    Snd.fall();
    ripple(g, e.x, e.y, "rgba(10,26,44,.9)");
    ripple(g, e.x, e.y, "rgba(127,184,216,.5)");
    burst(g, e.x, e.y, -0.2, 8, ["#31597e", "#12395c", "#7fb9d8"], 2.5, 4);
    var ringout = g.p && g.t - e.lastHit < 5 && e.lastHitBy === "p";
    killEnemy(g, e, ringout);
  }
  function startFall(g, e) {
    if (e.falling) return;
    e.falling = true;
    e.vz = -2.2;
    e.z = Math.max(e.z, 0);
  }
  function shove(g, e, dx, dy) {
    var res = ENEMY[e.type].res;
    e.vx = dx * (11 / res);
    e.vy = dy * (11 / res);
    e.hp -= 1;
    e.flash = 0.18;
    e.lastHit = g.t;
    e.lastHitBy = "p";
    e.hitCd = 0.25;
    g.score += 25;
    Snd.crackHit();
    g.hitstop = Math.max(g.hitstop, 0.055);
    g.shake = Math.max(g.shake, 8);
    burst(
      g,
      e.x,
      e.y,
      0.25,
      10,
      ["#ffffff", "#bfe9ff", ENEMY[e.type].seam],
      5,
      6,
    );
    ripple(g, e.x, e.y, "rgba(223,244,255,.7)");
    if (e.hp <= 0) {
      /* shattered by the shove itself */
      e.hp = 0;
      killEnemy(g, e, false);
    }
  }
  function tryDash(g, dirX, dirY) {
    var p = g.p;
    if (g.state !== "playing" || p.falling || p.dashT > 0 || p.cd > 0) return;
    var m = Math.sqrt(dirX * dirX + dirY * dirY);
    if (m < 0.001) {
      dirX = p.face.x;
      dirY = p.face.y;
      m = Math.sqrt(dirX * dirX + dirY * dirY) || 1;
    }
    dirX /= m;
    dirY /= m;
    p.face.x = dirX;
    p.face.y = dirY;
    p.dashT = PDASHT;
    p.cd = PCD;
    p.vx = dirX * PDASH;
    p.vy = dirY * PDASH;
    p.dashHits = {};
    Snd.dash();
    burst(
      g,
      p.x - dirX * 0.3,
      p.y - dirY * 0.3,
      0.1,
      6,
      ["#dff4ff", "#ffd166"],
      3,
      3,
    );
  }
  function updatePlayer(g, dt) {
    var p = g.p;
    p.cd = Math.max(0, p.cd - dt);
    p.inv = Math.max(0, p.inv - dt);
    if (p.falling) {
      p.vz -= 22 * dt;
      p.z += p.vz * dt;
      p.x += p.vx * dt * 0.3;
      p.y += p.vy * dt * 0.3;
      if (p.z < -2.6) {
        Snd.fall();
        ripple(g, p.x, p.y, "rgba(10,26,44,.9)");
        finish(g, "fell");
      }
      return;
    }
    var mv = moveVector();
    if (p.dashT > 0) {
      p.dashT -= dt;
      /* shove anything we touch mid-dash */
      for (var i = g.enemies.length - 1; i >= 0; i--) {
        var e = g.enemies[i];
        if (e.falling || p.dashHits[e]) continue;
        var dx = e.x - p.x,
          dy = e.y - p.y;
        if (dx * dx + dy * dy < 0.85 * 0.85) {
          p.dashHits[e] = 1;
          var m = Math.sqrt(dx * dx + dy * dy) || 1;
          shove(g, e, dx / m, dy / m);
        }
      }
    } else if (mv.x || mv.y) {
      var k = 1 - Math.exp(-dt * 11);
      p.vx += (mv.x * PSPD - p.vx) * k;
      p.vy += (mv.y * PSPD - p.vy) * k;
      var fm = Math.sqrt(mv.x * mv.x + mv.y * mv.y);
      p.face.x = mv.x / fm;
      p.face.y = mv.y / fm;
    } else {
      var f = Math.exp(-dt * 7);
      p.vx *= f;
      p.vy *= f;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    trailStep(g, p, dt);
    if (!onIce(p.x, p.y)) startFall(g, p);
  }
  function trailStep(g, e, dt) {
    var sp = Math.sqrt(e.vx * e.vx + e.vy * e.vy);
    e.trailT -= dt;
    if (sp > 2.6 && e.trailT <= 0 && !e.falling) {
      e.trailT = 0.04;
      e.trail.push({ x: e.x, y: e.y, a: 1 });
      if (e.trail.length > 16) e.trail.shift();
    }
    for (var i = e.trail.length - 1; i >= 0; i--) {
      e.trail[i].a -= dt * 1.5;
      if (e.trail[i].a <= 0) e.trail.splice(i, 1);
    }
  }
  function moveVector() {
    var g = G,
      x = 0,
      y = 0;
    if (keys.w) {
      x -= 1;
      y -= 1;
    }
    if (keys.s) {
      x += 1;
      y += 1;
    }
    if (keys.a) {
      x -= 1;
      y += 1;
    }
    if (keys.d) {
      x += 1;
      y -= 1;
    }
    if (touchMove.on) {
      var wv = screenDirToWorld(touchMove.dx, touchMove.dy);
      var m = Math.min(
        1,
        Math.sqrt(touchMove.dx * touchMove.dx + touchMove.dy * touchMove.dy) /
          46,
      );
      x += wv.x * m;
      y += wv.y * m;
    }
    var m2 = Math.sqrt(x * x + y * y);
    if (m2 > 1) {
      x /= m2;
      y /= m2;
    }
    return { x: x, y: y };
  }
  function screenDirToWorld(dx, dy) {
    return { x: dx / IX + dy / IY, y: dy / IY - dx / IX };
  }
  function steerAroundHole(g, e, dirX, dirY) {
    var probe = 0.65;
    if (onIce(e.x + dirX * probe, e.y + dirY * probe))
      return { x: dirX, y: dirY };
    var ca = Math.cos(0.9),
      sa = Math.sin(0.9);
    var r1 = { x: dirX * ca - dirY * sa, y: dirX * sa + dirY * ca };
    var r2 = { x: dirX * ca + dirY * sa, y: -dirX * sa + dirY * ca };
    if (onIce(e.x + r1.x * probe, e.y + r1.y * probe)) return r1;
    if (onIce(e.x + r2.x * probe, e.y + r2.y * probe)) return r2;
    return { x: -dirX, y: -dirY };
  }
  function updateEnemies(g, dt) {
    var p = g.p;
    for (var i = g.enemies.length - 1; i >= 0; i--) {
      var e = g.enemies[i];
      e.flash = Math.max(0, e.flash - dt * 4);
      e.hitCd = Math.max(0, e.hitCd - dt);
      e.stT -= dt;
      if (e.falling) {
        e.vz -= 22 * dt;
        e.z += e.vz * dt;
        e.x += e.vx * dt * 0.3;
        e.y += e.vy * dt * 0.3;
        if (e.z < -2.6) splash(g, e);
        continue;
      }
      var dx = p.x - e.x,
        dy = p.y - e.y;
      var dist = Math.sqrt(dx * dx + dy * dy) || 0.001;
      var spd = ENEMY[e.type].speed * g.d.speed;
      if (e.z > 0) e.z = Math.max(0, e.z - dt * 2.4);
      if (e.type === "rime") {
        var dir = steerAroundHole(g, e, dx / dist, dy / dist);
        var k = 1 - Math.exp(-dt * 5);
        e.vx += (dir.x * spd - e.vx) * k;
        e.vy += (dir.y * spd - e.vy) * k;
      } else if (e.type === "lance") {
        if (e.st === "seek") {
          e.ang += dt * 1.4;
          var tx = p.x + Math.cos(e.ang) * 3.1,
            ty = p.y + Math.sin(e.ang) * 3.1;
          var ox = tx - e.x,
            oy = ty - e.y;
          var om = Math.sqrt(ox * ox + oy * oy) || 1;
          var d2 = steerAroundHole(g, e, ox / om, oy / om);
          var k2 = 1 - Math.exp(-dt * 6);
          e.vx += (d2.x * spd - e.vx) * k2;
          e.vy += (d2.y * spd - e.vy) * k2;
          if (e.stT <= 0 && dist < 5.5) {
            e.st = "wind";
            e.stT = 0.38;
          }
        } else if (e.st === "wind") {
          e.vx *= Math.exp(-dt * 8);
          e.vy *= Math.exp(-dt * 8);
          if (e.stT <= 0) {
            e.st = "lunge";
            e.stT = 0.42;
            e.vx = (dx / dist) * spd * 2.3;
            e.vy = (dy / dist) * spd * 2.3;
            Snd.nz(0.14, 0.05, 700, 2200, "bandpass", 1.6);
          }
        } else if (e.st === "lunge") {
          if (e.stT <= 0) {
            e.st = "seek";
            e.stT = rnd(1.1, 2.1);
          }
        }
      } else if (e.type === "spire") {
        e.bob += dt * 3;
        var want = dist < 3.4 ? -1 : dist > 5.4 ? 1 : 0;
        var dir2 =
          want === 0
            ? { x: -dy / dist, y: dx / dist }
            : { x: (dx / dist) * want, y: (dy / dist) * want };
        var d3 = steerAroundHole(g, e, dir2.x, dir2.y);
        var k3 = 1 - Math.exp(-dt * 4);
        e.vx += (d3.x * spd - e.vx) * k3;
        e.vy += (d3.y * spd - e.vy) * k3;
        if (e.st === "seek" && e.stT <= 0) {
          e.st = "wind";
          e.stT = 0.7;
          Snd.spit();
        } else if (e.st === "wind" && e.stT <= 0) {
          e.st = "seek";
          e.stT = rnd(2.4, 3.4);
          var lead = 0.32;
          var px = p.x + p.vx * lead - e.x,
            py = p.y + p.vy * lead - e.y;
          var pm = Math.sqrt(px * px + py * py) || 1;
          g.projs.push({
            x: e.x,
            y: e.y,
            vx: (px / pm) * 5.6,
            vy: (py / pm) * 5.6,
            life: 3,
          });
        }
      }
      /* sliding rivals bowl each other over */
      var sp2 = Math.sqrt(e.vx * e.vx + e.vy * e.vy);
      if (sp2 > 7 && e.hitCd <= 0) {
        for (var j = 0; j < g.enemies.length; j++) {
          if (j === i) continue;
          var o = g.enemies[j];
          if (o.falling) continue;
          var bx = o.x - e.x,
            by = o.y - e.y;
          if (bx * bx + by * by < 0.72 * 0.72) {
            o.hp -= 1;
            o.flash = 0.18;
            o.lastHit = g.t;
            o.lastHitBy = "p";
            o.hitCd = 0.25;
            var bm = Math.sqrt(bx * bx + by * by) || 1;
            o.vx += (bx / bm) * 6.5;
            o.vy += (by / bm) * 6.5;
            e.vx *= 0.5;
            e.vy *= 0.5;
            e.hitCd = 0.3;
            g.score += 25;
            Snd.crackHit();
            burst(g, o.x, o.y, 0.25, 8, ["#ffffff", ENEMY[o.type].seam], 4, 5);
            if (o.hp <= 0) killEnemy(g, o, false);
            break;
          }
        }
      }
      /* soft separation */
      if (sp2 <= 7) {
        for (var j2 = 0; j2 < g.enemies.length; j2++) {
          if (j2 === i) continue;
          var o2 = g.enemies[j2];
          if (o2.falling) continue;
          var sx = e.x - o2.x,
            sy = e.y - o2.y;
          var sm = Math.sqrt(sx * sx + sy * sy);
          if (sm > 0.001 && sm < 0.72) {
            var push = (0.72 - sm) * 3.4 * dt;
            e.vx += (sx / sm) * push * 10;
            e.vy += (sy / sm) * push * 10;
          }
        }
      }
      /* gust push */
      if (g.gustT > 0) {
        e.vx += g.gustX * 6.5 * dt;
        e.vy += g.gustY * 6.5 * dt;
      }
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.vx *= Math.exp(-dt * (sp2 > 6 ? 2.2 : 0.6));
      e.vy *= Math.exp(-dt * (sp2 > 6 ? 2.2 : 0.6));
      trailStep(g, e, dt);
      if (!onIce(e.x, e.y)) {
        startFall(g, e);
        continue;
      }
      /* cracked ice gives way under feet */
      var t = tileAt(e.x, e.y);
      if (t && t.hp === 1) {
        t.under += dt;
        if (t.under > 2.5) {
          crackTile(g, t);
          if (t.hp === 0) startFall(g, e);
        }
      } else if (t) t.under = Math.max(0, t.under - dt * 2);
      /* contact with player */
      if (!p.falling && e.st !== "wind" && dist < e.r + PR + 0.08) {
        if (p.dashT > 0) {
          /* handled by dash shove pass */
        } else if (e.hitCd <= 0) {
          e.hitCd = 0.6;
          damagePlayer(g);
          var km = dist || 1;
          e.vx -= (dx / km) * 5;
          e.vy -= (dy / km) * 5;
          p.vx += (dx / km) * 3.2;
          p.vy += (dy / km) * 3.2;
        }
      }
      if (
        e.st === "wind" &&
        e.type === "lance" &&
        dist < e.r + PR + 0.05 &&
        e.hitCd <= 0
      ) {
        e.hitCd = 0.6;
        damagePlayer(g);
      }
    }
    /* player cracked-tile pressure */
    var pt = tileAt(p.x, p.y);
    if (pt && pt.hp === 1 && !p.falling) {
      pt.under += dt;
      if (pt.under > 1.7) {
        crackTile(g, pt);
        if (pt.hp === 0) {
          addText(g, p.x, p.y, "THE ICE GIVES WAY", "#ff9db0");
          startFall(g, p);
        }
      } else if (pt.under > 1.1 && Math.random() < dt * 6) {
        burst(g, p.x, p.y, 0, 2, ["#dff4ff", "#9fd4ee"], 1.5, 2);
      }
    } else if (pt) pt.under = Math.max(0, pt.under - dt * 2);
  }
  function updateProjs(g, dt) {
    var p = g.p;
    for (var i = g.projs.length - 1; i >= 0; i--) {
      var pr = g.projs[i];
      pr.life -= dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      if (g.gustT > 0) {
        pr.vx += g.gustX * 2 * dt;
        pr.vy += g.gustY * 2 * dt;
      }
      var dead = pr.life <= 0 || !onIce(pr.x, pr.y);
      if (!dead && !p.falling && p.inv <= 0) {
        var dx = pr.x - p.x,
          dy = pr.y - p.y;
        if (dx * dx + dy * dy < 0.42 * 0.42) {
          damagePlayer(g);
          dead = true;
        }
      }
      if (dead) {
        burst(g, pr.x, pr.y, 0.2, 6, ["#dff4ff", "#b388ff"], 3, 4);
        g.projs.splice(i, 1);
      }
    }
  }
  function triggerFront(g) {
    g.front++;
    g.frontT = g.d.front;
    var bonus = 200 * g.front;
    g.score += bonus;
    addText(
      g,
      g.p.x,
      g.p.y - 1.2,
      "FRONT " + (g.front - 1) + " SURVIVED +" + bonus,
      "#ffd166",
    );
    var a = rnd(0, TAU);
    g.gustX = Math.cos(a);
    g.gustY = Math.sin(a);
    g.gustT = 2.3;
    Snd.gust();
    Snd.horn();
    g.flash = Math.max(g.flash, 0.2);
    g.flashCol = "#dff4ff";
    g.shake = Math.max(g.shake, 6);
    var n = g.d.gustCrack + Math.floor(g.front / 2);
    var cracked = 0,
      guard = 0;
    while (cracked < n && guard++ < 60) {
      var t = g.rim[randi(g.rim.length)];
      if (t && t.hp === 2) {
        crackTile(g, t);
        cracked++;
      }
    }
    var burstN = 1 + (g.front > 3 ? 1 : 0);
    for (var b = 0; b < burstN; b++)
      if (g.enemies.length + g.marks.length < g.d.cap + 4)
        spawnMark(g, pickType(g));
  }
  function updateSpawns(g, dt) {
    g.frontT -= dt;
    if (g.frontT <= 0) triggerFront(g);
    g.spawnT -= dt;
    var capNow = g.d.cap + Math.min(4, Math.floor((g.front - 1) / 2));
    if (g.spawnT <= 0 && g.enemies.length + g.marks.length < capNow) {
      g.spawnT =
        Math.max(1.05, g.d.spawn * Math.pow(0.93, g.front - 1)) * rnd(0.8, 1.2);
      spawnMark(g, pickType(g));
    }
    for (var i = g.marks.length - 1; i >= 0; i--) {
      var m = g.marks[i];
      m.t -= dt;
      if (m.t <= 0) {
        spawnEnemy(g, m.type, m.x, m.y);
        Snd.spawn();
        burst(g, m.x, m.y, 0, 8, ["#9fd4ee", ENEMY[m.type].seam], 3, 5);
        g.marks.splice(i, 1);
      }
    }
    if (g.gustT > 0) {
      g.gustT -= dt;
      var p = g.p;
      if (!p.falling) {
        p.vx += g.gustX * 6.5 * dt;
        p.vy += g.gustY * 6.5 * dt;
      }
      if (g.gustT <= 0) Snd.windTo(0.016, 1.2);
    }
    g.creakT -= dt;
    if (g.creakT <= 0) {
      g.creakT = rnd(4, 9);
      if (g.enemies.length || g.marks.length) Snd.creak();
    }
  }
  function updateParts(g, dt) {
    for (var i = g.parts.length - 1; i >= 0; i--) {
      var q = g.parts[i];
      q.life -= dt;
      if (q.life <= 0) {
        g.parts.splice(i, 1);
        continue;
      }
      if (q.ring) {
        q.r += dt * 90 * CAM.z;
        continue;
      }
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.z += q.vz * dt;
      q.vz -= q.grav * dt;
      q.vx *= Math.exp(-dt * 2.4);
      q.vy *= Math.exp(-dt * 2.4);
      if (q.z < 0) {
        q.z = 0;
        q.vz *= -0.35;
      }
    }
    for (var j = g.texts.length - 1; j >= 0; j--) {
      g.texts[j].life -= dt;
      if (g.texts[j].life <= 0) g.texts.splice(j, 1);
    }
  }
  function updateSnow(g, dt) {
    var gust = g.gustT > 0;
    for (var i = 0; i < g.snow.length; i++) {
      var s = g.snow[i];
      var vx = s.vx + (gust ? g.gustX * 260 : 0);
      var vy = s.vy + (gust ? g.gustY * 130 : 0);
      s.x += vx * dt + Math.sin(g.t * 2 + s.ph) * 6 * dt;
      s.y += vy * dt;
      if (s.x < -20) s.x = W + 10;
      if (s.x > W + 20) s.x = -10;
      if (s.y > H + 10) {
        s.y = -10;
        s.x = Math.random() * W;
      }
      if (s.y < -20) s.y = H + 10;
    }
  }
  /* ================= HUD + flow ================= */
  var elScore = $("scoreVal"),
    elHearts = $("hearts"),
    elFront = $("frontVal"),
    elFrontFill = $("frontFill"),
    elCombo = $("comboWrap"),
    elComboN = $("comboN"),
    elMenuBest = $("menuBest");
  var ovs = {
    menu: $("menu"),
    pause: $("pause"),
    over: $("result"),
  };
  function setState(s) {
    document.body.dataset.state = s;
    for (var k in ovs) ovs[k].classList.toggle("on", k === s);
    for (var k2 in ovs)
      ovs[k2].setAttribute("aria-hidden", k === s ? "false" : "true");
  }
  function hudSync(g) {
    g.disp += (g.score - g.disp) * 0.18;
    if (Math.abs(g.score - g.disp) < 1) g.disp = g.score;
    elScore.textContent = Math.round(g.disp);
    var hp = Math.max(0, g.p.hp);
    var s = "";
    for (var i = 0; i < g.p.maxHp; i++)
      s += '<span class="' + (i < hp ? "hf" : "he") + '">♥</span>';
    elHearts.innerHTML = s;
    elFront.textContent = g.front;
    elFrontFill.style.width = clamp(g.frontT / g.d.front, 0, 1) * 100 + "%";
    elFrontFill.classList.toggle("danger", g.frontT < 4);
    if (g.combo >= 2) {
      elCombo.classList.add("on");
      elComboN.textContent = "×" + g.combo;
    } else elCombo.classList.remove("on");
  }
  function syncBest() {
    var b = bests[diffKey] || 0;
    elMenuBest.textContent = b;
  }
  function startGame(dk) {
    Snd.unlock();
    diffKey = dk;
    store("coldfront.diff", dk);
    G = newGame(dk);
    G.state = "playing";
    setState("playing");
    Snd.windTo(0.016, 0.8);
    Snd.ui();
  }
  function toMenu() {
    G = newGame(diffKey);
    G.state = "menu";
    setState("menu");
    syncBest();
    Snd.ui();
  }
  function pauseGame(on) {
    if (!G || G.ended) return;
    if (on && G.state === "playing") {
      G.state = "paused";
      setState("pause");
      $("pScore").textContent = G.score;
      $("pRing").textContent = G.ringouts;
      $("pFront").textContent = G.front;
      Snd.windTo(0.006, 0.5);
      Snd.ui();
    } else if (!on && G.state === "paused") {
      G.state = "playing";
      setState("playing");
      Snd.windTo(0.016, 0.8);
      Snd.ui();
    }
  }
  function finish(g, cause) {
    if (g.ended) return;
    g.ended = true;
    g.deathCause = cause;
    g.state = "over";
    var isBest = !bests[g.diff] || g.score > bests[g.diff];
    if (isBest && g.score > 0) {
      bests[g.diff] = g.score;
      store("coldfront.best", bests);
    }
    if (cause === "fell") Snd.fall();
    else Snd.over();
    if (isBest && g.score > 0)
      setTimeout(function () {
        Snd.best();
      }, 620);
    setTimeout(function () {
      $("rCause").textContent =
        cause === "fell"
          ? "YOU WENT THROUGH THE ICE"
          : "THE RIVALS BROKE YOUR HEARTS";
      $("rTitle").textContent =
        cause === "fell" ? "SWIMMED LESSON" : "FROZEN OUT";
      $("rScore").textContent = g.score;
      $("rRing").textContent = g.ringouts;
      $("rShatter").textContent = g.shattered;
      $("rCombo").textContent = g.bestCombo;
      $("rFront").textContent = g.front - 1;
      $("rBest").textContent = bests[g.diff] || 0;
      $("rNew").textContent = isBest && g.score > 0 ? "NEW BEST" : "";
      $("rDiff").textContent = g.d.label;
      setState("over");
    }, 950);
  }
  function bind(id, fn) {
    var el = $(id);
    if (el)
      el.addEventListener("click", function (ev) {
        ev.preventDefault();
        Snd.unlock();
        fn(ev);
      });
  }

  /* ================= render ================= */
  function isoDiamond(gx, gy, z) {
    var a = proj(gx, gy, z),
      b = proj(gx + 1, gy, z),
      c = proj(gx + 1, gy + 1, z),
      d = proj(gx, gy + 1, z);
    return [a, b, c, d];
  }
  function pathQuad(c, q) {
    c.beginPath();
    c.moveTo(q[0].x, q[0].y);
    c.lineTo(q[1].x, q[1].y);
    c.lineTo(q[2].x, q[2].y);
    c.lineTo(q[3].x, q[3].y);
    c.closePath();
  }
  var tileOrder = null;
  function drawWorld(g) {
    /* water */
    var wg = ctx.createLinearGradient(0, 0, 0, H);
    wg.addColorStop(0, "#081524");
    wg.addColorStop(0.55, "#0a1d30");
    wg.addColorStop(1, "#061019");
    ctx.fillStyle = wg;
    ctx.fillRect(-40, -40, W + 80, H + 80);
    ctx.save();
    ctx.globalAlpha = 0.05;
    ctx.strokeStyle = "#7fb8d8";
    ctx.lineWidth = 1.4 * CAM.z;
    for (var i = 0; i < 7; i++) {
      var yy = ((i * 137 + g.t * 9) % (H + 60)) - 30;
      ctx.beginPath();
      for (var xx = -20; xx <= W + 20; xx += 34) {
        var y2 = yy + Math.sin(xx * 0.012 + g.t * 1.4 + i) * 5 * CAM.z;
        if (xx === -20) ctx.moveTo(xx, y2);
        else ctx.lineTo(xx, y2);
      }
      ctx.stroke();
    }
    ctx.restore();

    if (!tileOrder || tileOrder.g !== g) {
      tileOrder = [];
      for (var k in g.tiles) tileOrder.push(g.tiles[k]);
      tileOrder.sort(function (a, b) {
        return a.x + a.y - (b.x + b.y);
      });
      tileOrder.g = g;
    }
    var dep = DEPTH * CAM.z;
    for (var i2 = 0; i2 < tileOrder.length; i2++) {
      var t = tileOrder[i2];
      if (t.hp <= 0) continue;
      var q = isoDiamond(t.x, t.y, 0);
      /* south-west face */
      ctx.fillStyle = t.hp === 2 ? "#6fa5c8" : "#54809f";
      ctx.beginPath();
      ctx.moveTo(q[3].x, q[3].y);
      ctx.lineTo(q[2].x, q[2].y);
      ctx.lineTo(q[2].x, q[2].y + dep);
      ctx.lineTo(q[3].x, q[3].y + dep);
      ctx.closePath();
      ctx.fill();
      /* south-east face */
      ctx.fillStyle = t.hp === 2 ? "#588db2" : "#41687f";
      ctx.beginPath();
      ctx.moveTo(q[1].x, q[1].y);
      ctx.lineTo(q[2].x, q[2].y);
      ctx.lineTo(q[2].x, q[2].y + dep);
      ctx.lineTo(q[1].x, q[1].y + dep);
      ctx.closePath();
      ctx.fill();
      /* top */
      var base = t.hp === 2 ? 214 : 198;
      var v = t.shade * 10;
      ctx.fillStyle =
        "hsl(198," +
        (t.hp === 2 ? 62 : 40) +
        "%," +
        (base - 12 + v) * 0.62 +
        "%)";
      pathQuad(ctx, q);
      ctx.fill();
      ctx.strokeStyle = "rgba(223,244,255,.16)";
      ctx.lineWidth = 1;
      ctx.stroke();
      if (t.hp === 1) {
        ctx.fillStyle = "rgba(16,42,66,.25)";
        pathQuad(ctx, q);
        ctx.fill();
        if (t.cracks) {
          ctx.strokeStyle = "rgba(10,30,50,.65)";
          ctx.lineWidth = 1.3 * CAM.z;
          ctx.beginPath();
          for (var s = 0; s < t.cracks.length; s++) {
            var sg = t.cracks[s];
            var p0 = proj(t.x + 0.5 + sg[0], t.y + 0.5 + sg[1], 0);
            var p1 = proj(t.x + 0.5 + sg[2], t.y + 0.5 + sg[3], 0);
            var p2 = proj(t.x + 0.5 + sg[4], t.y + 0.5 + sg[5], 0);
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
          }
          ctx.stroke();
        }
      }
    }
    /* spawn marks */
    for (var m = 0; m < g.marks.length; m++) {
      var mk = g.marks[m];
      var pulse = 1 - mk.t / 0.9;
      var rp = proj(mk.x, mk.y, 0);
      var seam = ENEMY[mk.type].seam;
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.4 * Math.sin(g.t * 14);
      ctx.strokeStyle = seam;
      ctx.lineWidth = 1.6 * CAM.z;
      ctx.beginPath();
      ctx.ellipse(
        rp.x,
        rp.y,
        (0.5 + pulse * 0.3) * IX * CAM.z,
        (0.5 + pulse * 0.3) * IY * CAM.z,
        0,
        0,
        TAU,
      );
      ctx.stroke();
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = seam;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y - 14 * CAM.z, 2.4 * CAM.z, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    /* entities sorted by depth */
    var ents = [];
    for (var e2 = 0; e2 < g.enemies.length; e2++) ents.push(g.enemies[e2]);
    ents.push(g.p);
    ents.sort(function (a, b) {
      return a.x + a.y - (b.x + b.y);
    });
    for (var en = 0; en < ents.length; en++) {
      var u = ents[en];
      if (u === g.p) drawPlayer(g);
      else drawEnemy(g, u);
    }
    /* projectiles */
    for (var pr2 = 0; pr2 < g.projs.length; pr2++) {
      var pr = g.projs[pr2];
      var pp = proj(pr.x, pr.y, 0.25);
      ctx.save();
      ctx.translate(pp.x, pp.y);
      ctx.rotate(g.t * 9);
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = "#b388ff";
      ctx.fillRect(-5 * CAM.z, -5 * CAM.z, 10 * CAM.z, 10 * CAM.z);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#e6d8ff";
      ctx.fillRect(-2.4 * CAM.z, -2.4 * CAM.z, 4.8 * CAM.z, 4.8 * CAM.z);
      ctx.restore();
    }
    /* particles */
    for (var q2 = 0; q2 < g.parts.length; q2++) {
      var pa = g.parts[q2];
      var al = clamp(pa.life / pa.max, 0, 1);
      if (pa.ring) {
        ctx.save();
        ctx.globalAlpha = al * 0.8;
        ctx.strokeStyle = pa.c;
        ctx.lineWidth = 1.6 * CAM.z;
        ctx.beginPath();
        ctx.ellipse(
          proj(pa.x, pa.y, 0).x,
          proj(pa.x, pa.y, 0).y,
          pa.r,
          pa.r * 0.5,
          0,
          0,
          TAU,
        );
        ctx.stroke();
        ctx.restore();
      } else {
        var pc = proj(pa.x, pa.y, pa.z);
        ctx.globalAlpha = al;
        ctx.fillStyle = pa.c;
        ctx.fillRect(
          pc.x - pa.r * CAM.z * 0.5,
          pc.y - pa.r * CAM.z * 0.5,
          pa.r * CAM.z,
          pa.r * CAM.z,
        );
        ctx.globalAlpha = 1;
      }
    }
    /* floating texts */
    ctx.textAlign = "center";
    for (var tx = 0; tx < g.texts.length; tx++) {
      var tt = g.texts[tx];
      var tp = proj(tt.x, tt.y, 0.8);
      var rise = (1.15 - tt.life) * 34 * CAM.z;
      ctx.globalAlpha = clamp(tt.life * 1.6, 0, 1);
      ctx.font =
        "700 " + Math.round(12 * CAM.z) + 'px "Chakra Petch", monospace';
      ctx.fillStyle = "rgba(6,16,25,.75)";
      ctx.fillText(tt.txt, tp.x + 1, tp.y - rise + 1);
      ctx.fillStyle = tt.c;
      ctx.fillText(tt.txt, tp.x, tp.y - rise);
      ctx.globalAlpha = 1;
    }
    ctx.textAlign = "left";
  }
  function shadowAt(gx, gy, r, a) {
    var sp = proj(gx, gy, 0);
    ctx.save();
    ctx.globalAlpha = a === undefined ? 0.28 : a;
    ctx.fillStyle = "#04101c";
    ctx.beginPath();
    ctx.ellipse(sp.x, sp.y, r * IX * CAM.z, r * IY * CAM.z, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  function drawTrails(e, col) {
    for (var i = 0; i < e.trail.length; i++) {
      var tp = e.trail[i];
      var pp = proj(tp.x, tp.y, 0);
      ctx.globalAlpha = tp.a * 0.3;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(pp.x, pp.y, 5 * CAM.z, 2.6 * CAM.z, 0, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function drawPlayer(g) {
    var p = g.p;
    if (p.falling && p.z < -1.6) return;
    if (p.inv > 0 && Math.floor(g.t * 14) % 2 === 0 && !p.falling) return;
    shadowAt(p.x, p.y, PR * 1.15, p.falling ? 0.1 : 0.3);
    drawTrails(p, "#ffd166");
    var sp = proj(p.x, p.y, p.z);
    var s = CAM.z;
    ctx.save();
    ctx.translate(sp.x, sp.y);
    /* body: quilted parka */
    ctx.fillStyle = "#e8f6ff";
    ctx.beginPath();
    ctx.ellipse(0, -9 * s, 7.5 * s, 9.5 * s, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#bfe0f2";
    ctx.beginPath();
    ctx.ellipse(0, -5 * s, 7.5 * s, 5.5 * s, 0, 0, Math.PI);
    ctx.fill();
    /* scarf */
    ctx.fillStyle = "#ff5470";
    ctx.fillRect(-6.4 * s, -13.5 * s, 12.8 * s, 3.4 * s);
    /* hood + face */
    ctx.fillStyle = "#cfeaf8";
    ctx.beginPath();
    ctx.arc(0, -17 * s, 5.4 * s, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#123";
    ctx.beginPath();
    ctx.arc(p.face.x * 1.6 * s, -17 * s + p.face.y * 0.8 * s, 2.6 * s, 0, TAU);
    ctx.fill();
    /* dash glow */
    if (p.dashT > 0) {
      ctx.globalAlpha = p.dashT / PDASHT;
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.ellipse(0, -9 * s, 11 * s, 12 * s, 0, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  function drawEnemy(g, e) {
    if (e.falling && e.z < -1.6) return;
    var fade = e.falling ? clamp((e.z + 2.6) / 2.6, 0, 1) : 1;
    shadowAt(e.x, e.y, e.r * 1.1, 0.26 * fade);
    drawTrails(e, ENEMY[e.type].seam);
    var sp = proj(e.x, e.y, e.z);
    var s = CAM.z;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(sp.x, sp.y);
    if (e.flash > 0) {
      ctx.globalAlpha = fade * (0.55 + e.flash * 2.4);
    }
    if (e.type === "rime") {
      ctx.fillStyle = "#8fc4e4";
      ctx.beginPath();
      ctx.ellipse(0, -8 * s, 7 * s, 8.4 * s, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#5d92b8";
      ctx.beginPath();
      ctx.ellipse(0, -4 * s, 7 * s, 4.6 * s, 0, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = "#ff5470";
      ctx.fillRect(-4.6 * s, -11.6 * s, 9.2 * s, 2.6 * s);
      ctx.fillStyle = "#2c4f6b";
      ctx.fillRect(-1.2 * s, -15.4 * s, 2.4 * s, 3.6 * s);
    } else if (e.type === "lance") {
      var mv = Math.atan2(e.vy, e.vx);
      ctx.rotate(0);
      ctx.fillStyle = "#a9e8c6";
      ctx.beginPath();
      ctx.moveTo(9 * s, 0);
      ctx.lineTo(-6 * s, -5.4 * s);
      ctx.lineTo(-3.4 * s, 0);
      ctx.lineTo(-6 * s, 5.4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#7cffb2";
      ctx.beginPath();
      ctx.arc(1.4 * s, 0, 2.2 * s, 0, TAU);
      ctx.fill();
      if (e.st === "wind") {
        ctx.globalAlpha = fade * 0.6;
        ctx.strokeStyle = "#7cffb2";
        ctx.lineWidth = 1.4 * s;
        ctx.beginPath();
        ctx.arc(0, 0, (12 - e.stT * 18) * s, 0, TAU);
        ctx.stroke();
      }
    } else if (e.type === "spire") {
      var bob = Math.sin(e.bob) * 2.4 * s;
      ctx.translate(0, bob - 4 * s);
      ctx.rotate(Math.sin(e.bob * 0.7) * 0.2);
      ctx.fillStyle = "#cbb2ff";
      ctx.beginPath();
      ctx.moveTo(0, -10 * s);
      ctx.lineTo(6 * s, 0);
      ctx.lineTo(0, 10 * s);
      ctx.lineTo(-6 * s, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#b388ff";
      ctx.beginPath();
      ctx.moveTo(0, -10 * s);
      ctx.lineTo(6 * s, 0);
      ctx.lineTo(0, 3 * s);
      ctx.closePath();
      ctx.fill();
      if (e.st === "wind") {
        ctx.globalAlpha = fade * (0.4 + 0.5 * Math.sin(g.t * 20));
        ctx.strokeStyle = "#b388ff";
        ctx.lineWidth = 1.6 * s;
        ctx.beginPath();
        ctx.arc(0, 0, 13 * s, 0, TAU);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  function drawWeather(g) {
    if (g.gustT > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(g.gustT, 0, 1) * 0.24;
      ctx.strokeStyle = "#dff4ff";
      ctx.lineWidth = 1.4;
      var gx = g.gustX,
        gy = g.gustY * 0.5;
      for (var i = 0; i < 16; i++) {
        var seed = i * 97.3;
        var x = ((seed * 13.7 + g.t * 620 * gx) % (W + 200)) - 100;
        var y = ((seed * 29.1 + g.t * 310 * gy) % (H + 160)) - 80;
        if (x < -100) x += W + 200;
        if (y < -80) y += H + 160;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - gx * 70, y - gy * 70);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.save();
    for (var j = 0; j < g.snow.length; j++) {
      var sn = g.snow[j];
      if (sn.x > W || sn.y > H) continue;
      ctx.globalAlpha = sn.a;
      ctx.fillStyle = "#e8f6ff";
      ctx.beginPath();
      ctx.arc(sn.x, sn.y, sn.r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
  function render(g) {
    ctx.clearRect(0, 0, W, H);
    g.sx = g.shake > 0.2 ? rnd(-g.shake, g.shake) * 0.5 : 0;
    g.sy = g.shake > 0.2 ? rnd(-g.shake, g.shake) * 0.3 : 0;
    ctx.save();
    ctx.translate(g.sx, g.sy);
    drawWorld(g);
    ctx.restore();
    drawWeather(g);
    if (g.flash > 0.01) {
      ctx.globalAlpha = clamp(g.flash, 0, 1) * 0.55;
      ctx.fillStyle = g.flashCol;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
    /* vignette */
    var vg = ctx.createRadialGradient(
      W / 2,
      H / 2,
      Math.min(W, H) * 0.42,
      W / 2,
      H / 2,
      Math.max(W, H) * 0.75,
    );
    vg.addColorStop(0, "rgba(4,10,18,0)");
    vg.addColorStop(1, "rgba(4,10,18,.55)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }
  /* ================= input ================= */
  var keys = { w: false, a: false, s: false, d: false };
  var touchMove = { on: false, id: -1, x0: 0, y0: 0, dx: 0, dy: 0 };
  var KEYMAP = {
    KeyW: "w",
    ArrowUp: "w",
    KeyS: "s",
    ArrowDown: "s",
    KeyA: "a",
    ArrowLeft: "a",
    KeyD: "d",
    ArrowRight: "d",
  };
  document.addEventListener("keydown", function (ev) {
    if (ev.repeat) return;
    var code = ev.code;
    if (KEYMAP[code]) {
      keys[KEYMAP[code]] = true;
      ev.preventDefault();
      return;
    }
    if (code === "KeyM") {
      toggleMute();
      return;
    }
    if (code === "KeyP" || code === "Escape") {
      if (G && !G.ended) pauseGame(G.state === "playing");
      return;
    }
    if (code === "KeyR") {
      if (G && G.state !== "menu") startGame(diffKey);
      return;
    }
    if (code === "Space" || code === "Enter") {
      ev.preventDefault();
      if (!G || G.state === "menu") startGame(diffKey);
      else if (G.state === "over") startGame(diffKey);
      else if (G.state === "paused") pauseGame(false);
    }
  });
  document.addEventListener("keyup", function (ev) {
    if (KEYMAP[ev.code]) keys[KEYMAP[ev.code]] = false;
  });
  function canvasPoint(ev) {
    var r = canvas.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  }
  function dashToward(sx, sy) {
    if (!G || G.state !== "playing") return;
    var wp = unproj(sx, sy);
    tryDash(G, wp.x - G.p.x, wp.y - G.p.y);
  }
  canvas.addEventListener("pointerdown", function (ev) {
    Snd.unlock();
    if (!G || G.state !== "playing") return;
    var pt = canvasPoint(ev);
    if (ev.pointerType === "mouse") {
      dashToward(pt.x, pt.y);
      return;
    }
    touchMove.on = true;
    touchMove.id = ev.pointerId;
    touchMove.x0 = pt.x;
    touchMove.y0 = pt.y;
    touchMove.dx = 0;
    touchMove.dy = 0;
    touchMove.t0 = performance.now();
    if (canvas.setPointerCapture) {
      try {
        canvas.setPointerCapture(ev.pointerId);
      } catch (e) {}
    }
    ev.preventDefault();
  });
  canvas.addEventListener("pointermove", function (ev) {
    if (!touchMove.on || ev.pointerId !== touchMove.id) return;
    var pt = canvasPoint(ev);
    touchMove.dx = pt.x - touchMove.x0;
    touchMove.dy = pt.y - touchMove.y0;
    ev.preventDefault();
  });
  function endTouch(ev) {
    if (!touchMove.on || ev.pointerId !== touchMove.id) return;
    var wasTap =
      performance.now() - touchMove.t0 < 300 &&
      Math.sqrt(touchMove.dx * touchMove.dx + touchMove.dy * touchMove.dy) < 14;
    touchMove.on = false;
    touchMove.id = -1;
    if (wasTap) {
      var pt = canvasPoint(ev);
      dashToward(pt.x, pt.y);
    }
  }
  canvas.addEventListener("pointerup", endTouch);
  canvas.addEventListener("pointercancel", endTouch);

  function toggleMute() {
    Snd.set(!Snd.muted);
    var b = $("btnSound");
    if (b) b.dataset.on = Snd.muted ? "false" : "true";
    if (!Snd.muted) Snd.ui();
  }
  bind("btnSound", toggleMute);
  bind("btnPause", function () {
    if (G && !G.ended) pauseGame(G.state === "playing");
  });
  bind("btnRestart", function () {
    startGame(diffKey);
  });
  bind("btnStart", function () {
    startGame(diffKey);
  });
  bind("btnResume", function () {
    pauseGame(false);
  });
  bind("btnPRestart", function () {
    startGame(diffKey);
  });
  bind("btnPMenu", toMenu);
  bind("btnAgain", function () {
    startGame(diffKey);
  });
  bind("btnRMenu", toMenu);
  var diffBtns = document.querySelectorAll("[data-diff]");
  for (var db = 0; db < diffBtns.length; db++) {
    (function (btn) {
      btn.addEventListener("click", function () {
        var dk = btn.getAttribute("data-diff");
        if (!DIFF[dk]) return;
        diffKey = dk;
        store("coldfront.diff", dk);
        for (var i = 0; i < diffBtns.length; i++)
          diffBtns[i].setAttribute(
            "aria-pressed",
            diffBtns[i] === btn ? "true" : "false",
          );
        syncBest();
        Snd.unlock();
        Snd.ui();
      });
    })(diffBtns[db]);
  }

  /* ================= main loop ================= */
  var last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    var g = G;
    if (!g) return;
    if (g.hitstop > 0) {
      g.hitstop -= dt;
      dt *= 0.12;
    }
    g.t += dt;
    g.shake *= Math.exp(-dt * 7);
    g.flash *= Math.exp(-dt * 5);
    if (g.state === "playing") {
      updateSpawns(g, dt);
      updatePlayer(g, dt);
      updateEnemies(g, dt);
      updateProjs(g, dt);
    }
    if (g.state !== "paused") {
      updateParts(g, dt);
      updateSnow(g, dt);
    }
    render(g);
    if (g.state === "playing") hudSync(g);
  }

  /* ================= init ================= */
  function init() {
    layout();
    if (window.ResizeObserver) new ResizeObserver(layout).observe(stage);
    window.addEventListener("resize", layout);
    for (var i = 0; i < diffBtns.length; i++)
      diffBtns[i].setAttribute(
        "aria-pressed",
        diffBtns[i].getAttribute("data-diff") === diffKey ? "true" : "false",
      );
    var sb = $("btnSound");
    if (sb) sb.dataset.on = Snd.muted ? "false" : "true";
    toMenu();
    requestAnimationFrame(function (t) {
      last = t;
      requestAnimationFrame(frame);
    });
  }
  init();
})();
