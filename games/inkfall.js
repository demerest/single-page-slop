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
  var pad2 = function (n) {
    return (n < 10 ? "0" : "") + n;
  };
  var TAU = Math.PI * 2;
  function lum(hex) {
    var h = hex.replace("#", ""),
      v = [
        parseInt(h.substr(0, 2), 16),
        parseInt(h.substr(2, 2), 16),
        parseInt(h.substr(4, 2), 16),
      ],
      o = [];
    for (var i = 0; i < 3; i++) {
      var c = v[i] / 255;
      o.push(c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
    }
    return 0.2126 * o[0] + 0.7152 * o[1] + 0.0722 * o[2];
  }
  function txtOn(hex) {
    return lum(hex) > 0.18 ? "#14100d" : "#f2e8d8";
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

  var AW = 480,
    AH = 720;
  var INK = "#14100d",
    PAPER = "#f2e8d8",
    VERM = "#ff3b1f",
    COBALT = "#1f3bff",
    SUN = "#ffc21f",
    TEAL = "#00a88f",
    MAG = "#ff2e88";

  /* ================= audio ================= */
  var Aud = {
    ctx: null,
    master: null,
    music: null,
    sfx: null,
    noise: null,
    muted: false,
    next: 0,
    step: 0,
    bar: 0,
    intensity: 0,
    beat: 0,
    lastGraze: 0,
    lastKill: 0,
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
      this.master.gain.value = this.muted ? 0 : 0.9;
      this.master.connect(this.ctx.destination);
      this.music = this.ctx.createGain();
      this.music.gain.value = 0.3;
      this.music.connect(this.master);
      this.sfx = this.ctx.createGain();
      this.sfx.gain.value = 0.62;
      this.sfx.connect(this.master);
      var len = Math.floor(this.ctx.sampleRate * 1.0);
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      var d = this.noise.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.next = this.ctx.currentTime + 0.06;
    },
    unlock: function () {
      this.init();
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    },
    setMuted: function (m) {
      this.muted = m;
      if (this.master)
        this.master.gain.setTargetAtTime(
          m ? 0 : 0.9,
          this.ctx.currentTime,
          0.04,
        );
    },
    tone: function (f, f2, dur, vol, type, dest, delay) {
      if (!this.ctx || this.muted) return;
      var c = this.ctx,
        t = c.currentTime + (delay || 0);
      var o = c.createOscillator();
      o.type = type || "sine";
      o.frequency.setValueAtTime(f, t);
      if (f2)
        o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
      var g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(dest || this.sfx);
      o.start(t);
      o.stop(t + dur + 0.04);
    },
    nz: function (dur, vol, f0, f1, type, dest, delay) {
      if (!this.ctx || this.muted || !this.noise) return;
      var c = this.ctx,
        t = c.currentTime + (delay || 0);
      var s = c.createBufferSource();
      s.buffer = this.noise;
      var f = c.createBiquadFilter();
      f.type = type || "bandpass";
      f.Q.value = 1.0;
      f.frequency.setValueAtTime(f0, t);
      f.frequency.exponentialRampToValueAtTime(Math.max(50, f1), t + dur);
      var g = c.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f);
      f.connect(g);
      g.connect(dest || this.sfx);
      s.start(t);
      s.stop(t + dur + 0.03);
    },
    at: function (when, f, f2, dur, vol, type, dest) {
      if (!this.ctx || this.muted) return;
      var c = this.ctx;
      var o = c.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(f, when);
      if (f2)
        o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), when + dur);
      var g = c.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.exponentialRampToValueAtTime(vol, when + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      o.connect(g);
      g.connect(dest);
      o.start(when);
      o.stop(when + dur + 0.03);
    },
    nat: function (when, dur, vol, f0, type) {
      if (!this.ctx || this.muted || !this.noise) return;
      var c = this.ctx;
      var s = c.createBufferSource();
      s.buffer = this.noise;
      var f = c.createBiquadFilter();
      f.type = type;
      f.frequency.value = f0;
      f.Q.value = 1.2;
      var g = c.createGain();
      g.gain.setValueAtTime(vol, when);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      s.connect(f);
      f.connect(g);
      g.connect(this.music);
      s.start(when);
      s.stop(when + dur + 0.02);
    },
    schedule: function () {
      if (!this.ctx || this.muted) return;
      var c = this.ctx,
        spb = 60 / 112 / 4;
      if (this.next < c.currentTime) this.next = c.currentTime + 0.04;
      while (this.next < c.currentTime + 0.14) {
        var s = this.step,
          t = this.next;
        if (s === 0 || s === 6 || s === 10) {
          this.at(t, 132, 44, 0.19, 0.55, "sine", this.music);
          this.beat = 1;
        }
        if (s === 4 || s === 12) {
          this.nat(t, 0.13, 0.24, 1700, "bandpass");
          this.nat(t, 0.05, 0.12, 3200, "highpass");
        }
        if (s % 2 === 1) this.nat(t, 0.028, 0.055, 7200, "highpass");
        var bass = [55, 55, 73.42, 49][this.bar % 4];
        if (s === 0 || s === 3 || s === 6 || s === 8 || s === 11 || s === 14)
          this.at(
            t,
            bass * (s === 8 ? 2 : 1),
            0,
            0.16,
            0.2,
            "sawtooth",
            this.music,
          );
        if (
          this.intensity >= 4 &&
          (s === 2 || s === 5 || s === 10 || s === 13)
        ) {
          var arp = [440, 523.25, 659.25, 587.33][(this.bar + s) % 4];
          this.at(
            t,
            arp,
            0,
            0.12,
            0.045 + Math.min(0.03, this.intensity * 0.004),
            "triangle",
            this.music,
          );
        }
        this.step = (s + 1) % 16;
        if (this.step === 0) this.bar++;
        this.next += spb;
      }
    },
    tick: function () {
      this.tone(2400, 1800, 0.02, 0.018, "square");
    },
    graze: function () {
      var n = performance.now();
      if (n - this.lastGraze < 55) return;
      this.lastGraze = n;
      this.tone(1750, 2300, 0.05, 0.05, "sine");
    },
    kill: function (big) {
      var n = performance.now();
      if (!big && n - this.lastKill < 40) return;
      this.lastKill = n;
      this.nz(
        big ? 0.5 : 0.16,
        big ? 0.3 : 0.16,
        big ? 1400 : 2200,
        big ? 120 : 300,
      );
      this.tone(
        big ? 150 : 210,
        big ? 40 : 70,
        big ? 0.5 : 0.16,
        big ? 0.28 : 0.14,
        "triangle",
      );
    },
    hurt: function () {
      this.tone(210, 52, 0.55, 0.3, "sawtooth");
      this.nz(0.45, 0.24, 2600, 180);
    },
    bomb: function () {
      this.nz(0.75, 0.34, 3800, 140);
      this.tone(90, 30, 0.8, 0.32, "sine");
      this.tone(880, 120, 0.5, 0.12, "triangle");
    },
    clear: function () {
      var s = [0, 4, 7, 12];
      for (var i = 0; i < 4; i++)
        this.tone(
          392 * Math.pow(2, s[i] / 12),
          0,
          0.36,
          0.11,
          "triangle",
          null,
          i * 0.07,
        );
    },
    pick: function () {
      this.tone(150, 70, 0.16, 0.24, "square");
      this.nz(0.09, 0.16, 1400, 600);
    },
    warn: function () {
      this.tone(520, 520, 0.22, 0.14, "square");
      this.tone(392, 392, 0.22, 0.14, "square", null, 0.26);
    },
    win: function () {
      var s = [0, 4, 7, 12, 16, 19];
      for (var i = 0; i < 6; i++)
        this.tone(
          392 * Math.pow(2, s[i] / 12),
          0,
          0.5,
          0.12,
          "triangle",
          null,
          i * 0.11,
        );
    },
    over: function () {
      var s = [0, -3, -7, -12];
      for (var i = 0; i < 4; i++)
        this.tone(
          330 * Math.pow(2, s[i] / 12),
          0,
          0.5,
          0.14,
          "sawtooth",
          null,
          i * 0.16,
        );
    },
    ui: function () {
      this.tone(900, 600, 0.04, 0.05, "square");
    },
  };

  /* ================= data ================= */
  var DIFF = {
    proof: {
      key: "proof",
      label: "PROOF",
      lives: 4,
      bs: 0.84,
      fire: 1.28,
      hp: 0.85,
      score: 0.85,
    },
    press: {
      key: "press",
      label: "PRESS",
      lives: 3,
      bs: 1.0,
      fire: 1.0,
      hp: 1.0,
      score: 1.0,
    },
    offset: {
      key: "offset",
      label: "OFFSET",
      lives: 2,
      bs: 1.18,
      fire: 0.82,
      hp: 1.15,
      score: 1.35,
    },
  };
  var UPG = [
    {
      id: "shots",
      name: "TWIN PLATE",
      desc: "One more parallel ink jet.",
      max: 4,
      col: COBALT,
    },
    {
      id: "rate",
      name: "FAST ROLLER",
      desc: "Fire 14% faster.",
      max: 5,
      col: VERM,
    },
    {
      id: "spread",
      name: "WIDE NIB",
      desc: "Two extra angled jets.",
      max: 3,
      col: MAG,
    },
    {
      id: "power",
      name: "HEAVY INK",
      desc: "+28% shot damage.",
      max: 5,
      col: INK,
    },
    {
      id: "speed",
      name: "SLICK STOCK",
      desc: "+13% movement speed.",
      max: 4,
      col: TEAL,
    },
    {
      id: "graze",
      name: "STATIC CLING",
      desc: "Wider graze, +25% pressure.",
      max: 3,
      col: SUN,
    },
    {
      id: "bomb",
      name: "SOLVENT",
      desc: "+45% splatter damage.",
      max: 3,
      col: VERM,
    },
    {
      id: "magnet",
      name: "WET INK",
      desc: "+60% mote pickup radius.",
      max: 3,
      col: COBALT,
    },
    {
      id: "homing",
      name: "GUIDE MARKS",
      desc: "Jets curve toward ink.",
      max: 2,
      col: TEAL,
    },
    {
      id: "shield",
      name: "SIZE COAT",
      desc: "Absorb one hit per wave.",
      max: 2,
      col: SUN,
    },
    {
      id: "sheet",
      name: "SPARE SHEET",
      desc: "Restore one lost sheet.",
      max: 99,
      col: TEAL,
    },
    {
      id: "cash",
      name: "RUSH ORDER",
      desc: "Bank 2,500 points now.",
      max: 99,
      col: INK,
    },
  ];
  var UMAP = {};
  for (var ui = 0; ui < UPG.length; ui++) UMAP[UPG[ui].id] = UPG[ui];
  var WAVES = [
    {
      name: "FIRST PROOF",
      tag: "Learn the feed. Graze the wet ink.",
      g: [
        { t: 0.7, k: "drip", n: 5, f: "line" },
        { t: 3.6, k: "drip", n: 5, f: "vee" },
        { t: 6.8, k: "drip", n: 6, f: "line" },
      ],
    },
    {
      name: "REGISTRATION",
      tag: "Stamps hold the line and fan out.",
      g: [
        { t: 0.6, k: "drip", n: 6, f: "sides" },
        { t: 3.2, k: "stamp", n: 2, f: "pair" },
        { t: 7.0, k: "drip", n: 6, f: "vee" },
      ],
    },
    {
      name: "SOLID COVERAGE",
      tag: "Find the gap in the curtain.",
      g: [
        { t: 0.7, k: "roller", n: 1, f: "solo" },
        { t: 4.2, k: "drip", n: 6, f: "line" },
        { t: 8.4, k: "stamp", n: 2, f: "pair" },
      ],
    },
    {
      name: "THE BRAYER",
      tag: "Mid-press boss. Keep moving.",
      boss: { hp: 700, name: "THE BRAYER", col: VERM },
      g: [
        { t: 3.0, k: "drip", n: 4, f: "sides" },
        { t: 13.0, k: "drip", n: 4, f: "sides" },
      ],
    },
    {
      name: "OVERPRINT",
      tag: "Splitters break into two.",
      g: [
        { t: 0.6, k: "split", n: 3, f: "line" },
        { t: 4.0, k: "stamp", n: 2, f: "pair" },
        { t: 7.6, k: "drip", n: 7, f: "vee" },
        { t: 11.0, k: "split", n: 2, f: "pair" },
      ],
    },
    {
      name: "DOUBLE ROLL",
      tag: "Two curtains, one rosette.",
      g: [
        { t: 0.6, k: "roller", n: 1, f: "solo" },
        { t: 3.4, k: "rosette", n: 1, f: "solo" },
        { t: 7.0, k: "roller", n: 1, f: "solo" },
        { t: 10.0, k: "drip", n: 6, f: "sides" },
      ],
    },
    {
      name: "DENSE BLACK",
      tag: "Spirals everywhere. Focus up.",
      g: [
        { t: 0.6, k: "rosette", n: 2, f: "pair" },
        { t: 4.4, k: "drip", n: 8, f: "line" },
        { t: 8.0, k: "split", n: 3, f: "vee" },
        { t: 12.0, k: "drip", n: 8, f: "sides" },
      ],
    },
    {
      name: "THE PLATEN",
      tag: "Second boss. Heavier stock.",
      boss: { hp: 1150, name: "THE PLATEN", col: COBALT },
      g: [
        { t: 4.0, k: "split", n: 2, f: "pair" },
        { t: 14.0, k: "drip", n: 5, f: "line" },
      ],
    },
    {
      name: "MISREGISTER",
      tag: "Everything, slightly off.",
      g: [
        { t: 0.6, k: "stamp", n: 3, f: "line" },
        { t: 3.8, k: "roller", n: 1, f: "solo" },
        { t: 7.2, k: "split", n: 3, f: "vee" },
        { t: 11.0, k: "rosette", n: 1, f: "solo" },
        { t: 14.0, k: "drip", n: 8, f: "sides" },
      ],
    },
    {
      name: "SPOT COLOUR",
      tag: "Rosettes and splitters together.",
      g: [
        { t: 0.6, k: "rosette", n: 2, f: "pair" },
        { t: 4.0, k: "split", n: 4, f: "line" },
        { t: 8.2, k: "stamp", n: 3, f: "line" },
        { t: 12.0, k: "drip", n: 8, f: "vee" },
      ],
    },
    {
      name: "FULL BLEED",
      tag: "No margins left.",
      g: [
        { t: 0.6, k: "roller", n: 2, f: "pair" },
        { t: 4.0, k: "rosette", n: 2, f: "pair" },
        { t: 8.0, k: "split", n: 4, f: "line" },
        { t: 12.0, k: "stamp", n: 3, f: "line" },
        { t: 16.0, k: "drip", n: 9, f: "sides" },
      ],
    },
    {
      name: "THE PRESS",
      tag: "Final boss. Finish the edition.",
      boss: { hp: 1900, name: "THE PRESS", col: INK, final: true },
      g: [
        { t: 5.0, k: "drip", n: 5, f: "sides" },
        { t: 18.0, k: "split", n: 2, f: "pair" },
      ],
    },
  ];
  function waveDef(n) {
    if (n <= WAVES.length) return WAVES[n - 1];
    var e = n - WAVES.length,
      boss = n % 4 === 0;
    var g = [
      { t: 0.6, k: "drip", n: 6 + Math.min(6, e), f: "sides" },
      { t: 3.4, k: "split", n: 2 + Math.min(4, Math.floor(e / 2)), f: "line" },
      {
        t: 6.6,
        k: "rosette",
        n: 1 + Math.min(2, Math.floor(e / 3)),
        f: "pair",
      },
      { t: 10.0, k: "stamp", n: 2 + Math.min(3, Math.floor(e / 2)), f: "line" },
      { t: 13.5, k: "roller", n: 1 + (e > 6 ? 1 : 0), f: "pair" },
    ];
    return {
      name: "SECOND EDITION " + e,
      tag: "Endless overprint. Density rising.",
      g: g,
      boss: boss
        ? { hp: 1300 + e * 280, name: "THE PRESS MK" + (e + 1), col: MAG }
        : null,
    };
  }
  function rankFor(s) {
    if (s >= 90000) return "MASTER PRINTER";
    if (s >= 55000) return "PRESS FOREMAN";
    if (s >= 30000) return "JOURNEYMAN";
    if (s >= 14000) return "COMPOSITOR";
    if (s >= 6000) return "APPRENTICE";
    return "PAPER HANDLER";
  }

  /* ================= canvas ================= */
  var canvas = $("game"),
    ctx = canvas.getContext("2d", { alpha: false });
  var frame = $("frame"),
    bed = $("bed"),
    mobileHud = $("mobileHud");
  var DPR = 1,
    SCALE = 1,
    lastW = 0,
    lastH = 0,
    lastDPR = 0;
  var paper = document.createElement("canvas"),
    stain = document.createElement("canvas");
  var pctx = paper.getContext("2d"),
    sctx = stain.getContext("2d");
  paper.width = AW * 2;
  paper.height = AH * 2;
  stain.width = AW;
  stain.height = AH;

  function rrect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function bakePaper() {
    var c = pctx;
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.fillStyle = PAPER;
    c.fillRect(0, 0, AW, AH);
    c.fillStyle = "rgba(20,16,13,.055)";
    for (var y = 0; y < AH; y += 6) {
      for (var x = (y / 6) % 2 ? 3 : 0; x < AW; x += 6) {
        c.beginPath();
        c.arc(x, y, 0.85, 0, TAU);
        c.fill();
      }
    }
    for (var i = 0; i < 420; i++) {
      c.fillStyle = "rgba(20,16,13," + rnd(0.02, 0.07).toFixed(3) + ")";
      c.fillRect(rnd(0, AW), rnd(0, AH), rnd(0.6, 1.8), rnd(0.6, 1.8));
    }
    c.strokeStyle = "rgba(20,16,13,.35)";
    c.lineWidth = 1;
    c.strokeRect(9.5, 9.5, AW - 19, AH - 19);
    c.strokeStyle = INK;
    c.lineWidth = 2;
    var m = [
      [16, 16, 1, 1],
      [AW - 16, 16, -1, 1],
      [16, AH - 16, 1, -1],
      [AW - 16, AH - 16, -1, -1],
    ];
    for (var k = 0; k < 4; k++) {
      var q = m[k];
      c.beginPath();
      c.moveTo(q[0], q[1]);
      c.lineTo(q[0] + 18 * q[2], q[1]);
      c.moveTo(q[0], q[1]);
      c.lineTo(q[0], q[1] + 18 * q[3]);
      c.stroke();
    }
    function reg(x, y, col) {
      c.strokeStyle = col;
      c.lineWidth = 1.4;
      c.beginPath();
      c.arc(x, y, 7, 0, TAU);
      c.stroke();
      c.beginPath();
      c.moveTo(x - 11, y);
      c.lineTo(x + 11, y);
      c.moveTo(x, y - 11);
      c.lineTo(x, y + 11);
      c.stroke();
    }
    reg(AW - 40, 40, VERM);
    reg(40, AH - 40, COBALT);
    c.fillStyle = "rgba(20,16,13,.32)";
    c.font = '400 8px "Space Mono", monospace';
    c.textAlign = "center";
    c.fillText(
      "INKFALL PRESS CO.  ·  SHEET 480 × 720  ·  KEEP REGISTRATION",
      AW / 2,
      AH - 22,
    );
    c.textAlign = "left";
    c.fillText("SHEET-FED", 22, AH - 22);
    c.textAlign = "right";
    c.fillText("No.001", AW - 22, AH - 22);
    c.textAlign = "left";
  }
  function layout() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    var br = bed.getBoundingClientRect();
    var rails = window.innerWidth >= 1080;
    var rowMode = false;
    try {
      rowMode = getComputedStyle($("stagecol")).flexDirection === "row";
    } catch (e) {}
    var mhW = rowMode ? mobileHud.offsetWidth || 0 : 0;
    var mh = rowMode ? 0 : mobileHud.offsetHeight || 0;
    var availW =
      br.width - 32 - (rails ? 2 * 236 + 40 : 0) - (mhW ? mhW + 12 : 0);
    var availH = br.height - 28 - mh - (mh ? 10 : 0);
    var sc = clamp(Math.min(availW / AW, availH / AH), 0.28, 1.7);
    var w = Math.round(AW * sc),
      h = Math.round(AH * sc);
    if (w === lastW && h === lastH && DPR === lastDPR) return;
    lastW = w;
    lastH = h;
    lastDPR = DPR;
    SCALE = w / AW;
    frame.style.width = w + "px";
    frame.style.height = h + "px";
    canvas.width = Math.round(w * DPR);
    canvas.height = Math.round(h * DPR);
    ctx.setTransform(SCALE * DPR, 0, 0, SCALE * DPR, 0, 0);
    ctx.imageSmoothingEnabled = true;
  }

  /* ================= state ================= */
  var diffKey = load("inkfall.diff", "press");
  if (!DIFF[diffKey]) diffKey = "press";
  var bests = load("inkfall.best", { proof: 0, press: 0, offset: 0 });
  if (!bests || typeof bests !== "object")
    bests = { proof: 0, press: 0, offset: 0 };
  var lastRun = load("inkfall.last", null);
  Aud.muted = load("inkfall.muted", false) === true;

  var G = null,
    runNo = load("inkfall.runno", 0);
  function newRun() {
    var d = DIFF[diffKey];
    return {
      state: "menu",
      diff: diffKey,
      d: d,
      wave: 0,
      waveTime: 0,
      queue: [],
      waveName: "",
      waveTag: "",
      clearing: false,
      clearT: 0,
      endless: false,
      p: { x: AW / 2, y: AH - 120, r: 4.6, inv: 2, shield: 0, focus: false },
      lives: d.lives,
      maxLives: d.lives,
      bullets: [],
      eb: [],
      enemies: [],
      motes: [],
      parts: [],
      pops: [],
      boss: null,
      score: 0,
      disp: 0,
      chain: 0,
      chainT: 0,
      mult: 1,
      maxChain: 0,
      pressure: 0,
      kills: 0,
      grazes: 0,
      clean: 0,
      hitWave: false,
      bombs: 0,
      fireT: 0,
      shotN: 0,
      upg: {
        shots: 0,
        rate: 0,
        spread: 0,
        power: 0,
        speed: 0,
        graze: 0,
        bomb: 0,
        magnet: 0,
        homing: 0,
        shield: 0,
      },
      plates: [],
      slow: 1,
      slowT: 0,
      shake: 0,
      flashA: 0,
      flashCol: VERM,
      rings: [],
      tx: null,
      ty: null,
      keys: {},
      useKeys: false,
      t: 0,
      feed: 0,
      ended: false,
    };
  }
  function shots() {
    return 1 + G.upg.shots;
  }
  function fireInt() {
    return 0.15 * Math.pow(0.86, G.upg.rate);
  }
  function dmg() {
    return 6 * (1 + 0.28 * G.upg.power);
  }
  function moveSpd() {
    return 430 * (1 + 0.13 * G.upg.speed);
  }
  function grazeR() {
    return 26 * (1 + 0.3 * G.upg.graze);
  }
  function presGain() {
    return 1 + 0.25 * G.upg.graze;
  }
  function bombDmg() {
    return 70 * (1 + 0.45 * G.upg.bomb);
  }
  function magnetR() {
    return 110 * (1 + 0.6 * G.upg.magnet);
  }

  /* ================= entities ================= */
  function compact(a) {
    var j = 0;
    for (var i = 0; i < a.length; i++) {
      if (!a[i].dead) a[j++] = a[i];
    }
    a.length = j;
  }
  function eb(x, y, ang, sp, r, col, kind) {
    if (G.eb.length > 620) return;
    G.eb.push({
      x: x,
      y: y,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp,
      r: r,
      col: col,
      kind: kind || "dot",
      grazed: false,
      rot: rnd(0, TAU),
      t: 0,
    });
  }
  function part(x, y, col, n, pow) {
    for (var i = 0; i < n; i++) {
      var a = rnd(0, TAU),
        s = rnd(0.25, 1) * pow;
      G.parts.push({
        x: x,
        y: y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        r: rnd(1.5, 5.5),
        life: rnd(0.35, 0.9),
        max: 0.9,
        col: col,
      });
    }
    if (G.parts.length > 340) G.parts.splice(0, G.parts.length - 340);
  }
  function pop(x, y, txt, col) {
    G.pops.push({ x: x, y: y, txt: txt, col: col, life: 0.85, max: 0.85 });
    if (G.pops.length > 18) G.pops.shift();
  }
  function mote(x, y, n) {
    for (var i = 0; i < n; i++)
      G.motes.push({
        x: x + rnd(-14, 14),
        y: y + rnd(-14, 14),
        vx: rnd(-40, 40),
        vy: rnd(-70, -10),
        life: 7,
        val: 12,
      });
  }
  function stainSplat(x, y, r, col, alpha) {
    var c = sctx;
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = col;
    for (var i = 0; i < 7; i++) {
      var a = rnd(0, TAU),
        d = rnd(0, r * 0.8);
      c.beginPath();
      c.arc(
        x + Math.cos(a) * d,
        y + Math.sin(a) * d,
        rnd(r * 0.25, r * 0.62),
        0,
        TAU,
      );
      c.fill();
    }
    for (var j = 0; j < 6; j++) {
      var a2 = rnd(0, TAU),
        d2 = rnd(r * 0.8, r * 1.9);
      c.beginPath();
      c.arc(
        x + Math.cos(a2) * d2,
        y + Math.sin(a2) * d2,
        rnd(0.8, 2.6),
        0,
        TAU,
      );
      c.fill();
    }
    c.restore();
  }
  function spawn(q) {
    var d = G.d,
      e = {
        kind: q.k,
        x: q.x,
        y: q.y === undefined ? -34 : q.y,
        t: 0,
        fireT: rnd(0.5, 1.5),
        ph: rnd(0, TAU),
        flash: 0,
        leaving: false,
      };
    var w = G.wave;
    if (q.k === "drip") {
      e.hp = 10 * d.hp;
      e.r = 11;
      e.col = INK;
      e.acc = MAG;
      e.vy = 76 + w * 1.7;
      e.x0 = q.x;
    } else if (q.k === "stamp") {
      e.hp = 28 * d.hp;
      e.r = 17;
      e.col = TEAL;
      e.acc = COBALT;
      e.ty = 90 + (q.i % 3) * 46;
      e.vx = (q.i % 2 ? 1 : -1) * 62;
    } else if (q.k === "roller") {
      e.hp = 70 * d.hp;
      e.rect = true;
      e.w = 132;
      e.h = 26;
      e.r = 30;
      e.col = COBALT;
      e.acc = SUN;
      e.ty = 84;
      e.vx = (q.i % 2 ? -1 : 1) * 96;
      e.cross = 0;
      e.gap = rnd(0.2, 0.8);
    } else if (q.k === "rosette") {
      e.hp = 48 * d.hp;
      e.r = 20;
      e.col = SUN;
      e.acc = VERM;
      e.ty = 142 + (q.i % 2) * 54;
      e.ang = rnd(0, TAU);
    } else if (q.k === "split") {
      e.hp = 26 * d.hp;
      e.r = 15;
      e.col = MAG;
      e.acc = COBALT;
      e.ty = 150 + (q.i % 3) * 40;
      e.x0 = q.x;
    } else if (q.k === "boss") {
      var b = q.boss;
      e.hp = b.hp * d.hp;
      e.rect = true;
      e.w = 154;
      e.h = 88;
      e.r = 64;
      e.col = b.col;
      e.acc = SUN;
      e.name = b.name;
      e.final = !!b.final;
      e.y = -110;
      e.x = AW / 2;
      e.enter = true;
      e.pat = 0;
      e.patT = 0;
      e.ang = 0;
      e.burst = 0;
      G.boss = e;
    }
    e.maxHp = e.hp;
    G.enemies.push(e);
    return e;
  }
  function formation(f, n) {
    var out = [],
      i;
    if (f === "line") {
      for (i = 0; i < n; i++)
        out.push({ x: 55 + i * (370 / Math.max(1, n - 1)), d: i * 0.1 });
    } else if (f === "vee") {
      for (i = 0; i < n; i++)
        out.push({
          x: 55 + i * (370 / Math.max(1, n - 1)),
          d: Math.abs(i - (n - 1) / 2) * 0.16,
        });
    } else if (f === "sides") {
      for (i = 0; i < n; i++)
        out.push({ x: (i % 2 ? 412 : 68) + rnd(-16, 16), d: i * 0.26 });
    } else if (f === "pair") {
      for (i = 0; i < n; i++)
        out.push({
          x: n === 1 ? AW / 2 : 120 + i * (240 / Math.max(1, n - 1)),
          d: i * 0.55,
        });
    } else {
      for (i = 0; i < n; i++) out.push({ x: AW / 2, d: 0 });
    }
    return out;
  }
  function buildQueue(n) {
    var def = waveDef(n),
      q = [],
      gi,
      i;
    for (gi = 0; gi < def.g.length; gi++) {
      var g = def.g[gi],
        pos = formation(g.f, g.n);
      for (i = 0; i < g.n; i++)
        q.push({ t: g.t + pos[i].d, k: g.k, x: pos[i].x, i: i });
    }
    if (def.boss) q.push({ t: 1.0, k: "boss", x: AW / 2, boss: def.boss });
    q.sort(function (a, b) {
      return a.t - b.t;
    });
    return q;
  }

  /* ================= combat ================= */
  function hitE(e, x, y, r) {
    if (e.rect) {
      var cx = clamp(x, e.x - e.w / 2, e.x + e.w / 2),
        cy = clamp(y, e.y - e.h / 2, e.y + e.h / 2);
      var dx = x - cx,
        dy = y - cy;
      return dx * dx + dy * dy <= r * r;
    }
    var ddx = x - e.x,
      ddy = y - e.y,
      rr = e.r + r;
    return ddx * ddx + ddy * ddy <= rr * rr;
  }
  function addScore(v) {
    G.score += Math.round(v);
  }
  function bumpChain() {
    G.chain++;
    G.chainT = 3.0;
    if (G.chain > G.maxChain) G.maxChain = G.chain;
    G.mult = Math.min(8, 1 + Math.floor(G.chain / 6));
  }
  function killE(e) {
    if (e.dead) return;
    e.dead = true;
    G.kills++;
    bumpChain();
    var boss = e.kind === "boss";
    var pts = (boss ? 4200 : e.maxHp * 4) * G.mult * G.d.score;
    addScore(pts);
    pop(e.x, e.y, "+" + fmt(pts), boss ? VERM : INK);
    stainSplat(e.x, e.y, boss ? 70 : e.r * 1.4, e.acc, boss ? 0.3 : 0.19);
    part(e.x, e.y, e.acc, boss ? 70 : 12, boss ? 260 : 130);
    mote(e.x, e.y, boss ? 26 : e.maxHp > 30 ? 3 : 1);
    G.pressure = Math.min(100, G.pressure + (boss ? 45 : 1.5) * presGain());
    Aud.kill(boss);
    G.shake = Math.max(G.shake, boss ? 26 : 4);
    if (e.kind === "split") {
      for (var s = 0; s < 2; s++) {
        var c = spawn({ k: "drip", x: e.x + (s ? 22 : -22), y: e.y, i: 0 });
        c.hp = 8 * G.d.hp;
        c.maxHp = c.hp;
        c.r = 8;
        c.vy = 110;
      }
    }
    if (boss) {
      G.boss = null;
      G.slow = 0.32;
      G.slowT = 1.0;
      G.flashCol = SUN;
      G.flashA = 0.55;
      clearEB(true);
      G.lives = Math.min(G.maxLives, G.lives + 1);
      banner("BOSS DOWN", e.name + " SCRAPPED");
    }
  }
  function clearEB(score) {
    for (var i = 0; i < G.eb.length; i++) {
      var b = G.eb[i];
      b.dead = true;
      part(b.x, b.y, b.col, 1, 60);
      if (score) addScore(20 * G.mult);
    }
  }
  function playerHit() {
    var p = G.p;
    if (p.inv > 0) return;
    if (p.shield > 0) {
      p.shield--;
      p.inv = 1.3;
      G.flashCol = TEAL;
      G.flashA = 0.35;
      G.shake = 12;
      Aud.tone(660, 220, 0.3, 0.2, "triangle");
      part(p.x, p.y, TEAL, 22, 180);
      pop(p.x, p.y - 24, "SIZE COAT", TEAL);
      return;
    }
    G.lives--;
    G.hitWave = true;
    G.chain = 0;
    G.mult = 1;
    p.inv = 2.2;
    G.shake = 24;
    G.flashCol = VERM;
    G.flashA = 0.55;
    G.slow = 0.35;
    G.slowT = 0.6;
    stainSplat(p.x, p.y, 44, VERM, 0.3);
    part(p.x, p.y, VERM, 40, 230);
    Aud.hurt();
    for (var i = 0; i < G.eb.length; i++) {
      var b = G.eb[i],
        dx = b.x - p.x,
        dy = b.y - p.y;
      if (dx * dx + dy * dy < 170 * 170) {
        b.dead = true;
        part(b.x, b.y, b.col, 1, 50);
      }
    }
    if (G.lives <= 0) endRun(false);
  }
  function fireBomb() {
    if (G.state !== "playing" || G.pressure < 100) return;
    G.pressure = 0;
    G.bombs++;
    var n = G.eb.length;
    clearEB(true);
    for (var i = 0; i < G.enemies.length; i++) {
      var e = G.enemies[i];
      e.hp -= bombDmg();
      e.flash = 1;
      if (e.hp <= 0) killE(e);
    }
    G.p.inv = Math.max(G.p.inv, 1.2);
    G.slow = 0.3;
    G.slowT = 0.75;
    G.shake = 22;
    G.flashCol = PAPER;
    G.flashA = 0.85;
    stainSplat(G.p.x, G.p.y, 120, VERM, 0.14);
    part(G.p.x, G.p.y, VERM, 60, 340);
    pop(G.p.x, G.p.y - 40, "SPLATTER +" + fmt(n * 20), VERM);
    Aud.bomb();
    G.rings.push({ x: G.p.x, y: G.p.y, r: 10, life: 0.6, max: 0.6 });
  }

  /* ================= update ================= */
  function shoot() {
    var p = G.p,
      n = shots(),
      dd = dmg(),
      i;
    for (i = 0; i < n; i++) {
      var ox = (i - (n - 1) / 2) * 7;
      G.bullets.push({
        x: p.x + ox,
        y: p.y - 13,
        vx: 0,
        vy: -830,
        r: 3.2,
        dmg: dd,
        h: G.upg.homing,
      });
    }
    for (var s = 1; s <= G.upg.spread; s++) {
      var a = -Math.PI / 2 + s * 0.17,
        b = -Math.PI / 2 - s * 0.17;
      G.bullets.push({
        x: p.x,
        y: p.y - 8,
        vx: Math.cos(a) * 770,
        vy: Math.sin(a) * 770,
        r: 2.8,
        dmg: dd * 0.7,
        h: 0,
      });
      G.bullets.push({
        x: p.x,
        y: p.y - 8,
        vx: Math.cos(b) * 770,
        vy: Math.sin(b) * 770,
        r: 2.8,
        dmg: dd * 0.7,
        h: 0,
      });
    }
    G.fireT = fireInt();
    G.shotN++;
    if (G.shotN % 4 === 0) Aud.tick();
  }
  function nearest(x, y) {
    var best = null,
      bd = 1e9;
    for (var i = 0; i < G.enemies.length; i++) {
      var e = G.enemies[i];
      if (e.dead || e.y < -20) continue;
      var dx = e.x - x,
        dy = e.y - y,
        d = dx * dx + dy * dy;
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    return bd < 300 * 300 ? best : null;
  }
  function aimAt(e) {
    return Math.atan2(G.p.y - e.y, G.p.x - e.x);
  }
  function eFireRate(v) {
    return v * G.d.fire;
  }
  function updateEnemy(e, dt) {
    e.t += dt;
    if (e.flash > 0) e.flash = Math.max(0, e.flash - dt * 4);
    var bs = G.d.bs * (1 + G.wave * 0.012),
      a;
    if (e.kind === "drip") {
      e.y += e.vy * dt;
      e.x = e.x0 + Math.sin(e.t * 2.1 + e.ph) * 26;
      e.fireT -= dt;
      if (e.fireT <= 0 && e.y > 30 && e.y < 520) {
        e.fireT = eFireRate(rnd(1.4, 2.2));
        eb(e.x, e.y + 8, aimAt(e), 150 * bs, 5, VERM, "dot");
      }
      if (e.y > AH + 40) e.dead = true;
    } else if (e.kind === "stamp") {
      if (e.y < e.ty && !e.leaving) {
        e.y += 130 * dt;
      } else if (!e.leaving) {
        e.x += e.vx * dt;
        if (e.x < 52) {
          e.x = 52;
          e.vx *= -1;
        }
        if (e.x > AW - 52) {
          e.x = AW - 52;
          e.vx *= -1;
        }
        e.fireT -= dt;
        if (e.fireT <= 0) {
          e.fireT = eFireRate(2.1);
          a = aimAt(e);
          for (var i = -2; i <= 2; i++)
            eb(e.x, e.y + 10, a + i * 0.2, 168 * bs, 5.5, COBALT, "dot");
        }
        if (e.t > 9.5) e.leaving = true;
      } else {
        e.y += 150 * dt;
        if (e.y > AH + 40) e.dead = true;
      }
    } else if (e.kind === "roller") {
      if (e.y < e.ty && !e.leaving) e.y += 110 * dt;
      else if (!e.leaving) {
        e.x += e.vx * dt;
        if (e.x < -70) {
          e.x = -70;
          e.vx = Math.abs(e.vx);
          e.cross++;
        }
        if (e.x > AW + 70) {
          e.x = AW + 70;
          e.vx = -Math.abs(e.vx);
          e.cross++;
        }
        e.fireT -= dt;
        if (e.fireT <= 0) {
          e.fireT = eFireRate(0.17);
          e.gap = clamp(e.gap + rnd(-0.12, 0.12), 0.12, 0.88);
          for (var s = -2; s <= 2; s++) {
            var frac = (s + 2) / 4;
            if (Math.abs(frac - e.gap) < 0.19) continue;
            eb(
              e.x + s * 26,
              e.y + 14,
              Math.PI / 2 + rnd(-0.05, 0.05),
              140 * bs,
              5,
              SUN,
              "sq",
            );
          }
        }
        if (e.cross >= 2) e.leaving = true;
      } else {
        e.y -= 140 * dt;
        if (e.y < -70) e.dead = true;
      }
    } else if (e.kind === "rosette") {
      if (e.y < e.ty && !e.leaving) e.y += 100 * dt;
      else if (!e.leaving) {
        e.x += Math.sin(e.t * 0.8 + e.ph) * 22 * dt;
        e.ang += dt * 1.9;
        e.fireT -= dt;
        if (e.fireT <= 0) {
          e.fireT = eFireRate(0.115);
          for (var k = 0; k < 2; k++)
            eb(e.x, e.y, e.ang + k * Math.PI, 132 * bs, 5, MAG, "dot");
        }
        if (e.t > 10) e.leaving = true;
      } else {
        e.y += 110 * dt;
        if (e.y > AH + 40) e.dead = true;
      }
    } else if (e.kind === "split") {
      if (e.y < e.ty && !e.leaving) e.y += 95 * dt;
      else if (!e.leaving) {
        e.x = e.x0 + Math.sin(e.t * 1.1 + e.ph) * 40;
        e.fireT -= dt;
        if (e.fireT <= 0) {
          e.fireT = eFireRate(1.8);
          a = aimAt(e);
          for (var j = -1; j <= 1; j++)
            eb(e.x, e.y + 8, a + j * 0.26, 158 * bs, 5, TEAL, "dot");
        }
        if (e.t > 12) e.leaving = true;
      } else {
        e.y += 120 * dt;
        if (e.y > AH + 40) e.dead = true;
      }
    } else if (e.kind === "boss") {
      if (e.enter) {
        e.y += 110 * dt;
        if (e.y >= 132) {
          e.y = 132;
          e.enter = false;
        }
        return;
      }
      e.x = AW / 2 + Math.sin(e.t * 0.55) * 132;
      e.y = 132 + Math.sin(e.t * 0.9) * 13;
      var frac = e.hp / e.maxHp,
        rage = frac < 0.35 ? 1.4 : frac < 0.65 ? 1.15 : 1;
      e.patT += dt;
      if (e.patT > 5.6) {
        e.patT = 0;
        e.pat = (e.pat + 1) % 4;
        e.burst = 0;
      }
      e.fireT -= dt;
      if (e.pat === 0) {
        if (e.fireT <= 0) {
          e.fireT = eFireRate(0.085) / rage;
          e.ang += 0.42;
          for (var q = 0; q < 3; q++)
            eb(
              e.x,
              e.y + 20,
              e.ang + (q * TAU) / 3,
              142 * bs,
              5.5,
              VERM,
              "dot",
            );
        }
      } else if (e.pat === 1) {
        if (e.fireT <= 0) {
          a = aimAt(e);
          for (var w = -3; w <= 3; w++)
            eb(e.x, e.y + 24, a + w * 0.13, 196 * bs, 5, SUN, "dot");
          e.burst++;
          e.fireT = e.burst % 3 === 0 ? eFireRate(1.5) / rage : eFireRate(0.17);
        }
      } else if (e.pat === 2) {
        if (e.fireT <= 0) {
          e.fireT = eFireRate(1.25) / rage;
          var g1 = rint(1, 12),
            g2 = rint(1, 12);
          for (var c2 = 0; c2 < 15; c2++) {
            if (c2 === g1 || c2 === g2 || c2 === g1 + 1) continue;
            eb(
              24 + c2 * ((AW - 48) / 14),
              e.y + 30,
              Math.PI / 2,
              150 * bs,
              5.5,
              COBALT,
              "sq",
            );
          }
        }
      } else {
        if (e.fireT <= 0) {
          e.fireT = eFireRate(1.15) / rage;
          e.ang += 0.31;
          for (var r2 = 0; r2 < 16; r2++)
            eb(e.x, e.y + 16, e.ang + (r2 * TAU) / 16, 128 * bs, 5, MAG, "dot");
        }
      }
      if (frac < 0.5) {
        e.auxT = (e.auxT || 0) - dt;
        if (e.auxT <= 0) {
          e.auxT = eFireRate(2.6);
          for (var z = -1; z <= 1; z += 2)
            eb(
              e.x + z * 66,
              e.y + 10,
              aimAt(e) + z * 0.1,
              210 * bs,
              6,
              INK,
              "dot",
            );
        }
      }
    }
  }
  function update(dt) {
    var p = G.p,
      i,
      j,
      e,
      b;
    G.t += dt;
    G.feed = (G.feed + dt * 26) % 40;
    if (G.slowT > 0) {
      G.slowT -= dt;
      if (G.slowT <= 0) G.slow = 1;
    }
    if (p.inv > 0) p.inv -= dt;
    if (G.chainT > 0) {
      G.chainT -= dt;
      if (G.chainT <= 0) {
        G.chain = 0;
        G.mult = 1;
      }
    }

    var spd = moveSpd() * (p.focus ? 0.45 : 1);
    var px0 = p.x,
      py0 = p.y;
    var kx = 0,
      ky = 0,
      K = G.keys;
    if (K.left) kx -= 1;
    if (K.right) kx += 1;
    if (K.up) ky -= 1;
    if (K.down) ky += 1;
    if (kx || ky) {
      var l = Math.hypot(kx, ky);
      p.x += (kx / l) * spd * dt;
      p.y += (ky / l) * spd * dt;
      G.useKeys = true;
    } else if (G.tx !== null && !G.useKeys) {
      var dx = G.tx - p.x,
        dy = G.ty - p.y,
        d = Math.hypot(dx, dy);
      if (d > 0.6) {
        var mv = Math.min(d, spd * 2.0 * dt);
        p.x += (dx / d) * mv;
        p.y += (dy / d) * mv;
      }
    }
    p.x = clamp(p.x, 14, AW - 14);
    p.y = clamp(p.y, 44, AH - 26);
    if (
      Math.hypot(p.x - px0, p.y - py0) > 1.4 &&
      G.parts.length < 300 &&
      Math.random() < 0.7
    ) {
      G.parts.push({
        x: p.x + rnd(-3, 3),
        y: p.y + 9,
        vx: rnd(-14, 14),
        vy: rnd(30, 80),
        r: rnd(1.2, 2.6),
        life: 0.28,
        max: 0.28,
        col: COBALT,
      });
    }

    G.fireT -= dt;
    if (G.fireT <= 0) shoot();

    for (i = 0; i < G.bullets.length; i++) {
      b = G.bullets[i];
      if (b.h > 0) {
        var tg = nearest(b.x, b.y);
        if (tg) {
          var want = Math.atan2(tg.y - b.y, tg.x - b.x),
            cur = Math.atan2(b.vy, b.vx);
          var diff = ((want - cur + Math.PI * 3) % TAU) - Math.PI;
          var turn = clamp(diff, -2.4 * b.h * dt, 2.4 * b.h * dt);
          var na = cur + turn,
            sp = Math.hypot(b.vx, b.vy);
          b.vx = Math.cos(na) * sp;
          b.vy = Math.sin(na) * sp;
        }
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -20 || b.x < -20 || b.x > AW + 20 || b.y > AH + 20) {
        b.dead = true;
        continue;
      }
      for (j = 0; j < G.enemies.length; j++) {
        e = G.enemies[j];
        if (e.dead || e.y < -60) continue;
        if (hitE(e, b.x, b.y, b.r)) {
          e.hp -= b.dmg;
          e.flash = 1;
          b.dead = true;
          part(b.x, b.y, e.acc, 2, 70);
          if (e.hp <= 0) killE(e);
          break;
        }
      }
    }
    for (i = 0; i < G.enemies.length; i++) {
      e = G.enemies[i];
      if (!e.dead) updateEnemy(e, dt);
    }

    var gr = grazeR(),
      gotGraze = false;
    for (i = 0; i < G.eb.length; i++) {
      b = G.eb[i];
      b.t += dt;
      b.rot += dt * 3;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < -40 || b.x > AW + 40 || b.y < -60 || b.y > AH + 50) {
        b.dead = true;
        continue;
      }
      var ddx = b.x - p.x,
        ddy = b.y - p.y,
        dd = Math.hypot(ddx, ddy);
      if (dd < b.r + p.r) {
        if (p.inv <= 0) {
          b.dead = true;
          playerHit();
        }
        continue;
      }
      if (!b.grazed && dd < gr + b.r) {
        b.grazed = true;
        gotGraze = true;
        G.grazes++;
        G.pressure = Math.min(100, G.pressure + 1.8 * presGain());
        addScore(15 * G.mult * G.d.score);
        part(b.x, b.y, COBALT, 1, 40);
      }
    }
    if (gotGraze) Aud.graze();

    for (i = 0; i < G.enemies.length; i++) {
      e = G.enemies[i];
      if (!e.dead && e.y > 0 && hitE(e, p.x, p.y, p.r + 3) && p.inv <= 0) {
        playerHit();
        e.hp -= 25;
        e.flash = 1;
        if (e.hp <= 0) killE(e);
      }
    }

    var mr = magnetR();
    for (i = 0; i < G.motes.length; i++) {
      var m = G.motes[i];
      m.life -= dt;
      var mdx = p.x - m.x,
        mdy = p.y - m.y,
        md = Math.hypot(mdx, mdy);
      if (md < mr) {
        var pull = 520 * (1 - md / mr) + 120;
        m.vx += (mdx / md) * pull * dt;
        m.vy += (mdy / md) * pull * dt;
      } else {
        m.vy += 90 * dt;
      }
      m.vx *= 0.94;
      m.vy *= 0.94;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (md < 14) {
        m.dead = true;
        addScore(m.val * G.mult * G.d.score);
        G.pressure = Math.min(100, G.pressure + 0.35);
        part(m.x, m.y, SUN, 1, 40);
      } else if (m.life <= 0 || m.y > AH + 20) m.dead = true;
    }
    for (i = 0; i < G.parts.length; i++) {
      var q = G.parts[i];
      q.life -= dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.vx *= 0.93;
      q.vy *= 0.93;
      if (q.life <= 0) q.dead = true;
    }
    for (i = 0; i < G.pops.length; i++) {
      var pp = G.pops[i];
      pp.life -= dt;
      pp.y -= 32 * dt;
      if (pp.life <= 0) pp.dead = true;
    }
    for (i = 0; i < G.rings.length; i++) {
      var rg = G.rings[i];
      rg.life -= dt;
      rg.r += 900 * dt;
      if (rg.life <= 0) rg.dead = true;
    }
    compact(G.rings);

    G.waveTime += dt;
    while (G.queue.length && G.queue[0].t <= G.waveTime) spawn(G.queue.shift());

    if (
      G.state === "playing" &&
      !G.clearing &&
      G.queue.length === 0 &&
      G.enemies.length === 0 &&
      G.waveTime > 1.6
    ) {
      G.clearing = true;
      G.clearT = 1.35;
      var bonus = 300 + G.wave * 70,
        txt = "WAVE " + pad2(G.wave) + " CLEAR";
      if (!G.hitWave) {
        bonus += 500;
        G.clean++;
        txt = "CLEAN SHEET +500";
      }
      addScore(bonus * G.d.score);
      G.lastBonus = Math.round(bonus * G.d.score);
      banner(txt, "+" + fmt(G.lastBonus) + " POINTS");
      Aud.clear();
    }
    if (G.clearing && G.state === "playing") {
      G.clearT -= dt;
      if (G.clearT <= 0) {
        G.clearing = false;
        if (G.wave >= WAVES.length && !G.endless) endRun(true);
        else openDraft();
      }
    }

    compact(G.bullets);
    compact(G.eb);
    compact(G.enemies);
    compact(G.motes);
    compact(G.parts);
    compact(G.pops);
    G.shake *= Math.exp(-dt * 7);
    if (G.flashA > 0) G.flashA = Math.max(0, G.flashA - dt * 2.2);
    sctx.save();
    sctx.globalCompositeOperation = "destination-out";
    sctx.fillStyle = "rgba(0,0,0," + (0.16 * dt).toFixed(4) + ")";
    sctx.fillRect(0, 0, AW, AH);
    sctx.restore();
  }

  /* ================= render ================= */
  function mis(drawFn, col, ox, oy, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(ox, oy);
    ctx.fillStyle = col;
    ctx.strokeStyle = col;
    drawFn(true);
    ctx.restore();
    drawFn(false);
  }
  function drawPlayer() {
    var p = G.p;
    if (p.inv > 0 && Math.floor(G.t * 22) % 2 === 0 && p.inv < 2.0) return;
    var shape = function (ghost) {
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 15);
      ctx.lineTo(p.x + 11, p.y + 10);
      ctx.lineTo(p.x, p.y + 5);
      ctx.lineTo(p.x - 11, p.y + 10);
      ctx.closePath();
      if (ghost) {
        ctx.fill();
      } else {
        ctx.fillStyle = COBALT;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - 9);
        ctx.lineTo(p.x, p.y + 3);
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = PAPER;
        ctx.stroke();
      }
    };
    mis(shape, MAG, 2.6, -2, 0.5);
    if (p.shield > 0) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 19, 0, TAU);
      ctx.strokeStyle = TEAL;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (p.focus) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, grazeR(), 0, TAU);
      ctx.strokeStyle = "rgba(31,59,255,.45)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 1.6, 0, TAU);
    ctx.fillStyle = PAPER;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, TAU);
    ctx.fillStyle = VERM;
    ctx.fill();
  }
  function drawEnemy(e) {
    var f = e.flash > 0;
    if (e.kind === "boss") {
      var x = e.x,
        y = e.y,
        w = e.w,
        h = e.h;
      ctx.save();
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = MAG;
      rrect(ctx, x - w / 2 + 4, y - h / 2 - 3, w, h, 8);
      ctx.fill();
      ctx.restore();
      rrect(ctx, x - w / 2, y - h / 2, w, h, 8);
      ctx.fillStyle = f ? PAPER : e.col;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = PAPER;
      ctx.fillRect(x - w / 2 + 12, y - h / 2 + 12, w - 24, 16);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.strokeRect(x - w / 2 + 12, y - h / 2 + 12, w - 24, 16);
      ctx.fillStyle = INK;
      ctx.font = '700 9px "Space Mono", monospace';
      ctx.textAlign = "center";
      ctx.fillText(e.name, x, y - h / 2 + 24);
      for (var g = -1; g <= 1; g += 2) {
        var gx = x + g * 46,
          gy = y + 14;
        ctx.beginPath();
        ctx.arc(gx, gy, 15, 0, TAU);
        ctx.fillStyle = SUN;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(e.t * 2.4 * g);
        ctx.beginPath();
        for (var k = 0; k < 8; k++) {
          var a = (k * TAU) / 8;
          ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
          ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
        }
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = INK;
      ctx.fillRect(x - 26, y + 4, 52, 22);
      ctx.fillStyle = VERM;
      ctx.fillRect(x - 22, y + 8, 44 * (e.hp / e.maxHp), 14);
      ctx.textAlign = "left";
      var bw = AW - 72,
        bx = 36,
        by = 26;
      ctx.fillStyle = INK;
      ctx.fillRect(bx - 2, by - 2, bw + 4, 14);
      ctx.fillStyle = "#4a3f34";
      ctx.fillRect(bx, by, bw, 10);
      ctx.fillStyle = e.hp / e.maxHp < 0.35 ? SUN : VERM;
      ctx.fillRect(bx, by, bw * clamp(e.hp / e.maxHp, 0, 1), 10);
      ctx.fillStyle = INK;
      ctx.font = '700 9px "Space Mono", monospace';
      ctx.fillText(e.name, bx, by - 6);
      ctx.textAlign = "right";
      ctx.fillText(
        Math.max(0, Math.ceil(e.hp)) + " / " + Math.ceil(e.maxHp),
        bx + bw,
        by - 6,
      );
      ctx.textAlign = "left";
      return;
    }
    var col = f ? PAPER : e.col;
    if (e.kind === "drip") {
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = e.acc;
      ctx.beginPath();
      ctx.arc(e.x + 2.5, e.y - 2, e.r, 0, TAU);
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      ctx.moveTo(e.x, e.y - e.r * 1.7);
      ctx.quadraticCurveTo(
        e.x + e.r,
        e.y - e.r * 0.2,
        e.x + e.r,
        e.y + e.r * 0.25,
      );
      ctx.arc(e.x, e.y + e.r * 0.25, e.r, 0, Math.PI);
      ctx.quadraticCurveTo(e.x - e.r, e.y - e.r * 0.2, e.x, e.y - e.r * 1.7);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(e.x - 3, e.y - 1, 2.2, 0, TAU);
      ctx.fillStyle = PAPER;
      ctx.fill();
    } else if (e.kind === "stamp") {
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = e.acc;
      ctx.fillRect(e.x - e.r + 3, e.y - e.r - 3, e.r * 2, e.r * 2);
      ctx.restore();
      ctx.fillStyle = col;
      ctx.fillRect(e.x - e.r, e.y - e.r, e.r * 2, e.r * 2);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = INK;
      ctx.strokeRect(e.x - e.r, e.y - e.r, e.r * 2, e.r * 2);
      ctx.beginPath();
      ctx.moveTo(e.x - 8, e.y);
      ctx.lineTo(e.x + 8, e.y);
      ctx.moveTo(e.x, e.y - 8);
      ctx.lineTo(e.x, e.y + 8);
      ctx.moveTo(e.x - 6, e.y - 6);
      ctx.lineTo(e.x + 6, e.y + 6);
      ctx.moveTo(e.x + 6, e.y - 6);
      ctx.lineTo(e.x - 6, e.y + 6);
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
    } else if (e.kind === "roller") {
      var w2 = e.w,
        h2 = e.h;
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = e.acc;
      rrect(ctx, e.x - w2 / 2 + 4, e.y - h2 / 2 - 3, w2, h2, 10);
      ctx.fill();
      ctx.restore();
      rrect(ctx, e.x - w2 / 2, e.y - h2 / 2, w2, h2, 10);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.save();
      ctx.beginPath();
      rrect(ctx, e.x - w2 / 2, e.y - h2 / 2, w2, h2, 10);
      ctx.clip();
      ctx.strokeStyle = "rgba(242,232,216,.55)";
      ctx.lineWidth = 4;
      for (var s = -70; s < 80; s += 16) {
        var off = (e.t * 60) % 16;
        ctx.beginPath();
        ctx.moveTo(e.x + s + off, e.y - h2);
        ctx.lineTo(e.x + s + off - 12, e.y + h2);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = INK;
      ctx.fillRect(e.x - 9, e.y - h2 / 2 - 6, 18, 6);
    } else if (e.kind === "rosette") {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(e.ang * 0.6);
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = e.acc;
      for (var p2 = 0; p2 < 8; p2++) {
        var a2 = (p2 * TAU) / 8;
        ctx.beginPath();
        ctx.ellipse(
          Math.cos(a2) * 11 + 3,
          Math.sin(a2) * 11 - 3,
          9,
          6,
          a2,
          0,
          TAU,
        );
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = col;
      for (var p3 = 0; p3 < 8; p3++) {
        var a3 = (p3 * TAU) / 8;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a3) * 11, Math.sin(a3) * 11, 9, 6, a3, 0, TAU);
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = INK;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, 0, TAU);
      ctx.fillStyle = INK;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, TAU);
      ctx.fillStyle = VERM;
      ctx.fill();
      ctx.restore();
    } else if (e.kind === "split") {
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = e.acc;
      ctx.beginPath();
      for (var h3 = 0; h3 < 6; h3++) {
        var a4 = (h3 * TAU) / 6 - Math.PI / 2;
        var px2 = e.x + Math.cos(a4) * e.r + 3,
          py2 = e.y + Math.sin(a4) * e.r - 3;
        if (h3 === 0) ctx.moveTo(px2, py2);
        else ctx.lineTo(px2, py2);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      for (var h4 = 0; h4 < 6; h4++) {
        var a5 = (h4 * TAU) / 6 - Math.PI / 2;
        var px3 = e.x + Math.cos(a5) * e.r,
          py3 = e.y + Math.sin(a5) * e.r;
        if (h4 === 0) ctx.moveTo(px3, py3);
        else ctx.lineTo(px3, py3);
      }
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(e.x, e.y - e.r);
      ctx.lineTo(e.x, e.y + e.r);
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    if (e.maxHp > 20 && e.hp < e.maxHp) {
      var bw2 = e.rect ? e.w : e.r * 2;
      ctx.fillStyle = "rgba(20,16,13,.3)";
      ctx.fillRect(e.x - bw2 / 2, e.y - (e.rect ? e.h / 2 : e.r) - 9, bw2, 3);
      ctx.fillStyle = INK;
      ctx.fillRect(
        e.x - bw2 / 2,
        e.y - (e.rect ? e.h / 2 : e.r) - 9,
        bw2 * (e.hp / e.maxHp),
        3,
      );
    }
  }
  function render() {
    ctx.save();
    var sh = G.shake;
    if (sh > 0.4) ctx.translate(rnd(-sh, sh) * 0.5, rnd(-sh, sh) * 0.5);
    ctx.drawImage(paper, 0, 0, AW, AH);
    ctx.drawImage(stain, 0, 0, AW, AH);
    ctx.strokeStyle = "rgba(20,16,13,.05)";
    ctx.lineWidth = 1;
    for (var fy = -40; fy < AH; fy += 40) {
      var yy = fy + G.feed;
      ctx.beginPath();
      ctx.moveTo(10, yy);
      ctx.lineTo(AW - 10, yy);
      ctx.stroke();
    }
    var i, b, e;
    for (i = 0; i < G.motes.length; i++) {
      var m = G.motes[i],
        pulse = 1 + Math.sin(G.t * 9 + i) * 0.16;
      ctx.fillStyle = SUN;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 3.6 * pulse, 0, TAU);
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    for (i = 0; i < G.enemies.length; i++) {
      e = G.enemies[i];
      if (e.y > -90 && e.y < AH + 90) drawEnemy(e);
    }
    for (i = 0; i < G.bullets.length; i++) {
      b = G.bullets[i];
      ctx.fillStyle = "rgba(31,59,255,.45)";
      ctx.fillRect(b.x - 1.6 + 2.4, b.y - 7 - 2, 3.2, 14);
      ctx.fillStyle = INK;
      ctx.fillRect(b.x - 1.6, b.y - 7, 3.2, 14);
    }
    for (i = 0; i < G.eb.length; i++) {
      b = G.eb[i];
      if (b.kind === "sq") {
        var c = Math.cos(b.rot),
          s = Math.sin(b.rot),
          r = b.r + 1;
        ctx.beginPath();
        ctx.moveTo(b.x + (-r * c - -r * s), b.y + (-r * s + -r * c));
        ctx.lineTo(b.x + (r * c - -r * s), b.y + (r * s + -r * c));
        ctx.lineTo(b.x + (r * c - r * s), b.y + (r * s + r * c));
        ctx.lineTo(b.x + (-r * c - r * s), b.y + (-r * s + r * c));
        ctx.closePath();
        ctx.fillStyle = b.col;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r + 1.6, 0, TAU);
        ctx.fillStyle = INK;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, TAU);
        ctx.fillStyle = b.col;
        ctx.fill();
        if (b.grazed) {
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r + 3.4, 0, TAU);
          ctx.strokeStyle = "rgba(31,59,255,.5)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }
    if (G.state !== "over" || G.lives > 0) drawPlayer();
    for (i = 0; i < G.rings.length; i++) {
      var rg = G.rings[i];
      ctx.globalAlpha = clamp(rg.life / rg.max, 0, 1);
      ctx.strokeStyle = VERM;
      ctx.lineWidth = 6 * (rg.life / rg.max) + 1;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    for (i = 0; i < G.parts.length; i++) {
      var q = G.parts[i],
        al = clamp(q.life / q.max, 0, 1);
      ctx.globalAlpha = al;
      ctx.fillStyle = q.col;
      ctx.beginPath();
      ctx.arc(q.x, q.y, q.r * al, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = "center";
    ctx.font = '700 12px "Space Mono", monospace';
    for (i = 0; i < G.pops.length; i++) {
      var pp = G.pops[i];
      ctx.globalAlpha = clamp(pp.life / pp.max, 0, 1);
      ctx.fillStyle = PAPER;
      ctx.fillText(pp.txt, pp.x + 1, pp.y + 1);
      ctx.fillStyle = pp.col;
      ctx.fillText(pp.txt, pp.x, pp.y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = "left";
    ctx.restore();
    if (G.flashA > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.75, G.flashA);
      ctx.fillStyle = G.flashCol;
      ctx.fillRect(0, 0, AW, AH);
      ctx.restore();
    }
  }

  /* ================= HUD ================= */
  var els = {
    score: $("scoreVal"),
    best: $("bestVal"),
    waveNum: $("waveNum"),
    waveName: $("waveName"),
    waveTag: $("waveTag"),
    livesNum: $("livesNum"),
    mWave: $("mWave"),
    plateCount: $("plateCount"),
    plateList: $("plateList"),
    ticketNo: $("ticketNo"),
    beat: $("beatDot"),
  };
  var livesBoxes = document.querySelectorAll(".livesBox");
  var presFills = document.querySelectorAll(".presFill");
  var presPcts = document.querySelectorAll(".presPct");
  var bombBtns = document.querySelectorAll(".bombBtn");
  var bombFills = document.querySelectorAll(".bombFill");
  var multVals = document.querySelectorAll(".multVal");
  var chainFills = document.querySelectorAll(".chainFill");
  var shown = {
    score: -1,
    best: -1,
    wave: -1,
    lives: -1,
    pres: -1,
    mult: -1,
    plates: -1,
    bstate: "",
    beatHi: -1,
    chain: -1,
  };
  function plateChips(host, compactMode) {
    host.innerHTML = "";
    if (!G.plates.length) {
      host.innerHTML =
        '<div class="empty">No plates mounted yet. Clear a wave to change plates.</div>';
      return;
    }
    for (var i = 0; i < G.plates.length; i++) {
      var pl = G.plates[i],
        u = UMAP[pl.id];
      var d = document.createElement("div");
      d.className = compactMode ? "chip" : "plate";
      d.innerHTML =
        '<i style="background:' +
        u.col +
        '"></i><b>' +
        u.name +
        "</b>" +
        (compactMode ? "" : "<s>LV" + pl.lv + "</s>");
      host.appendChild(d);
    }
  }
  function syncHud(dt) {
    G.disp += (G.score - G.disp) * (1 - Math.exp(-dt * 12));
    if (Math.abs(G.score - G.disp) < 1) G.disp = G.score;
    var sv = Math.round(G.disp);
    if (sv !== shown.score) {
      shown.score = sv;
      els.score.textContent = fmt(sv);
    }
    var bv = bests[diffKey] || 0;
    if (bv !== shown.best) {
      shown.best = bv;
      els.best.textContent = fmt(bv);
      $("ticketBest").textContent = fmt(bv);
    }
    if (G.wave !== shown.wave) {
      shown.wave = G.wave;
      els.waveNum.textContent = pad2(G.wave);
      els.mWave.textContent = pad2(G.wave);
      els.waveName.textContent = G.waveName;
      els.waveTag.textContent = G.waveTag;
      els.ticketNo.textContent = "No." + pad2(G.wave);
    }
    if (G.lives !== shown.lives) {
      shown.lives = G.lives;
      els.livesNum.textContent = G.lives;
      for (var i = 0; i < livesBoxes.length; i++) {
        var host = livesBoxes[i];
        host.innerHTML = "";
        for (var j = 0; j < G.maxLives; j++) {
          var s = document.createElement("span");
          s.className = "sheet" + (j < G.lives ? "" : " lost");
          host.appendChild(s);
        }
      }
    }
    var pr = Math.round(G.pressure);
    if (pr !== shown.pres || G.state !== shown.bstate) {
      shown.pres = pr;
      shown.bstate = G.state;
      for (var k = 0; k < presFills.length; k++) {
        presFills[k].style.width = pr + "%";
        presFills[k].classList.toggle("ready", pr >= 100);
      }
      for (var k2 = 0; k2 < presPcts.length; k2++)
        presPcts[k2].textContent = pr >= 100 ? "READY" : pr + "%";
      for (var k3 = 0; k3 < bombFills.length; k3++)
        bombFills[k3].style.width = pr + "%";
      for (var k4 = 0; k4 < bombBtns.length; k4++)
        bombBtns[k4].disabled = !(pr >= 100 && G.state === "playing");
    }
    if (G.mult !== shown.mult) {
      shown.mult = G.mult;
      for (var m = 0; m < multVals.length; m++)
        multVals[m].textContent = "x" + G.mult;
    }
    var cw = Math.round(clamp(G.chainT / 3, 0, 1) * 100);
    if (cw !== shown.chain) {
      shown.chain = cw;
      for (var cf = 0; cf < chainFills.length; cf++)
        chainFills[cf].style.width = cw + "%";
    }
    if (G.plates.length !== shown.plates) {
      shown.plates = G.plates.length;
      els.plateCount.textContent = G.plates.length;
      plateChips(els.plateList, false);
    }
    Aud.beat = Math.max(0, Aud.beat - dt * 4.5);
    els.beat.style.transform =
      "scale(" + (0.6 + Aud.beat * 0.65).toFixed(3) + ")";
    var bh = Aud.beat > 0.4 ? 1 : 0;
    if (bh !== shown.beatHi) {
      shown.beatHi = bh;
      els.beat.style.background = bh ? "var(--verm)" : "var(--sun)";
    }
  }

  /* ================= flow ================= */
  var bannerTimer = 0,
    warnTimer = 0,
    toastTimer = 0;
  function banner(t, s) {
    $("bannerT").textContent = t;
    $("bannerS").textContent = s;
    var el = $("banner");
    el.classList.remove("on");
    void el.offsetWidth;
    el.classList.add("on");
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(function () {
      el.classList.remove("on");
    }, 1900);
  }
  function warn(t) {
    $("warnT").textContent = t;
    var el = $("warnbar");
    el.classList.remove("on");
    void el.offsetWidth;
    el.classList.add("on");
    clearTimeout(warnTimer);
    warnTimer = setTimeout(function () {
      el.classList.remove("on");
    }, 2600);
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
    ov("draft", false);
    ov("pause", false);
    ov("result", false);
  }

  function startWave(n) {
    G.wave = n;
    G.waveTime = 0;
    G.queue = buildQueue(n);
    G.hitWave = false;
    G.clearing = false;
    G.boss = null;
    G.p.shield = G.upg.shield;
    var def = waveDef(n);
    G.waveName = def.name;
    G.waveTag = def.tag;
    Aud.intensity = n;
    setState("playing");
    banner("WAVE " + pad2(n), def.name);
    if (def.boss) {
      warn("WARNING · " + def.boss.name);
      Aud.warn();
    }
  }
  function startRun() {
    Aud.unlock();
    Aud.ui();
    runNo++;
    store("inkfall.runno", runNo);
    G = newRun();
    sctx.clearRect(0, 0, AW, AH);
    shown = {
      score: -1,
      best: -1,
      wave: -1,
      lives: -1,
      pres: -1,
      mult: -1,
      plates: -1,
      bstate: "",
      beatHi: -1,
      chain: -1,
    };
    closeOv();
    $("poster").classList.add("away");
    $("btnPause").dataset.paused = "false";
    $("reportNo").textContent = "No." + String(1000 + runNo).slice(1);
    startWave(1);
    layout();
  }
  function openDraft() {
    setState("draft");
    var pool = [],
      i;
    for (i = 0; i < UPG.length; i++) {
      var u = UPG[i];
      if (u.id === "sheet") {
        if (G.lives < G.maxLives) pool.push(u);
        continue;
      }
      if (u.id === "cash") {
        continue;
      }
      if ((G.upg[u.id] || 0) < u.max) pool.push(u);
    }
    for (i = pool.length - 1; i > 0; i--) {
      var j = rint(0, i),
        t = pool[i];
      pool[i] = pool[j];
      pool[j] = t;
    }
    var picks = pool.slice(0, 3);
    while (picks.length < 3) picks.push(UMAP.cash);
    if (G.lives < G.maxLives && Math.random() < 0.5) {
      var hasSheet = false;
      for (var q2 = 0; q2 < picks.length; q2++)
        if (picks[q2].id === "sheet") hasSheet = true;
      if (!hasSheet) picks[picks.length - 1] = UMAP.sheet;
    }
    G.draftPicks = picks;
    var host = $("draftCards");
    host.innerHTML = "";
    for (i = 0; i < picks.length; i++) {
      (function (idx, u) {
        var lv = G.upg[u.id] || 0;
        var b = document.createElement("button");
        b.className = "pcard";
        var pips = "";
        if (u.max < 90) {
          for (var k = 0; k < u.max; k++)
            pips += '<i class="' + (k < lv ? "on" : "") + '"></i>';
        } else pips = '<i class="on"></i>';
        b.innerHTML =
          '<div class="swatch" style="background:' +
          u.col +
          ";color:" +
          txtOn(u.col) +
          '"><i>' +
          (idx + 1) +
          "</i><s>" +
          (u.max < 90 ? "LV " + lv + " / " + u.max : "INSTANT") +
          "</s></div>" +
          '<div class="ptxt"><b>' +
          u.name +
          "</b><span>" +
          u.desc +
          '</span><div class="pips">' +
          pips +
          "</div></div>";
        b.addEventListener("click", function (ev) {
          ev.stopPropagation();
          pickPlate(idx);
        });
        host.appendChild(b);
      })(i, picks[i]);
    }
    $("draftNext").textContent =
      "NEXT: WAVE " + pad2(G.wave + 1) + " · " + waveDef(G.wave + 1).name;
    $("draftBonus").textContent = "+" + fmt(G.lastBonus || 0);
    ov("draft", true);
  }
  function pickPlate(i) {
    if (G.state !== "draft") return;
    var u = G.draftPicks[i];
    if (!u) return;
    Aud.pick();
    if (u.id === "sheet") {
      G.lives = Math.min(G.maxLives, G.lives + 1);
    } else if (u.id === "cash") {
      addScore(2500);
    } else {
      G.upg[u.id] = (G.upg[u.id] || 0) + 1;
      var found = false;
      for (var k = 0; k < G.plates.length; k++)
        if (G.plates[k].id === u.id) {
          G.plates[k].lv = G.upg[u.id];
          found = true;
        }
      if (!found) G.plates.push({ id: u.id, lv: G.upg[u.id] });
      if (u.id === "shield") G.p.shield = G.upg.shield;
    }
    toast(u.name + " MOUNTED");
    ov("draft", false);
    startWave(G.wave + 1);
  }
  function endRun(won) {
    if (G.ended) return;
    G.ended = true;
    setState(won ? "win" : "over");
    G.slow = 0.4;
    G.slowT = 1.2;
    var sc = Math.round(G.score);
    var isBest = sc > (bests[diffKey] || 0);
    if (isBest) {
      bests[diffKey] = sc;
      store("inkfall.best", bests);
    }
    lastRun = { score: sc, wave: G.wave, diff: diffKey };
    store("inkfall.last", lastRun);
    $("resTitle").textContent = won ? "EDITION COMPLETE" : "SHEET JAMMED";
    $("resTitle").className = "stitle " + (won ? "teal" : "verm");
    $("resLede").textContent = won
      ? "All twelve waves printed and the final press is scrap. The edition is finished — take it to a second, endless edition or run the job again."
      : "The press took your last sheet at wave " +
        G.wave +
        ". The ink you left behind is your print.";
    $("resRank").innerHTML = "RANK<b>" + rankFor(sc) + "</b>";
    $("resScore").textContent = fmt(sc);
    $("resBest").textContent = fmt(bests[diffKey] || 0);
    $("resWave").textContent = G.wave + (G.endless ? " (ENDLESS)" : " / 12");
    $("resKills").textContent = fmt(G.kills);
    $("resGraze").textContent = fmt(G.grazes);
    $("resChain").textContent = G.maxChain;
    $("resClean").textContent = G.clean;
    $("resDiff").textContent = G.d.label;
    $("resNew").style.display = isBest ? "block" : "none";
    $("btnEndless").style.display = won ? "inline-flex" : "none";
    plateChips($("resPlates"), true);
    if (won) {
      Aud.win();
    } else {
      Aud.over();
      stainSplat(G.p.x, G.p.y, 90, VERM, 0.34);
      part(G.p.x, G.p.y, VERM, 60, 300);
    }
    setTimeout(function () {
      if (G.state === "over" || G.state === "win") ov("result", true);
    }, 820);
  }
  function goEndless() {
    if (G.state !== "win") return;
    G.endless = true;
    G.ended = false;
    ov("result", false);
    openDraft();
  }
  function pauseGame() {
    if (G.state !== "playing") return;
    setState("paused");
    $("pauseScore").textContent = fmt(G.score);
    $("pauseLives").textContent = G.lives;
    $("pauseGraze").textContent = fmt(G.grazes);
    $("pauseWave").textContent = "WAVE " + pad2(G.wave);
    plateChips($("pausePlates"), true);
    $("btnPause").dataset.paused = "true";
    ov("pause", true);
    Aud.ui();
  }
  function resumeGame() {
    if (G.state !== "paused") return;
    setState("playing");
    $("btnPause").dataset.paused = "false";
    ov("pause", false);
    Aud.ui();
    if (Aud.ctx) Aud.next = Aud.ctx.currentTime + 0.05;
  }
  function toMenu() {
    Aud.ui();
    closeOv();
    setState("menu");
    $("poster").classList.remove("away");
    $("btnPause").dataset.paused = "false";
    refreshTicket();
  }
  function refreshTicket() {
    $("ticketBest").textContent = fmt(bests[diffKey] || 0);
    $("ticketLast").textContent = lastRun
      ? fmt(lastRun.score) + " / W" + lastRun.wave
      : "—";
    $("ticketRank").textContent = lastRun
      ? rankFor(lastRun.score)
      : "UNPRINTED";
  }
  function setDiff(k) {
    if (!DIFF[k]) return;
    diffKey = k;
    store("inkfall.diff", k);
    var b = $("swatches").querySelectorAll(".sw");
    for (var i = 0; i < b.length; i++)
      b[i].setAttribute(
        "aria-pressed",
        b[i].dataset.diff === k ? "true" : "false",
      );
    shown.best = -1;
    refreshTicket();
    Aud.ui();
  }
  function toggleMute() {
    Aud.unlock();
    Aud.setMuted(!Aud.muted);
    store("inkfall.muted", Aud.muted);
    var on = Aud.muted ? "false" : "true";
    $("btnSound").dataset.on = on;
    $("btnSound2").dataset.on = on;
    $("btnSound").setAttribute(
      "aria-label",
      Aud.muted ? "Unmute sound" : "Mute sound",
    );
    $("btnSound2").setAttribute(
      "aria-label",
      Aud.muted ? "Unmute sound" : "Mute sound",
    );
    if (!Aud.muted) Aud.ui();
  }
  function savePrint() {
    var c = document.createElement("canvas");
    c.width = AW * 2;
    c.height = AH * 2;
    var x = c.getContext("2d");
    x.setTransform(2, 0, 0, 2, 0, 0);
    x.drawImage(paper, 0, 0, AW, AH);
    x.drawImage(stain, 0, 0, AW, AH);
    x.fillStyle = INK;
    x.fillRect(20, 40, AW - 40, 54);
    x.fillStyle = PAPER;
    x.font = '400 22px "Archivo Black", sans-serif';
    x.fillText("INKFALL", 34, 76);
    x.font = '400 9px "Space Mono", monospace';
    x.fillStyle = SUN;
    x.textAlign = "right";
    x.fillText("JOB REPORT · " + G.d.label, AW - 34, 64);
    x.fillStyle = PAPER;
    x.fillText("WAVE " + G.wave + " · " + rankFor(G.score), AW - 34, 80);
    x.textAlign = "left";
    x.fillStyle = INK;
    x.font = '400 46px "Archivo Black", sans-serif';
    x.fillText(fmt(G.score), 34, 160);
    x.font = '400 10px "Space Mono", monospace';
    x.fillStyle = "#3a322b";
    var rows = [
      ["PLATES PULLED", G.kills],
      ["GRAZES", G.grazes],
      ["LONGEST RUN", G.maxChain],
      ["CLEAN SHEETS", G.clean],
      ["SPLATTERS", G.bombs],
    ];
    for (var i = 0; i < rows.length; i++) {
      var yy = 190 + i * 20;
      x.fillStyle = "#3a322b";
      x.fillText(rows[i][0], 34, yy);
      x.fillStyle = INK;
      x.textAlign = "right";
      x.fillText(String(rows[i][1]), AW - 34, yy);
      x.textAlign = "left";
    }
    x.strokeStyle = VERM;
    x.lineWidth = 3;
    x.strokeRect(28, 110, AW - 56, 180);
    x.fillStyle = VERM;
    x.font = '700 10px "Space Mono", monospace';
    x.fillText(
      "THIS SHEET WAS PRINTED BY PLAY. EACH RUN LEAVES DIFFERENT INK.",
      34,
      AH - 60,
    );
    try {
      var a = document.createElement("a");
      a.href = c.toDataURL("image/png");
      a.download = "inkfall-print-" + Math.round(G.score) + ".png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast("PRINT SAVED");
    } catch (err) {
      toast("SAVE BLOCKED BY BROWSER");
    }
  }

  /* ================= input ================= */
  function pointerPos(ev) {
    var r = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - r.left) / (r.width / AW),
      y: (ev.clientY - r.top) / (r.height / AH),
    };
  }
  var dragging = false;
  canvas.addEventListener("pointerdown", function (ev) {
    Aud.unlock();
    if (G.state !== "playing") return;
    dragging = true;
    G.useKeys = false;
    try {
      canvas.setPointerCapture(ev.pointerId);
    } catch (e) {}
    var p = pointerPos(ev);
    G.tx = clamp(p.x, 14, AW - 14);
    G.ty = clamp(p.y - (ev.pointerType === "touch" ? 46 : 0), 44, AH - 26);
    ev.preventDefault();
  });
  canvas.addEventListener("pointermove", function (ev) {
    if (G.state !== "playing") return;
    if (ev.pointerType !== "touch" && !dragging) {
      var p0 = pointerPos(ev);
      if (p0.x < -10 || p0.x > AW + 10 || p0.y < -10 || p0.y > AH + 10) return;
      G.useKeys = false;
      G.tx = clamp(p0.x, 14, AW - 14);
      G.ty = clamp(p0.y, 44, AH - 26);
      return;
    }
    if (!dragging) return;
    var p = pointerPos(ev);
    G.useKeys = false;
    G.tx = clamp(p.x, 14, AW - 14);
    G.ty = clamp(p.y - (ev.pointerType === "touch" ? 46 : 0), 44, AH - 26);
  });
  function endDrag(ev) {
    dragging = false;
    try {
      canvas.releasePointerCapture(ev.pointerId);
    } catch (e) {}
  }
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("contextmenu", function (ev) {
    ev.preventDefault();
    if (G.state === "playing") fireBomb();
  });
  window.addEventListener("keydown", function (ev) {
    var k = ev.key;
    if (k === "Shift") {
      G.p.focus = true;
    }
    if (k === " " || k === "Spacebar") {
      ev.preventDefault();
      if (G.state === "playing") fireBomb();
      else if (G.state === "menu") startRun();
      else if (G.state === "over" || G.state === "win") startRun();
      return;
    }
    if (k === "1" || k === "2" || k === "3") {
      if (G.state === "draft") pickPlate(parseInt(k, 10) - 1);
      return;
    }
    if (k === "ArrowLeft" || k === "a" || k === "A") {
      G.keys.left = true;
      G.useKeys = true;
      ev.preventDefault();
    }
    if (k === "ArrowRight" || k === "d" || k === "D") {
      G.keys.right = true;
      G.useKeys = true;
      ev.preventDefault();
    }
    if (k === "ArrowUp" || k === "w" || k === "W") {
      G.keys.up = true;
      G.useKeys = true;
      ev.preventDefault();
    }
    if (k === "ArrowDown" || k === "s" || k === "S") {
      G.keys.down = true;
      G.useKeys = true;
      ev.preventDefault();
    }
    if (k === "p" || k === "P" || k === "Escape") {
      if (G.state === "playing") pauseGame();
      else if (G.state === "paused") resumeGame();
    }
    if (k === "r" || k === "R") {
      if (G.state !== "menu") startRun();
    }
    if (k === "m" || k === "M") {
      toggleMute();
    }
    if (k === "Enter" && G.state === "menu") startRun();
  });
  window.addEventListener("keyup", function (ev) {
    var k = ev.key;
    if (k === "Shift") G.p.focus = false;
    if (k === "ArrowLeft" || k === "a" || k === "A") G.keys.left = false;
    if (k === "ArrowRight" || k === "d" || k === "D") G.keys.right = false;
    if (k === "ArrowUp" || k === "w" || k === "W") G.keys.up = false;
    if (k === "ArrowDown" || k === "s" || k === "S") G.keys.down = false;
  });
  window.addEventListener("blur", function () {
    G.keys = {};
    G.p.focus = false;
    dragging = false;
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && G.state === "playing") pauseGame();
  });
  function bind(id, fn) {
    var e = $(id);
    e.addEventListener("click", function (ev) {
      ev.stopPropagation();
      fn();
      e.blur();
    });
  }
  bind("btnStart", startRun);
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
  bind("btnMenu", toMenu);
  bind("btnSave", savePrint);
  bind("btnEndless", goEndless);
  bind("btnSound", toggleMute);
  bind("btnSound2", toggleMute);
  (function () {
    var bs = document.querySelectorAll(".bombBtn");
    for (var i = 0; i < bs.length; i++)
      bs[i].addEventListener("click", function (ev) {
        ev.stopPropagation();
        fireBomb();
        this.blur();
      });
    var sw = $("swatches").querySelectorAll(".sw");
    for (var j = 0; j < sw.length; j++) {
      (function (b) {
        b.addEventListener("click", function (ev) {
          ev.stopPropagation();
          setDiff(b.dataset.diff);
          b.blur();
        });
      })(sw[j]);
    }
    var fb = $("btnFocus");
    var on = function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      G.p.focus = true;
      fb.classList.add("act");
    };
    var off = function () {
      G.p.focus = false;
      fb.classList.remove("act");
    };
    fb.addEventListener("pointerdown", on);
    fb.addEventListener("pointerup", off);
    fb.addEventListener("pointerleave", off);
    fb.addEventListener("pointercancel", off);
  })();

  /* ================= boot ================= */
  (function marquee() {
    var txt =
      "<span>GRAZE WET INK TO BUILD PRESSURE <em>&#9679;</em> SPACE RELEASES THE SPLATTER <em>&#9679;</em> 12 WAVES <em>&#9679;</em> 3 BOSSES <em>&#9679;</em> 11 PLATES <em>&#9679;</em> EVERY RUN PRINTS A DIFFERENT SHEET <em>&#9679;</em> </span>";
    $("mtrack").innerHTML = txt + txt;
  })();
  bakePaper();
  G = newRun();
  setDiff(diffKey);
  refreshTicket();
  $("btnSound").dataset.on = Aud.muted ? "false" : "true";
  $("btnSound2").dataset.on = Aud.muted ? "false" : "true";
  $("reportNo").textContent = "No." + String(1000 + runNo).slice(1);
  layout();
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function () {
      layout();
    });
    ro.observe(bed);
  }
  window.addEventListener("resize", layout);
  window.addEventListener("orientationchange", function () {
    setTimeout(layout, 200);
  });

  var last = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    if (!last) last = ts;
    var dt = (ts - last) / 1000;
    last = ts;
    if (!(dt > 0)) dt = 0.016;
    if (dt > 0.05) dt = 0.05;
    if (G.state === "playing") {
      update(dt * G.slow);
      Aud.schedule();
    } else if (G.state === "over" || G.state === "win") {
      G.t += dt;
      if (G.slowT > 0) {
        G.slowT -= dt;
        if (G.slowT <= 0) G.slow = 1;
      }
      for (var i = 0; i < G.parts.length; i++) {
        var q = G.parts[i];
        q.life -= dt;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.vx *= 0.93;
        q.vy *= 0.93;
        if (q.life <= 0) q.dead = true;
      }
      for (var j = 0; j < G.pops.length; j++) {
        var pp = G.pops[j];
        pp.life -= dt;
        pp.y -= 32 * dt;
        if (pp.life <= 0) pp.dead = true;
      }
      compact(G.parts);
      compact(G.pops);
      G.shake *= Math.exp(-dt * 7);
      if (G.flashA > 0) G.flashA = Math.max(0, G.flashA - dt * 2.2);
    }
    render();
    syncHud(dt);
  }
  requestAnimationFrame(loop);
})();
