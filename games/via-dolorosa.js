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
  ];
  function tf(t) {
    return (Math.floor(t * 100) / 100).toFixed(2);
  }

  /* ============ chambers ============ */
  var CH = [
    {
      n: "FIRST CUT",
      par: 9,
      map: [
        "##############################",
        "#                            #",
        "#                          E #",
        "#                      #######",
        "#                            #",
        "#                 o          #",
        "#               ######       #",
        "#                            #",
        "#                            #",
        "#        ######              #",
        "#                            #",
        "#     o                      #",
        "# ######                     #",
        "#                            #",
        "# S        o                 #",
        "#####^^^######################",
        "##############################",
      ],
      saws: [],
    },
    {
      n: "THE GAP",
      par: 11,
      map: [
        "##############################",
        "#                            #",
        "#                            #",
        "#                            #",
        "#  S                      E  #",
        "# ######     ######    #######",
        "#                            #",
        "#      o          o          #",
        "#                            #",
        "#                            #",
        "#          ######            #",
        "#                            #",
        "#   o                        #",
        "#                            #",
        "#                            #",
        "#^^^^^^^^^^^^^^^^^^^^^^^^^^^^#",
        "##############################",
      ],
      saws: [],
    },
    {
      n: "IRON TEETH",
      par: 14,
      map: [
        "##############################",
        "#                            #",
        "#vvvvvvv    vvvvvv    vvvvvvv#",
        "#  S                      E  #",
        "#######    ########    #######",
        "#                            #",
        "#                     o      #",
        "#                   ######   #",
        "#                            #",
        "#                            #",
        "#             o              #",
        "#           ######           #",
        "#      o                     #",
        "#   ######                   #",
        "#                            #",
        "#^^^^^^^^^^^^^^^^^^^^^^^^^^^^#",
        "##############################",
      ],
      saws: [],
    },
    {
      n: "THE CHIMNEY",
      par: 16,
      map: [
        "##############################",
        "#                            #",
        "#                E           #",
        "#               ####         #",
        "#           o                #",
        "#        #    #              #",
        "#        #    #              #",
        "#        #  o #              #",
        "#        #    #              #",
        "#        #    #              #",
        "#        #    #              #",
        "#        ######              #",
        "#       o                    #",
        "#     ######                 #",
        "#  S                         #",
        "#########^^^^^^^^^^^^^^^^^^^^#",
        "##############################",
      ],
      saws: [],
    },
    {
      n: "PENDULUM",
      par: 18,
      map: [
        "##############################",
        "#                            #",
        "#                        E   #",
        "#                     ########",
        "#                            #",
        "#                            #",
        "#         o                  #",
        "#     ########               #",
        "#                            #",
        "#                o           #",
        "#            ########        #",
        "#                            #",
        "#                            #",
        "#  ######                    #",
        "#  S          o              #",
        "#####^^^^^^^^^^^^^^^^^^^^^^^^#",
        "##############################",
      ],
      saws: [
        { a: [9, 3], b: [9, 13], r: 15, s: 120, p: 0 },
        { a: [19, 3], b: [19, 13], r: 15, s: 150, p: 0.5 },
        { a: [24, 6], b: [24, 13], r: 13, s: 100, p: 0.25 },
      ],
    },
    {
      n: "CRUMBLE",
      par: 17,
      map: [
        "##############################",
        "#                            #",
        "#                          E #",
        "#                     -------#",
        "#                            #",
        "#              o             #",
        "#         -------            #",
        "#                            #",
        "#                 o          #",
        "#    -------                 #",
        "#                            #",
        "#          o                 #",
        "#  -----                     #",
        "#                            #",
        "# S                          #",
        "####^^^^^^^^^^^^^^^^^^^^^^^^##",
        "##############################",
      ],
      saws: [],
    },
    {
      n: "SINEW",
      par: 18,
      map: [
        "##############################",
        "#                            #",
        "#   E                        #",
        "#  #####                     #",
        "#         #####              #",
        "#                 o          #",
        "#              ######        #",
        "#                            #",
        "#                            #",
        "#         o                  #",
        "#      ######                #",
        "#                            #",
        "#                  o         #",
        "#               T            #",
        "#  S    T    ########        #",
        "#########^^^^^^^^^^^^^^^^^^^^#",
        "##############################",
      ],
      saws: [],
    },
    {
      n: "THRESHER",
      par: 20,
      map: [
        "##############################",
        "#                            #",
        "#vvvvvvv    vvvvvv    vvvvvvv#",
        "#  S                      E  #",
        "######                ########",
        "#                            #",
        "#                            #",
        "#       o       o            #",
        "#                            #",
        "#                            #",
        "#     #####    #####         #",
        "#                            #",
        "#                            #",
        "#            o               #",
        "#                            #",
        "#^^^^^^^^^^^^^^^^^^^^^^^^^^^^#",
        "##############################",
      ],
      saws: [
        { a: [8, 5], b: [8, 14], r: 16, s: 170, p: 0 },
        { a: [15, 5], b: [15, 14], r: 16, s: 190, p: 0.4 },
        { a: [22, 5], b: [22, 14], r: 16, s: 160, p: 0.75 },
      ],
    },
    {
      n: "ASCENT",
      par: 22,
      map: [
        "##############################",
        "#                        E   #",
        "#                     ########",
        "#                      #   # #",
        "#                      #   # #",
        "#                      # o # #",
        "#                      #   # #",
        "#                      #   # #",
        "#                  o   ##### #",
        "#                ######      #",
        "#                            #",
        "#           o                #",
        "#         ######             #",
        "#                            #",
        "#  S                         #",
        "#########^^^^^^^^^^^^^^^^^^^^#",
        "##############################",
      ],
      saws: [
        { a: [14, 3], b: [14, 10], r: 14, s: 130, p: 0.3 },
        { a: [20, 3], b: [20, 7], r: 14, s: 150, p: 0.6 },
      ],
    },
    {
      n: "GORE GAUNTLET",
      par: 22,
      map: [
        "##############################",
        "#                            #",
        "#vvvvvvvv    vvvvvv    vvvvvv#",
        "#                        E   #",
        "#                    #########",
        "#                            #",
        "#           o                #",
        "#      ---------             #",
        "#                            #",
        "#                o           #",
        "#          T                 #",
        "#      ########              #",
        "#                            #",
        "#  ######        o           #",
        "#  S                         #",
        "#####^^^^^^^^^^^^^^^^^^^^^^^^#",
        "##############################",
      ],
      saws: [
        { a: [17, 6], b: [17, 13], r: 15, s: 160, p: 0 },
        { a: [26, 6], b: [26, 12], r: 13, s: 140, p: 0.5 },
      ],
    },
    {
      n: "MEAT GRINDER",
      par: 24,
      map: [
        "##############################",
        "#                            #",
        "#  S                      E  #",
        "######                ########",
        "#                            #",
        "#                            #",
        "#      o          o          #",
        "#                            #",
        "#    ######    ######        #",
        "#                            #",
        "#                            #",
        "#            o               #",
        "#                            #",
        "#                            #",
        "#                            #",
        "#^^^^^^^^^^^^^^^^^^^^^^^^^^^^#",
        "##############################",
      ],
      saws: [
        { a: [7, 4], b: [7, 14], r: 15, s: 200, p: 0 },
        { a: [12, 4], b: [12, 14], r: 15, s: 220, p: 0.33 },
        { a: [17, 4], b: [17, 14], r: 15, s: 210, p: 0.66 },
        { a: [22, 4], b: [22, 14], r: 15, s: 230, p: 0.15 },
      ],
    },
    {
      n: "SAINT OF AGONY",
      par: 26,
      map: [
        "##############################",
        "#                            #",
        "#vvvvvvvv    vvvvvv    vvvvvv#",
        "#     E                      #",
        "#    #####                   #",
        "#             o              #",
        "#           ######           #",
        "#                            #",
        "#                     o      #",
        "#                 -------    #",
        "#                            #",
        "#            T               #",
        "#           ######           #",
        "#                            #",
        "#  S      o                  #",
        "#########^^^^^^^^^^^^^^^^^^^^#",
        "##############################",
      ],
      saws: [
        { a: [11, 4], b: [11, 13], r: 15, s: 175, p: 0 },
        { a: [20, 3], b: [20, 10], r: 14, s: 155, p: 0.45 },
      ],
    },
  ];
  var DIFF = {
    penitent: {
      k: "penitent",
      label: "Penitent",
      saw: 0.8,
      crumble: 1.5,
      merit: 0.8,
      ghost: true,
    },
    flagellant: {
      k: "flagellant",
      label: "Flagellant",
      saw: 1,
      crumble: 1,
      merit: 1,
      ghost: true,
    },
    martyr: {
      k: "martyr",
      label: "Martyr",
      saw: 1.3,
      crumble: 0.7,
      merit: 1.5,
      ghost: false,
    },
  };
  function rankFor(d) {
    if (d === 0) return "The Unmarked";
    if (d < 12) return "Flesh";
    if (d < 32) return "Sinew";
    if (d < 64) return "Marrow";
    if (d < 120) return "Reliquary";
    return "Saint of Agony";
  }

  /* ============ audio ============ */
  var Snd = {
    ctx: null,
    master: null,
    noise: null,
    muted: false,
    amb: null,
    dripT: 2,
    creakT: 5,
    slideT: 0,
    lastLand: 0,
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
      var len = Math.floor(this.ctx.sampleRate * 1.3);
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
      store("via.muted", m);
      if (this.master)
        this.master.gain.setTargetAtTime(
          m ? 0 : 0.8,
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
      f.frequency.value = 200;
      f.Q.value = 1.4;
      f.connect(g);
      var n = c.createBufferSource();
      n.buffer = this.noise;
      n.loop = true;
      n.connect(f);
      n.start(t);
      var o = c.createOscillator();
      o.type = "sine";
      o.frequency.value = 43.6;
      var og = c.createGain();
      og.gain.value = 0.6;
      o.connect(og);
      og.connect(g);
      o.start(t);
      var o2 = c.createOscillator();
      o2.type = "sine";
      o2.frequency.value = 65.4;
      var o2g = c.createGain();
      o2g.gain.value = 0.22;
      o2.connect(o2g);
      o2g.connect(g);
      o2.start(t);
      var lfo = c.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.055;
      var lg = c.createGain();
      lg.gain.value = 70;
      lfo.connect(lg);
      lg.connect(f.frequency);
      lfo.start(t);
      g.gain.setTargetAtTime(0.11, t, 3.5);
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
        o.frequency.exponentialRampToValueAtTime(Math.max(22, f2), t + dur);
      var g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(
        Math.max(0.0002, vol),
        t + (attack || 0.005),
      );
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
      var f = c.createBiquadFilter();
      f.type = type || "bandpass";
      f.Q.value = q || 1;
      f.frequency.setValueAtTime(f0, t);
      f.frequency.exponentialRampToValueAtTime(Math.max(45, f1), t + dur);
      var g = c.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f);
      f.connect(g);
      g.connect(this.master);
      s.start(t);
      s.stop(t + dur + 0.03);
    },
    jump: function () {
      this.tone(300, 520, 0.09, 0.05, "triangle");
      this.nz(0.07, 0.03, 1600, 700);
    },
    land: function () {
      var n = performance.now();
      if (n - this.lastLand < 70) return;
      this.lastLand = n;
      this.nz(0.09, 0.06, 420, 140, "lowpass", 1);
      this.tone(90, 54, 0.09, 0.05, "sine");
    },
    dash: function () {
      this.nz(0.22, 0.09, 500, 2600, "bandpass", 0.8);
      this.tone(220, 760, 0.16, 0.045, "sawtooth");
    },
    wall: function () {
      this.nz(0.06, 0.028, 2400, 1200, "bandpass", 3);
    },
    spring: function () {
      this.tone(200, 900, 0.24, 0.09, "triangle");
      this.nz(0.14, 0.05, 900, 2400);
    },
    crumble: function () {
      this.nz(0.28, 0.07, 1800, 260, "bandpass", 1.2);
    },
    mote: function () {
      this.tone(1046, 1568, 0.2, 0.07, "sine");
      this.tone(1568, 2093, 0.16, 0.03, "sine", 0.03);
    },
    die: function () {
      this.nz(0.42, 0.2, 1500, 110, "lowpass", 0.8);
      this.tone(150, 40, 0.5, 0.16, "sawtooth");
      this.tone(196, 196, 0.9, 0.05, "sine", 0.03, 0.02);
      this.tone(233, 233, 0.9, 0.04, "sine", 0.05, 0.02);
      this.nz(0.2, 0.09, 4200, 900, "bandpass", 2, 0.02);
    },
    clear: function () {
      var s = [261.6, 329.6, 392, 523.3];
      for (var i = 0; i < 4; i++)
        this.tone(s[i], 0, 0.8, 0.06, "triangle", i * 0.08, 0.03);
      this.nz(0.7, 0.06, 700, 120, "lowpass", 0.7);
    },
    finish: function () {
      var s = [261.6, 311.1, 392, 466.2, 523.3, 622.3];
      for (var i = 0; i < 6; i++)
        this.tone(s[i], 0, 1.5, 0.06, "sine", i * 0.14, 0.06);
    },
    drip: function () {
      this.tone(rnd(620, 980), rnd(240, 360), 0.13, 0.035, "sine");
    },
    creak: function () {
      this.nz(0.6, 0.035, rnd(300, 600), rnd(120, 220), "bandpass", 6);
    },
    ui: function () {
      this.tone(420, 260, 0.06, 0.05, "square");
    },
  };

  /* ============ canvas ============ */
  var TS = 32,
    COLS = 30,
    ROWS = 17,
    LW = COLS * TS,
    LH = ROWS * TS;
  var canvas = $("game"),
    ctx = canvas.getContext("2d", { alpha: false });
  var frame = $("frame"),
    stage = $("stage"),
    bot = $("bot");
  var SCALE = 1,
    DPR = 1,
    lastW = 0,
    lastH = 0,
    lastDPR = 0;
  var bake = document.createElement("canvas"),
    bctx = bake.getContext("2d");
  var gore = document.createElement("canvas"),
    gctx = gore.getContext("2d");
  bake.width = LW * 2;
  bake.height = LH * 2;
  gore.width = LW;
  gore.height = LH;

  function layout() {
    var bh = bot.offsetHeight || 64;
    document.documentElement.style.setProperty("--bot", bh + "px");
    var r = stage.getBoundingClientRect();
    var aw = Math.max(160, r.width - 20),
      ah = Math.max(120, r.height - 20);
    var sc = Math.min(aw / LW, ah / LH);
    var w = Math.round(LW * sc),
      h = Math.round(LH * sc);
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (w === lastW && h === lastH && dpr === lastDPR) return;
    lastW = w;
    lastH = h;
    lastDPR = dpr;
    SCALE = w / LW;
    DPR = dpr;
    frame.style.width = w + "px";
    frame.style.height = h + "px";
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(SCALE * dpr, 0, 0, SCALE * dpr, 0, 0);
  }

  /* ============ physics constants ============ */
  var GRAV = 2100,
    MAXFALL = 980,
    MAXV = 270,
    ACC_G = 3000,
    ACC_A = 2200,
    FRIC = 3200,
    FRIC_A = 900;
  var JUMP = 700,
    WJ_X = 340,
    WJ_Y = 660,
    WALL_SLIDE = 155,
    SPRING = 1080;
  var DASH_SPD = 640,
    DASH_T = 0.14,
    COYOTE = 0.09,
    BUFFER = 0.11,
    WLOCK = 0.13;
  var PW = 12,
    PH = 18,
    STEP = 1 / 120;

  /* ============ state ============ */
  var diffKey = load("via.diff", "flagellant");
  if (!DIFF[diffKey]) diffKey = "flagellant";
  var records = load("via.rec", {});
  if (!records || typeof records !== "object") records = {};
  var unlocked = load("via.unlocked", 1);
  if (!(unlocked >= 1 && unlocked <= 12)) unlocked = 1;
  var bestRun = load("via.bestRun", null);
  Snd.muted = load("via.muted", false) === true;
  var G = null,
    ghosts = {};

  function recKey(n) {
    return diffKey + "." + n;
  }
  function getRec(n) {
    return records[recKey(n)] || null;
  }

  function newGame() {
    return {
      state: "menu",
      diff: diffKey,
      d: DIFF[diffKey],
      station: 1,
      totalDeaths: 0,
      totalTime: 0,
      totalMotes: 0,
      pure: 0,
      merit: 0,
      grid: null,
      crumble: null,
      saws: [],
      motes: [],
      exit: null,
      spawn: null,
      stDeaths: 0,
      stTime: 0,
      stMotes: 0,
      p: null,
      parts: [],
      drips: [],
      trail: [],
      rec: [],
      recTick: 0,
      ghost: null,
      shake: 0,
      sx: 0,
      sy: 0,
      flash: 0,
      flashCol: "#e01b34",
      respawn: 0,
      clearing: 0,
      t: 0,
      dripT: 1,
      ended: false,
    };
  }
  function mkPlayer(sx, sy) {
    return {
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      face: 1,
      onGround: false,
      coyote: 0,
      buffer: 0,
      dashT: 0,
      dashAvail: true,
      dashDir: [1, 0],
      wallLock: 0,
      wallDir: 0,
      wallSlide: false,
      sx: 1,
      sy: 1,
      dead: false,
      jumpHeld: false,
      anim: 0,
    };
  }
  function buildStation(n) {
    var c = CH[n - 1];
    G.station = n;
    G.grid = [];
    G.crumble = {};
    G.motes = [];
    G.saws = [];
    G.exit = null;
    var r, y, x;
    for (y = 0; y < ROWS; y++) {
      var row = [];
      for (x = 0; x < COLS; x++) {
        var ch = c.map[y][x];
        row.push(ch);
        if (ch === "S") {
          G.spawn = { x: x * TS + TS / 2, y: (y + 1) * TS };
        } else if (ch === "E") {
          G.exit = { x: x * TS + TS / 2, y: y * TS + TS / 2, tx: x, ty: y };
        } else if (ch === "o") {
          G.motes.push({
            x: x * TS + TS / 2,
            y: y * TS + TS / 2,
            ph: rnd(0, TAU),
            got: false,
          });
        } else if (ch === "-") {
          G.crumble[y * COLS + x] = { s: 0, t: 0 };
        }
      }
      G.grid.push(row);
    }
    for (var i = 0; i < c.saws.length; i++) {
      var s = c.saws[i];
      G.saws.push({
        ax: (s.a[0] + 0.5) * TS,
        ay: (s.a[1] + 0.5) * TS,
        bx: (s.b[0] + 0.5) * TS,
        by: (s.b[1] + 0.5) * TS,
        r: s.r,
        spd: s.s * G.d.saw,
        ph: s.p,
        u: s.p,
        dir: 1,
        rot: rnd(0, TAU),
        len: Math.hypot((s.b[0] - s.a[0]) * TS, (s.b[1] - s.a[1]) * TS),
      });
    }
    G.p = mkPlayer(G.spawn.x, G.spawn.y);
    G.stDeaths = 0;
    G.stTime = 0;
    G.stMotes = 0;
    G.parts.length = 0;
    G.drips.length = 0;
    G.trail.length = 0;
    G.rec.length = 0;
    G.recTick = 0;
    G.respawn = 0;
    G.clearing = 0;
    var rc = getRec(n);
    G.ghost = G.d.ghost && ghosts[recKey(n)] ? ghosts[recKey(n)] : null;
    gctx.clearRect(0, 0, LW, LH);
    bakeStation();
    syncHud(true);
  }
  function tileAt(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return "#";
    return G.grid[ty][tx];
  }
  function isSolid(tx, ty) {
    var c = tileAt(tx, ty);
    if (c === "#") return true;
    if (c === "-") {
      var cr = G.crumble[ty * COLS + tx];
      return cr && cr.s < 2;
    }
    if (c === "T") return true;
    return false;
  }
  function spikeBox(tx, ty, c) {
    var x = tx * TS,
      y = ty * TS;
    if (c === "^") return [x + 5, y + 13, TS - 10, TS - 13];
    if (c === "v") return [x + 5, y, TS - 10, 19];
    if (c === ">") return [x, y + 5, 19, TS - 10];
    if (c === "<") return [x + 13, y + 5, 19, TS - 10];
    return null;
  }

  /* ============ gore ============ */
  function paint(x, y, r, a) {
    gctx.save();
    gctx.globalAlpha = a;
    gctx.fillStyle = "#8e0f1e";
    gctx.beginPath();
    gctx.arc(x, y, r, 0, TAU);
    gctx.fill();
    gctx.globalAlpha = a * 0.7;
    gctx.fillStyle = "#c4152a";
    gctx.beginPath();
    gctx.arc(x - r * 0.2, y - r * 0.2, r * 0.55, 0, TAU);
    gctx.fill();
    gctx.restore();
  }
  function splat(x, y, scale) {
    gctx.save();
    for (var i = 0; i < 11; i++) {
      var a = rnd(0, TAU),
        d = rnd(0, 20 * scale);
      gctx.globalAlpha = rnd(0.35, 0.75);
      gctx.fillStyle = i % 3 === 0 ? "#c4152a" : "#7d0d1a";
      gctx.beginPath();
      gctx.arc(
        x + Math.cos(a) * d,
        y + Math.sin(a) * d,
        rnd(2, 8) * scale,
        0,
        TAU,
      );
      gctx.fill();
    }
    for (var j = 0; j < 9; j++) {
      var a2 = rnd(0, TAU),
        d2 = rnd(18, 46) * scale;
      gctx.globalAlpha = rnd(0.25, 0.6);
      gctx.fillStyle = "#8e0f1e";
      gctx.beginPath();
      gctx.arc(
        x + Math.cos(a2) * d2,
        y + Math.sin(a2) * d2,
        rnd(0.8, 2.6),
        0,
        TAU,
      );
      gctx.fill();
    }
    gctx.restore();
  }
  function bloodBurst(x, y, n) {
    for (var i = 0; i < n; i++) {
      var a = rnd(0, TAU),
        s = rnd(50, 330);
      G.parts.push({
        x: x,
        y: y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 70,
        r: rnd(1.4, 4.2),
        life: rnd(0.35, 0.95),
        max: 0.95,
        g: 1500,
        paint: true,
      });
    }
    for (var k = 0; k < 7; k++) {
      G.drips.push({
        x: x + rnd(-16, 16),
        y: y + rnd(-8, 8),
        vy: rnd(12, 40),
        life: rnd(1.1, 2.4),
        w: rnd(1.2, 2.8),
      });
    }
    if (G.parts.length > 420) G.parts.splice(0, G.parts.length - 420);
  }
  function dust(x, y, n, col) {
    for (var i = 0; i < n; i++) {
      var a = rnd(-Math.PI, 0);
      G.parts.push({
        x: x + rnd(-6, 6),
        y: y,
        vx: Math.cos(a) * rnd(20, 90),
        vy: Math.sin(a) * rnd(10, 60),
        r: rnd(1, 2.6),
        life: rnd(0.2, 0.5),
        max: 0.5,
        g: 260,
        paint: false,
        col: col || "#6b5a56",
      });
    }
  }

  /* ============ bake ============ */
  function bakeStation() {
    var c = bctx;
    c.setTransform(2, 0, 0, 2, 0, 0);
    var g = c.createLinearGradient(0, 0, 0, LH);
    g.addColorStop(0, "#160408");
    g.addColorStop(0.55, "#0f0306");
    g.addColorStop(1, "#1a0509");
    c.fillStyle = g;
    c.fillRect(0, 0, LW, LH);
    c.fillStyle = "rgba(240,228,210,.022)";
    for (var i = 0; i < 900; i++)
      c.fillRect(rnd(0, LW), rnd(0, LH), rnd(0.7, 2), rnd(0.7, 2));
    c.strokeStyle = "rgba(143,168,189,.05)";
    c.lineWidth = 2;
    for (var ch = 0; ch < 7; ch++) {
      var cx = rnd(40, LW - 40);
      c.beginPath();
      for (var yy = 0; yy < LH; yy += 14) {
        c.moveTo(cx - 3, yy);
        c.lineTo(cx + 3, yy + 7);
        c.moveTo(cx + 3, yy + 7);
        c.lineTo(cx - 3, yy + 14);
      }
      c.stroke();
    }
    c.strokeStyle = "rgba(0,0,0,.4)";
    c.lineWidth = 1;
    for (var by = 0; by < LH; by += 48) {
      c.beginPath();
      c.moveTo(0, by + 0.5);
      c.lineTo(LW, by + 0.5);
      c.stroke();
    }
    var x, y;
    for (y = 0; y < ROWS; y++)
      for (x = 0; x < COLS; x++) {
        if (G.grid[y][x] !== "#") continue;
        var px = x * TS,
          py = y * TS;
        var v = (x * 7 + y * 13) % 5;
        c.fillStyle = "#241d20";
        c.fillRect(px, py, TS, TS);
        c.fillStyle = "rgba(143,168,189,.09)";
        c.fillRect(px, py, TS, 3);
        c.fillStyle = "rgba(0,0,0,.42)";
        c.fillRect(px, py + TS - 3, TS, 3);
        c.fillStyle = "rgba(0,0,0,.3)";
        c.fillRect(px + TS - 2, py, 2, TS);
        c.strokeStyle = "rgba(0,0,0,.5)";
        c.lineWidth = 1;
        c.strokeRect(px + 0.5, py + 0.5, TS - 1, TS - 1);
        if (v === 0) {
          c.fillStyle = "rgba(0,0,0,.35)";
          c.fillRect(px + 6, py + 9, 7, 4);
        }
        if (v === 1) {
          c.fillStyle = "rgba(143,168,189,.05)";
          c.fillRect(px + 18, py + 16, 8, 6);
        }
        if (v === 2) {
          c.fillStyle = "rgba(110,15,28,.28)";
          c.fillRect(px + 4, py + TS - 10, 12, 6);
        }
      }
    for (y = 0; y < ROWS; y++)
      for (x = 0; x < COLS; x++) {
        var t = G.grid[y][x];
        if (t !== "^" && t !== "v" && t !== "<" && t !== ">") continue;
        drawSpikes(c, x * TS, y * TS, t);
      }
  }
  function drawSpikes(c, px, py, dir) {
    var n = 3,
      sw = TS / n;
    c.save();
    c.translate(px + TS / 2, py + TS / 2);
    if (dir === "v") c.rotate(Math.PI);
    else if (dir === ">") c.rotate(-Math.PI / 2);
    else if (dir === "<") c.rotate(Math.PI / 2);
    c.translate(-TS / 2, -TS / 2);
    c.fillStyle = "#1b1416";
    c.fillRect(0, TS - 6, TS, 6);
    for (var i = 0; i < n; i++) {
      var x0 = i * sw;
      var grd = c.createLinearGradient(x0, TS, x0 + sw, 6);
      grd.addColorStop(0, "#5d7183");
      grd.addColorStop(0.45, "#b9cbd9");
      grd.addColorStop(1, "#7d93a6");
      c.beginPath();
      c.moveTo(x0 + 1, TS - 4);
      c.lineTo(x0 + sw / 2, 5);
      c.lineTo(x0 + sw - 1, TS - 4);
      c.closePath();
      c.fillStyle = grd;
      c.fill();
      c.strokeStyle = "rgba(8,4,6,.75)";
      c.lineWidth = 1;
      c.stroke();
      c.beginPath();
      c.moveTo(x0 + sw / 2, 5);
      c.lineTo(x0 + sw / 2 + 2.4, 13);
      c.lineTo(x0 + sw / 2 - 2.4, 13);
      c.closePath();
      c.fillStyle = "#b0122a";
      c.fill();
    }
    c.restore();
  }

  /* ============ input ============ */
  var IN = {
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,
    dash: false,
    jumpEdge: false,
    dashEdge: false,
  };
  function setKey(k, v) {
    if (k === "jump" && v && !IN.jump) IN.jumpEdge = true;
    if (k === "dash" && v && !IN.dash) IN.dashEdge = true;
    IN[k] = v;
  }
  window.addEventListener("keydown", function (ev) {
    var k = ev.key;
    if (
      k === " " ||
      k === "Spacebar" ||
      k === "w" ||
      k === "W" ||
      k === "ArrowUp"
    ) {
      ev.preventDefault();
      setKey("jump", true);
      setKey("up", true);
      if (G.state === "menu") {
        startRun(1);
        return;
      }
      if (G.state === "complete") {
        startRun(1);
        return;
      }
    }
    if (k === "a" || k === "A" || k === "ArrowLeft") {
      setKey("left", true);
      ev.preventDefault();
    }
    if (k === "d" || k === "D" || k === "ArrowRight") {
      setKey("right", true);
      ev.preventDefault();
    }
    if (k === "s" || k === "S" || k === "ArrowDown") {
      setKey("down", true);
      ev.preventDefault();
    }
    if (k === "Shift" || k === "x" || k === "X" || k === "j" || k === "J") {
      setKey("dash", true);
    }
    if (k === "p" || k === "P" || k === "Escape") {
      if (G.state === "playing") pauseGame();
      else if (G.state === "paused") resumeGame();
    }
    if (k === "r" || k === "R") {
      if (G.state === "playing" || G.state === "paused") restartStation();
      else if (G.state === "complete") startRun(1);
    }
    if (k === "m" || k === "M") toggleMute();
    if (k === "Enter" && G.state === "menu") startRun(1);
  });
  window.addEventListener("keyup", function (ev) {
    var k = ev.key;
    if (
      k === " " ||
      k === "Spacebar" ||
      k === "w" ||
      k === "W" ||
      k === "ArrowUp"
    ) {
      setKey("jump", false);
      setKey("up", false);
    }
    if (k === "a" || k === "A" || k === "ArrowLeft") setKey("left", false);
    if (k === "d" || k === "D" || k === "ArrowRight") setKey("right", false);
    if (k === "s" || k === "S" || k === "ArrowDown") setKey("down", false);
    if (k === "Shift" || k === "x" || k === "X" || k === "j" || k === "J")
      setKey("dash", false);
  });
  window.addEventListener("blur", function () {
    IN.left = IN.right = IN.up = IN.down = IN.jump = IN.dash = false;
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && G && G.state === "playing") pauseGame();
  });
  (function () {
    var bs = document.querySelectorAll(".pad button");
    for (var i = 0; i < bs.length; i++) {
      (function (b) {
        var k = b.dataset.k;
        var on = function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          Snd.unlock();
          setKey(k, true);
          b.classList.add("held");
        };
        var off = function () {
          setKey(k, false);
          b.classList.remove("held");
        };
        b.addEventListener("pointerdown", on);
        b.addEventListener("pointerup", off);
        b.addEventListener("pointerleave", off);
        b.addEventListener("pointercancel", off);
      })(bs[i]);
    }
  })();
  canvas.addEventListener("pointerdown", function (ev) {
    Snd.unlock();
    ev.preventDefault();
  });
  canvas.addEventListener("contextmenu", function (ev) {
    ev.preventDefault();
  });

  /* ============ physics ============ */
  function overlaps(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }
  function solidRange(x, y, w, h, cb) {
    var x0 = Math.floor(x / TS),
      x1 = Math.floor((x + w - 0.001) / TS);
    var y0 = Math.floor(y / TS),
      y1 = Math.floor((y + h - 0.001) / TS);
    for (var ty = y0; ty <= y1; ty++)
      for (var tx = x0; tx <= x1; tx++) if (isSolid(tx, ty)) cb(tx, ty);
  }
  function moveX(p, dx) {
    p.x += dx;
    var l = p.x - PW / 2,
      t = p.y - PH;
    var hit = false;
    solidRange(l, t, PW, PH, function (tx) {
      hit = true;
      if (dx > 0) p.x = tx * TS - PW / 2 - 0.01;
      else if (dx < 0) p.x = (tx + 1) * TS + PW / 2 + 0.01;
    });
    if (hit) {
      p.vx = 0;
    }
    return hit;
  }
  function moveY(p, dy) {
    p.y += dy;
    var l = p.x - PW / 2,
      t = p.y - PH,
      landed = null,
      ceil = false;
    solidRange(l, t, PW, PH, function (tx, ty) {
      if (dy > 0) {
        p.y = ty * TS - 0.01;
        landed = [tx, ty];
      } else if (dy < 0) {
        p.y = (ty + 1) * TS + PH + 0.01;
        ceil = true;
      }
    });
    if (landed) {
      p.vy = 0;
    }
    if (ceil) p.vy = 0;
    return landed;
  }
  function touchWall(p, dir) {
    var l = p.x - PW / 2 + dir * 2.5,
      t = p.y - PH + 2;
    var found = false;
    solidRange(l, t, PW, PH - 4, function () {
      found = true;
    });
    return found;
  }
  function physics(dt) {
    var p = G.p;
    if (p.dead) return;
    G.stTime += dt;
    G.totalTime += dt;
    p.anim += dt;

    var ax = (IN.right ? 1 : 0) - (IN.left ? 1 : 0);
    if (IN.up && !IN.down) {
    }
    if (p.wallLock > 0) {
      p.wallLock -= dt;
      ax = 0;
    }

    if (IN.jumpEdge) {
      p.buffer = BUFFER;
      IN.jumpEdge = false;
    }
    if (p.buffer > 0) p.buffer -= dt;
    if (p.onGround) p.coyote = COYOTE;
    else if (p.coyote > 0) p.coyote -= dt;

    var wl = touchWall(p, -1),
      wr = touchWall(p, 1);
    p.wallDir = wl ? -1 : wr ? 1 : 0;
    var pressing = (wl && IN.left) || (wr && IN.right);
    p.wallSlide = !p.onGround && pressing && p.vy > 0;

    if (IN.dashEdge) {
      IN.dashEdge = false;
      if (p.dashAvail && p.dashT <= 0) {
        var dx = ax,
          dy = (IN.up ? -1 : 0) + (IN.down ? 1 : 0);
        if (dx === 0 && dy === 0) dx = p.face;
        var m = Math.hypot(dx, dy) || 1;
        p.dashDir = [dx / m, dy / m];
        p.dashT = DASH_T;
        p.dashAvail = false;
        p.vx = p.dashDir[0] * DASH_SPD;
        p.vy = p.dashDir[1] * DASH_SPD;
        Snd.dash();
        G.shake = Math.max(G.shake, 4);
        for (var i = 0; i < 8; i++)
          G.parts.push({
            x: p.x,
            y: p.y - PH / 2,
            vx: rnd(-70, 70) - p.dashDir[0] * 90,
            vy: rnd(-60, 60) - p.dashDir[1] * 90,
            r: rnd(1, 2.6),
            life: rnd(0.15, 0.35),
            max: 0.35,
            g: 0,
            paint: false,
            col: "#ff6a2b",
          });
      }
    }

    if (p.dashT > 0) {
      p.dashT -= dt;
      p.vx = p.dashDir[0] * DASH_SPD;
      p.vy = p.dashDir[1] * DASH_SPD;
      G.trail.push({ x: p.x, y: p.y, life: 0.22, max: 0.22 });
      if (p.dashT <= 0) {
        p.vx *= 0.58;
        p.vy *= 0.42;
      }
    } else {
      if (ax !== 0) {
        p.vx += ax * (p.onGround ? ACC_G : ACC_A) * dt;
        p.vx = clamp(p.vx, -MAXV, MAXV);
        p.face = ax;
      } else {
        var f = (p.onGround ? FRIC : FRIC_A) * dt;
        if (p.vx > 0) p.vx = Math.max(0, p.vx - f);
        else p.vx = Math.min(0, p.vx + f);
      }
      p.vy += GRAV * dt;
      if (p.wallSlide && p.vy > WALL_SLIDE) p.vy = WALL_SLIDE;
      if (p.vy > MAXFALL) p.vy = MAXFALL;
      if (!IN.jump && p.vy < -190) p.vy += GRAV * 1.5 * dt;
    }

    if (p.buffer > 0) {
      if (p.coyote > 0) {
        p.vy = -JUMP;
        p.buffer = 0;
        p.coyote = 0;
        p.onGround = false;
        p.dashT = 0;
        p.sy = 1.3;
        p.sx = 0.75;
        Snd.jump();
        dust(p.x, p.y, 5);
      } else if (p.wallDir !== 0) {
        p.vy = -WJ_Y;
        p.vx = -p.wallDir * WJ_X;
        p.face = -p.wallDir;
        p.wallLock = WLOCK;
        p.buffer = 0;
        p.dashT = 0;
        p.dashAvail = true;
        p.sy = 1.28;
        p.sx = 0.78;
        Snd.jump();
        Snd.wall();
        dust(p.x + p.wallDir * 7, p.y - 9, 5);
      }
    }

    var wasGround = p.onGround;
    moveX(p, p.vx * dt);
    var landed = moveY(p, p.vy * dt);
    p.onGround = !!landed;
    if (p.onGround) {
      p.dashAvail = true;
      if (!wasGround) {
        var impact = Math.min(1, Math.abs(p.vy) / 700);
        p.sy = 0.7;
        p.sx = 1.3;
        Snd.land();
        dust(p.x, p.y, 4 + Math.floor(impact * 5));
      }
      if (landed) {
        var lc = tileAt(landed[0], landed[1]);
        if (lc === "-") {
          var cr = G.crumble[landed[1] * COLS + landed[0]];
          if (cr && cr.s === 0) {
            cr.s = 1;
            cr.t = 0.36 * G.d.crumble;
          }
        } else if (lc === "T") {
          p.vy = -SPRING;
          p.onGround = false;
          p.dashAvail = true;
          p.sy = 1.45;
          p.sx = 0.62;
          Snd.spring();
          dust(p.x, p.y, 9, "#c4152a");
          G.shake = Math.max(G.shake, 5);
          var sp = G.springAnim || (G.springAnim = {});
          sp[landed[1] * COLS + landed[0]] = 0.3;
        }
      }
    }
    if (p.wallSlide) {
      Snd.slideT -= dt;
      if (Snd.slideT <= 0) {
        Snd.slideT = 0.09;
        Snd.wall();
      }
    }

    p.sx += (1 - p.sx) * Math.min(1, dt * 14);
    p.sy += (1 - p.sy) * Math.min(1, dt * 14);

    var l = p.x - PW / 2 + 1.5,
      t = p.y - PH + 1.5,
      w = PW - 3,
      h = PH - 3;
    var x0 = Math.floor(l / TS),
      x1 = Math.floor((l + w) / TS),
      y0 = Math.floor(t / TS),
      y1 = Math.floor((t + h) / TS);
    for (var ty = y0; ty <= y1; ty++)
      for (var tx = x0; tx <= x1; tx++) {
        var c = tileAt(tx, ty);
        if (c !== "^" && c !== "v" && c !== "<" && c !== ">") continue;
        var b = spikeBox(tx, ty, c);
        if (overlaps(l, t, w, h, b[0], b[1], b[2], b[3])) {
          die();
          return;
        }
      }
    if (p.y > LH + 40 || p.x < -40 || p.x > LW + 40) {
      die();
      return;
    }

    for (var s = 0; s < G.saws.length; s++) {
      var sw = G.saws[s];
      var cx = clamp(sw.x, l, l + w),
        cy = clamp(sw.y, t, t + h);
      var dd = (sw.x - cx) * (sw.x - cx) + (sw.y - cy) * (sw.y - cy);
      if (dd < (sw.r - 2) * (sw.r - 2)) {
        die();
        return;
      }
    }

    for (var m = 0; m < G.motes.length; m++) {
      var mo = G.motes[m];
      if (mo.got) continue;
      if (Math.abs(mo.x - p.x) < 15 && Math.abs(mo.y - (p.y - PH / 2)) < 17) {
        mo.got = true;
        G.stMotes++;
        G.totalMotes++;
        Snd.mote();
        G.flash = Math.max(G.flash, 0.14);
        G.flashCol = "#a44fc4";
        for (var q = 0; q < 12; q++) {
          var a = rnd(0, TAU);
          G.parts.push({
            x: mo.x,
            y: mo.y,
            vx: Math.cos(a) * rnd(40, 150),
            vy: Math.sin(a) * rnd(40, 150),
            r: rnd(1, 2.8),
            life: rnd(0.25, 0.6),
            max: 0.6,
            g: 120,
            paint: false,
            col: "#a44fc4",
          });
        }
        syncHud();
      }
    }

    if (
      G.exit &&
      Math.abs(G.exit.x - p.x) < 19 &&
      Math.abs(G.exit.y - (p.y - PH / 2)) < 22
    )
      completeStation();

    G.recTick++;
    if (G.recTick % 2 === 0 && G.rec.length < 4000) G.rec.push(p.x, p.y);
  }
  function die() {
    var p = G.p;
    if (p.dead || G.clearing > 0) return;
    p.dead = true;
    G.stDeaths++;
    G.totalDeaths++;
    G.respawn = 0.3;
    G.shake = 18;
    G.flash = 0.5;
    G.flashCol = "#e01b34";
    splat(p.x, p.y - PH / 2, 1.15);
    bloodBurst(p.x, p.y - PH / 2, 34);
    Snd.die();
    var el = $("deathPop");
    el.textContent = "×" + G.stDeaths;
    el.classList.remove("on");
    void el.offsetWidth;
    el.classList.add("on");
    G.rec.length = 0;
    G.recTick = 0;
    syncHud();
  }
  function respawn() {
    var p = G.p;
    p.x = G.spawn.x;
    p.y = G.spawn.y;
    p.vx = 0;
    p.vy = 0;
    p.dead = false;
    p.dashT = 0;
    p.dashAvail = true;
    p.onGround = false;
    p.coyote = 0;
    p.buffer = 0;
    p.wallLock = 0;
    p.sx = 0.6;
    p.sy = 1.4;
    G.trail.length = 0;
    for (var i = 0; i < 10; i++) {
      var a = rnd(0, TAU);
      G.parts.push({
        x: p.x,
        y: p.y - 9,
        vx: Math.cos(a) * rnd(30, 110),
        vy: Math.sin(a) * rnd(30, 110),
        r: rnd(1, 2.4),
        life: rnd(0.2, 0.45),
        max: 0.45,
        g: 0,
        paint: false,
        col: "#f0e4d2",
      });
    }
  }
  function completeStation() {
    if (G.clearing > 0) return;
    var n = G.station;
    var pure = G.stDeaths === 0 && G.stMotes === 3;
    var clean = G.stDeaths === 0;
    var swift = G.stTime <= CH[n - 1].par;
    if (pure) G.pure++;
    var merit = Math.round(
      (600 +
        Math.max(0, CH[n - 1].par * 2 - G.stTime) * 22 +
        G.stMotes * 180 -
        G.stDeaths * 12) *
        G.d.merit,
    );
    if (merit < 80) merit = 80;
    G.merit += merit;
    var key = recKey(n),
      old = records[key];
    var better = !old || G.stTime < old.t;
    records[key] = {
      t: Math.min(old ? old.t : 1e9, G.stTime),
      d: Math.min(old ? old.d : 1e9, G.stDeaths),
      m: Math.max(old ? old.m : 0, G.stMotes),
      pure: (old && old.pure) || pure,
      clean: (old && old.clean) || clean,
      swift: (old && old.swift) || swift,
    };
    store("via.rec", records);
    if (better && G.rec.length > 4) {
      ghosts[key] = G.rec.slice(0);
    }
    if (n + 1 > unlocked && n < 12) {
      unlocked = n + 1;
      store("via.unlocked", unlocked);
    }
    Snd.clear();
    G.flash = 0.4;
    G.flashCol = "#c3d92e";
    G.shake = 8;
    for (var i = 0; i < 26; i++) {
      var a = rnd(0, TAU);
      G.parts.push({
        x: G.exit.x,
        y: G.exit.y,
        vx: Math.cos(a) * rnd(60, 220),
        vy: Math.sin(a) * rnd(60, 220),
        r: rnd(1.2, 3.4),
        life: rnd(0.3, 0.8),
        max: 0.8,
        g: 180,
        paint: false,
        col: i % 2 ? "#c3d92e" : "#e01b34",
      });
    }
    if (n >= 12) {
      finishRun();
      return;
    }
    G.clearing = 1.15;
    var tags = [];
    if (pure) tags.push("PURE");
    else if (clean) tags.push("CLEAN");
    if (swift) tags.push("SWIFT");
    $("flashU").textContent =
      "STATION " +
      ROMAN[n] +
      " PASSED" +
      (tags.length ? " · " + tags.join(" · ") : "");
    $("flashB").textContent = ROMAN[n + 1];
    $("flashS").textContent =
      CH[n].n +
      " — " +
      tf(G.stTime) +
      "s · " +
      G.stDeaths +
      " deaths · " +
      G.stMotes +
      "/3 motes";
    $("flash").classList.add("on");
  }
  function finishRun() {
    G.ended = true;
    setState("complete");
    Snd.finish();
    var isBest =
      !bestRun || !bestRun[diffKey] || G.totalTime < bestRun[diffKey].t;
    if (isBest) {
      bestRun = bestRun || {};
      bestRun[diffKey] = { t: G.totalTime, d: G.totalDeaths, m: G.merit };
      store("via.bestRun", bestRun);
    }
    $("rTime").textContent = tf(G.totalTime);
    $("rDeaths").textContent = G.totalDeaths;
    $("rMotes").textContent = G.totalMotes + "/36";
    $("rPure").textContent = G.pure + "/12";
    $("rMerit").textContent = G.merit.toLocaleString("en-US");
    $("rRank").textContent = rankFor(G.totalDeaths);
    $("rDiff").textContent = G.d.label;
    $("rBest").textContent =
      bestRun && bestRun[diffKey] ? tf(bestRun[diffKey].t) + "s" : "—";
    $("rNew").textContent = isBest ? "A NEW FASTEST PASSION" : "";
    $("rLede").textContent =
      "Twelve stations walked in " +
      tf(G.totalTime) +
      " seconds. You died " +
      G.totalDeaths +
      " time" +
      (G.totalDeaths === 1 ? "" : "s") +
      ", and every one of them is still on the stone.";
    $("btnMartyr").style.display =
      diffKey === "martyr" ? "none" : "inline-flex";
    buildGrid($("resGrid"), true);
    setTimeout(function () {
      if (G.state === "complete") ov("result", true);
    }, 700);
  }

  /* ============ world tick ============ */
  function world(dt) {
    var i;
    G.t += dt;
    if (G.respawn > 0) {
      G.respawn -= dt;
      if (G.respawn <= 0) respawn();
    }
    if (G.clearing > 0) {
      G.clearing -= dt;
      if (G.clearing <= 0) {
        $("flash").classList.remove("on");
        buildStation(G.station + 1);
        banner("STATION " + ROMAN[G.station], CH[G.station - 1].n);
      }
    }
    for (var k in G.crumble) {
      var cr = G.crumble[k];
      if (cr.s === 1) {
        cr.t -= dt;
        if (cr.t <= 0) {
          cr.s = 2;
          cr.t = 2.4;
          var tx = (k | 0) % COLS,
            ty = Math.floor((k | 0) / COLS);
          Snd.crumble();
          for (i = 0; i < 10; i++)
            G.parts.push({
              x: tx * TS + rnd(2, 30),
              y: ty * TS + rnd(2, 30),
              vx: rnd(-60, 60),
              vy: rnd(-30, 90),
              r: rnd(1.4, 3.6),
              life: rnd(0.3, 0.7),
              max: 0.7,
              g: 900,
              paint: false,
              col: "#3a3033",
            });
        }
      } else if (cr.s === 2) {
        cr.t -= dt;
        if (cr.t <= 0) {
          cr.s = 0;
          cr.t = 0;
        }
      }
    }
    if (G.springAnim)
      for (var sk in G.springAnim) {
        G.springAnim[sk] -= dt;
        if (G.springAnim[sk] <= 0) delete G.springAnim[sk];
      }
    for (i = 0; i < G.saws.length; i++) {
      var s = G.saws[i];
      if (s.len > 0) {
        s.u += s.dir * (s.spd / s.len) * dt;
        if (s.u >= 1) {
          s.u = 1;
          s.dir = -1;
        } else if (s.u <= 0) {
          s.u = 0;
          s.dir = 1;
        }
        var e = s.u < 0.5 ? 2 * s.u * s.u : 1 - Math.pow(-2 * s.u + 2, 2) / 2;
        s.x = s.ax + (s.bx - s.ax) * e;
        s.y = s.ay + (s.by - s.ay) * e;
      } else {
        s.x = s.ax;
        s.y = s.ay;
      }
      s.rot += dt * 15;
    }
    for (i = G.parts.length - 1; i >= 0; i--) {
      var q = G.parts[i];
      q.life -= dt;
      if (q.life <= 0) {
        if (q.paint) paint(q.x, q.y, q.r * 0.9, 0.5);
        G.parts.splice(i, 1);
        continue;
      }
      q.vy += q.g * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.vx *= 0.985;
      if (q.paint) {
        var tx = Math.floor(q.x / TS),
          ty = Math.floor(q.y / TS);
        if (isSolid(tx, ty)) {
          paint(q.x, q.y, q.r * 1.1, 0.55);
          G.parts.splice(i, 1);
          continue;
        }
        if (q.y > LH) {
          G.parts.splice(i, 1);
          continue;
        }
      }
    }
    for (i = G.drips.length - 1; i >= 0; i--) {
      var d = G.drips[i];
      d.life -= dt;
      d.vy += 520 * dt;
      d.y += d.vy * dt;
      paint(d.x, d.y, d.w * 0.5, 0.4);
      var dtx = Math.floor(d.x / TS),
        dty = Math.floor(d.y / TS);
      if (d.life <= 0 || isSolid(dtx, dty) || d.y > LH) {
        paint(d.x, d.y, d.w * 1.4, 0.5);
        G.drips.splice(i, 1);
      }
    }
    for (i = G.trail.length - 1; i >= 0; i--) {
      G.trail[i].life -= dt;
      if (G.trail[i].life <= 0) G.trail.splice(i, 1);
    }
    G.dripT -= dt * (1 + Math.min(2.4, G.totalDeaths / 26));
    if (G.dripT <= 0) {
      G.dripT = rnd(0.9, 2.6);
      var dx = rnd(40, LW - 40);
      G.drips.push({
        x: dx,
        y: rnd(20, 60),
        vy: rnd(6, 20),
        life: rnd(1.4, 3),
        w: rnd(1, 2.2),
      });
      if (Math.random() < 0.5) Snd.drip();
    }
    Snd.creakT -= dt;
    if (Snd.creakT <= 0) {
      Snd.creakT = rnd(6, 15);
      Snd.creak();
    }
    G.shake *= Math.exp(-dt * 8);
    if (G.shake < 0.05) G.shake = 0;
    G.sx = (Math.random() - 0.5) * G.shake;
    G.sy = (Math.random() - 0.5) * G.shake;
    if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 2.2);
  }

  /* ============ render ============ */
  function render() {
    ctx.fillStyle = "#080204";
    ctx.fillRect(0, 0, LW, LH);
    if (!G.grid) return;
    ctx.save();
    ctx.translate(G.sx, G.sy);
    ctx.drawImage(bake, 0, 0, LW, LH);
    ctx.drawImage(gore, 0, 0, LW, LH);
    var i, x, y;
    for (var k in G.crumble) {
      var idx = k | 0,
        tx = idx % COLS,
        ty = Math.floor(idx / COLS),
        cr = G.crumble[k];
      if (cr.s === 2) {
        if (cr.t < 0.6) {
          ctx.globalAlpha = ((0.6 - cr.t) / 0.6) * 0.5;
          ctx.fillStyle = "#241d20";
          ctx.fillRect(tx * TS, ty * TS, TS, TS);
          ctx.globalAlpha = 1;
        }
        continue;
      }
      var jx = cr.s === 1 ? rnd(-1.6, 1.6) : 0,
        jy = cr.s === 1 ? rnd(-1.6, 1.6) : 0;
      ctx.fillStyle = cr.s === 1 ? "#3a2a2c" : "#2b2226";
      ctx.fillRect(tx * TS + jx, ty * TS + jy, TS, TS);
      ctx.fillStyle = "rgba(255,106,43,.18)";
      ctx.fillRect(tx * TS + jx, ty * TS + jy, TS, 3);
      ctx.strokeStyle = "rgba(0,0,0,.55)";
      ctx.lineWidth = 1;
      ctx.strokeRect(tx * TS + jx + 0.5, ty * TS + jy + 0.5, TS - 1, TS - 1);
      ctx.strokeStyle = "rgba(0,0,0,.5)";
      ctx.beginPath();
      ctx.moveTo(tx * TS + jx + 6, ty * TS + jy + 4);
      ctx.lineTo(tx * TS + jx + 13, ty * TS + jy + 16);
      ctx.lineTo(tx * TS + jx + 8, ty * TS + jy + 28);
      ctx.moveTo(tx * TS + jx + 22, ty * TS + jy + 3);
      ctx.lineTo(tx * TS + jx + 18, ty * TS + jy + 15);
      ctx.lineTo(tx * TS + jx + 25, ty * TS + jy + 27);
      ctx.stroke();
    }
    for (y = 0; y < ROWS; y++)
      for (x = 0; x < COLS; x++) {
        if (G.grid[y][x] !== "T") continue;
        var sq = (G.springAnim && G.springAnim[y * COLS + x]) || 0;
        var comp = sq > 0 ? sq / 0.3 : 0;
        var px = x * TS,
          py = y * TS;
        ctx.fillStyle = "#2a1418";
        ctx.fillRect(px + 2, py + TS - 7, TS - 4, 7);
        ctx.strokeStyle = "#f0e4d2";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        var top = py + 8 + comp * 12;
        ctx.moveTo(px + 4, py + TS - 6);
        ctx.quadraticCurveTo(px + TS / 2, top - 8, px + TS - 4, py + TS - 6);
        ctx.stroke();
        ctx.strokeStyle = "#c4152a";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(px + 7, py + TS - 8);
        ctx.quadraticCurveTo(px + TS / 2, top - 2, px + TS - 7, py + TS - 8);
        ctx.stroke();
        ctx.fillStyle = "rgba(240,228,210,.5)";
        for (i = 0; i < 3; i++)
          ctx.fillRect(px + 9 + i * 7, top + 2 - comp * 2, 2, 5);
      }
    for (i = 0; i < G.saws.length; i++) {
      var s = G.saws[i];
      ctx.strokeStyle = "rgba(143,168,189,.2)";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.moveTo(s.ax, s.ay);
      ctx.lineTo(s.bx, s.by);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(143,168,189,.3)";
      ctx.beginPath();
      ctx.arc(s.ax, s.ay, 3, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(s.bx, s.by, 3, 0, TAU);
      ctx.fill();
      drawSaw(s);
    }
    for (i = 0; i < G.motes.length; i++) {
      var mo = G.motes[i];
      if (mo.got) continue;
      var bob = Math.sin(G.t * 2.6 + mo.ph) * 3;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      var mg = ctx.createRadialGradient(
        mo.x,
        mo.y + bob,
        0,
        mo.x,
        mo.y + bob,
        17,
      );
      mg.addColorStop(0, "rgba(164,79,196,.6)");
      mg.addColorStop(1, "rgba(164,79,196,0)");
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mo.x, mo.y + bob, 17, 0, TAU);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#c4152a";
      ctx.beginPath();
      ctx.moveTo(mo.x, mo.y + bob - 8);
      ctx.quadraticCurveTo(mo.x + 6, mo.y + bob + 1, mo.x, mo.y + bob + 7);
      ctx.quadraticCurveTo(mo.x - 6, mo.y + bob + 1, mo.x, mo.y + bob - 8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#e6c9f2";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.7)";
      ctx.beginPath();
      ctx.arc(mo.x - 1.6, mo.y + bob, 1.4, 0, TAU);
      ctx.fill();
    }
    if (G.exit) drawExit();
    if (G.ghost && G.ghost.length > 3) {
      var gi = Math.min(G.ghost.length - 2, Math.floor(G.stTime * 60) * 2);
      var gx = G.ghost[gi],
        gy = G.ghost[gi + 1];
      if (gx !== undefined) {
        ctx.save();
        ctx.globalAlpha = 0.26;
        ctx.fillStyle = "#8fa8bd";
        ctx.fillRect(gx - PW / 2, gy - PH, PW, PH);
        ctx.globalAlpha = 0.4;
        ctx.strokeStyle = "#8fa8bd";
        ctx.lineWidth = 1;
        ctx.strokeRect(gx - PW / 2, gy - PH, PW, PH);
        ctx.restore();
      }
    }
    for (i = 0; i < G.trail.length; i++) {
      var tr = G.trail[i],
        a = tr.life / tr.max;
      ctx.globalAlpha = a * 0.4;
      ctx.fillStyle = "#ff6a2b";
      ctx.fillRect(tr.x - PW / 2, tr.y - PH, PW, PH);
    }
    ctx.globalAlpha = 1;
    if (!G.p.dead) drawPlayer();
    for (i = 0; i < G.parts.length; i++) {
      var q = G.parts[i],
        al = clamp(q.life / q.max, 0, 1);
      ctx.globalAlpha = al;
      ctx.fillStyle = q.paint ? "#c4152a" : q.col || "#6b5a56";
      ctx.beginPath();
      ctx.arc(q.x, q.y, q.r * (0.4 + al * 0.6), 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (i = 0; i < G.drips.length; i++) {
      var d = G.drips[i];
      ctx.fillStyle = "#8e0f1e";
      ctx.fillRect(d.x - d.w / 2, d.y - d.w * 2, d.w, d.w * 3);
    }
    ctx.restore();
    var suf = Math.min(1, G.totalDeaths / 70);
    var vg = ctx.createRadialGradient(
      LW / 2,
      LH / 2,
      LH * 0.3,
      LW / 2,
      LH / 2,
      LW * 0.72,
    );
    vg.addColorStop(0, "rgba(6,1,2,0)");
    vg.addColorStop(
      1,
      "rgba(" + ((20 + suf * 60) | 0) + ",2,5," + (0.72 + suf * 0.2) + ")",
    );
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, LW, LH);
    if (suf > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = "overlay";
      ctx.globalAlpha = suf * 0.3;
      ctx.fillStyle = "#e01b34";
      ctx.fillRect(0, 0, LW, LH);
      ctx.restore();
    }
    if (G.flash > 0.003) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.6, G.flash);
      ctx.fillStyle = G.flashCol;
      ctx.fillRect(0, 0, LW, LH);
      ctx.restore();
    }
  }
  function drawSaw(s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = "#e01b34";
    ctx.beginPath();
    ctx.arc(0, 0, s.r + 5, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.rotate(s.rot);
    ctx.beginPath();
    var teeth = 10;
    for (var i = 0; i < teeth; i++) {
      var a0 = (i / teeth) * TAU,
        a1 = ((i + 0.5) / teeth) * TAU,
        a2 = ((i + 1) / teeth) * TAU;
      ctx.lineTo(Math.cos(a0) * s.r * 0.78, Math.sin(a0) * s.r * 0.78);
      ctx.lineTo(Math.cos(a1) * s.r, Math.sin(a1) * s.r);
      ctx.lineTo(Math.cos(a2) * s.r * 0.78, Math.sin(a2) * s.r * 0.78);
    }
    ctx.closePath();
    var g = ctx.createLinearGradient(-s.r, -s.r, s.r, s.r);
    g.addColorStop(0, "#5d7183");
    g.addColorStop(0.45, "#c3d3de");
    g.addColorStop(1, "#6d8296");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = "rgba(8,4,6,.8)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, s.r * 0.34, 0, TAU);
    ctx.fillStyle = "#2a1418";
    ctx.fill();
    ctx.strokeStyle = "#8e0f1e";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = "rgba(142,15,30,.75)";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, s.r * 0.62, 0.4, 2.1);
    ctx.stroke();
    ctx.restore();
  }
  function drawExit() {
    var e = G.exit,
      pulse = 0.5 + 0.5 * Math.sin(G.t * 3);
    var all = G.stMotes >= 3;
    var col = all ? "#c3d92e" : "#e01b34";
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, 34 + pulse * 8);
    g.addColorStop(0, all ? "rgba(195,217,46,.5)" : "rgba(224,27,52,.5)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(e.x, e.y, 34 + pulse * 8, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.fillStyle = "#12040a";
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 15 + pulse * 1.6, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7 + pulse * 1.2, 11 + pulse * 1.4, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(255,240,220,.75)";
    ctx.beginPath();
    ctx.ellipse(-1.5, -2, 2.6, 4, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#f0e4d2";
    ctx.lineWidth = 1.6;
    for (var i = 0; i < 7; i++) {
      var a = -Math.PI / 2 + (i - 3) * 0.42;
      var rx = Math.cos(a) * 12.5,
        ry = Math.sin(a) * 17;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx * 0.62, ry * 0.62);
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawPlayer() {
    var p = G.p;
    var w = PW * p.sx,
      h = PH * p.sy;
    var x = p.x,
      y = p.y;
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,.4)";
    ctx.beginPath();
    ctx.ellipse(x, y + 1, w * 0.6, 3, 0, 0, TAU);
    ctx.fill();
    var lean = clamp(p.vx / 700, -0.28, 0.28);
    ctx.translate(x, y);
    ctx.rotate(lean * 0.35);
    ctx.fillStyle = "#a80f22";
    ctx.beginPath();
    ctx.moveTo(-p.face * 2, -h * 0.82);
    ctx.lineTo(-p.face * (9 + Math.abs(p.vx) * 0.03), -h * 0.28);
    ctx.lineTo(-p.face * 3, -h * 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#1c1013";
    ctx.beginPath();
    ctx.moveTo(-w / 2, 0);
    ctx.lineTo(-w / 2, -h * 0.62);
    ctx.quadraticCurveTo(0, -h * 1.06, w / 2, -h * 0.62);
    ctx.lineTo(w / 2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#f0e4d2";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = "#f0e4d2";
    ctx.beginPath();
    ctx.arc(p.face * 1.2, -h * 0.78, 3.9, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#12040a";
    ctx.fillRect(p.face * 1.2 - 2.4, -h * 0.82, 1.5, 2.1);
    ctx.fillRect(p.face * 1.2 + 0.6, -h * 0.82, 1.5, 2.1);
    ctx.fillStyle = p.dashAvail ? "#ff6a2b" : "#5a3a30";
    ctx.beginPath();
    ctx.arc(0, -h * 0.36, 2.1, 0, TAU);
    ctx.fill();
    if (p.dashAvail) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = "#ff6a2b";
      ctx.beginPath();
      ctx.arc(0, -h * 0.36, 4.4, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    if (p.wallSlide) {
      ctx.fillStyle = "rgba(240,228,210,.35)";
      for (var i = 0; i < 3; i++)
        ctx.fillRect(x + p.wallDir * 7, y - 4 - i * 5, 2, 3);
    }
  }

  /* ============ hud ============ */
  var shown = { time: "", deaths: -1, motes: "", st: -1, dash: null, suf: -1 };
  function syncHud(force) {
    var t = tf(G.stTime);
    if (t !== shown.time) {
      shown.time = t;
      $("timeVal").textContent = t;
    }
    if (G.totalDeaths !== shown.deaths || force) {
      shown.deaths = G.totalDeaths;
      $("deathVal").textContent = G.totalDeaths;
      var pct = Math.round(Math.min(1, G.totalDeaths / 70) * 100);
      $("sufFill").style.width = pct + "%";
      $("sufPct").textContent = pct + "%";
    }
    var mv = G.stMotes + "/3";
    if (mv !== shown.motes || force) {
      shown.motes = mv;
      $("moteVal").textContent = mv;
    }
    if (G.station !== shown.st || force) {
      shown.st = G.station;
      $("stNum").textContent = ROMAN[G.station];
      $("stName").textContent = CH[G.station - 1].n;
    }
    var dr = G.p && G.p.dashAvail && G.p.dashT <= 0;
    if (dr !== shown.dash || force) {
      shown.dash = dr;
      var el = $("dashPill");
      el.classList.toggle("ready", dr);
      el.querySelector("span").textContent = dr ? "DASH READY" : "DASH SPENT";
    }
  }
  var bannerT = 0,
    toastT = 0;
  function banner(t, s) {
    $("bannerT").textContent = t;
    $("bannerS").textContent = s || "";
    var el = $("banner");
    el.classList.remove("on");
    void el.offsetWidth;
    el.classList.add("on");
    clearTimeout(bannerT);
    bannerT = setTimeout(function () {
      el.classList.remove("on");
    }, 1900);
  }
  function toast(t) {
    var el = $("toast");
    el.textContent = t;
    el.classList.add("on");
    clearTimeout(toastT);
    toastT = setTimeout(function () {
      el.classList.remove("on");
    }, 1700);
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
    ov("result", false);
  }
  function buildGrid(host, allowJump) {
    host.innerHTML = "";
    for (var i = 1; i <= 12; i++) {
      (function (n) {
        var r = getRec(n);
        var b = document.createElement("button");
        b.className =
          "cell" +
          (r ? " done" : "") +
          (G && G.station === n && G.state !== "menu" ? " cur" : "");
        var locked = n > unlocked;
        if (locked) b.disabled = true;
        var medal =
          r && r.pure
            ? '<i style="background:#c3d92e"></i>'
            : r && r.clean
              ? '<i style="background:#8fa8bd"></i>'
              : r
                ? '<i style="background:#e01b34"></i>'
                : "";
        b.innerHTML =
          medal +
          "<b>" +
          ROMAN[n] +
          "</b><span>" +
          (r ? tf(r.t) + "s" : "—") +
          "</span>";
        b.title =
          CH[n - 1].n +
          (r
            ? " · best " +
              tf(r.t) +
              "s · " +
              r.d +
              " deaths · " +
              r.m +
              "/3 motes"
            : "");
        if (!locked)
          b.addEventListener("click", function (ev) {
            ev.stopPropagation();
            Snd.unlock();
            if (allowJump || G.state === "menu" || G.state === "paused") {
              startRun(n);
            }
          });
        host.appendChild(b);
      })(i);
    }
  }
  function refreshMenu() {
    var b = bestRun && bestRun[diffKey];
    $("menuBest").textContent = b ? tf(b.t) + "s" : "—";
    $("menuRank").textContent = b ? rankFor(b.d) : "Unwritten";
    buildGrid($("menuGrid"), true);
  }
  function startRun(n) {
    Snd.unlock();
    Snd.ui();
    var keep = G;
    G = newGame();
    G.diff = diffKey;
    G.d = DIFF[diffKey];
    if (n > 1 && keep && keep.state !== "complete") {
      /* fresh totals when jumping in */
    }
    closeOv();
    $("flash").classList.remove("on");
    $("btnPause").dataset.paused = "false";
    setState("playing");
    buildStation(n);
    layout();
    banner("STATION " + ROMAN[n], CH[n - 1].n);
  }
  function restartStation() {
    if (G.state !== "playing" && G.state !== "paused") return;
    var n = G.station,
      td = G.totalDeaths,
      tt = G.totalTime,
      tm = G.totalMotes,
      pu = G.pure,
      me = G.merit;
    var keepGhost = G.ghost;
    buildStation(n);
    G.totalDeaths = td;
    G.totalTime = tt;
    G.totalMotes = tm;
    G.pure = pu;
    G.merit = me;
    G.ghost = keepGhost;
    G.state = "playing";
    document.body.dataset.state = "playing";
    ov("pause", false);
    $("btnPause").dataset.paused = "false";
    $("flash").classList.remove("on");
    Snd.ui();
    toast("STATION RESET");
    syncHud(true);
  }
  function pauseGame() {
    if (G.state !== "playing") return;
    setState("paused");
    $("pStation").textContent = ROMAN[G.station] + " — " + CH[G.station - 1].n;
    $("pDeaths").textContent = G.totalDeaths;
    $("pTime").textContent = tf(G.totalTime) + "s";
    buildGrid($("pauseGrid"), true);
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
    G = newGame();
    setState("menu");
    buildStation(1);
    refreshMenu();
    ov("menu", true);
    $("btnPause").dataset.paused = "false";
    $("flash").classList.remove("on");
  }
  function setDiff(k) {
    if (!DIFF[k]) return;
    diffKey = k;
    store("via.diff", k);
    var b = $("seals").querySelectorAll(".seal");
    for (var i = 0; i < b.length; i++)
      b[i].setAttribute(
        "aria-pressed",
        b[i].dataset.diff === k ? "true" : "false",
      );
    if (G) {
      G.diff = k;
      G.d = DIFF[k];
    }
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
  function bind(id, fn) {
    var e = $(id);
    e.addEventListener("click", function (ev) {
      ev.stopPropagation();
      Snd.unlock();
      fn();
      e.blur();
    });
  }
  bind("btnBegin", function () {
    startRun(1);
  });
  bind("btnResume", resumeGame);
  bind("btnPRestart", restartStation);
  bind("btnPMenu", toMenu);
  bind("btnRMenu", toMenu);
  bind("btnAgain", function () {
    startRun(1);
  });
  bind("btnMartyr", function () {
    setDiff("martyr");
    startRun(1);
  });
  bind("btnRestart", restartStation);
  bind("btnPause", function () {
    if (G.state === "playing") pauseGame();
    else if (G.state === "paused") resumeGame();
  });
  bind("btnSound", toggleMute);
  $("mark").addEventListener("click", function (ev) {
    ev.preventDefault();
    if (G.state !== "menu") toMenu();
  });
  (function () {
    var s = $("seals").querySelectorAll(".seal");
    for (var i = 0; i < s.length; i++) {
      (function (b) {
        b.addEventListener("click", function (ev) {
          ev.stopPropagation();
          Snd.unlock();
          setDiff(b.dataset.diff);
          b.blur();
        });
      })(s[i]);
    }
  })();
  window.addEventListener(
    "pointerdown",
    function () {
      Snd.unlock();
    },
    { once: true },
  );

  /* ============ boot ============ */
  G = newGame();
  setDiff(diffKey);
  $("btnSound").dataset.on = Snd.muted ? "false" : "true";
  buildStation(1);
  refreshMenu();
  layout();
  ov("menu", true);
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function () {
      layout();
    });
    ro.observe(stage);
    ro.observe(bot);
  }
  window.addEventListener("resize", layout);
  window.addEventListener("orientationchange", function () {
    setTimeout(layout, 220);
  });

  var last = 0,
    acc = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    var dt = (ts - last) / 1000;
    last = ts;
    if (!(dt > 0)) dt = 0.016;
    if (dt > 0.1) dt = 0.1;
    if (document.hidden) return;
    if (G.state === "playing") {
      acc += dt;
      var guard = 0;
      while (acc >= STEP && guard < 8) {
        physics(STEP);
        acc -= STEP;
        guard++;
      }
      if (acc > STEP * 8) acc = 0;
      world(dt);
      syncHud();
    } else {
      acc = 0;
      if (
        G.state === "menu" ||
        G.state === "complete" ||
        G.state === "paused"
      ) {
        G.t += dt;
        for (var i = 0; i < G.saws.length; i++) {
          var s = G.saws[i];
          if (s.len > 0) {
            s.u += s.dir * (s.spd / s.len) * dt * 0.55;
            if (s.u >= 1) {
              s.u = 1;
              s.dir = -1;
            } else if (s.u <= 0) {
              s.u = 0;
              s.dir = 1;
            }
            var e =
              s.u < 0.5 ? 2 * s.u * s.u : 1 - Math.pow(-2 * s.u + 2, 2) / 2;
            s.x = s.ax + (s.bx - s.ax) * e;
            s.y = s.ay + (s.by - s.ay) * e;
          } else {
            s.x = s.ax;
            s.y = s.ay;
          }
          s.rot += dt * 10;
        }
        for (var j = G.parts.length - 1; j >= 0; j--) {
          var q = G.parts[j];
          q.life -= dt;
          if (q.life <= 0) {
            G.parts.splice(j, 1);
            continue;
          }
          q.vy += q.g * dt;
          q.x += q.vx * dt;
          q.y += q.vy * dt;
          q.vx *= 0.985;
        }
        G.shake *= Math.exp(-dt * 8);
        G.sx = (Math.random() - 0.5) * G.shake;
        G.sy = (Math.random() - 0.5) * G.shake;
        if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 2.2);
      }
    }
    render();
  }
  requestAnimationFrame(loop);
})();
