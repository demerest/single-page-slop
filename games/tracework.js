(function () {
  "use strict";
  var $ = function (id) {
    return document.getElementById(id);
  };
  var clamp = function (v, a, b) {
    return v < a ? a : v > b ? b : v;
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
  function mulberry(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var NET = ["", "#f0c04a", "#3fe0e8", "#ff5fa8", "#a8e83c"];
  var NETNAME = ["", "A · GOLD", "B · CYAN", "C · ROSE", "D · LIME"];
  var DIRS = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
  var SIZE = 11,
    CELL = 54;
  var DIFF = {
    breadboard: {
      k: "breadboard",
      label: "BREADBOARD",
      colors: 3,
      blank: 0.46,
      count: 24,
      pad: 0.3,
      salv: 4,
    },
    prototype: {
      k: "prototype",
      label: "PROTOTYPE",
      colors: 4,
      blank: 0.42,
      count: 28,
      pad: 0.3,
      salv: 3,
    },
    production: {
      k: "production",
      label: "PRODUCTION",
      colors: 4,
      blank: 0.36,
      count: 34,
      pad: 0.28,
      salv: 2,
    },
  };
  var diffKey = load("trace.diff", "prototype");
  if (!DIFF[diffKey]) diffKey = "prototype";
  var bests = load("trace.best", {});
  if (!bests || typeof bests !== "object") bests = {};

  /* ================= audio ================= */
  var Snd = {
    ctx: null,
    master: null,
    noise: null,
    muted: false,
    relay: 4,
    lastTick: 0,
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
      this.master.gain.value = this.muted ? 0 : 0.8;
      this.master.connect(this.ctx.destination);
      var len = Math.floor(this.ctx.sampleRate * 1.1);
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      var d = this.noise.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      var g = this.ctx.createGain();
      g.gain.value = 0.0001;
      g.connect(this.master);
      var lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 260;
      lp.connect(g);
      var o1 = this.ctx.createOscillator();
      o1.type = "sine";
      o1.frequency.value = 60;
      var g1 = this.ctx.createGain();
      g1.gain.value = 0.5;
      o1.connect(g1);
      g1.connect(lp);
      o1.start();
      var o2 = this.ctx.createOscillator();
      o2.type = "sine";
      o2.frequency.value = 120;
      var g2 = this.ctx.createGain();
      g2.gain.value = 0.22;
      o2.connect(g2);
      g2.connect(lp);
      o2.start();
      var n = this.ctx.createBufferSource();
      n.buffer = this.noise;
      n.loop = true;
      var nf = this.ctx.createBiquadFilter();
      nf.type = "bandpass";
      nf.frequency.value = 2400;
      nf.Q.value = 0.7;
      var ng = this.ctx.createGain();
      ng.gain.value = 0.035;
      n.connect(nf);
      nf.connect(ng);
      ng.connect(g);
      n.start();
      g.gain.setTargetAtTime(0.075, this.ctx.currentTime, 2.5);
    },
    unlock: function () {
      this.init();
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    },
    set: function (m) {
      this.muted = m;
      store("trace.muted", m);
      if (this.master)
        this.master.gain.setTargetAtTime(
          m ? 0 : 0.8,
          this.ctx.currentTime,
          0.05,
        );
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
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + dur + 0.04);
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
      f.frequency.exponentialRampToValueAtTime(Math.max(60, f1), t + dur);
      var g = c.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f);
      f.connect(g);
      g.connect(this.master);
      s.start(t);
      s.stop(t + dur + 0.03);
    },
    place: function () {
      this.nz(0.16, 0.11, 3200, 700, "bandpass", 1.2);
      this.tone(180, 110, 0.1, 0.07, "sine");
    },
    tick: function (i) {
      var n = performance.now();
      if (n - this.lastTick < 35) return;
      this.lastTick = n;
      this.tone(
        880 + i * 180,
        1320 + i * 180,
        0.07,
        0.05,
        "triangle",
        i * 0.045,
      );
    },
    servo: function () {
      this.tone(1400, 900, 0.05, 0.035, "square");
      this.nz(0.05, 0.025, 2600, 1400);
    },
    hiss: function () {
      this.nz(0.34, 0.1, 4200, 600, "highpass", 0.7);
      this.tone(300, 120, 0.2, 0.05, "sawtooth");
    },
    buzz: function () {
      this.tone(150, 110, 0.16, 0.07, "square");
    },
    net: function () {
      var s = [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < 4; i++)
        this.tone(s[i], 0, 0.42, 0.06, "triangle", i * 0.06);
      this.tone(90, 60, 0.16, 0.09, "square", 0.02);
    },
    extend: function () {
      this.tone(784, 1175, 0.24, 0.05, "triangle");
    },
    order: function () {
      this.tone(660, 660, 0.12, 0.06, "square");
      this.tone(990, 990, 0.16, 0.05, "square", 0.13);
    },
    relay: function () {
      this.nz(0.05, 0.05, 1800, 500, "bandpass", 4);
      this.tone(140, 80, 0.05, 0.04, "square");
    },
    win: function () {
      var s = [392, 523.25, 659.25, 783.99, 1046.5, 1318.5];
      for (var i = 0; i < 6; i++)
        this.tone(s[i], 0, 0.8, 0.06, "triangle", i * 0.1);
    },
    lose: function () {
      var s = [330, 262, 208, 165];
      for (var i = 0; i < 4; i++)
        this.tone(s[i], s[i] * 0.9, 0.5, 0.07, "sawtooth", i * 0.16);
    },
    ui: function () {
      this.tone(760, 520, 0.05, 0.045, "square");
    },
  };
  Snd.muted = load("trace.muted", false) === true;

  /* ================= canvas ================= */
  var canvas = $("board"),
    ctx = canvas.getContext("2d", { alpha: false });
  var stage = $("stage"),
    topEl = $("top"),
    bench = $("bench");
  var W = 0,
    H = 0,
    DPR = 1,
    lw = 0,
    lh = 0,
    ldpr = 0,
    weave = null;
  function makeWeave() {
    var p = document.createElement("canvas");
    p.width = p.height = 6;
    var c = p.getContext("2d");
    c.fillStyle = "#041a13";
    c.fillRect(0, 0, 6, 6);
    c.fillStyle = "rgba(238,246,240,.022)";
    c.fillRect(0, 0, 3, 3);
    c.fillRect(3, 3, 3, 3);
    c.fillStyle = "rgba(0,0,0,.14)";
    c.fillRect(0, 3, 3, 3);
    c.fillRect(3, 0, 3, 3);
    return ctx.createPattern(p, "repeat");
  }
  function layout() {
    document.documentElement.style.setProperty(
      "--top",
      (topEl.offsetHeight || 56) + "px",
    );
    var r = stage.getBoundingClientRect();
    var w = Math.max(120, Math.round(r.width)),
      h = Math.max(120, Math.round(r.height));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (w !== lw || h !== lh || dpr !== ldpr) {
      lw = w;
      lh = h;
      ldpr = dpr;
      W = w;
      H = h;
      DPR = dpr;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      weave = makeWeave();
      if (G && G.state !== "menu") fitCamera(true);
    }
    sizeSlots();
  }

  /* ================= generation ================= */
  function rotEdges(e, r) {
    return [
      e[(0 - r + 4) % 4],
      e[(1 - r + 4) % 4],
      e[(2 - r + 4) % 4],
      e[(3 - r + 4) % 4],
    ];
  }
  function generate(seed, d) {
    var rng = mulberry(seed),
      board = {},
      tiles = [];
    var cx = (SIZE / 2) | 0,
      cy = (SIZE / 2) | 0;
    function re(pref) {
      if (rng() < d.blank) return 0;
      if (pref.length && rng() < 0.45) return pref[(rng() * pref.length) | 0];
      return 1 + ((rng() * d.colors) | 0);
    }
    var se = [re([]), re([]), re([]), re([])];
    var nz = se.filter(function (v) {
      return v;
    });
    var sp = nz.length && rng() < d.pad ? nz[(rng() * nz.length) | 0] : 0;
    board[cx + "," + cy] = { e: se, pad: sp };
    var guard = 0;
    while (tiles.length < d.count && guard++ < 8000) {
      var fr = {},
        list = [];
      for (var k in board) {
        var p = k.split(","),
          x = +p[0],
          y = +p[1];
        for (var i = 0; i < 4; i++) {
          var nx = x + DIRS[i][0],
            ny = y + DIRS[i][1],
            nk = nx + "," + ny;
          if (
            board[nk] ||
            nx < 0 ||
            ny < 0 ||
            nx >= SIZE ||
            ny >= SIZE ||
            fr[nk]
          )
            continue;
          fr[nk] = 1;
          list.push([nx, ny]);
        }
      }
      if (!list.length) break;
      var cell = list[(rng() * list.length) | 0],
        x2 = cell[0],
        y2 = cell[1];
      var e = [0, 0, 0, 0];
      for (var j = 0; j < 4; j++) {
        var nb = board[x2 + DIRS[j][0] + "," + (y2 + DIRS[j][1])];
        if (nb) e[j] = nb.e[(j + 2) % 4];
      }
      var pref = e.filter(function (v) {
        return v;
      });
      for (var m = 0; m < 4; m++) {
        if (!board[x2 + DIRS[m][0] + "," + (y2 + DIRS[m][1])]) e[m] = re(pref);
      }
      var nz2 = e.filter(function (v) {
        return v;
      });
      var pad = nz2.length && rng() < d.pad ? nz2[(rng() * nz2.length) | 0] : 0;
      board[x2 + "," + y2] = { e: e.slice(), pad: pad };
      tiles.push({ e: e.slice(), pad: pad });
    }
    for (var s = tiles.length - 1; s > 0; s--) {
      var j2 = (rng() * (s + 1)) | 0,
        t = tiles[s];
      tiles[s] = tiles[j2];
      tiles[j2] = t;
    }
    return { tiles: tiles, seedTile: { e: se, pad: sp }, cx: cx, cy: cy };
  }

  /* ================= state ================= */
  var G = null;
  function newGame(seed, dk) {
    var d = DIFF[dk],
      gen = generate(seed, d);
    var g = {
      state: "playing",
      seed: seed,
      diff: dk,
      d: d,
      rng: mulberry(seed ^ 0x9e3779b9),
      board: {},
      deck: gen.tiles.slice(),
      hand: [null, null, null],
      sel: 0,
      salv: d.salv,
      salvUsed: 0,
      score: 0,
      disp: 0,
      placed: 0,
      matches: 0,
      tight: 0,
      perfect: 0,
      nets: 0,
      orders: 0,
      total: d.count,
      contracts: [],
      uf: { p: {}, pd: {}, sc: {}, paid: {} },
      routed: {},
      netByColor: [0, 0, 0, 0, 0],
      cam: { x: (SIZE * CELL) / 2, y: (SIZE * CELL) / 2, z: 1, tz: 1 },
      hover: null,
      parts: [],
      shake: 0,
      sx: 0,
      sy: 0,
      flash: 0,
      flashCol: "#f0c04a",
      t: 0,
      dirty: true,
      hints: [],
      locked: false,
      ended: false,
      designator: 2,
      contractSig: "",
    };
    g.board[gen.cx + "," + gen.cy] = {
      x: gen.cx,
      y: gen.cy,
      e: gen.seedTile.e,
      pad: gen.seedTile.pad,
      rot: 0,
      anim: 1,
      des: "U1",
    };
    ufAdd(g, gen.cx, gen.cy, gen.seedTile);
    refill(g);
    g.sel = firstFilled(g);
    addContract(g);
    addContract(g);
    return g;
  }
  function firstFilled(g) {
    for (var i = 0; i < 3; i++) if (g.hand[i]) return i;
    return 0;
  }
  function refill(g) {
    for (var i = 0; i < 3; i++) {
      if (!g.hand[i] && g.deck.length) {
        var raw = g.deck.shift();
        g.hand[i] = { e: raw.e, pad: raw.pad, rot: 0 };
      }
    }
  }

  /* union-find nets */
  function key(x, y, c) {
    return (y * SIZE + x) * 8 + c;
  }
  function ufFind(g, k) {
    var p = g.uf.p;
    while (p[k] !== k) {
      p[k] = p[p[k]];
      k = p[k];
    }
    return k;
  }
  function ufAdd(g, x, y, t) {
    var uf = g.uf,
      seen = {};
    for (var i = 0; i < 4; i++) {
      var c = t.e[i];
      if (!c || seen[c]) continue;
      seen[c] = 1;
      var k = key(x, y, c);
      uf.p[k] = k;
      uf.pd[k] = t.pad === c ? 1 : 0;
      uf.sc[k] = false;
      uf.paid[k] = 0;
    }
    var touched = {};
    for (var j = 0; j < 4; j++) {
      var col = t.e[j];
      if (!col) continue;
      var nb = g.board[x + DIRS[j][0] + "," + (y + DIRS[j][1])];
      if (!nb || nb.e[(j + 2) % 4] !== col) continue;
      var a = ufFind(g, key(x, y, col)),
        b = ufFind(g, key(nb.x, nb.y, col));
      if (a !== b) {
        uf.p[b] = a;
        uf.pd[a] += uf.pd[b];
        uf.sc[a] = uf.sc[a] || uf.sc[b];
        uf.paid[a] += uf.paid[b];
      }
      touched[ufFind(g, key(x, y, col))] = 1;
    }
    for (var i2 = 0; i2 < 4; i2++) {
      if (t.e[i2]) touched[ufFind(g, key(x, y, t.e[i2]))] = 1;
    }
    var awards = [];
    for (var r in touched) {
      var rr = +r;
      if (uf.pd[rr] >= 2) {
        if (!uf.sc[rr]) {
          uf.sc[rr] = true;
          uf.paid[rr] = 2;
          awards.push({ type: "net" });
        } else if (uf.pd[rr] > uf.paid[rr]) {
          awards.push({ type: "ext", n: uf.pd[rr] - uf.paid[rr] });
          uf.paid[rr] = uf.pd[rr];
        }
      }
    }
    return awards;
  }
  function rebuildRouted(g) {
    g.routed = {};
    g.netByColor = [0, 0, 0, 0, 0];
    var roots = {};
    for (var k in g.uf.p) {
      var r = ufFind(g, +k);
      if (g.uf.pd[r] >= 2) {
        g.routed[k] = 1;
        roots[r] = 1;
      }
    }
    for (var rr in roots) {
      var c = +rr % 8;
      if (c >= 1 && c <= 4) g.netByColor[c]++;
    }
  }

  /* legality */
  function frontier(g) {
    var fr = {},
      list = [];
    for (var k in g.board) {
      var p = k.split(","),
        x = +p[0],
        y = +p[1];
      for (var i = 0; i < 4; i++) {
        var nx = x + DIRS[i][0],
          ny = y + DIRS[i][1],
          nk = nx + "," + ny;
        if (
          g.board[nk] ||
          nx < 0 ||
          ny < 0 ||
          nx >= SIZE ||
          ny >= SIZE ||
          fr[nk]
        )
          continue;
        fr[nk] = 1;
        list.push([nx, ny]);
      }
    }
    return list;
  }
  function check(g, x, y, e) {
    if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return null;
    if (g.board[x + "," + y]) return null;
    var n = 0,
      tr = 0,
      bl = 0,
      marks = [0, 0, 0, 0],
      bad = false;
    for (var i = 0; i < 4; i++) {
      var nb = g.board[x + DIRS[i][0] + "," + (y + DIRS[i][1])];
      if (!nb) continue;
      var ok = e[i] === nb.e[(i + 2) % 4];
      marks[i] = ok ? 1 : -1;
      if (!ok) {
        bad = true;
        continue;
      }
      n++;
      if (e[i]) tr++;
      else bl++;
    }
    if (bad) return { ok: false, n: n, tr: tr, bl: bl, marks: marks };
    if (n === 0)
      return { ok: false, n: 0, tr: 0, bl: 0, marks: marks, isolated: true };
    return { ok: true, n: n, tr: tr, bl: bl, marks: marks };
  }
  function computeHints(g) {
    g.hints = [];
    var t = g.hand[g.sel];
    if (!t) return;
    var e = rotEdges(t.e, t.rot),
      fr = frontier(g);
    for (var i = 0; i < fr.length; i++) {
      var c = check(g, fr[i][0], fr[i][1], e);
      if (c && c.ok) g.hints.push([fr[i][0], fr[i][1], c.tr]);
    }
  }
  function anyMove(g) {
    var fr = frontier(g);
    for (var h = 0; h < 3; h++) {
      var t = g.hand[h];
      if (!t) continue;
      for (var r = 0; r < 4; r++) {
        var e = rotEdges(t.e, r);
        for (var i = 0; i < fr.length; i++) {
          var c = check(g, fr[i][0], fr[i][1], e);
          if (c && c.ok) return true;
        }
      }
    }
    return false;
  }

  /* contracts */
  var CPOOL = [
    {
      t: "nets",
      lo: 2,
      hi: 3,
      lab: function (n) {
        return "ROUTE " + n + " NETS";
      },
    },
    {
      t: "placed",
      lo: 7,
      hi: 12,
      lab: function (n) {
        return "PLACE " + n + " TILES";
      },
    },
    {
      t: "matches",
      lo: 12,
      hi: 22,
      lab: function (n) {
        return "MATCH " + n + " COPPER EDGES";
      },
    },
    {
      t: "tight",
      lo: 1,
      hi: 2,
      lab: function (n) {
        return n + " TIGHT FIT" + (n > 1 ? "S" : "") + " (3+ SIDES)";
      },
    },
  ];
  function addContract(g) {
    if (g.contracts.length >= 2) return;
    var used = {};
    for (var i = 0; i < g.contracts.length; i++) used[g.contracts[i].t] = 1;
    var pool = CPOOL.filter(function (c) {
      return !used[c.t];
    });
    if (!pool.length) pool = CPOOL;
    var c = pool[(g.rng() * pool.length) | 0];
    var n = c.lo + ((g.rng() * (c.hi - c.lo + 1)) | 0);
    g.contracts.push({ t: c.t, n: n, base: statOf(g, c.t), label: c.lab(n) });
  }
  function statOf(g, t) {
    return t === "nets" ? g.nets : g[t] || 0;
  }
  function checkContracts(g) {
    for (var i = g.contracts.length - 1; i >= 0; i--) {
      var c = g.contracts[i];
      if (statOf(g, c.t) - c.base >= c.n) {
        g.orders++;
        g.salv++;
        g.score += 200;
        Snd.order();
        pop("WORK ORDER FILLED", "+200 · +1 SALVAGE");
        g.contracts.splice(i, 1);
        addContract(g);
        g.dirty = true;
      }
    }
  }

  /* ================= actions ================= */
  function place(g, x, y) {
    var t = g.hand[g.sel];
    if (!t) return false;
    var e = rotEdges(t.e, t.rot);
    var res = check(g, x, y, e);
    if (!res || !res.ok) {
      Snd.buzz();
      g.shake = Math.max(g.shake, 4);
      g.flash = 0.16;
      g.flashCol = "#ff5252";
      return false;
    }
    var des = (t.pad ? "R" : "U") + g.designator++;
    g.board[x + "," + y] = {
      x: x,
      y: y,
      e: e,
      pad: t.pad,
      rot: t.rot,
      anim: 0,
      des: des,
    };
    g.placed++;
    g.matches += res.tr;
    var gain = 12 + res.tr * 30 + res.bl * 4;
    if (res.n === 3) {
      gain += 60;
      g.tight++;
      pop("TIGHT FIT", "+60");
    } else if (res.n === 4) {
      gain += 200;
      g.tight++;
      g.perfect++;
      pop("PERFECT FIT", "+200");
    }
    g.score += gain;
    var awards = ufAdd(g, x, y, { e: e, pad: t.pad });
    rebuildRouted(g);
    for (var i = 0; i < awards.length; i++) {
      var a = awards[i];
      if (a.type === "net") {
        g.nets++;
        g.score += 250;
        Snd.net();
        pop("NET ROUTED", "+250");
        g.flash = 0.26;
        g.flashCol = "#a8e83c";
      } else {
        g.score += 120 * a.n;
        Snd.extend();
        pop("NET EXTENDED", "+" + 120 * a.n);
      }
    }
    Snd.place();
    for (var m = 0; m < res.tr; m++) Snd.tick(m);
    g.shake = Math.max(g.shake, res.n >= 3 ? 7 : 3);
    spawnSparks(g, x, y, e, res);
    g.hand[g.sel] = null;
    refill(g);
    if (!g.hand[g.sel]) g.sel = firstFilled(g);
    checkContracts(g);
    g.dirty = true;
    evaluate(g);
    return true;
  }
  function salvage(g) {
    if (!g || g.state !== "playing") return;
    if (g.salv <= 0) {
      Snd.buzz();
      toast("NO SALVAGE CREDITS LEFT");
      return;
    }
    if (!g.hand[g.sel]) {
      Snd.buzz();
      return;
    }
    g.salv--;
    g.salvUsed++;
    g.hand[g.sel] = null;
    refill(g);
    if (!g.hand[g.sel]) g.sel = firstFilled(g);
    Snd.hiss();
    toast("TILE SALVAGED");
    g.dirty = true;
    evaluate(g);
  }
  function evaluate(g) {
    var handLeft = g.hand.some(function (t) {
      return !!t;
    });
    if (!handLeft && !g.deck.length) {
      finish(true);
      return;
    }
    var move = anyMove(g);
    g.locked = !move;
    $("lockWarn").classList.toggle("on", !move && g.salv > 0);
    $("btnSalvage").classList.toggle("urgent", !move && g.salv > 0);
    if (!move && g.salv <= 0) finish(false);
  }
  function spawnSparks(g, x, y, e, res) {
    var cx = (x + 0.5) * CELL,
      cy = (y + 0.5) * CELL;
    for (var i = 0; i < 4; i++) {
      if (res.marks[i] !== 1 || !e[i]) continue;
      var ex = cx + DIRS[i][0] * CELL * 0.5,
        ey = cy + DIRS[i][1] * CELL * 0.5;
      for (var k = 0; k < 7; k++) {
        var a = Math.random() * TAU,
          s = 20 + Math.random() * 90;
        g.parts.push({
          x: ex,
          y: ey,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          r: 1 + Math.random() * 2.4,
          life: 0.3 + Math.random() * 0.4,
          max: 0.7,
          c: NET[e[i]],
        });
      }
    }
    for (var j = 0; j < 6; j++) {
      var a2 = Math.random() * TAU,
        s2 = 15 + Math.random() * 60;
      g.parts.push({
        x: cx,
        y: cy,
        vx: Math.cos(a2) * s2,
        vy: Math.sin(a2) * s2,
        r: 1 + Math.random() * 2,
        life: 0.25 + Math.random() * 0.3,
        max: 0.55,
        c: "#eef6f0",
      });
    }
    if (g.parts.length > 320) g.parts.splice(0, g.parts.length - 320);
  }

  /* ================= camera ================= */
  function fitCamera(instant) {
    if (!G || !W || !H) return;
    var z = clamp(Math.min(W, H) / (SIZE * CELL + 34), 0.3, 2.4);
    G.cam.tz = z;
    G.cam.x = (SIZE * CELL) / 2;
    G.cam.y = (SIZE * CELL) / 2;
    if (instant) G.cam.z = z;
  }
  function s2w(sx, sy) {
    var c = G.cam;
    return { x: (sx - W / 2) / c.z + c.x, y: (sy - H / 2) / c.z + c.y };
  }
  function cellAt(sx, sy) {
    var p = s2w(sx, sy);
    return [Math.floor(p.x / CELL), Math.floor(p.y / CELL)];
  }

  /* ================= drawing ================= */
  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  var OFF = [
    [0, -0.055],
    [0.055, 0],
    [0, 0.055],
    [-0.055, 0],
  ];
  function drawTile(c, px, py, S, e, pad, opt) {
    opt = opt || {};
    var cx = px + S / 2,
      cy = py + S / 2,
      i;
    c.save();
    if (opt.alpha !== undefined) c.globalAlpha = opt.alpha;
    rr(c, px + 2, py + 2, S - 4, S - 4, S * 0.13);
    c.fillStyle = opt.ghost ? "rgba(20,88,63,.6)" : "#0f4634";
    c.fill();
    c.lineWidth = opt.ghost ? 2.4 : 1.1;
    c.strokeStyle = opt.ghost
      ? opt.legal
        ? "#a8e83c"
        : "#ff5252"
      : "rgba(238,246,240,.13)";
    c.stroke();
    if (!opt.ghost) {
      c.strokeStyle = "rgba(0,0,0,.35)";
      c.lineWidth = 1;
      rr(c, px + 4, py + 4, S - 8, S - 8, S * 0.1);
      c.stroke();
    }
    var ends = [
      [cx, py + 3],
      [px + S - 3, cy],
      [cx, py + S - 3],
      [px + 3, cy],
    ];
    var byCol = {};
    for (i = 0; i < 4; i++) {
      if (e[i]) {
        (byCol[e[i]] = byCol[e[i]] || []).push(i);
      }
    }
    for (var col in byCol) {
      var cc = +col,
        idxs = byCol[col];
      var ox = cx + OFF[cc - 1][0] * S,
        oy = cy + OFF[cc - 1][1] * S;
      var routed = opt.routed && opt.routed[cc];
      c.lineCap = "round";
      for (var k = 0; k < idxs.length; k++) {
        var en = ends[idxs[k]];
        c.strokeStyle = "rgba(0,0,0,.45)";
        c.lineWidth = S * 0.19;
        c.beginPath();
        c.moveTo(ox, oy);
        c.lineTo(en[0], en[1]);
        c.stroke();
        c.strokeStyle = NET[cc];
        c.lineWidth = S * 0.125;
        c.beginPath();
        c.moveTo(ox, oy);
        c.lineTo(en[0], en[1]);
        c.stroke();
        if (routed) {
          c.save();
          c.globalCompositeOperation = "lighter";
          c.shadowColor = NET[cc];
          c.shadowBlur = S * 0.34;
          c.strokeStyle = NET[cc];
          c.lineWidth = S * 0.07;
          c.beginPath();
          c.moveTo(ox, oy);
          c.lineTo(en[0], en[1]);
          c.stroke();
          c.restore();
        }
        c.strokeStyle = "rgba(255,255,255,.42)";
        c.lineWidth = S * 0.03;
        c.beginPath();
        c.moveTo(ox, oy);
        c.lineTo(en[0], en[1]);
        c.stroke();
      }
      if (idxs.length > 1) {
        c.fillStyle = NET[cc];
        c.beginPath();
        c.arc(ox, oy, S * 0.075, 0, TAU);
        c.fill();
        c.strokeStyle = "rgba(0,0,0,.4)";
        c.lineWidth = 1;
        c.stroke();
      }
    }
    for (i = 0; i < 4; i++) {
      var e2 = ends[i],
        horiz = i === 1 || i === 3;
      var w2 = horiz ? S * 0.07 : S * 0.2,
        h2 = horiz ? S * 0.2 : S * 0.07;
      if (e[i]) {
        c.fillStyle = NET[e[i]];
        rr(c, e2[0] - w2 / 2, e2[1] - h2 / 2, w2, h2, S * 0.02);
        c.fill();
        c.strokeStyle = "rgba(0,0,0,.45)";
        c.lineWidth = 1;
        c.stroke();
      } else {
        c.fillStyle = "rgba(217,201,163,.55)";
        rr(c, e2[0] - w2 / 2, e2[1] - h2 / 2, w2, h2, S * 0.02);
        c.fill();
      }
    }
    if (pad) {
      var px2 = cx + OFF[pad - 1][0] * S,
        py2 = cy + OFF[pad - 1][1] * S;
      if (opt.routed && opt.routed[pad]) {
        c.save();
        c.globalCompositeOperation = "lighter";
        c.globalAlpha = 0.4 + 0.28 * Math.sin((opt.t || 0) * 4);
        c.fillStyle = NET[pad];
        c.beginPath();
        c.arc(px2, py2, S * 0.26, 0, TAU);
        c.fill();
        c.restore();
      }
      c.fillStyle = NET[pad];
      c.beginPath();
      c.arc(px2, py2, S * 0.16, 0, TAU);
      c.fill();
      c.strokeStyle = "rgba(238,246,240,.75)";
      c.lineWidth = 1.4;
      c.stroke();
      c.fillStyle = "#041a13";
      c.beginPath();
      c.arc(px2, py2, S * 0.065, 0, TAU);
      c.fill();
    }
    if (opt.des && S > 40) {
      c.fillStyle = "rgba(238,246,240,.42)";
      c.font =
        "400 " + Math.round(S * 0.15) + 'px "Share Tech Mono", monospace';
      c.textAlign = "left";
      c.fillText(opt.des, px + S * 0.1, py + S * 0.24);
    }
    c.restore();
  }
  function render() {
    var g = G,
      c = ctx;
    c.fillStyle = weave || "#041a13";
    c.fillRect(0, 0, W, H);
    if (!g) return;
    var cam = g.cam,
      z = cam.z;
    var ox = W / 2 - cam.x * z + g.sx,
      oy = H / 2 - cam.y * z + g.sy;
    function X(wx) {
      return wx * z + ox;
    }
    function Y(wy) {
      return wy * z + oy;
    }
    var S = CELL * z;
    c.save();
    c.fillStyle = "rgba(10,50,38,.55)";
    c.fillRect(X(0), Y(0), SIZE * S, SIZE * S);
    c.strokeStyle = "rgba(240,192,74,.35)";
    c.lineWidth = 1.5;
    c.strokeRect(X(0) - 0.5, Y(0) - 0.5, SIZE * S + 1, SIZE * S + 1);
    c.strokeStyle = "rgba(238,246,240,.055)";
    c.lineWidth = 1;
    c.beginPath();
    for (var i = 1; i < SIZE; i++) {
      c.moveTo(X(i * CELL), Y(0));
      c.lineTo(X(i * CELL), Y(SIZE * CELL));
      c.moveTo(X(0), Y(i * CELL));
      c.lineTo(X(SIZE * CELL), Y(i * CELL));
    }
    c.stroke();
    c.fillStyle = "rgba(238,246,240,.13)";
    for (var yy = 0; yy <= SIZE; yy++)
      for (var xx = 0; xx <= SIZE; xx++) {
        c.fillRect(X(xx * CELL) - 1, Y(yy * CELL) - 1, 2, 2);
      }
    var fid = [
      [0, 0],
      [SIZE, 0],
      [0, SIZE],
      [SIZE, SIZE],
    ];
    for (var f = 0; f < 4; f++) {
      var fx = X(fid[f][0] * CELL),
        fy = Y(fid[f][1] * CELL);
      c.strokeStyle = "rgba(240,192,74,.6)";
      c.lineWidth = 1.4;
      c.beginPath();
      c.arc(fx, fy, 7, 0, TAU);
      c.stroke();
      c.beginPath();
      c.moveTo(fx - 12, fy);
      c.lineTo(fx + 12, fy);
      c.moveTo(fx, fy - 12);
      c.lineTo(fx, fy + 12);
      c.stroke();
    }
    if (g.state === "playing") {
      var pulse = 0.55 + 0.45 * Math.sin(g.t * 3.4);
      for (var hi = 0; hi < g.hints.length; hi++) {
        var hc = g.hints[hi];
        var hx = X((hc[0] + 0.5) * CELL),
          hy = Y((hc[1] + 0.5) * CELL);
        if (hx < -20 || hy < -20 || hx > W + 20 || hy > H + 20) continue;
        c.save();
        c.globalCompositeOperation = "lighter";
        c.globalAlpha = (hc[2] > 0 ? 0.5 : 0.26) * pulse;
        c.fillStyle = hc[2] > 0 ? "#a8e83c" : "#7fa79a";
        c.beginPath();
        c.arc(hx, hy, Math.max(2.2, S * (hc[2] > 0 ? 0.085 : 0.055)), 0, TAU);
        c.fill();
        c.restore();
      }
    }
    for (var k in g.board) {
      var t = g.board[k];
      var px = X(t.x * CELL),
        py = Y(t.y * CELL);
      if (px < -S || py < -S || px > W + S || py > H + S) continue;
      if (t.anim < 1) t.anim = Math.min(1, t.anim + 0.09);
      var pop = 1 + (1 - t.anim) * 0.16;
      var routedCols = {};
      for (var cc = 1; cc <= 4; cc++)
        if (g.routed[key(t.x, t.y, cc)]) routedCols[cc] = 1;
      c.save();
      c.translate(px + S / 2, py + S / 2);
      c.scale(pop, pop);
      c.translate(-S / 2, -S / 2);
      drawTile(c, 0, 0, S, t.e, t.pad, {
        routed: routedCols,
        des: t.des,
        t: g.t,
      });
      c.restore();
    }
    if (g.hover && g.state === "playing" && g.hand[g.sel]) {
      var gx = g.hover[0],
        gy = g.hover[1];
      if (
        gx >= 0 &&
        gy >= 0 &&
        gx < SIZE &&
        gy < SIZE &&
        !g.board[gx + "," + gy]
      ) {
        var ht = g.hand[g.sel],
          he = rotEdges(ht.e, ht.rot);
        var res = check(g, gx, gy, he);
        var legal = !!(res && res.ok);
        var px2 = X(gx * CELL),
          py2 = Y(gy * CELL);
        drawTile(c, px2, py2, S, he, ht.pad, {
          ghost: true,
          legal: legal,
          alpha: 0.78,
          t: g.t,
        });
        if (res) {
          for (var m = 0; m < 4; m++) {
            if (!res.marks[m]) continue;
            var mx = px2 + S / 2 + DIRS[m][0] * S * 0.5,
              my = py2 + S / 2 + DIRS[m][1] * S * 0.5;
            c.fillStyle = res.marks[m] === 1 ? "#a8e83c" : "#ff5252";
            c.beginPath();
            c.arc(mx, my, S * 0.11, 0, TAU);
            c.fill();
            c.strokeStyle = "#041a13";
            c.lineWidth = Math.max(1.4, S * 0.035);
            c.lineCap = "round";
            c.beginPath();
            if (res.marks[m] === 1) {
              c.moveTo(mx - S * 0.05, my);
              c.lineTo(mx - S * 0.015, my + S * 0.04);
              c.lineTo(mx + S * 0.05, my - S * 0.045);
            } else {
              c.moveTo(mx - S * 0.04, my - S * 0.04);
              c.lineTo(mx + S * 0.04, my + S * 0.04);
              c.moveTo(mx + S * 0.04, my - S * 0.04);
              c.lineTo(mx - S * 0.04, my + S * 0.04);
            }
            c.stroke();
          }
        }
      }
    }
    for (var p = 0; p < g.parts.length; p++) {
      var q = g.parts[p],
        al = clamp(q.life / q.max, 0, 1);
      c.globalAlpha = al;
      c.fillStyle = q.c;
      c.beginPath();
      c.arc(X(q.x), Y(q.y), q.r * z * (0.4 + al * 0.6), 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
    c.restore();
    var vg = c.createRadialGradient(
      W / 2,
      H / 2,
      Math.min(W, H) * 0.34,
      W / 2,
      H / 2,
      Math.max(W, H) * 0.78,
    );
    vg.addColorStop(0, "rgba(2,12,9,0)");
    vg.addColorStop(1, "rgba(2,12,9,.72)");
    c.fillStyle = vg;
    c.fillRect(0, 0, W, H);
    if (g.flash > 0.003) {
      c.save();
      c.globalAlpha = Math.min(0.45, g.flash);
      c.fillStyle = g.flashCol;
      c.fillRect(0, 0, W, H);
      c.restore();
    }
  }

  /* ================= hand slots ================= */
  var slotEls = [],
    slotCtx = [];
  function buildSlots() {
    var host = $("slots");
    host.innerHTML = "";
    slotEls = [];
    slotCtx = [];
    for (var i = 0; i < 3; i++) {
      (function (idx) {
        var b = document.createElement("button");
        b.className = "slot";
        b.type = "button";
        b.innerHTML =
          '<canvas></canvas><span class="meta"><b>—</b><span class="sub">empty feeder</span><span class="rots"><i></i><i></i><i></i><i></i></span></span><span class="key">' +
          (idx + 1) +
          "</span>";
        b.addEventListener("click", function (ev) {
          ev.stopPropagation();
          Snd.unlock();
          if (!G || G.state !== "playing") return;
          if (!G.hand[idx]) {
            Snd.buzz();
            return;
          }
          if (G.sel === idx) rotateSel();
          else {
            G.sel = idx;
            Snd.servo();
            G.dirty = true;
          }
          syncHud();
        });
        host.appendChild(b);
        slotEls.push(b);
        slotCtx.push(b.querySelector("canvas").getContext("2d"));
      })(i);
    }
    sizeSlots();
  }
  function sizeSlots() {
    if (!slotEls.length) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    for (var i = 0; i < slotEls.length; i++) {
      var cv = slotEls[i].querySelector("canvas");
      var r = cv.getBoundingClientRect();
      var s = Math.max(28, Math.round(r.width || 56));
      if (cv.width !== Math.round(s * dpr)) {
        cv.width = Math.round(s * dpr);
        cv.height = Math.round(s * dpr);
      }
      slotCtx[i].setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (G) G.dirty = true;
  }
  function renderSlots() {
    if (!G) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    for (var i = 0; i < 3; i++) {
      var b = slotEls[i],
        cv = b.querySelector("canvas"),
        c = slotCtx[i];
      var r = cv.getBoundingClientRect();
      var s = Math.max(28, Math.round(r.width || 56));
      if (cv.width !== Math.round(s * dpr)) {
        cv.width = Math.round(s * dpr);
        cv.height = Math.round(s * dpr);
      }
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      var t = G.hand[i];
      b.classList.toggle("sel", G.sel === i && !!t);
      b.classList.toggle("empty", !t);
      var meta = b.querySelector(".meta b"),
        sub = b.querySelector(".sub"),
        rots = b.querySelectorAll(".rots i");
      c.clearRect(0, 0, s, s);
      if (t) {
        var e = rotEdges(t.e, t.rot);
        drawTile(c, 0, 0, s, e, t.pad, {});
        var names = [];
        for (var k = 0; k < 4; k++)
          if (e[k] && names.indexOf(NETNAME[e[k]]) < 0)
            names.push(NETNAME[e[k]]);
        meta.textContent = t.pad
          ? "PAD " + NETNAME[t.pad].split(" ")[0]
          : "TRACE TILE";
        sub.textContent = names.length ? names.join(" · ") : "SUBSTRATE ONLY";
        for (var j = 0; j < 4; j++) rots[j].classList.toggle("on", j === t.rot);
      } else {
        c.strokeStyle = "rgba(238,246,240,.14)";
        c.lineWidth = 1.4;
        rr(c, 3, 3, s - 6, s - 6, s * 0.12);
        c.stroke();
        c.fillStyle = "rgba(238,246,240,.2)";
        c.font =
          "400 " + Math.round(s * 0.18) + 'px "Share Tech Mono", monospace';
        c.textAlign = "center";
        c.fillText("—", s / 2, s / 2 + s * 0.06);
        c.textAlign = "left";
        meta.textContent = "EMPTY";
        sub.textContent = "feeder slot";
        for (var j2 = 0; j2 < 4; j2++) rots[j2].classList.remove("on");
      }
    }
  }
  function rotateSel() {
    if (!G || G.state !== "playing") return;
    var t = G.hand[G.sel];
    if (!t) {
      Snd.buzz();
      return;
    }
    t.rot = (t.rot + 1) % 4;
    Snd.servo();
    G.dirty = true;
  }

  /* ================= hud ================= */
  var shown = {
    score: -1,
    deck: -1,
    salv: -1,
    placed: -1,
    seed: "",
    nets: -1,
    hand: -1,
    orders: -1,
  };
  function syncHud(force) {
    var g = G;
    g.disp += (g.score - g.disp) * 0.2;
    if (Math.abs(g.score - g.disp) < 1) g.disp = g.score;
    var sv = Math.round(g.disp);
    if (sv !== shown.score || force) {
      shown.score = sv;
      $("scoreVal").textContent = sv.toLocaleString("en-US");
    }
    var left =
      g.deck.length +
      g.hand.filter(function (t) {
        return !!t;
      }).length;
    if (left !== shown.deck || force) {
      shown.deck = left;
      $("deckVal").textContent = left;
      $("leftVal").textContent = left;
      $("deckFill").style.width = (100 * left) / Math.max(1, g.total) + "%";
    }
    if (g.salv !== shown.salv || force) {
      shown.salv = g.salv;
      $("salvVal").textContent = g.salv;
    }
    if (g.placed !== shown.placed || force) {
      shown.placed = g.placed;
      $("placedVal").textContent = g.placed;
    }
    var sd = String(g.seed);
    if (sd !== shown.seed || force) {
      shown.seed = sd;
      $("seedVal").textContent = sd;
    }
    var hc = g.hand.filter(function (t) {
      return !!t;
    }).length;
    if (hc !== shown.hand || force) {
      shown.hand = hc;
      $("handCount").textContent = hc;
    }
    if (g.nets !== shown.nets || force) {
      shown.nets = g.nets;
      $("netTotal").textContent = g.nets;
      var nl = $("netList");
      nl.innerHTML = "";
      for (var i = 1; i <= g.d.colors; i++) {
        var d = document.createElement("div");
        d.className = "netrow";
        d.innerHTML =
          '<i style="background:' +
          NET[i] +
          '"></i>' +
          NETNAME[i] +
          "<b>" +
          g.netByColor[i] +
          "</b>";
        nl.appendChild(d);
      }
    }
    var canSalv = g.salv > 0 && !!g.hand[g.sel] && g.state === "playing";
    $("btnSalvage").disabled = !canSalv;
    $("btnRotate").disabled = !g.hand[g.sel] || g.state !== "playing";
    renderContracts(force);
  }
  function renderContracts(force) {
    var g = G,
      sig = g.orders + "|";
    for (var i = 0; i < g.contracts.length; i++) {
      var c = g.contracts[i];
      sig += c.label + ":" + clamp(statOf(g, c.t) - c.base, 0, c.n) + ";";
    }
    if (!force && sig === g.contractSig) return;
    g.contractSig = sig;
    $("contractCount").textContent = g.orders + " FILLED";
    var host = $("contracts");
    host.innerHTML = "";
    for (var j = 0; j < g.contracts.length; j++) {
      var cc = g.contracts[j];
      var p = clamp(statOf(g, cc.t) - cc.base, 0, cc.n);
      var d = document.createElement("div");
      d.className = "contract";
      d.innerHTML =
        "<b>" +
        cc.label +
        "</b><div class='ctr'><span>" +
        p +
        " / " +
        cc.n +
        "</span><span>+200 · +1 SALVAGE</span></div><div class='cbar'><i style='width:" +
        (100 * p) / cc.n +
        "%'></i></div>";
      host.appendChild(d);
    }
  }
  var popT = 0,
    toastT = 0;
  function pop(t, s) {
    $("popT").textContent = t;
    $("popS").textContent = s || "";
    var el = $("pop");
    el.classList.remove("on");
    void el.offsetWidth;
    el.classList.add("on");
    clearTimeout(popT);
    popT = setTimeout(function () {
      el.classList.remove("on");
    }, 1500);
  }
  function toast(t) {
    var el = $("toast");
    el.textContent = t;
    el.classList.add("on");
    clearTimeout(toastT);
    toastT = setTimeout(function () {
      el.classList.remove("on");
    }, 1600);
  }

  /* ================= flow ================= */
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
    ov("result", false);
  }
  function randomSeed() {
    return 100000 + ((Math.random() * 899999) | 0);
  }
  function startGame(seed) {
    Snd.unlock();
    Snd.ui();
    if (!seed || isNaN(seed)) seed = randomSeed();
    G = newGame(seed, diffKey);
    setState("playing");
    closeOv();
    $("lockWarn").classList.remove("on");
    $("btnSalvage").classList.remove("urgent");
    $("btnPause").dataset.paused = "false";
    $("stageTag").textContent =
      "BOARD " +
      SIZE +
      "×" +
      SIZE +
      " · " +
      G.d.label +
      " · " +
      G.total +
      " TILES";
    ptr.down = false;
    ptr.moved = false;
    shown = {
      score: -1,
      deck: -1,
      salv: -1,
      placed: -1,
      seed: "",
      nets: -1,
      hand: -1,
      orders: -1,
    };
    layout();
    fitCamera(true);
    rebuildRouted(G);
    computeHints(G);
    syncHud(true);
    renderSlots();
    pop("BOARD FABRICATED", "SEED " + seed + " · match every touching edge");
    evaluate(G);
  }
  function finish(won) {
    if (G.ended) return;
    G.ended = true;
    setState(won ? "won" : "lost");
    $("lockWarn").classList.remove("on");
    $("btnSalvage").classList.remove("urgent");
    var sc = Math.round(G.score);
    var prev = bests[diffKey];
    var isBest = !prev || sc > prev.score;
    if (isBest) {
      bests[diffKey] = { score: sc, seed: G.seed };
      store("trace.best", bests);
    }
    $("rEyebrow").textContent = won
      ? "FAB REPORT · DRC PASSED"
      : "FAB REPORT · DRC FAILED";
    $("rTitle").textContent = won ? "BOARD COMPLETE" : "BOARD LOCKED";
    $("rTitle").className = "big sm " + (won ? "good" : "bad");
    $("rLede").textContent = won
      ? "Every tile from the tray is on the board and every touching edge matches. The fab house accepts it without comment, which is the highest praise available."
      : "No rotation of any remaining tile fits any open edge, and there are no salvage credits left. The board goes back in the tray.";
    $("rScore").textContent = sc.toLocaleString("en-US");
    $("rPlaced").textContent = G.placed + " / " + G.total;
    $("rNets").textContent = G.nets;
    $("rMatch").textContent = G.matches;
    $("rFits").textContent = G.tight + " / " + G.perfect;
    $("rOrders").textContent = G.orders;
    $("rSalv").textContent = G.salvUsed;
    $("rSeed").textContent = G.seed + " · " + G.d.label;
    $("rBest").textContent = bests[diffKey]
      ? bests[diffKey].score.toLocaleString("en-US")
      : "0";
    $("rNew").textContent = isBest
      ? "NEW BEST ON THIS SETTING"
      : bests[diffKey]
        ? "best seed " + bests[diffKey].seed
        : "";
    if (won) {
      Snd.win();
      G.flash = 0.4;
      G.flashCol = "#a8e83c";
    } else {
      Snd.lose();
      G.flash = 0.4;
      G.flashCol = "#ff5252";
      G.shake = 14;
    }
    syncHud(true);
    setTimeout(function () {
      if (G.state === "won" || G.state === "lost") ov("result", true);
    }, 700);
  }
  function pauseGame() {
    if (G.state !== "playing") return;
    setState("paused");
    $("pSeed").textContent = G.seed;
    $("pScore").textContent = Math.round(G.score).toLocaleString("en-US");
    $("pLeft").textContent =
      G.deck.length +
      G.hand.filter(function (t) {
        return !!t;
      }).length;
    $("pNets").textContent = G.nets;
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
  function toMenu() {
    Snd.ui();
    closeOv();
    setState("menu");
    refreshMenu();
    ov("menu", true);
    $("btnPause").dataset.paused = "false";
    $("lockWarn").classList.remove("on");
    $("btnSalvage").classList.remove("urgent");
  }
  function refreshMenu() {
    var b = bests[diffKey];
    $("menuBest").textContent = b ? b.score.toLocaleString("en-US") : "0";
    $("menuBestSeed").textContent = b
      ? "filed on seed " + b.seed
      : "no board filed yet";
    if (!$("seedInput").value) $("seedInput").value = String(randomSeed());
  }
  function setDiff(k) {
    if (!DIFF[k]) return;
    diffKey = k;
    store("trace.diff", k);
    var bs = $("diffs").querySelectorAll(".diff");
    for (var i = 0; i < bs.length; i++)
      bs[i].setAttribute(
        "aria-pressed",
        bs[i].dataset.diff === k ? "true" : "false",
      );
    refreshMenu();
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

  /* ================= input ================= */
  var ptr = { down: false, moved: false, x: 0, y: 0, cx: 0, cy: 0 };
  canvas.addEventListener("pointerdown", function (ev) {
    Snd.unlock();
    if (!G || G.state !== "playing") return;
    ptr.down = true;
    ptr.moved = false;
    ptr.x = ev.clientX;
    ptr.y = ev.clientY;
    ptr.cx = G.cam.x;
    ptr.cy = G.cam.y;
    try {
      canvas.setPointerCapture(ev.pointerId);
    } catch (e) {}
    ev.preventDefault();
  });
  canvas.addEventListener("pointermove", function (ev) {
    if (!G) return;
    var r = canvas.getBoundingClientRect();
    if (ptr.down) {
      var dx = ev.clientX - ptr.x,
        dy = ev.clientY - ptr.y;
      if (!ptr.moved && Math.abs(dx) + Math.abs(dy) > 7) ptr.moved = true;
      if (ptr.moved) {
        G.cam.x = ptr.cx - dx / G.cam.z;
        G.cam.y = ptr.cy - dy / G.cam.z;
        G.hover = null;
        return;
      }
    }
    if (G.state !== "playing") {
      G.hover = null;
      return;
    }
    G.hover = cellAt(ev.clientX - r.left, ev.clientY - r.top);
  });
  canvas.addEventListener("pointerup", function (ev) {
    if (!G) {
      ptr.down = false;
      return;
    }
    if (ptr.down && !ptr.moved && G.state === "playing") {
      var r = canvas.getBoundingClientRect();
      var cell = cellAt(ev.clientX - r.left, ev.clientY - r.top);
      if (cell[0] >= 0 && cell[1] >= 0 && cell[0] < SIZE && cell[1] < SIZE) {
        G.hover = cell;
        place(G, cell[0], cell[1]);
        computeHints(G);
        syncHud();
        renderSlots();
      }
    }
    ptr.down = false;
    ptr.moved = false;
    try {
      canvas.releasePointerCapture(ev.pointerId);
    } catch (e) {}
  });
  canvas.addEventListener("pointercancel", function (ev) {
    ptr.down = false;
    ptr.moved = false;
    try {
      canvas.releasePointerCapture(ev.pointerId);
    } catch (e) {}
  });
  canvas.addEventListener("pointerleave", function () {
    if (!ptr.down && G) G.hover = null;
  });
  canvas.addEventListener("contextmenu", function (ev) {
    ev.preventDefault();
    rotateSel();
    computeHints(G);
    renderSlots();
    syncHud();
  });
  canvas.addEventListener(
    "wheel",
    function (ev) {
      if (!G) return;
      ev.preventDefault();
      var r = canvas.getBoundingClientRect();
      var mx = ev.clientX - r.left,
        my = ev.clientY - r.top;
      var before = s2w(mx, my);
      var f = ev.deltaY < 0 ? 1.12 : 1 / 1.12;
      G.cam.z = clamp(G.cam.z * f, 0.3, 2.6);
      G.cam.tz = G.cam.z;
      var after = s2w(mx, my);
      G.cam.x += before.x - after.x;
      G.cam.y += before.y - after.y;
    },
    { passive: false },
  );
  window.addEventListener("keydown", function (ev) {
    var tag = (ev.target && ev.target.tagName) || "";
    if (tag === "INPUT") {
      if (ev.key === "Enter") startGame(parseInt($("seedInput").value, 10));
      return;
    }
    var k = ev.key;
    if (k === "1" || k === "2" || k === "3") {
      if (G && G.state === "playing") {
        var i = +k - 1;
        if (G.hand[i]) {
          G.sel = i;
          Snd.servo();
          G.dirty = true;
          computeHints(G);
          renderSlots();
          syncHud();
        }
      }
      return;
    }
    if (k === "r" || k === "R") {
      if (G && (G.state === "won" || G.state === "lost")) {
        startGame(G.seed);
        return;
      }
      rotateSel();
      computeHints(G);
      renderSlots();
      syncHud();
      return;
    }
    if (k === " " || k === "Spacebar") {
      ev.preventDefault();
      if (G.state === "menu") {
        startGame(parseInt($("seedInput").value, 10));
        return;
      }
      rotateSel();
      computeHints(G);
      renderSlots();
      syncHud();
      return;
    }
    if (k === "x" || k === "X" || k === "Backspace") {
      ev.preventDefault();
      salvage(G);
      computeHints(G);
      syncHud();
      renderSlots();
      return;
    }
    if (k === "n" || k === "N") {
      if (G.state !== "menu") {
        var s = randomSeed();
        $("seedInput").value = String(s);
        startGame(s);
      }
      return;
    }
    if (k === "p" || k === "P" || k === "Escape") {
      if (G.state === "playing") pauseGame();
      else if (G.state === "paused") resumeGame();
      return;
    }
    if (k === "m" || k === "M") {
      toggleMute();
      return;
    }
    if (k === "f" || k === "F") {
      fitCamera(true);
      return;
    }
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && G && G.state === "playing") pauseGame();
  });
  window.addEventListener("blur", function () {
    ptr.down = false;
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
  bind("btnStart", function () {
    startGame(parseInt($("seedInput").value, 10));
  });
  bind("btnDice", function () {
    $("seedInput").value = String(randomSeed());
    Snd.servo();
  });
  bind("btnReroll", function () {
    var s = randomSeed();
    $("seedInput").value = String(s);
    startGame(s);
  });
  bind("btnRestart", function () {
    if (G.state !== "menu") startGame(G.seed);
  });
  bind("btnPause", function () {
    if (G.state === "playing") pauseGame();
    else if (G.state === "paused") resumeGame();
  });
  bind("btnResume", resumeGame);
  bind("btnPRestart", function () {
    startGame(G.seed);
  });
  bind("btnPMenu", toMenu);
  bind("btnRMenu", toMenu);
  bind("btnAgain", function () {
    var s = randomSeed();
    $("seedInput").value = String(s);
    startGame(s);
  });
  bind("btnRetry", function () {
    startGame(G.seed);
  });
  bind("btnRotate", function () {
    rotateSel();
    computeHints(G);
    renderSlots();
    syncHud();
  });
  bind("btnSalvage", function () {
    salvage(G);
    computeHints(G);
    syncHud();
    renderSlots();
  });
  bind("btnSound", toggleMute);
  bind("zIn", function () {
    G.cam.z = clamp(G.cam.z * 1.2, 0.3, 2.6);
    G.cam.tz = G.cam.z;
  });
  bind("zOut", function () {
    G.cam.z = clamp(G.cam.z / 1.2, 0.3, 2.6);
    G.cam.tz = G.cam.z;
  });
  bind("zFit", function () {
    fitCamera(true);
  });
  $("mark").addEventListener("click", function (ev) {
    ev.preventDefault();
    if (G.state !== "menu") toMenu();
  });
  (function () {
    var bs = $("diffs").querySelectorAll(".diff");
    for (var i = 0; i < bs.length; i++) {
      (function (b) {
        b.addEventListener("click", function (ev) {
          ev.stopPropagation();
          Snd.unlock();
          setDiff(b.dataset.diff);
          b.blur();
        });
      })(bs[i]);
    }
  })();
  window.addEventListener(
    "pointerdown",
    function () {
      Snd.unlock();
    },
    { once: true },
  );

  /* ================= boot & loop ================= */
  buildSlots();
  G = newGame(randomSeed(), diffKey);
  setState("menu");
  setDiff(diffKey);
  $("btnSound").dataset.on = Snd.muted ? "false" : "true";
  $("seedInput").value = String(G.seed);
  refreshMenu();
  layout();
  fitCamera(true);
  rebuildRouted(G);
  computeHints(G);
  syncHud(true);
  renderSlots();
  ov("menu", true);
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function () {
      layout();
      renderSlots();
    });
    ro.observe(stage);
    ro.observe(topEl);
    ro.observe(bench);
  }
  window.addEventListener("resize", function () {
    layout();
    renderSlots();
  });
  window.addEventListener("orientationchange", function () {
    setTimeout(function () {
      layout();
      renderSlots();
    }, 220);
  });

  var last = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    var dt = (ts - last) / 1000;
    last = ts;
    if (!(dt > 0)) dt = 0.016;
    if (dt > 0.05) dt = 0.05;
    if (document.hidden) return;
    var g = G;
    g.t += dt;
    if (g.state === "playing") {
      Snd.relay -= dt;
      if (Snd.relay <= 0) {
        Snd.relay = 5 + Math.random() * 9;
        Snd.relay();
      }
    }
    for (var i = g.parts.length - 1; i >= 0; i--) {
      var q = g.parts[i];
      q.life -= dt;
      if (q.life <= 0) {
        g.parts.splice(i, 1);
        continue;
      }
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.vx *= 0.94;
      q.vy *= 0.94;
    }
    g.shake *= Math.exp(-dt * 8);
    if (g.shake < 0.05) g.shake = 0;
    g.sx = (Math.random() - 0.5) * g.shake;
    g.sy = (Math.random() - 0.5) * g.shake;
    if (g.flash > 0) g.flash = Math.max(0, g.flash - dt * 2.2);
    if (g.state === "playing" || g.state === "won" || g.state === "lost")
      syncHud();
    render();
    if (g.dirty) {
      computeHints(g);
      renderSlots();
      g.dirty = false;
    }
  }
  requestAnimationFrame(loop);
})();
