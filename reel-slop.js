/* REEL SLOP — game 07: one-button tension fishing inside the vat.
   Load after reel-slop.html; standalone, no dependencies. */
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

  /* ---------- content ---------- */

  var CATCHES = [
    {
      n: "RUBBER DUCK",
      f: "It has seen things. It is paying restitution.",
      r: 0,
      p: 8,
    },
    {
      n: "ONE SOCK",
      f: "The other one is still out there. It knows.",
      r: 0,
      p: 5,
    },
    {
      n: "LOADING ICON",
      f: "Ninety-nine percent. It has been ninety-nine percent since 2021.",
      r: 0,
      p: 7,
    },
    {
      n: "UNREAD EMAILS",
      f: "47,281 and counting. They have unionized.",
      r: 0,
      p: 9,
    },
    { n: "DMV TOKEN", f: "Now serving number: never.", r: 0, p: 5 },
    {
      n: "HALF A SANDWICH",
      f: "From 2019. It has developed opinions.",
      r: 0,
      p: 6,
    },
    {
      n: "PASSWORD HINT",
      f: "It says \u201cthe usual\u201d. It is never the usual.",
      r: 0,
      p: 8,
    },
    {
      n: "BATTERIES (USED)",
      f: "Almost dead, like the will to log off.",
      r: 0,
      p: 5,
    },
    { n: "SMALL REGRET", f: "Weighs approximately one burp.", r: 0, p: 10 },
    { n: "AUTOPLAY", f: "It followed you home. It seems content.", r: 0, p: 9 },
    {
      n: "AN UNSEEABLE EMAIL",
      f: "Subject: RE: RE: RE: your account",
      r: 0,
      p: 8,
    },
    {
      n: "THE MEETING",
      f: "It could have been an email. Instead, it was a fish.",
      r: 0,
      p: 8,
    },
    { n: "A REAL HOBBY", f: "It was in the vat the whole time.", r: 1, p: 32 },
    {
      n: "CANNED AIR, ARTISANAL",
      f: "Notes of yesterday. Finish: regret.",
      r: 1,
      p: 28,
    },
    {
      n: "A CATCH-22",
      f: "If you are reading this, you are inside it.",
      r: 1,
      p: 35,
    },
    {
      n: "LEFTOVER MONDAY",
      f: "Reheated three times. Still coming.",
      r: 1,
      p: 30,
    },
    {
      n: "LEFTOVER MONDAY AGAIN",
      f: "It asked for seconds. You asked for it to stop.",
      r: 1,
      p: 29,
    },
    { n: "SENTIENT MEME", f: "It remembers you scrolling past.", r: 1, p: 33 },
    {
      n: "GLUTEN-FREE SORROW",
      f: "Same taste. Fewer consequences.",
      r: 1,
      p: 28,
    },
    {
      n: "THE GROUP CHAT",
      f: "1,204 unread. 0 useful. 10/10 would lurk.",
      r: 1,
      p: 33,
    },
    {
      n: "THE ALGORITHM",
      f: "It found you. It is proud of you. Run.",
      r: 1,
      p: 38,
    },
    {
      n: "THE ORIGINAL RECIPE",
      f: "Written on a napkin. The napkin is gone.",
      r: 2,
      p: 140,
    },
    {
      n: "A FRIEND (UNOPENED)",
      f: "Handle with care. Do not shake well.",
      r: 2,
      p: 160,
    },
    {
      n: "TOUCH GRASS (EXOTIC)",
      f: "Caught in the wild. Keep away from sunlight.",
      r: 2,
      p: 180,
    },
    { n: "ONE (1) GOOD IDEA", f: "Slight dampness expected.", r: 2, p: 150 },
    {
      n: "SILENCE, 2019 EDITION",
      f: "Limited run. No notifications included.",
      r: 2,
      p: 165,
    },
    {
      n: "AN HONEST REVIEW",
      f: "Five stars. No notes. Deeply suspicious.",
      r: 2,
      p: 155,
    },
    {
      n: "A COMPLETE THOUGHT",
      f: "It began with \u201cI\u201d and ended with a period.",
      r: 2,
      p: 165,
    },
    { n: "THE LAST HUMAN", f: "Please do not tap the glass.", r: 3, p: 600 },
    {
      n: "SENSIBLE FOOTWEAR",
      f: "Found in the wild. The wild is a vat.",
      r: 3,
      p: 520,
    },
    {
      n: "PEACE AND QUIET",
      f: "Do not shake. Do not open. Do not breathe.",
      r: 3,
      p: 700,
    },
    {
      n: "THE OFF SWITCH",
      f: "Rumored to exist. This proves it exists.",
      r: 3,
      p: 650,
    },
    {
      n: "A PLAN THAT WORKED",
      f: "Documented. Verified. Deeply suspicious.",
      r: 3,
      p: 560,
    },
    {
      n: "GRAVITY (THE REAL ONE)",
      f: "Heavier than the internet. Works everywhere.",
      r: 3,
      p: 620,
    },
  ];

  var RAR = [
    { n: "COMMON", c: "#9adcc8" },
    { n: "UNCOMMON", c: "#19ffd0" },
    { n: "RARE", c: "#ff3df0" },
    { n: "LEGENDARY", c: "#ffb43d" },
  ];

  var BANDS = [
    { n: "SHALLOWS", w: [72, 21, 6, 1], mult: 1 },
    { n: "MIDDLE WATER", w: [46, 31, 18, 5], mult: 1.5 },
    { n: "THE DEEP", w: [22, 32, 31, 15], mult: 2.2 },
  ];

  var DIFFS = {
    chum: {
      k: "chum",
      lines: 4,
      biteWin: 1.05,
      chargeSpd: 0.9,
      holdT: 12,
      runT: 44,
      restT: 42,
      reel: 17,
      slack: 7,
      warn: 0.6,
      runMul: 1,
      runRate: 0.55,
    },
    bait: {
      k: "bait",
      lines: 3,
      biteWin: 0.8,
      chargeSpd: 1.1,
      holdT: 15,
      runT: 58,
      restT: 36,
      reel: 16,
      slack: 8,
      warn: 0.5,
      runMul: 1.15,
      runRate: 0.75,
    },
    legend: {
      k: "legend",
      lines: 3,
      biteWin: 0.6,
      chargeSpd: 1.35,
      holdT: 18,
      runT: 74,
      restT: 30,
      reel: 15,
      slack: 9,
      warn: 0.42,
      runMul: 1.3,
      runRate: 0.95,
    },
  };

  var ZING = {
    snap: [
      "LINE: 1 — DIGNITY: 0.",
      "THE SLOP KEEPS ITS SECRETS. AND YOUR HOOK.",
      "IT DIDN'T EVEN PUT UP A FIGHT. THE LINE JUST QUIT.",
    ],
    slack: [
      "IT WOBBALED FREE. CLASSIC.",
      "TOO MUCH REST. IT WENT BACK TO ITS LIFE.",
      "GONE. JUST A LINE AND A LESSON.",
    ],
    spook: [
      "YOU SPOOKED IT. IT JUDGED YOU.",
      "TOO EARLY. THE VAT WAITS FOR NO ONE.",
    ],
    early: [
      "NOTHING HAS BITTEN. EXCEPT REGRET.",
      "YOUR LINE LANDED AT YOUR FEET. THE VAT IS EMBARRASSED FOR YOU.",
    ],
    miss: [
      "IT TOOK THE BAIT AND LEFT. RUDE.",
      "SOMETHING GOT YOUR NUMBER. IT WON'T CALL.",
    ],
    bite: ["IT BITES. HIT IT.", "SOMETHING'S ON. SET THE HOOK."],
    nibble: ["A NIBBLE. PROBABLY NOTHING. PROBABLY."],
    rare: [
      "THE DEEP GIVES. THE DEEP ALWAYS GIVES.",
      "A RARE ONE. THE BUCKET GLOWS.",
    ],
    legend: [
      "THE VAT FALLS SILENT. RESPECTFULLY.",
      "A LEGENDARY CATCH. THE DUCK IS TAKING NOTES.",
    ],
  };

  var RESULT_LEDE = [
    "The bucket holds what the bucket holds.",
    "Somewhere in the vat, a duck laughs at you.",
    "You gave the deep everything. The deep gave receipts.",
    "The lines are gone. The regrets are permanent.",
    "Nature called. It was the algorithm. You went anyway.",
  ];

  /* ---------- audio (procedural, no assets) ---------- */

  var Snd = {
    ctx: null,
    master: null,
    noiseBuf: null,
    muted: load("reelslop.muted", false) === true,

    unlock: function () {
      if (!this.ctx) {
        try {
          var AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          this.ctx = new AC();
          this.master = this.ctx.createGain();
          this.master.gain.value = 0.5;
          this.master.connect(this.ctx.destination);
          var len = Math.floor(this.ctx.sampleRate * 1);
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

    tone: function (f, f2, dur, vol, type, delay) {
      if (!this.ok()) return;
      var t0 = this.ctx.currentTime + (delay || 0);
      var o = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(Math.max(1, f), t0);
      if (f2)
        o.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t0 + dur);
      g.gain.setValueAtTime(Math.max(0.0002, vol), t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(this.master);
      o.start(t0);
      o.stop(t0 + dur + 0.03);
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
      src.stop(t0 + dur + 0.03);
    },

    ui: function () {
      this.tone(660, 880, 0.06, 0.05, "square");
    },
    cast: function () {
      this.nz(0.35, 0.13, 1200, 300, "bandpass", 1);
    },
    plop: function () {
      this.tone(520, 140, 0.14, 0.13, "sine");
      this.nz(0.12, 0.09, 2400, 600, "bandpass", 0.8);
    },
    nibble: function () {
      this.tone(1250, 900, 0.045, 0.06, "square");
    },
    bite: function () {
      this.tone(880, 880, 0.07, 0.12, "square");
      this.tone(1320, 1320, 0.09, 0.12, "square", 0.09);
    },
    hook: function () {
      this.tone(220, 90, 0.12, 0.15, "sawtooth");
      this.nz(0.08, 0.09, 900, 300, "bandpass", 1);
    },
    reelClick: function () {
      this.tone(1500, 1150, 0.016, 0.02, "square");
    },
    strain: function () {
      this.tone(110, 82, 0.14, 0.05, "sawtooth");
    },
    warn: function () {
      this.tone(520, 520, 0.05, 0.09, "square");
      this.tone(520, 520, 0.05, 0.09, "square", 0.1);
    },
    snap: function () {
      this.nz(0.25, 0.28, 3000, 200, "bandpass", 0.7);
      this.tone(180, 50, 0.3, 0.18, "square");
      this.tone(70, 40, 0.22, 0.22, "sine", 0.02);
    },
    slack: function () {
      this.tone(330, 110, 0.5, 0.08, "sawtooth");
    },
    spook: function () {
      this.tone(160, 90, 0.12, 0.07, "sawtooth");
      this.nz(0.1, 0.05, 500, 200, "bandpass", 1);
    },
    land: function (r) {
      var self = this;
      var notes = [523, 659, 784];
      if (r >= 1) notes.push(1046);
      if (r >= 2) notes.push(1318);
      for (var i = 0; i < notes.length; i++) {
        (function (idx) {
          self.tone(notes[idx], 0, 0.09, 0.09, "square", idx * 0.085);
        })(i);
      }
      if (r === 3) {
        this.tone(392, 0, 0.1, 0.1, "square", 0.5);
        this.tone(523, 0, 0.1, 0.1, "square", 0.6);
        this.tone(659, 0, 0.14, 0.11, "square", 0.7);
        this.tone(1046, 0, 0.3, 0.12, "square", 0.82);
        this.tone(98, 0, 0.5, 0.18, "sine", 0.5);
        this.nz(0.5, 0.05, 4000, 8000, "bandpass", 2, 0.82);
      }
    },
    record: function () {
      this.tone(523, 1046, 0.3, 0.11, "triangle");
      this.tone(784, 1568, 0.35, 0.09, "triangle", 0.12);
    },
    lose: function () {
      this.tone(392, 370, 0.18, 0.09, "square");
      this.tone(311, 294, 0.22, 0.09, "square", 0.18);
      this.tone(261, 196, 0.4, 0.09, "sawtooth", 0.4);
    },
    bloop: function () {
      this.tone(rnd(180, 420), rnd(60, 140), 0.12, 0.028, "sine");
    },
    groan: function () {
      this.tone(75, 52, 0.5, 0.024, "sawtooth");
    },
  };

  /* ---------- canvas ---------- */

  var canvas = $("sea");
  var ctx = canvas.getContext("2d", { alpha: false });
  var stage = $("stage");
  var phintEl = $("phint");
  var toastEl = $("toast");
  var scoreVal = $("scoreVal");
  var linesVal = $("linesVal");
  var streakG = $("streakG");
  var streakVal = $("streakVal");
  var bestVal = $("bestVal");
  var btnSound = $("btnSound");
  var btnPause = $("btnPause");
  var btnRestart = $("btnRestart");
  var cardEl = $("catchCard");

  var W = 800,
    H = 500,
    DPR = 1;

  function surfaceY() {
    return H * 0.24;
  }

  function layout() {
    var r = stage.getBoundingClientRect();
    W = Math.max(1, Math.floor(r.width));
    H = Math.max(1, Math.floor(r.height));
    DPR = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    seedStars();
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

  /* ---------- ambient world ---------- */

  var AMB = {
    stars: [],
    bubbles: [],
    ripples: [],
    parts: [],
    fish: [],
    motes: [],
    scum: [],
    glow: { x: 0.5, y: 0.85, t: 0, wait: 4, dur: 2.6 },
    bubT: 0.4,
  };

  function seedStars() {
    AMB.stars = [];
    var n = Math.floor(W / 18);
    for (var i = 0; i < n; i++) {
      AMB.stars.push({
        x: Math.random() * W,
        y: Math.random() * Math.max(8, surfaceY() - 18),
        r: rnd(0.6, 1.7),
        tw: rnd(0.6, 2.4),
        ph: rnd(0, TAU),
      });
    }
  }

  function seedWorld() {
    AMB.fish = [];
    for (var i = 0; i < 7; i++) {
      AMB.fish.push({
        fx: rnd(0, 1),
        fy: rnd(0.35, 0.95),
        vx: rnd(12, 40) * (Math.random() < 0.5 ? -1 : 1),
        s: rnd(4, 11),
        ph: rnd(0, TAU),
        glow: i >= 5,
      });
    }
    AMB.motes = [];
    for (var j = 0; j < 26; j++) {
      AMB.motes.push({
        fx: Math.random(),
        fy: Math.random(),
        vx: rnd(-3, 3),
        vy: rnd(-2, 2),
        r: rnd(0.6, 1.8),
        ph: rnd(0, TAU),
      });
    }
    AMB.scum = [];
    for (var k = 0; k < 5; k++) {
      AMB.scum.push({ x: rnd(0, 1000), w: rnd(10, 26), ph: rnd(0, TAU) });
    }
  }

  function splash(x, y, pow) {
    var n = 10 + Math.floor(pow * 14);
    for (var i = 0; i < n; i++) {
      AMB.parts.push({
        x: x + rnd(-4, 4),
        y: y,
        vx: rnd(-60, 60) * (0.4 + pow),
        vy: rnd(-190, -60) * (0.4 + pow),
        r: rnd(1, 2.6),
        life: rnd(0.4, 0.8),
        t: 0,
        col: Math.random() < 0.5 ? "#bffef0" : "#19ffd0",
      });
    }
    AMB.ripples.push({ x: x, y: y, r: 3, vr: 46, life: 1.1, t: 0 });
    AMB.ripples.push({ x: x, y: y, r: 1, vr: 30, life: 1.4, t: 0 });
  }

  function bubblesAt(x, y, n) {
    for (var i = 0; i < n; i++) {
      AMB.bubbles.push({
        x: x + rnd(-8, 8),
        y: y + rnd(-6, 6),
        vy: rnd(-34, -14),
        r: rnd(1, 3.2),
        ph: rnd(0, TAU),
        life: rnd(0.8, 2.2),
        t: 0,
      });
    }
  }

  function updateAmbient(dt) {
    var SY = surfaceY();
    var i, m;
    AMB.bubT -= dt;
    if (AMB.bubT <= 0) {
      AMB.bubT = rnd(0.5, 1.6);
      bubblesAt(rnd(0.05, 0.95) * W, rnd(SY + 30, H - 20), rndi(1, 3));
    }
    for (i = AMB.bubbles.length - 1; i >= 0; i--) {
      m = AMB.bubbles[i];
      m.t += dt;
      m.y += m.vy * dt;
      m.x += Math.sin(G.at * 3 + m.ph) * 8 * dt;
      if (m.t > m.life || m.y < SY + 3) AMB.bubbles.splice(i, 1);
    }
    for (i = AMB.ripples.length - 1; i >= 0; i--) {
      m = AMB.ripples[i];
      m.t += dt;
      m.r += m.vr * dt;
      if (m.t > m.life) AMB.ripples.splice(i, 1);
    }
    for (i = AMB.parts.length - 1; i >= 0; i--) {
      m = AMB.parts[i];
      m.t += dt;
      m.vy += 520 * dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.t > m.life || m.y > SY + 4) AMB.parts.splice(i, 1);
    }
    for (i = 0; i < AMB.fish.length; i++) {
      m = AMB.fish[i];
      m.fx += (m.vx * dt) / W;
      if (m.fx < -0.08) m.fx = 1.08;
      if (m.fx > 1.08) m.fx = -0.08;
    }
    for (i = 0; i < AMB.motes.length; i++) {
      m = AMB.motes[i];
      m.fx += (m.vx * dt) / W;
      m.fy += (m.vy * dt) / H;
      if (m.fx < 0) m.fx = 1;
      if (m.fx > 1) m.fx = 0;
      if (m.fy < 0) m.fy = 1;
      if (m.fy > 1) m.fy = 0;
    }
    for (i = 0; i < AMB.scum.length; i++) {
      m = AMB.scum[i];
      m.x += 5 * dt;
      if (m.x > W + 30) m.x = -30;
    }
    var g = AMB.glow;
    if (g.t > 0) {
      g.t -= dt;
    } else {
      g.wait -= dt;
      if (g.wait <= 0) {
        g.wait = rnd(5, 11);
        g.dur = rnd(1.8, 3.2);
        g.t = g.dur;
        g.x = rnd(0.15, 0.85);
        g.y = rnd(0.6, 0.95);
      }
    }
  }

  /* ---------- game state ---------- */

  var G = {
    state: "menu",
    ph: "ready",
    t: 0,
    at: 0,
    score: 0,
    lines: 3,
    linesMax: 3,
    caught: 0,
    streak: 0,
    bestCatch: null,
    deepest: 0,
    diffKey: "bait",
    charge: null,
    power: 0,
    band: 0,
    wait: null,
    fish: null,
    fishItem: null,
    fishIn: { on: false, x: 0, y: 0, fx: 0, fy: 0, t: 0, dur: 0.5, dir: 1 },
    biteT: 0,
    holding: false,
    lostT: 0,
    lostWhy: "",
    pendingOver: false,
    hitstop: 0,
    shake: 0,
    flash: 0,
    flashCol: "#ffffff",
    toastT: 0,
    ambT: rnd(3, 8),
    clickT: 0,
    strainT: 0,
    pips: null,
    bob: {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      sx: 0,
      sy: 0,
      tx: 0,
      ty: 0,
      flyT: 0,
      flyDur: 0,
      vis: true,
      dip: 0,
      sink: 0,
      dispY: 0,
    },
    _sc: -1,
    _ln: -1,
    _st: -1,
    _bs: -1,
    _phT: null,
  };

  var diffKey = load("reelslop.diff", "bait");
  if (!DIFFS[diffKey]) diffKey = "bait";
  G.diffKey = diffKey;
  var bests = load("reelslop.best", {});
  if (typeof bests !== "object" || bests === null) bests = {};

  /* ---------- run control ---------- */

  function rodTip() {
    var SY = surfaceY();
    var x = W - 118,
      y = SY - 64;
    if (G.state === "playing" && G.ph === "charge" && G.charge) {
      x += G.charge.p * 16;
      y -= G.charge.p * 10;
    }
    if (G.state === "playing" && G.ph === "reel" && G.fish) {
      var bend = G.fish.T / 100;
      x -= bend * 14;
      y += bend * 22;
    }
    return { x: x, y: y };
  }

  function bandDepth(b) {
    var SY = surfaceY();
    return SY + (H - SY) * (0.2 + 0.28 * b);
  }

  function resetBobber() {
    var rt = rodTip();
    G.bob.x = rt.x;
    G.bob.y = rt.y + 13;
    G.bob.dispY = G.bob.y;
    G.bob.vis = true;
    G.bob.dip = 0;
    G.bob.sink = 0;
    G.bob.flyT = 0;
    G.bob.flyDur = 0;
    G.wait = null;
    G.fishIn.on = false;
    G.biteT = 0;
  }

  function buildPips() {
    linesVal.innerHTML = "";
    G.pips = [];
    for (var i = 0; i < G.linesMax; i++) {
      var el = document.createElement("i");
      linesVal.appendChild(el);
      G.pips.push(el);
    }
  }

  function startRun() {
    var d = DIFFS[G.diffKey];
    G.state = "playing";
    G.ph = "ready";
    G.score = 0;
    G.lines = d.lines;
    G.linesMax = d.lines;
    G.caught = 0;
    G.streak = 0;
    G.bestCatch = null;
    G.deepest = 0;
    G.charge = null;
    G.wait = null;
    G.fish = null;
    G.fishItem = null;
    G.fishIn.on = false;
    G.biteT = 0;
    G.holding = false;
    G.lostT = 0;
    G.lostWhy = "";
    G.pendingOver = false;
    G.hitstop = 0;
    G.shake = 0;
    G.flash = 0;
    G.toastT = 0;
    G.band = 0;
    G.power = 0;
    buildPips();
    resetBobber();
    hideCard();
    setState("playing");
    toast("LINES: " + d.lines + ". ROD: ONE. SUPERVISION: NONE.");
    Snd.ui();
  }

  function toMenu() {
    G.state = "menu";
    G.holding = false;
    G.charge = null;
    G.wait = null;
    G.fish = null;
    G.fishItem = null;
    G.fishIn.on = false;
    G.biteT = 0;
    setState("menu");
    refreshMenu();
    Snd.ui();
  }

  function endRun() {
    G.state = "over";
    var prev = bests[G.diffKey] || 0;
    var rec = false;
    if (G.score > prev) {
      bests[G.diffKey] = G.score;
      store("reelslop.best", bests);
      rec = true;
    }
    $("rScore").textContent = String(G.score);
    $("rCaught").textContent = String(G.caught);
    $("rBestCatch").textContent = G.bestCatch
      ? G.bestCatch.n + " (+" + G.bestCatch.pts + ")"
      : "\u2014";
    $("rDeep").textContent = BANDS[G.deepest].n;
    $("rBest").textContent = String(bests[G.diffKey] || 0);
    $("rRecord").hidden = !rec;
    $("rLede").textContent = pick(RESULT_LEDE);
    setState("over");
    refreshMenu();
    if (rec) Snd.record();
    else Snd.lose();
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
    if (s !== "playing") {
      phintEl.classList.remove("on", "alert");
    }
  }

  function pauseGame() {
    if (G.state !== "playing") return;
    G.state = "paused";
    G.holding = false;
    $("pScore").textContent = String(G.score);
    $("pLines").textContent = String(G.lines);
    $("pCaught").textContent = String(G.caught);
    setState("paused");
  }

  function resumeGame() {
    if (G.state !== "paused") return;
    G.state = "playing";
    setState("playing");
  }

  function setPhint(text, alert) {
    if (G._phT !== text) {
      phintEl.textContent = text;
      G._phT = text;
    }
    phintEl.classList.add("on");
    phintEl.classList.toggle("alert", !!alert);
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("on");
    G.toastT = 2.6;
  }

  function showCard(item, pts, band) {
    $("ccRar").textContent = RAR[item.r].n;
    $("ccPts").textContent = "+" + pts;
    $("ccName").textContent = item.n;
    $("ccFlav").textContent = item.f;
    $("ccBand").textContent =
      BANDS[band].n + " \u00b7 \u00d7" + BANDS[band].mult;
    cardEl.className = "on r" + item.r;
  }

  function hideCard() {
    cardEl.className = "";
  }

  function syncHud() {
    if (G._sc !== G.score) {
      scoreVal.textContent = String(G.score);
      G._sc = G.score;
    }
    if (G._ln !== G.lines) {
      if (G.pips) {
        for (var i = 0; i < G.pips.length; i++) {
          G.pips[i].className = i < G.lines ? "" : "off";
        }
      }
      G._ln = G.lines;
    }
    if (G._st !== G.streak) {
      var mult = 1 + 0.1 * Math.min(G.streak, 10);
      streakVal.textContent = "\u00d7" + mult.toFixed(1);
      streakG.classList.toggle("hide", G.streak < 1);
      G._st = G.streak;
    }
    var bs = bests[G.diffKey] || 0;
    if (G._bs !== bs) {
      bestVal.textContent = String(bs);
      G._bs = bs;
    }
  }

  function refreshMenu() {
    var map = { chum: "bestChum", bait: "bestBait", legend: "bestLegend" };
    for (var k in map) {
      if (!map.hasOwnProperty(k)) continue;
      var b = bests[k] || 0;
      $(map[k]).textContent = b > 0 ? "BEST " + b : "no log yet";
    }
    var ds = document.querySelectorAll("#diffs .diff");
    for (var i = 0; i < ds.length; i++) {
      ds[i].setAttribute(
        "aria-pressed",
        ds[i].getAttribute("data-diff") === G.diffKey ? "true" : "false",
      );
    }
  }

  /* ---------- effects ---------- */

  function shakeIt(amt) {
    G.shake = Math.min(18, G.shake + amt);
  }
  function flashIt(col, amt) {
    G.flashCol = col;
    G.flash = Math.min(0.85, G.flash + amt);
  }
  function hitstopIt(s) {
    G.hitstop = Math.max(G.hitstop, s);
  }

  /* ---------- catch roll ---------- */

  function rollCatch(band) {
    var w = BANDS[band].w;
    var total = w[0] + w[1] + w[2] + w[3];
    var roll = Math.random() * total;
    var r = 0;
    while (r < 3 && roll >= w[r]) {
      roll -= w[r];
      r++;
    }
    var pool = [];
    for (var i = 0; i < CATCHES.length; i++) {
      if (CATCHES[i].r === r) pool.push(CATCHES[i]);
    }
    if (!pool.length) pool = CATCHES;
    return pick(pool);
  }

  function streakMult() {
    return 1 + 0.1 * Math.min(G.streak, 10);
  }

  /* ---------- phases: ready / charge / fly ---------- */

  function beginCharge() {
    G.ph = "charge";
    G.charge = { p: 0, dir: 1 };
    G.power = 0;
  }

  function chargeBand() {
    var p = G.charge ? G.charge.p : 0;
    return p < 0.35 ? 0 : p < 0.7 ? 1 : 2;
  }

  function castLine() {
    var p = clamp(G.charge.p, 0, 1);
    G.power = p;
    G.band = chargeBand();
    if (G.band > G.deepest) G.deepest = G.band;
    var SY = surfaceY();
    var rt = rodTip();
    var lx = W - 150 - p * Math.max(40, W * 0.88 - 150);
    if (lx < W * 0.08) lx = W * 0.08;
    var T = 0.55 + 0.3 * p;
    G.bob.sx = rt.x;
    G.bob.sy = rt.y;
    G.bob.tx = lx;
    G.bob.ty = SY + 2;
    G.bob.flyT = 0;
    G.bob.flyDur = T;
    G.bob.arc = 90 + 150 * p;
    G.bob.x = rt.x;
    G.bob.y = rt.y;
    G.ph = "fly";
    G.holding = false;
    Snd.cast();
  }

  function updateFly(dt) {
    var b = G.bob;
    b.flyT += dt;
    var u = clamp(b.flyT / b.flyDur, 0, 1);
    b.x = b.sx + (b.tx - b.sx) * u;
    b.y = b.sy + (b.ty - b.sy) * u - b.arc * 4 * u * (1 - u);
    if (u >= 1) {
      splash(b.x, b.ty, 0.3 + G.power * 0.7);
      Snd.plop();
      bubblesAt(b.x, b.ty + 16, 4);
      if (G.power < 0.15) toast(pick(ZING.early));
      startWait();
    }
  }

  /* ---------- phases: wait / nibble / bite ---------- */

  function startWait() {
    G.ph = "wait";
    G.wait = {
      stage: 0,
      t: 0,
      sink: 0,
      next: rnd(1.0, 2.4),
      nibbles: rndi(0, 2),
    };
  }

  function spook() {
    Snd.spook();
    toast(pick(ZING.spook));
    AMB.ripples.push({
      x: G.bob.x,
      y: surfaceY() + 2,
      r: 2,
      vr: 40,
      life: 0.7,
      t: 0,
    });
    if (G.wait) {
      if (G.wait.stage === 2) {
        G.fishIn.on = false;
        G.wait.stage = 1;
        G.wait.t = 0;
        G.wait.next = rnd(0.9, 1.8);
      } else {
        G.wait.next = Math.max(G.wait.next + rnd(0.7, 1.6), G.wait.t + 0.6);
      }
    }
  }

  function doNibble() {
    G.bob.dip = 4;
    Snd.nibble();
    AMB.ripples.push({
      x: G.bob.x,
      y: surfaceY() + 2,
      r: 2,
      vr: 26,
      life: 0.6,
      t: 0,
    });
  }

  function startIncoming() {
    var b = G.bob;
    var fi = G.fishIn;
    fi.on = true;
    fi.t = 0;
    fi.dur = 0.5;
    fi.dir = Math.random() < 0.5 ? -1 : 1;
    fi.fx = b.x + fi.dir * -rnd(90, 160);
    fi.fy = clamp(b.y + rnd(40, 90), surfaceY() + 40, H - 20);
    fi.x = fi.fx;
    fi.y = fi.fy;
    G.wait.stage = 2;
  }

  function startBite() {
    var d = DIFFS[G.diffKey];
    G.fishItem = rollCatch(G.band);
    G.biteT = d.biteWin;
    G.fishIn.on = false;
    Snd.bite();
    hitstopIt(0.05);
    shakeIt(3);
    AMB.ripples.push({
      x: G.bob.x,
      y: surfaceY() + 2,
      r: 3,
      vr: 52,
      life: 0.8,
      t: 0,
    });
  }

  function missBite() {
    G.fishItem = null;
    lostLine("miss");
  }

  function updateWait(dt) {
    var w = G.wait;
    var b = G.bob;
    if (!w) return;
    w.t += dt;
    if (w.stage === 0) {
      w.sink = clamp(w.sink + dt / 0.9, 0, 1);
      var depth = bandDepth(G.band);
      b.y = surfaceY() + 2 + (depth - surfaceY() - 2) * w.sink;
      if (w.sink >= 1) {
        w.stage = 1;
        w.t = 0;
      }
    } else if (w.stage === 1) {
      b.y = bandDepth(G.band) + Math.sin(G.at * 1.7) * 2;
      if (w.t >= w.next) {
        w.t = 0;
        if (w.nibbles > 0) {
          w.nibbles--;
          w.next = rnd(0.5, 1.2);
          doNibble();
        } else {
          startIncoming();
        }
      }
    } else if (w.stage === 2) {
      var fi = G.fishIn;
      fi.t += dt;
      var u = clamp(fi.t / fi.dur, 0, 1);
      fi.x = fi.fx + (b.x - fi.fx) * u;
      fi.y = fi.fy + (b.y + 12 - fi.fy) * u;
      if (Math.random() < dt * 6) bubblesAt(fi.x, fi.y + 4, 1);
      if (u >= 1) startBite();
    }
    if (b.dip > 0) b.dip = Math.max(0, b.dip - dt * 12);
    if (G.ph === "wait" && G.fishItem && G.biteT > 0) {
      G.biteT -= dt;
      b.dip = 3 + Math.sin(G.at * 22) * 2;
      if (G.biteT <= 0) missBite();
    }
  }

  /* ---------- phase: hookset / reel ---------- */

  function hookset() {
    var item = G.fishItem;
    if (!item) return;
    var d = DIFFS[G.diffKey];
    G.ph = "reel";
    G.holding = true;
    G.fish = {
      item: item,
      r: item.r,
      P: 12,
      T: 18,
      run: "none",
      runT: 0,
      warnT: 0,
      nextRun: rnd(0.7, 1.6) / d.runRate,
    };
    G.fishItem = null;
    G.biteT = 0;
    hitstopIt(0.08);
    shakeIt(5);
    flashIt("#19ffd0", 0.12);
    Snd.hook();
    toast(pick(ZING.bite || ZING.nibble));
    bubblesAt(G.bob.x, G.bob.y, 6);
  }

  function updateReel(dt) {
    var f = G.fish;
    var d = DIFFS[G.diffKey];
    var b = G.bob;
    if (!f) return;
    var rarMul = 1 + f.r * 0.3;

    if (f.run === "none") {
      f.nextRun -= dt;
      if (f.nextRun <= 0) {
        f.run = "warn";
        f.warnT = d.warn * (f.r >= 2 ? 0.85 : 1);
        Snd.warn();
      }
    } else if (f.run === "warn") {
      f.warnT -= dt;
      if (f.warnT <= 0) {
        f.run = "run";
        f.runT = rnd(0.5, 1.1) * d.runMul;
        shakeIt(4);
        bubblesAt(b.x, b.y, 5);
      }
    } else if (f.run === "run") {
      f.runT -= dt;
      if (G.holding) {
        f.T += d.runT * rarMul * dt;
        f.P -= 5 * dt;
        shakeIt(26 * dt);
      } else {
        f.T -= d.restT * 1.2 * dt;
        f.P -= 1 * dt;
      }
      if (f.runT <= 0) {
        f.run = "none";
        f.nextRun = rnd(0.8, 2.2) / (d.runRate * rarMul);
      }
    }

    if (G.holding) {
      if (f.run !== "run") {
        f.P += d.reel * dt;
        f.T += d.holdT * dt;
      }
      G.clickT -= dt;
      if (G.clickT <= 0) {
        G.clickT = 0.085;
        Snd.reelClick();
      }
    } else {
      f.T -= d.restT * dt;
      f.P -= d.slack * dt;
    }

    f.T = clamp(f.T, 0, 100);
    f.P = clamp(f.P, 0, 100);

    if (f.T > 70) {
      G.strainT -= dt;
      if (G.strainT <= 0) {
        G.strainT = 0.3;
        Snd.strain();
      }
      if (f.T > 88) shakeIt(10 * dt);
    }
    if (G.holding && Math.random() < dt * 5) {
      bubblesAt(b.x + rnd(-6, 6), b.y + rnd(-4, 8), 1);
    }

    b.x += Math.sin(G.at * 13) * (f.T / 100) * 30 * dt;
    var surf = surfaceY() + 2;
    var depth = bandDepth(G.band);
    var targetY = depth + (surf - depth) * (f.P / 100);
    b.y += (targetY - b.y) * clamp(dt * 6, 0, 1);
    b.dip = f.run === "run" ? 2 : 0;

    if (f.T >= 100) {
      Snd.snap();
      lostLine("snap");
    } else if (f.P <= 0) {
      Snd.slack();
      lostLine("slack");
    } else if (f.P >= 100) {
      landCatch();
    }
  }

  /* ---------- land / lost ---------- */

  function landCatch() {
    var f = G.fish;
    var item = f.item;
    var pts = Math.round(item.p * BANDS[G.band].mult * streakMult());
    G.score += pts;
    G.caught++;
    G.streak++;
    G.bestCatch =
      !G.bestCatch || pts > G.bestCatch.pts
        ? { n: item.n, pts: pts }
        : G.bestCatch;
    G.ph = "card";
    G.fish = null;
    G.holding = false;
    hitstopIt(0.1);
    shakeIt(4 + item.r * 3);
    flashIt(RAR[item.r].c, 0.16 + item.r * 0.08);
    Snd.land(item.r);
    bubblesAt(G.bob.x, G.bob.y, 8 + item.r * 4);
    AMB.ripples.push({
      x: G.bob.x,
      y: surfaceY() + 2,
      r: 3,
      vr: 60,
      life: 1,
      t: 0,
    });
    if (item.r >= 2) toast(pick(item.r === 3 ? ZING.legend : ZING.rare));
    showCard(item, pts, G.band);
  }

  function lostLine(why) {
    G.lines--;
    G.streak = 0;
    G.ph = "lost";
    G.lostT = 1.4;
    G.lostWhy = why;
    G.fish = null;
    G.fishItem = null;
    G.fishIn.on = false;
    G.biteT = 0;
    G.holding = false;
    G.bob.vis = false;
    G.pendingOver = G.lines <= 0;
    if (why === "snap") {
      hitstopIt(0.12);
      shakeIt(14);
      flashIt("#ff5c7a", 0.3);
      AMB.ripples.push({
        x: G.bob.x,
        y: surfaceY() + 2,
        r: 2,
        vr: 70,
        life: 0.9,
        t: 0,
      });
    }
    toast(pick(ZING[why] || ZING.snap));
  }

  function afterLost() {
    if (G.pendingOver) {
      endRun();
    } else {
      G.ph = "ready";
      resetBobber();
    }
  }

  /* ---------- input ---------- */

  function holdAction() {
    Snd.unlock();
    if (G.state !== "playing") return;
    if (G.ph === "ready") {
      beginCharge();
      return;
    }
    if (G.ph === "wait") {
      if (G.fishItem && G.biteT > 0) hookset();
      else if (G.wait && G.wait.stage <= 2) spook();
      return;
    }
    if (G.ph === "reel") {
      G.holding = true;
      return;
    }
    if (G.ph === "card") {
      hideCard();
      G.ph = "ready";
      resetBobber();
      Snd.ui();
      return;
    }
    if (G.ph === "lost") {
      G.lostT = Math.min(G.lostT, 0.01);
    }
  }

  function releaseAction() {
    if (G.state !== "playing") return;
    if (G.ph === "charge") {
      castLine();
      return;
    }
    if (G.ph === "reel") {
      G.holding = false;
    }
  }

  function toggleMute() {
    Snd.muted = !Snd.muted;
    store("reelslop.muted", Snd.muted);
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

  window.addEventListener("keydown", function (e) {
    var c = e.code;
    var ae = document.activeElement;
    var onButton = !!(ae && ae.tagName === "BUTTON");
    if (c === "Space" && !onButton) e.preventDefault();
    if (e.repeat) return;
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
      holdAction();
    } else if (c === "KeyP") {
      if (G.state === "playing") pauseGame();
      else if (G.state === "paused") resumeGame();
    } else if (c === "KeyR") {
      if (G.state !== "menu") startRun();
    } else if (c === "KeyM") {
      toggleMute();
    }
  });

  window.addEventListener("keyup", function (e) {
    if (e.code === "Space" || e.code === "Enter" || e.code === "NumpadEnter") {
      releaseAction();
    }
  });

  stage.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    holdAction();
  });
  window.addEventListener("pointerup", function () {
    releaseAction();
  });
  window.addEventListener("pointercancel", function () {
    releaseAction();
  });
  stage.addEventListener("contextmenu", function (e) {
    e.preventDefault();
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden && G.state === "playing") pauseGame();
  });
  window.addEventListener("blur", function () {
    G.holding = false;
    if (G.state === "playing" && G.ph === "charge") releaseAction();
  });

  bind("btnStart", function () {
    startRun();
  });
  bind("btnAgain", function () {
    startRun();
  });
  bind("btnRMenu", toMenu);
  bind("btnResume", resumeGame);
  bind("btnPRestart", function () {
    startRun();
  });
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
          store("reelslop.diff", k);
          G._bs = -1;
          refreshMenu();
          syncHud();
          Snd.ui();
        }
        el.blur();
      });
    })(diffBtns[dbi]);
  }

  /* ---------- update ---------- */

  function updateCharge(dt) {
    var c = G.charge;
    if (!c) return;
    c.p += c.dir * DIFFS[G.diffKey].chargeSpd * dt;
    if (c.p >= 1) {
      c.p = 1;
      c.dir = -1;
    }
    if (c.p <= 0) {
      c.p = 0;
      c.dir = 1;
    }
  }

  function phaseHints() {
    if (G.state !== "playing") return;
    if (G.ph === "ready") {
      setPhint("HOLD TO CHARGE \u00b7 RELEASE TO CAST");
    } else if (G.ph === "charge") {
      setPhint(
        "ZONE: " +
          BANDS[chargeBand()].n +
          (G.charge ? " \u00b7 " + Math.round(G.charge.p * 100) + "%" : ""),
      );
    } else if (G.ph === "fly") {
      phintEl.classList.remove("on", "alert");
    } else if (G.ph === "wait") {
      if (G.fishItem && G.biteT > 0) setPhint("NOW \u2014 SET THE HOOK!", true);
      else setPhint("STAY STILL. SOMETHING IS COMING.");
    } else if (G.ph === "reel" && G.fish) {
      if (G.fish.run === "warn")
        setPhint("IT'S ABOUT TO RUN \u2014 EASE OFF!", true);
      else if (G.fish.run === "run") setPhint("IT RUNS! RELEASE!", true);
      else setPhint("HOLD TO REEL \u00b7 RELEASE TO REST");
    } else if (G.ph === "lost") {
      setPhint(G.pendingOver ? "OUT OF LINES" : "ONE LINE LIGHTER", true);
    } else if (G.ph === "card") {
      phintEl.classList.remove("on", "alert");
    }
  }

  function update(dt) {
    if (G.toastT > 0) {
      G.toastT -= dt;
      if (G.toastT <= 0) toastEl.classList.remove("on");
    }
    G.shake = Math.max(0, G.shake - dt * 26);
    G.flash = Math.max(0, G.flash - dt * 2.1);
    if (G.state !== "playing") {
      updateAmbient(dt);
      return;
    }
    if (G.hitstop > 0) {
      G.hitstop -= dt;
      return;
    }
    updateAmbient(dt);
    G.ambT -= dt;
    if (G.ambT <= 0) {
      G.ambT = rnd(4, 10);
      if (Math.random() < 0.3) Snd.groan();
      else Snd.bloop();
    }
    if (G.ph === "charge") updateCharge(dt);
    else if (G.ph === "fly") updateFly(dt);
    else if (G.ph === "wait") updateWait(dt);
    else if (G.ph === "reel") updateReel(dt);
    else if (G.ph === "lost") {
      G.lostT -= dt;
      if (G.lostT <= 0) afterLost();
    }
    phaseHints();
  }

  /* ---------- render: world ---------- */

  function waveY(x, at) {
    var SY = surfaceY();
    return (
      SY +
      Math.sin(x * 0.02 + at * 1.6) * 3 +
      Math.sin(x * 0.045 - at * 2.3) * 1.6
    );
  }

  function drawSky() {
    var SY = surfaceY();
    var g = ctx.createLinearGradient(0, 0, 0, SY + 4);
    g.addColorStop(0, "#1a0f2e");
    g.addColorStop(1, "#0d0618");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, SY + 4);
    var i, s;
    for (i = 0; i < AMB.stars.length; i++) {
      s = AMB.stars[i];
      ctx.globalAlpha =
        0.25 + 0.55 * (0.5 + 0.5 * Math.sin(G.at * s.tw + s.ph));
      ctx.fillStyle = "#f4ead8";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    var mx = W * 0.16,
      my = SY * 0.34,
      mr = Math.max(10, Math.min(24, SY * 0.3));
    ctx.fillStyle = "#f4ead8";
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#160c27";
    ctx.beginPath();
    ctx.arc(mx + mr * 0.42, my - mr * 0.28, mr * 0.86, 0, TAU);
    ctx.fill();
  }

  function drawWater() {
    var SY = surfaceY();
    var g = ctx.createLinearGradient(0, SY, 0, H);
    g.addColorStop(0, "#0e4a41");
    g.addColorStop(0.35, "#0a2f33");
    g.addColorStop(1, "#05030c");
    ctx.fillStyle = g;
    ctx.fillRect(0, SY - 2, W, H - SY + 2);
  }

  function drawDeepGlow() {
    var g = AMB.glow;
    if (g.t <= 0) return;
    var env = Math.sin(Math.PI * clamp(1 - g.t / g.dur, 0, 1));
    var x = g.x * W,
      y = g.y * H;
    var r = Math.max(W, H) * 0.38;
    var grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, "rgba(255,61,240," + (0.14 * env).toFixed(3) + ")");
    grad.addColorStop(1, "rgba(255,61,240,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function drawMotes() {
    var SY = surfaceY();
    ctx.save();
    ctx.fillStyle = "#19ffd0";
    for (var i = 0; i < AMB.motes.length; i++) {
      var m = AMB.motes[i];
      ctx.globalAlpha = 0.06 + 0.08 * (0.5 + 0.5 * Math.sin(G.at * 1.3 + m.ph));
      ctx.beginPath();
      ctx.arc(m.fx * W, SY + m.fy * (H - SY), m.r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFishShape(x, y, s, dir, wig, alpha, glow, col) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.globalAlpha = alpha;
    if (glow) {
      ctx.shadowColor = "#19ffd0";
      ctx.shadowBlur = 8;
    }
    ctx.fillStyle = col || "#03141c";
    ctx.beginPath();
    ctx.ellipse(0, 0, s, s * 0.42, wig * 0.15, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s * 0.9, 0);
    ctx.lineTo(-s * 1.7, -s * 0.5 + wig * s * 0.35);
    ctx.lineTo(-s * 1.7, s * 0.5 + wig * s * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawAmbientFish() {
    var SY = surfaceY();
    for (var i = 0; i < AMB.fish.length; i++) {
      var f = AMB.fish[i];
      var x = f.fx * W;
      var y = SY + f.fy * (H - SY);
      var dir = f.vx > 0 ? 1 : -1;
      var wig = Math.sin(G.at * 6 + f.ph);
      drawFishShape(x, y, f.s, dir, wig, f.glow ? 0.5 : 0.32, f.glow, null);
    }
  }

  function drawScum() {
    ctx.save();
    ctx.fillStyle = "rgba(122,140,52,0.3)";
    for (var i = 0; i < AMB.scum.length; i++) {
      var m = AMB.scum[i];
      var y = waveY(m.x, G.at) + 1.5;
      ctx.beginPath();
      ctx.ellipse(m.x, y, m.w, 2.6, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSurface() {
    var SY = surfaceY();
    var x, y;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, waveY(0, G.at));
    for (x = 6; x <= W; x += 6) ctx.lineTo(x, waveY(x, G.at));
    ctx.lineTo(W, SY - 8);
    ctx.lineTo(0, SY - 8);
    ctx.closePath();
    ctx.fillStyle = "rgba(25,255,208,0.05)";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, waveY(0, G.at));
    for (x = 6; x <= W; x += 6) ctx.lineTo(x, waveY(x, G.at));
    ctx.strokeStyle = "#19ffd0";
    ctx.lineWidth = 1.6;
    ctx.shadowColor = "#19ffd0";
    ctx.shadowBlur = 8;
    ctx.globalAlpha = 0.8;
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    for (x = 0; x <= W; x += 8) {
      y = SY + 5 + Math.sin(x * 0.03 - G.at * 1.2) * 2.4;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "rgba(25,255,208,0.25)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function drawRipples() {
    ctx.save();
    ctx.strokeStyle = "#19ffd0";
    ctx.lineWidth = 1.2;
    for (var i = 0; i < AMB.ripples.length; i++) {
      var m = AMB.ripples[i];
      ctx.globalAlpha = clamp(1 - m.t / m.life, 0, 1) * 0.5;
      ctx.beginPath();
      ctx.ellipse(m.x, m.y, m.r, m.r * 0.26, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawParts() {
    ctx.save();
    for (var i = 0; i < AMB.parts.length; i++) {
      var m = AMB.parts[i];
      ctx.globalAlpha = clamp(1 - m.t / m.life, 0, 1);
      ctx.fillStyle = m.col;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBubbles() {
    ctx.save();
    ctx.strokeStyle = "rgba(191,254,240,0.55)";
    ctx.lineWidth = 1;
    for (var i = 0; i < AMB.bubbles.length; i++) {
      var m = AMB.bubbles[i];
      ctx.globalAlpha = clamp(1 - m.t / m.life, 0, 1) * 0.7;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------- render: tackle & UI ---------- */

  function drawRod() {
    var rt = rodTip();
    var bx = W - 24,
      by = H + 6;
    var bend = 0;
    if (G.ph === "reel" && G.fish) bend = G.fish.T / 100;
    var cpX = (bx + rt.x) / 2 + 26 * bend;
    var cpY = (by + rt.y) / 2 + 30 * bend;
    if (G.ph === "charge" && G.charge) cpY -= G.charge.p * 14;
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = "#2a1a3e";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(cpX, cpY, rt.x, rt.y);
    ctx.stroke();
    ctx.strokeStyle = "#ffb43d";
    ctx.lineWidth = 1.3;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(cpX, cpY, rt.x, rt.y);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.fillStyle = "#1e1036";
    ctx.strokeStyle = "#19ffd0";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(bx - 8, by - 30, 8, 0, TAU);
    ctx.fill();
    ctx.stroke();
    var ha = G.holding && G.ph === "reel" ? G.at * 14 : 0.6;
    ctx.beginPath();
    ctx.moveTo(bx - 8, by - 30);
    ctx.lineTo(bx - 8 + Math.cos(ha) * 11, by - 30 + Math.sin(ha) * 11);
    ctx.stroke();
    ctx.restore();
  }

  function drawLine() {
    var b = G.bob;
    if (!b.vis) return;
    var rt = rodTip();
    var tension = 0;
    if (G.ph === "reel" && G.fish) tension = G.fish.T / 100;
    var sag = (1 - tension) * 34;
    var midX = (rt.x + b.x) / 2;
    var midY = (rt.y + b.dispY) / 2 + sag;
    if (tension > 0.6) {
      midX += Math.sin(G.at * 90) * tension * 3;
      midY += Math.cos(G.at * 84) * tension * 3;
    }
    ctx.save();
    ctx.strokeStyle = tension > 0.75 ? "#ff5c7a" : "rgba(244,234,216,0.75)";
    ctx.lineWidth = tension > 0.75 ? 1.4 : 1;
    ctx.beginPath();
    ctx.moveTo(rt.x, rt.y);
    ctx.quadraticCurveTo(midX, midY, b.x, b.dispY);
    ctx.stroke();
    ctx.restore();
  }

  function drawBobber() {
    var b = G.bob;
    if (!b.vis) return;
    var y = b.dispY;
    ctx.save();
    if (y > surfaceY()) {
      ctx.globalAlpha = 0.92;
      ctx.shadowColor = "#ff5c7a";
      ctx.shadowBlur = 6;
    }
    ctx.strokeStyle = "#f4ead8";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(b.x, y - 5);
    ctx.lineTo(b.x, y - 12);
    ctx.stroke();
    ctx.fillStyle = "#ffb43d";
    ctx.beginPath();
    ctx.arc(b.x, y - 13, 1.8, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#ff5c7a";
    ctx.beginPath();
    ctx.arc(b.x, y, 5.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#f4ead8";
    ctx.beginPath();
    ctx.arc(b.x, y, 5.5, Math.PI, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawFishIn() {
    var fi = G.fishIn;
    if (!fi.on) return;
    var wig = Math.sin(G.at * 16);
    var heading = G.bob.x - fi.x >= 0 ? 1 : -1;
    drawFishShape(fi.x, fi.y, 9, heading, wig, 0.8, true, "#02101a");
    ctx.save();
    ctx.translate(fi.x, fi.y);
    ctx.scale(heading, 1);
    ctx.fillStyle = "#ff5c7a";
    ctx.shadowColor = "#ff5c7a";
    ctx.shadowBlur = 5;
    ctx.beginPath();
    ctx.arc(5, -1, 1.2, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawBiteMark() {
    if (G.ph !== "wait" || !G.fishItem || G.biteT <= 0) return;
    var y = G.bob.y - 26 + Math.sin(G.at * 14) * 3;
    ctx.save();
    ctx.font = "700 24px 'Space Mono', ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ff5c7a";
    ctx.shadowColor = "#ff5c7a";
    ctx.shadowBlur = 10;
    ctx.fillText("!", G.bob.x, y);
    ctx.restore();
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawChargeBar() {
    if (G.ph !== "charge" || !G.charge) return;
    var bw = Math.min(300, W * 0.72);
    var bx = (W - bw) / 2;
    var by = H - 52;
    var bh = 14;
    ctx.save();
    ctx.fillStyle = "rgba(13,6,24,0.82)";
    ctx.strokeStyle = "rgba(25,255,208,0.4)";
    ctx.lineWidth = 1;
    roundRect(bx - 3, by - 3, bw + 6, bh + 6, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(25,255,208,0.18)";
    ctx.fillRect(bx, by, bw * 0.35, bh);
    ctx.fillStyle = "rgba(25,255,208,0.45)";
    ctx.fillRect(bx + bw * 0.35, by, bw * 0.35, bh);
    ctx.fillStyle = "rgba(255,61,240,0.5)";
    ctx.fillRect(bx + bw * 0.7, by, bw * 0.3, bh);
    var mx = bx + bw * G.charge.p;
    ctx.fillStyle = "#f4ead8";
    ctx.fillRect(mx - 1.5, by - 4, 3, bh + 8);
    ctx.restore();
  }

  function meterBar(x, y, w, h, v, col, label) {
    ctx.fillStyle = "rgba(13,6,24,0.82)";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w * clamp(v, 0, 1), h);
    ctx.strokeStyle = "rgba(244,234,216,0.35)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.font = "9px 'Space Mono', ui-monospace, monospace";
    ctx.fillStyle = "rgba(244,234,216,0.8)";
    ctx.textAlign = "left";
    ctx.fillText(label, x, y - 5);
  }

  function drawMeters() {
    if (G.ph !== "reel" || !G.fish) return;
    var f = G.fish;
    var bw = Math.min(320, W * 0.72);
    var bx = (W - bw) / 2;
    var by = H - 76;
    ctx.save();
    meterBar(bx, by, bw, 10, f.P / 100, "#19ffd0", "LINE");
    var tCol = f.T > 90 ? "#ff2d55" : f.T > 75 ? "#ff5c7a" : "#ffb43d";
    var sx = f.T > 90 ? rnd(-1.5, 1.5) : 0;
    var pulse = f.T > 75 ? 0.75 + 0.25 * Math.sin(G.at * 16) : 1;
    ctx.globalAlpha = pulse;
    meterBar(
      bx + sx,
      by + 24,
      bw,
      10,
      f.T / 100,
      tCol,
      "TENSION" + (f.run === "run" ? " \u2014 RUN!" : ""),
    );
    ctx.restore();
  }

  function drawVignette() {
    var g = ctx.createRadialGradient(
      W / 2,
      H / 2,
      Math.min(W, H) * 0.42,
      W / 2,
      H / 2,
      Math.max(W, H) * 0.75,
    );
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(3,1,8,0.55)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    if (G.ph === "reel" && G.fish && G.fish.T > 80) {
      var a = ((G.fish.T - 80) / 20) * 0.3 * (0.6 + 0.4 * Math.sin(G.at * 18));
      var g2 = ctx.createRadialGradient(
        W / 2,
        H / 2,
        Math.min(W, H) * 0.3,
        W / 2,
        H / 2,
        Math.max(W, H) * 0.7,
      );
      g2.addColorStop(0, "rgba(255,45,85,0)");
      g2.addColorStop(1, "rgba(255,45,85," + a.toFixed(3) + ")");
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawFlash() {
    if (G.flash <= 0.004) return;
    ctx.save();
    ctx.globalAlpha = Math.min(0.85, G.flash);
    ctx.fillStyle = G.flashCol;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  function render() {
    var b = G.bob;
    b.dispY = b.y + (b.dip || 0);
    ctx.save();
    if (G.shake > 0.2) {
      ctx.translate(rnd(-G.shake, G.shake) * 0.5, rnd(-G.shake, G.shake) * 0.5);
    }
    drawSky();
    drawWater();
    drawDeepGlow();
    drawMotes();
    drawAmbientFish();
    drawScum();
    drawSurface();
    drawRipples();
    drawFishIn();
    drawBobber();
    drawBiteMark();
    drawParts();
    drawBubbles();
    drawRod();
    drawLine();
    drawChargeBar();
    drawMeters();
    ctx.restore();
    drawVignette();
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

  /* ---------- boot ---------- */

  function boot() {
    layout();
    seedWorld();
    btnSound.setAttribute("data-on", Snd.muted ? "false" : "true");
    btnSound.setAttribute(
      "aria-label",
      Snd.muted ? "Unmute sound" : "Mute sound",
    );
    buildPips();
    resetBobber();
    setState("menu");
    syncHud();
    refreshMenu();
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

  Object.defineProperty(window, "REELSLOP", {
    get: function () {
      return {
        state: G.state,
        ph: G.ph,
        score: G.score,
        lines: G.lines,
        caught: G.caught,
        diff: G.diffKey,
      };
    },
  });
})();
