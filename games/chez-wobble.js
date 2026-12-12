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

  /* ============ content ============ */
  var ITEMS = [
    { id: "soup", n: "SOUP", c: "#ffc93c", c2: "#ff9f1c" },
    { id: "roll", n: "BREAD ROLL", c: "#e8b06a", c2: "#c98a44" },
    { id: "snail", n: "ONE SNAIL", c: "#9be564", c2: "#6bb03a" },
    { id: "fish", n: "A WHOLE FISH", c: "#4cc9f0", c2: "#2b8fb5" },
    { id: "cone", n: "TRAFFIC CONE", c: "#ff5a5f", c2: "#c93338" },
    { id: "cake", n: "BIRTHDAY CAKE", c: "#ff9ecb", c2: "#d4649a" },
    { id: "clock", n: "GRANDFATHER CLOCK", c: "#b98a5a", c2: "#8a6238" },
    { id: "goose", n: "A LIVE GOOSE", c: "#fff4e0", c2: "#d8c9ae" },
    { id: "tiny", n: "A SMALLER WAITER", c: "#7a4b96", c2: "#4d1c66" },
    { id: "moon", n: "THE MOON", c: "#e8e4f0", c2: "#b9b3cc" },
  ];
  var COURSES = [
    { n: "Amuse-Bouche", dist: 14, time: 22, items: 3, haz: [] },
    {
      n: "The Starter",
      dist: 19,
      time: 24,
      items: 4,
      haz: [{ t: "rug", x: 9 }],
    },
    {
      n: "The Fish",
      dist: 24,
      time: 27,
      items: 5,
      haz: [
        { t: "rug", x: 8 },
        { t: "wet", x: 15, w: 3 },
      ],
    },
    {
      n: "The Main",
      dist: 29,
      time: 30,
      items: 6,
      haz: [
        { t: "wet", x: 9, w: 3 },
        { t: "rug", x: 19 },
        { t: "bird", at: 9 },
      ],
    },
    {
      n: "The Dessert",
      dist: 34,
      time: 33,
      items: 7,
      haz: [
        { t: "rug", x: 7 },
        { t: "wet", x: 14, w: 4 },
        { t: "rug", x: 25 },
        { t: "bird", at: 11 },
      ],
    },
    {
      n: "The Cheese Trolley",
      dist: 40,
      time: 38,
      items: 8,
      haz: [
        { t: "wet", x: 6, w: 3 },
        { t: "rug", x: 14 },
        { t: "wet", x: 21, w: 4 },
        { t: "rug", x: 31 },
        { t: "bird", at: 8 },
      ],
    },
  ];
  var DIFF = {
    stagiaire: {
      k: "stagiaire",
      label: "Stagiaire",
      fail: 0.92,
      g: 0.82,
      time: 1.3,
      mul: 0.8,
    },
    waiter: {
      k: "waiter",
      label: "Waiter",
      fail: 0.74,
      g: 1.0,
      time: 1.0,
      mul: 1.0,
    },
    maitre: {
      k: "maitre",
      label: "Maître D'",
      fail: 0.62,
      g: 1.14,
      time: 0.92,
      mul: 1.6,
    },
  };
  var SPILL_LINES = [
    ["THE SOUP HAS OPINIONS", "It has them on the floor now."],
    ["GRAVITY FILES A COMPLAINT", "Upheld, immediately."],
    ["THE GOOSE IS FREE", "Nobody is happy about this."],
    ["A SMALLER WAITER HAS FALLEN", "He is fine. He is not fine."],
    ["THE MOON IS IN THE SOUP", "Tides follow."],
    ["STRUCTURAL FAILURE", "The bread roll saw everything."],
    ["TABLE NINE SAW THAT", "Table nine tells everyone."],
  ];
  var TIMEOUT_LINES = [
    ["THE SOUP IS COLD", "The critic has ordered a taxi."],
    ["TOO SLOW, GASTRONOMICALLY", "The cheese has aged further."],
    ["THE CANDLE WENT OUT", "So did the mood."],
  ];
  var WIN_QUOTES = [
    '"Technically, food arrived." — Le Guide Furieux',
    '"The goose survived. One star, reluctantly." — La Fourchette',
    '"I have never seen a man move like a frightened crane. Two stars." — Michelin-ish',
  ];
  function rankFor(t, s) {
    if (s === 0 && t >= 9000) return "Legendary Tray";
    if (t >= 8000) return "Maître of Balance";
    if (t >= 5500) return "Head Waiter";
    if (t >= 3000) return "Waiter";
    if (t >= 1200) return "Busboy";
    return "Dishwasher";
  }

  /* ============ audio ============ */
  var Snd = {
    ctx: null,
    master: null,
    music: null,
    noise: null,
    muted: false,
    next: 0,
    step: 0,
    bar: 0,
    tempo: 1,
    creakT: 0,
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
      this.music = this.ctx.createGain();
      this.music.gain.value = 0.2;
      this.music.connect(this.master);
      var len = Math.floor(this.ctx.sampleRate * 1.2);
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      var d = this.noise.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.next = this.ctx.currentTime + 0.06;
    },
    unlock: function () {
      this.init();
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    },
    set: function (m) {
      this.muted = m;
      store("wobble.muted", m);
      if (this.master)
        this.master.gain.setTargetAtTime(
          m ? 0 : 0.8,
          this.ctx.currentTime,
          0.05,
        );
    },
    tone: function (f, f2, dur, vol, type, delay, dest) {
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
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(dest || this.master);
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
    acc: function (when, f, dur, vol) {
      if (!this.ctx || this.muted) return;
      var c = this.ctx;
      var g = c.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(vol, when + 0.03);
      g.gain.setValueAtTime(vol, when + dur * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      var lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 1500;
      lp.Q.value = 1;
      for (var i = 0; i < 2; i++) {
        var o = c.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = f;
        o.detune.value = i ? 9 : -9;
        o.connect(lp);
        o.start(when);
        o.stop(when + dur + 0.03);
      }
      lp.connect(g);
      g.connect(this.music);
    },
    schedule: function () {
      if (!this.ctx || this.muted) return;
      var c = this.ctx,
        beat = 0.4 / this.tempo;
      if (this.next < c.currentTime) this.next = c.currentTime + 0.04;
      while (this.next < c.currentTime + 0.16) {
        var s = this.step,
          t = this.next;
        var roots = [220, 293.66, 329.63, 220];
        var root = roots[this.bar % 4];
        if (s === 0) {
          this.tone(
            root / 2,
            0,
            beat * 0.9,
            0.16,
            "triangle",
            t - c.currentTime,
            this.music,
          );
        } else {
          var third =
            this.bar % 4 === 0 || this.bar % 4 === 3 ? 1.1892 : 1.2599;
          this.acc(t, root, 0.16, 0.05);
          this.acc(t, root * third, 0.16, 0.04);
          this.acc(t, root * 1.4983, 0.16, 0.035);
        }
        this.step = (s + 1) % 3;
        if (this.step === 0) this.bar++;
        this.next += beat;
      }
    },
    clink: function () {
      this.tone(1180, 1760, 0.14, 0.07, "sine");
      this.tone(1760, 2350, 0.1, 0.03, "sine", 0.02);
    },
    creak: function () {
      var n = performance.now();
      if (n - this.creakT < 150) return;
      this.creakT = n;
      this.nz(0.1, 0.03, rnd(500, 900), 260, "bandpass", 5);
    },
    thud: function () {
      this.nz(0.13, 0.09, 320, 110, "lowpass", 1);
      this.tone(90, 50, 0.12, 0.08, "sine");
    },
    splash: function () {
      this.nz(0.3, 0.07, 2200, 500, "bandpass", 0.8);
    },
    coo: function () {
      this.tone(420, 330, 0.2, 0.05, "sine");
      this.tone(360, 300, 0.24, 0.04, "sine", 0.2);
    },
    crash: function () {
      this.nz(0.6, 0.22, 2600, 180, "lowpass", 0.8);
      this.tone(180, 60, 0.5, 0.14, "square");
      var f = [233.08, 207.65, 174.61, 138.59];
      for (var i = 0; i < 4; i++)
        this.tone(f[i], f[i] * 0.94, 0.34, 0.13, "sawtooth", 0.28 + i * 0.26);
    },
    ding: function () {
      this.tone(1568, 2093, 0.3, 0.09, "sine");
      this.tone(2093, 2637, 0.4, 0.05, "sine", 0.05);
      this.nz(0.12, 0.05, 3000, 1200);
    },
    fanfare: function () {
      var s = [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < 4; i++)
        this.tone(s[i], 0, 0.7, 0.08, "triangle", i * 0.11);
    },
    ui: function () {
      this.tone(660, 440, 0.06, 0.05, "square");
    },
  };

  /* ============ canvas ============ */
  var LW = 960,
    LH = 540,
    PPM = 46,
    FLOORY = 452,
    SEG = 26;
  var canvas = $("game"),
    ctx = canvas.getContext("2d", { alpha: false });
  var frame = $("frame"),
    stage = $("stage"),
    botEl = $("bot"),
    topEl = $("top");
  var lw = 0,
    lh = 0,
    ldpr = 0;
  function layout() {
    document.documentElement.style.setProperty(
      "--top",
      (topEl.offsetHeight || 58) + "px",
    );
    document.documentElement.style.setProperty(
      "--bot",
      (botEl.offsetHeight || 104) + "px",
    );
    var r = stage.getBoundingClientRect();
    var sc = Math.min(
      Math.max(140, r.width - 18) / LW,
      Math.max(110, r.height - 18) / LH,
    );
    var w = Math.round(LW * sc),
      h = Math.round(LH * sc),
      dpr = Math.min(2, window.devicePixelRatio || 1);
    if (w === lw && h === lh && dpr === ldpr) return;
    lw = w;
    lh = h;
    ldpr = dpr;
    frame.style.width = w + "px";
    frame.style.height = h + "px";
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(sc * dpr, 0, 0, sc * dpr, 0, 0);
  }

  /* ============ physics constants ============ */
  var K0 = 30,
    G0 = 5.2,
    D0 = 6.0,
    IN0 = 0.75,
    ISC = 0.18,
    ACC = 6.4,
    DRAG = 2.1,
    DT = 1 / 120;
  var SWAY = 2.2,
    SWAY_THR = 0.9,
    SWAY_HS = 0.18,
    STEP_RATE = 1.7;

  /* ============ state ============ */
  var diffKey = load("wobble.diff", "waiter");
  if (!DIFF[diffKey]) diffKey = "waiter";
  var best = load("wobble.best", null);
  Snd.muted = load("wobble.muted", false) === true;
  var G = null,
    S = null;
  function newGame() {
    return {
      state: "menu",
      diff: diffKey,
      d: DIFF[diffKey],
      course: 0,
      spills: 0,
      tips: 0,
      clean: 0,
      totalTime: 0,
      results: [],
      courseSpills: 0,
    };
  }
  function newAttempt() {
    var c = COURSES[G.course],
      d = G.d;
    var st = {
      x: 0,
      vx: 0,
      ax: 0,
      t: 0,
      limit: c.time * d.time,
      dist: c.dist,
      n: 2,
      th: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      om: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      comp: 100,
      steady: false,
      items: [ITEMS[0], ITEMS[1]],
      stations: [],
      haz: [],
      bird: 0,
      birdAt: -1,
      wet: false,
      cam: 0,
      shake: 0,
      sx: 0,
      sy: 0,
      flash: 0,
      flashCol: "#ff5a5f",
      parts: [],
      dead: false,
      deadT: 0,
      won: false,
      bump: 0,
      walk: 0,
      swayPhase: 0,
      fail: d.fail,
      gmul: d.g,
      pop: 0,
      popI: -1,
      warnT: 0,
    };
    for (var i = 2; i < c.items; i++) {
      st.stations.push({
        x: (c.dist * (i - 1)) / (c.items - 1),
        item: ITEMS[
          Math.min(ITEMS.length - 1, i + (G.course > 2 ? G.course - 2 : 0))
        ],
        taken: false,
      });
    }
    for (var h = 0; h < c.haz.length; h++) {
      var z = c.haz[h];
      if (z.t === "bird") st.birdAt = z.at;
      else st.haz.push({ t: z.t, x: z.x, w: z.w || 1.2, done: false });
    }
    return st;
  }

  /* ============ flow ============ */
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
  var bannerT = 0,
    toastT = 0,
    cardT1 = 0,
    cardT2 = 0;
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
    }, 2000);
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
  function hideCard() {
    clearTimeout(cardT1);
    clearTimeout(cardT2);
    $("card").classList.remove("on");
    $("cardBtn").classList.remove("on");
  }
  function startCourse(i) {
    hideCard();
    G.course = i;
    S = newAttempt();
    setState("playing");
    syncHud(true);
    banner(
      "COURSE " + (i + 1) + " — " + COURSES[i].n.toUpperCase(),
      COURSES[i].dist +
        " m to table nine · " +
        COURSES[i].items +
        " items · keep the pace low",
    );
  }
  function startRun() {
    Snd.unlock();
    Snd.ui();
    G = newGame();
    closeOv();
    $("btnPause").dataset.paused = "false";
    startCourse(0);
    layout();
  }
  function retryCourse() {
    if (G.state !== "playing" && G.state !== "paused" && G.state !== "dead")
      return;
    hideCard();
    S = newAttempt();
    ov("pause", false);
    $("btnPause").dataset.paused = "false";
    setState("playing");
    syncHud(true);
    Snd.ui();
    toast("TRAY REBUILT");
  }
  function spill(reason) {
    if (S.dead || S.won) return;
    S.dead = true;
    S.deadT = 1.05;
    G.spills++;
    G.courseSpills++;
    S.shake = 22;
    S.flash = 0.6;
    S.flashCol = "#ff5a5f";
    var wx = S.x * PPM;
    for (var i = 0; i < 44; i++) {
      var a = rnd(0, TAU),
        sp = rnd(60, 320);
      S.parts.push({
        x: wx + rnd(-20, 20),
        y: FLOORY - 90 - rnd(0, 140),
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 90,
        r: rnd(2, 7),
        life: rnd(0.5, 1.3),
        max: 1.3,
        c: ["#ffc93c", "#ff5a5f", "#17c9c0", "#fff4e0", "#9be564"][
          (Math.random() * 5) | 0
        ],
        g: 900,
      });
    }
    Snd.crash();
    var L =
      reason === "time"
        ? TIMEOUT_LINES[(Math.random() * TIMEOUT_LINES.length) | 0]
        : SPILL_LINES[(Math.random() * SPILL_LINES.length) | 0];
    $("cardU").textContent =
      reason === "time" ? "THE CLOCK WON" : "THE TRAY WON";
    $("cardB").textContent = L[0];
    $("cardS").textContent = L[1];
    var b = $("cardBtn");
    b.textContent = "REBUILD THE TRAY";
    b.classList.add("on");
    setState("dead");
    clearTimeout(cardT1);
    cardT1 = setTimeout(function () {
      if (G.state === "dead") $("card").classList.add("on");
    }, 520);
    syncHud(true);
  }
  function deliver() {
    if (S.won || S.dead) return;
    S.won = true;
    var left = Math.max(0, S.limit - S.t);
    var tip = Math.round(
      (260 + left * 46 + S.comp * 2.4 + (G.courseSpills === 0 ? 420 : 0)) *
        G.d.mul,
    );
    G.tips += tip;
    G.totalTime += S.t;
    if (G.courseSpills === 0) G.clean++;
    G.results[G.course] = { tip: tip, time: S.t, spills: G.courseSpills };
    G.courseSpills = 0;
    S.flash = 0.4;
    S.flashCol = "#9be564";
    S.shake = 7;
    var wx = S.x * PPM;
    for (var i = 0; i < 48; i++) {
      var a = rnd(-Math.PI, 0),
        sp = rnd(80, 340);
      S.parts.push({
        x: wx + rnd(-30, 30),
        y: FLOORY - 120,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: rnd(2, 6),
        life: rnd(0.7, 1.6),
        max: 1.6,
        c: ["#ffc93c", "#9be564", "#17c9c0", "#ff5a5f", "#fff4e0"][
          (Math.random() * 5) | 0
        ],
        g: 520,
        conf: true,
        rot: rnd(0, TAU),
        rv: rnd(-9, 9),
      });
    }
    Snd.ding();
    setState("between");
    syncHud(true);
    if (G.course >= COURSES.length - 1) {
      clearTimeout(cardT2);
      cardT2 = setTimeout(function () {
        if (G.state === "between") finish();
      }, 800);
      return;
    }
    $("cardU").textContent =
      "COURSE " + (G.course + 1) + " DELIVERED  ·  +" + tip + " TIPS";
    $("cardB").textContent = COURSES[G.course + 1].n.toUpperCase();
    $("cardS").textContent =
      COURSES[G.course + 1].dist +
      " m · " +
      COURSES[G.course + 1].items +
      " items · " +
      Math.round(COURSES[G.course + 1].time * G.d.time) +
      " seconds";
    var b = $("cardBtn");
    b.textContent = "NEXT COURSE →";
    b.classList.add("on");
    clearTimeout(cardT1);
    clearTimeout(cardT2);
    cardT1 = setTimeout(function () {
      if (G.state === "between") $("card").classList.add("on");
    }, 420);
    cardT2 = setTimeout(function () {
      if (G.state === "between") startCourse(G.course + 1);
    }, 2400);
  }
  function nextCourse() {
    if (G.state === "between" && G.course < COURSES.length - 1)
      startCourse(G.course + 1);
  }
  function finish() {
    hideCard();
    setState("done");
    Snd.fanfare();
    var isBest = !best || !best[diffKey] || G.tips > best[diffKey].tips;
    if (isBest) {
      best = best || {};
      best[diffKey] = { tips: G.tips, spills: G.spills };
      store("wobble.best", best);
    }
    $("rTips").textContent = G.tips.toLocaleString("en-US");
    $("rCourses").textContent = COURSES.length + "/" + COURSES.length;
    $("rSpills").textContent = G.spills;
    $("rClean").textContent = G.clean + "/" + COURSES.length;
    $("rTime").textContent = G.totalTime.toFixed(1) + "s";
    $("rRank").textContent = rankFor(G.tips, G.spills);
    $("rDiff").textContent = G.d.label;
    $("rBest").textContent =
      best && best[diffKey] ? best[diffKey].tips.toLocaleString("en-US") : "—";
    $("rNew").textContent = isBest ? "NEW HOUSE RECORD" : "";
    $("rQuote").textContent =
      G.spills === 0
        ? WIN_QUOTES[2]
        : G.spills < 6
          ? WIN_QUOTES[1]
          : WIN_QUOTES[0];
    $("rStamp").textContent =
      G.spills === 0 ? "THREE STARS" : G.spills < 6 ? "TWO STARS" : "ONE STAR";
    $("btnMaitre").style.display =
      diffKey === "maitre" ? "none" : "inline-flex";
    courseGrid($("rCourses2"));
    setTimeout(function () {
      if (G.state === "done") ov("result", true);
    }, 420);
  }
  function courseGrid(host) {
    host.innerHTML = "";
    for (var i = 0; i < COURSES.length; i++) {
      var r = G.results[i];
      var d = document.createElement("div");
      d.className =
        "cc" +
        (r ? " done" : "") +
        (G.course === i && G.state !== "done" ? " cur" : "");
      d.innerHTML =
        "<b>" +
        (i + 1) +
        "</b><span>" +
        (r ? r.tip + " tips" : COURSES[i].items + " items") +
        "</span>";
      host.appendChild(d);
    }
  }
  function pauseGame() {
    if (G.state !== "playing") return;
    setState("paused");
    $("pCourse").textContent = G.course + 1 + " — " + COURSES[G.course].n;
    $("pSpill").textContent = G.spills;
    $("pTips").textContent = G.tips.toLocaleString("en-US");
    courseGrid($("pCourses"));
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
    if (Snd.ctx) Snd.next = Snd.ctx.currentTime + 0.05;
  }
  function toMenu() {
    Snd.ui();
    closeOv();
    hideCard();
    G = newGame();
    S = newAttempt();
    setState("menu");
    refreshMenu();
    ov("menu", true);
    $("btnPause").dataset.paused = "false";
  }
  function refreshMenu() {
    var b = best && best[diffKey];
    $("menuBest").textContent = b
      ? b.tips.toLocaleString("en-US") + " tips"
      : "—";
    $("menuRank").textContent = b ? rankFor(b.tips, b.spills) : "Unemployed";
  }
  function setDiff(k) {
    if (!DIFF[k]) return;
    diffKey = k;
    store("wobble.diff", k);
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
    if (G && G.state === "menu") S = newAttempt();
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

  /* ============ input ============ */
  var KEYS = { left: false, right: false, steady: false };
  window.addEventListener("keydown", function (ev) {
    var k = ev.key;
    if (k === "a" || k === "A" || k === "ArrowLeft") {
      KEYS.left = true;
      ev.preventDefault();
    }
    if (k === "d" || k === "D" || k === "ArrowRight") {
      KEYS.right = true;
      ev.preventDefault();
    }
    if (k === " " || k === "Spacebar") {
      ev.preventDefault();
      if (G.state === "menu") {
        startRun();
        return;
      }
      if (G.state === "dead") {
        retryCourse();
        return;
      }
      if (G.state === "between") {
        nextCourse();
        return;
      }
      if (G.state === "done") {
        startRun();
        return;
      }
      KEYS.steady = true;
    }
    if (k === "p" || k === "P" || k === "Escape") {
      if (G.state === "playing") pauseGame();
      else if (G.state === "paused") resumeGame();
    }
    if (k === "r" || k === "R") {
      if (G.state === "done") startRun();
      else if (G.state !== "menu") retryCourse();
    }
    if (k === "m" || k === "M") toggleMute();
    if (k === "Enter" && G.state === "menu") startRun();
  });
  window.addEventListener("keyup", function (ev) {
    var k = ev.key;
    if (k === "a" || k === "A" || k === "ArrowLeft") KEYS.left = false;
    if (k === "d" || k === "D" || k === "ArrowRight") KEYS.right = false;
    if (k === " " || k === "Spacebar") KEYS.steady = false;
  });
  window.addEventListener("blur", function () {
    KEYS.left = KEYS.right = KEYS.steady = false;
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && G && G.state === "playing") pauseGame();
  });
  canvas.addEventListener("pointerdown", function (ev) {
    Snd.unlock();
    ev.preventDefault();
    if (G.state === "dead") retryCourse();
  });
  canvas.addEventListener("contextmenu", function (ev) {
    ev.preventDefault();
  });
  $("cardBtn").addEventListener("click", function (ev) {
    ev.stopPropagation();
    Snd.unlock();
    if (G.state === "dead") retryCourse();
    else if (G.state === "between") nextCourse();
    this.blur();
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
          KEYS[k] = true;
          b.classList.add("held");
        };
        var off = function () {
          KEYS[k] = false;
          b.classList.remove("held");
        };
        b.addEventListener("pointerdown", on);
        b.addEventListener("pointerup", off);
        b.addEventListener("pointerleave", off);
        b.addEventListener("pointercancel", off);
      })(bs[i]);
    }
  })();
  function bind(id, fn) {
    var e = $(id);
    e.addEventListener("click", function (ev) {
      ev.stopPropagation();
      Snd.unlock();
      fn();
      e.blur();
    });
  }
  bind("btnBegin", startRun);
  bind("btnAgain", startRun);
  bind("btnResume", resumeGame);
  bind("btnPRetry", retryCourse);
  bind("btnPMenu", toMenu);
  bind("btnRMenu", toMenu);
  bind("btnRestart", retryCourse);
  bind("btnPause", function () {
    if (G.state === "playing") pauseGame();
    else if (G.state === "paused") resumeGame();
  });
  bind("btnSound", toggleMute);
  bind("btnMaitre", function () {
    setDiff("maitre");
    startRun();
  });
  $("crest").addEventListener("click", function (ev) {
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

  /* ============ simulation ============ */
  function physics(dt) {
    var s = S,
      c = COURSES[G.course];
    s.t += dt;
    var drive = (KEYS.right ? 1 : 0) - (KEYS.left ? 1 : 0);
    var topAng = s.th[s.n - 1],
      topRate = s.om[s.n - 1];
    s.steady = KEYS.steady && s.comp > 1;
    if (s.steady) s.comp = Math.max(0, s.comp - 28 * dt);
    else s.comp = Math.min(100, s.comp + 13 * dt);
    var gScale = s.steady ? 0.45 : 1,
      dScale = s.steady ? 1.7 : 1,
      aScale = s.steady ? 0.5 : 1;

    s.wet = false;
    for (var h = 0; h < s.haz.length; h++) {
      var z = s.haz[h];
      if (z.t === "wet" && s.x > z.x && s.x < z.x + z.w) s.wet = true;
      if (z.t === "rug" && !z.done && s.x >= z.x) {
        z.done = true;
        var imp = clamp(Math.abs(s.vx), 0, 3) * 0.16;
        for (var q = 0; q < s.n; q++)
          s.om[q] += (q % 2 ? 1 : -1) * imp * rnd(0.6, 1.3);
        s.shake = Math.max(s.shake, 7);
        Snd.thud();
        banner("A RUG", "Nobody moved it. Nobody ever moves it.");
      }
    }
    if (s.birdAt >= 0 && s.t >= s.birdAt) {
      s.birdAt = -1;
      s.bird = 7;
      Snd.coo();
      banner("A PIGEON HAS LANDED", "It is on the moon. It is not leaving.");
    }
    if (s.bird > 0) s.bird -= dt;

    var drag = DRAG * (s.wet ? 0.45 : 1);
    s.ax = drive * ACC * aScale - s.vx * drag;
    if (s.wet) s.ax += Math.sin(s.t * 11) * 0.5;
    s.vx += s.ax * dt;
    s.x += s.vx * dt;
    var speed = Math.abs(s.vx);
    s.walk += speed * dt * 7;
    s.swayPhase += speed * dt * STEP_RATE;
    if (s.x < 0) {
      s.x = 0;
      s.vx = Math.max(0, s.vx);
    }
    if (s.x > s.dist + 1.6) {
      if (s.vx > 0.4) {
        for (var b = 0; b < s.n; b++) s.om[b] += s.vx * 0.1;
        s.shake = Math.max(s.shake, 6);
        Snd.thud();
      }
      s.x = s.dist + 1.6;
      s.vx = Math.min(s.vx, 0);
    }

    var birdG = s.bird > 0 ? 1.16 : 1;
    var pump = SWAY * Math.max(0, speed - SWAY_THR) * Math.sin(s.swayPhase);
    for (var i = 0; i < s.n; i++) {
      var below = i > 0 ? s.th[i - 1] : 0,
        obelow = i > 0 ? s.om[i - 1] : 0;
      var kStiff = K0 * (1 - 0.09 * i);
      var gTor = G0 * (1 + 0.35 * i) * gScale * s.gmul * birdG;
      var dmp = D0 * dScale;
      var inert = IN0 * (1 + ISC * i);
      var tq =
        -s.ax * inert * Math.cos(s.th[i]) +
        gTor * Math.sin(s.th[i]) +
        kStiff * (below - s.th[i]) -
        dmp * (s.om[i] - obelow) +
        pump * (1 + SWAY_HS * i);
      if (s.wet) tq += Math.sin(s.t * 17 + i) * 1.1;
      s.om[i] += tq * dt;
      s.th[i] += s.om[i] * dt;
    }
    if (Math.abs(topRate) > 1.6) Snd.creak();

    for (var st = 0; st < s.stations.length; st++) {
      var q2 = s.stations[st];
      if (!q2.taken && s.x >= q2.x) {
        q2.taken = true;
        s.n = Math.min(10, s.n + 1);
        s.th[s.n - 1] = s.th[s.n - 2];
        s.om[s.n - 1] = s.om[s.n - 2];
        s.items.push(q2.item);
        s.pop = 0.35;
        s.popI = s.n - 1;
        Snd.clink();
        banner(
          q2.item.n + " ADDED",
          "The tray is now " + s.n + " items tall. Slow down.",
        );
        for (var p = 0; p < 12; p++) {
          var a = rnd(0, TAU);
          S.parts.push({
            x: s.x * PPM,
            y: FLOORY - 90 - s.n * SEG,
            vx: Math.cos(a) * rnd(30, 120),
            vy: Math.sin(a) * rnd(30, 120),
            r: rnd(1.5, 3.5),
            life: rnd(0.25, 0.6),
            max: 0.6,
            c: q2.item.c,
            g: 300,
          });
        }
      }
    }

    if (Math.abs(s.th[s.n - 1]) > s.fail) {
      spill("tray");
      return;
    }
    if (s.t >= s.limit) {
      spill("time");
      return;
    }
    if (s.x >= s.dist && Math.abs(s.vx) < 1.6 && s.n >= c.items) {
      deliver();
    }
  }
  function world(dt) {
    var s = S;
    s.shake *= Math.exp(-dt * 8);
    if (s.shake < 0.05) s.shake = 0;
    s.sx = (Math.random() - 0.5) * s.shake;
    s.sy = (Math.random() - 0.5) * s.shake;
    if (s.flash > 0) s.flash = Math.max(0, s.flash - dt * 2.2);
    if (s.pop > 0) s.pop = Math.max(0, s.pop - dt);
    s.cam += (s.x * PPM - s.cam) * (1 - Math.exp(-dt * 6));
    for (var i = s.parts.length - 1; i >= 0; i--) {
      var q = s.parts[i];
      q.life -= dt;
      if (q.life <= 0) {
        s.parts.splice(i, 1);
        continue;
      }
      q.vy += q.g * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.vx *= 0.99;
      if (q.conf) q.rot += q.rv * dt;
      if (q.y > FLOORY + 4) {
        q.y = FLOORY + 4;
        q.vy *= -0.32;
        q.vx *= 0.6;
      }
    }
    if (s.dead && s.deadT > 0) s.deadT -= dt;
  }

  /* ============ drawing ============ */
  function drawItem(c, it, w, h, idx, scale) {
    var sc = scale || 1;
    c.save();
    c.scale(sc, sc);
    c.lineWidth = 2.4;
    c.strokeStyle = "#180722";
    var W = w,
      H = h;
    if (it.id === "soup") {
      c.fillStyle = it.c2;
      c.beginPath();
      c.moveTo(-W / 2, -H / 2);
      c.lineTo(W / 2, -H / 2);
      c.lineTo(W / 2 - 5, H / 2);
      c.lineTo(-W / 2 + 5, H / 2);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = it.c;
      c.beginPath();
      c.ellipse(0, -H / 2, W / 2, H * 0.22, 0, 0, TAU);
      c.fill();
      c.stroke();
    } else if (it.id === "roll") {
      c.fillStyle = it.c;
      c.beginPath();
      c.ellipse(0, 0, W / 2, H / 2, 0, 0, TAU);
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(-W * 0.2, -H * 0.2);
      c.lineTo(W * 0.2, -H * 0.2);
      c.stroke();
    } else if (it.id === "snail") {
      c.fillStyle = it.c2;
      c.beginPath();
      c.ellipse(-4, 2, W * 0.36, H * 0.4, 0, 0, TAU);
      c.fill();
      c.stroke();
      c.fillStyle = it.c;
      c.beginPath();
      c.arc(2, -2, H * 0.42, 0, TAU);
      c.fill();
      c.stroke();
      c.beginPath();
      c.arc(2, -2, H * 0.2, 0, TAU);
      c.stroke();
      c.beginPath();
      c.moveTo(-W * 0.4, -H * 0.1);
      c.lineTo(-W * 0.5, -H * 0.5);
      c.stroke();
    } else if (it.id === "fish") {
      c.fillStyle = it.c;
      c.beginPath();
      c.ellipse(2, 0, W * 0.4, H * 0.42, 0, 0, TAU);
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(-W * 0.34, 0);
      c.lineTo(-W * 0.5, -H * 0.4);
      c.lineTo(-W * 0.5, H * 0.4);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = "#fff4e0";
      c.beginPath();
      c.arc(W * 0.2, -H * 0.1, 3.4, 0, TAU);
      c.fill();
      c.stroke();
      c.fillStyle = "#180722";
      c.beginPath();
      c.arc(W * 0.22, -H * 0.1, 1.5, 0, TAU);
      c.fill();
    } else if (it.id === "cone") {
      c.fillStyle = it.c;
      c.beginPath();
      c.moveTo(0, -H * 0.55);
      c.lineTo(W * 0.36, H * 0.4);
      c.lineTo(-W * 0.36, H * 0.4);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = "#fff4e0";
      c.fillRect(-W * 0.22, -H * 0.05, W * 0.44, H * 0.16);
      c.fillStyle = it.c2;
      c.fillRect(-W * 0.44, H * 0.36, W * 0.88, H * 0.16);
      c.strokeRect(-W * 0.44, H * 0.36, W * 0.88, H * 0.16);
    } else if (it.id === "cake") {
      c.fillStyle = it.c;
      c.fillRect(-W * 0.4, -H * 0.2, W * 0.8, H * 0.6);
      c.strokeRect(-W * 0.4, -H * 0.2, W * 0.8, H * 0.6);
      c.fillStyle = "#fff4e0";
      c.fillRect(-W * 0.4, -H * 0.28, W * 0.8, H * 0.14);
      c.strokeRect(-W * 0.4, -H * 0.28, W * 0.8, H * 0.14);
      c.strokeStyle = "#ff5a5f";
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(0, -H * 0.28);
      c.lineTo(0, -H * 0.6);
      c.stroke();
      c.fillStyle = "#ffc93c";
      c.beginPath();
      c.ellipse(0, -H * 0.68, 2.6, 4.2, 0, 0, TAU);
      c.fill();
    } else if (it.id === "clock") {
      c.fillStyle = it.c;
      c.fillRect(-W * 0.3, -H * 0.5, W * 0.6, H);
      c.strokeRect(-W * 0.3, -H * 0.5, W * 0.6, H);
      c.fillStyle = "#fff4e0";
      c.beginPath();
      c.arc(0, -H * 0.22, H * 0.22, 0, TAU);
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(0, -H * 0.22);
      c.lineTo(0, -H * 0.36);
      c.moveTo(0, -H * 0.22);
      c.lineTo(H * 0.12, -H * 0.22);
      c.stroke();
      c.fillStyle = it.c2;
      c.fillRect(-W * 0.16, H * 0.05, W * 0.32, H * 0.34);
    } else if (it.id === "goose") {
      c.fillStyle = it.c;
      c.beginPath();
      c.ellipse(-2, 2, W * 0.36, H * 0.36, 0, 0, TAU);
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(W * 0.16, -H * 0.05);
      c.quadraticCurveTo(W * 0.36, -H * 0.5, W * 0.24, -H * 0.62);
      c.lineWidth = 6;
      c.strokeStyle = it.c;
      c.stroke();
      c.lineWidth = 2.4;
      c.strokeStyle = "#180722";
      c.beginPath();
      c.arc(W * 0.24, -H * 0.66, H * 0.19, 0, TAU);
      c.fillStyle = it.c;
      c.fill();
      c.stroke();
      c.fillStyle = "#ffc93c";
      c.beginPath();
      c.moveTo(W * 0.36, -H * 0.66);
      c.lineTo(W * 0.54, -H * 0.6);
      c.lineTo(W * 0.36, -H * 0.54);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = "#180722";
      c.beginPath();
      c.arc(W * 0.27, -H * 0.7, 1.5, 0, TAU);
      c.fill();
    } else if (it.id === "tiny") {
      c.fillStyle = it.c;
      c.beginPath();
      c.moveTo(-W * 0.24, H * 0.5);
      c.lineTo(-W * 0.2, -H * 0.16);
      c.quadraticCurveTo(0, -H * 0.5, W * 0.2, -H * 0.16);
      c.lineTo(W * 0.24, H * 0.5);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = "#fff4e0";
      c.beginPath();
      c.arc(0, -H * 0.34, H * 0.2, 0, TAU);
      c.fill();
      c.stroke();
      c.fillStyle = "#ff5a5f";
      c.fillRect(-4, -H * 0.16, 8, 3);
      c.fillStyle = "#180722";
      c.fillRect(-3, -H * 0.38, 2, 2);
      c.fillRect(1, -H * 0.38, 2, 2);
    } else {
      c.fillStyle = it.c;
      c.beginPath();
      c.arc(0, 0, H * 0.48, 0, TAU);
      c.fill();
      c.stroke();
      c.fillStyle = it.c2;
      c.beginPath();
      c.arc(-H * 0.16, -H * 0.12, H * 0.11, 0, TAU);
      c.fill();
      c.beginPath();
      c.arc(H * 0.18, H * 0.1, H * 0.08, 0, TAU);
      c.fill();
      c.beginPath();
      c.arc(H * 0.02, -H * 0.26, H * 0.06, 0, TAU);
      c.fill();
    }
    if (
      it.id !== "tiny" &&
      it.id !== "moon" &&
      it.id !== "goose" &&
      it.id !== "clock"
    ) {
      c.fillStyle = "#fff4e0";
      c.beginPath();
      c.arc(-5, H * 0.06, 3.2, 0, TAU);
      c.fill();
      c.beginPath();
      c.arc(4, H * 0.06, 3.2, 0, TAU);
      c.fill();
      c.lineWidth = 1.2;
      c.strokeStyle = "#180722";
      c.beginPath();
      c.arc(-5, H * 0.06, 3.2, 0, TAU);
      c.stroke();
      c.beginPath();
      c.arc(4, H * 0.06, 3.2, 0, TAU);
      c.stroke();
      c.fillStyle = "#180722";
      var look = clamp((S ? S.th[Math.min(idx, S.n - 1)] : 0) * 5, -1.4, 1.4);
      c.beginPath();
      c.arc(-5 + look, H * 0.06, 1.4, 0, TAU);
      c.fill();
      c.beginPath();
      c.arc(4 + look, H * 0.06, 1.4, 0, TAU);
      c.fill();
    }
    c.restore();
  }
  function stackPoints() {
    var s = S,
      pts = [],
      px = s.x * PPM,
      py = FLOORY - 96;
    pts.push([px, py]);
    for (var i = 0; i < s.n; i++) {
      px += Math.sin(s.th[i]) * SEG;
      py -= Math.cos(s.th[i]) * SEG;
      pts.push([px, py]);
    }
    return pts;
  }
  function render() {
    var s = S;
    var camX = s.cam - LW * 0.34;
    ctx.save();
    ctx.translate(s.sx, s.sy);
    var g = ctx.createLinearGradient(0, 0, 0, FLOORY);
    g.addColorStop(0, "#1fb5ad");
    g.addColorStop(0.62, "#17c9c0");
    g.addColorStop(1, "#0e8f89");
    ctx.fillStyle = g;
    ctx.fillRect(-40, -40, LW + 80, FLOORY + 40);
    ctx.fillStyle = "rgba(255,244,224,.07)";
    for (var sx = -((camX * 0.35) % 56); sx < LW + 56; sx += 56)
      ctx.fillRect(sx, 0, 26, FLOORY - 96);
    ctx.fillStyle = "#ffc93c";
    ctx.fillRect(-40, FLOORY - 96, LW + 80, 96);
    ctx.fillStyle = "#e8ae2a";
    for (var wx = -((camX * 0.6) % 72); wx < LW + 72; wx += 72)
      ctx.fillRect(wx, FLOORY - 96, 36, 96);
    ctx.strokeStyle = "#180722";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-40, FLOORY - 96);
    ctx.lineTo(LW + 40, FLOORY - 96);
    ctx.stroke();
    for (var f = 0; f < 4; f++) {
      var fx =
        ((((f * 300 - camX * 0.5) % (LW + 400)) + LW + 400) % (LW + 400)) - 200;
      ctx.save();
      ctx.translate(fx, 110);
      ctx.fillStyle = "#fff4e0";
      ctx.fillRect(-34, -26, 68, 52);
      ctx.strokeStyle = "#180722";
      ctx.lineWidth = 3;
      ctx.strokeRect(-34, -26, 68, 52);
      ctx.fillStyle = ["#ff5a5f", "#4cc9f0", "#9be564", "#ffc93c"][f % 4];
      ctx.beginPath();
      ctx.arc(0, 2, 15, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "#180722";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    for (var l = 0; l < 5; l++) {
      var lx =
        ((((l * 260 - camX * 0.8) % (LW + 320)) + LW + 320) % (LW + 320)) - 160;
      ctx.strokeStyle = "#180722";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx, 44);
      ctx.stroke();
      ctx.fillStyle = "#ff5a5f";
      ctx.beginPath();
      ctx.moveTo(lx - 20, 66);
      ctx.lineTo(lx + 20, 66);
      ctx.lineTo(lx + 11, 44);
      ctx.lineTo(lx - 11, 44);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#180722";
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.16;
      var lg = ctx.createRadialGradient(lx, 72, 0, lx, 72, 90);
      lg.addColorStop(0, "#ffc93c");
      lg.addColorStop(1, "rgba(255,201,60,0)");
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, 72, 90, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    for (var y = FLOORY; y < LH + 40; y += 22) {
      var off = ((y - FLOORY) / 22) % 2 ? 22 : 0;
      for (var x = -(camX % 44) + off - 44; x < LW + 44; x += 44) {
        ctx.fillStyle =
          ((((x + camX) / 44) | 0) + (((y - FLOORY) / 22) | 0)) % 2
            ? "#ffc93c"
            : "#fff4e0";
        ctx.fillRect(x, y, 44, 22);
      }
    }
    ctx.strokeStyle = "rgba(24,7,34,.22)";
    ctx.lineWidth = 1;
    for (var y2 = FLOORY; y2 < LH + 40; y2 += 22) {
      ctx.beginPath();
      ctx.moveTo(-40, y2);
      ctx.lineTo(LW + 40, y2);
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(-camX, 0);

    ctx.fillStyle = "#4d1c66";
    ctx.fillRect(-70, FLOORY - 210, 70, 210);
    ctx.strokeStyle = "#180722";
    ctx.lineWidth = 3;
    ctx.strokeRect(-70, FLOORY - 210, 70, 210);
    ctx.fillStyle = "#ffc93c";
    ctx.fillRect(-58, FLOORY - 190, 46, 60);
    ctx.fillStyle = "#180722";
    ctx.font = '700 11px "Space Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText("KITCHEN", -35, FLOORY - 155);
    ctx.textAlign = "left";

    for (var hz = 0; hz < s.haz.length; hz++) {
      var z = s.haz[hz],
        zx = z.x * PPM;
      if (z.t === "wet") {
        ctx.fillStyle = "rgba(76,201,240,.62)";
        ctx.beginPath();
        ctx.ellipse(
          zx + (z.w * PPM) / 2,
          FLOORY + 8,
          (z.w * PPM) / 2,
          11,
          0,
          0,
          TAU,
        );
        ctx.fill();
        ctx.strokeStyle = "#2b8fb5";
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.fillStyle = "#180722";
        ctx.font = '700 9px "Space Mono", monospace';
        ctx.textAlign = "center";
        ctx.fillText("WET", zx + (z.w * PPM) / 2, FLOORY + 12);
        ctx.textAlign = "left";
      } else {
        ctx.fillStyle = "#ff5a5f";
        ctx.fillRect(zx - 24, FLOORY - 3, 48, 10);
        ctx.strokeStyle = "#180722";
        ctx.lineWidth = 2.4;
        ctx.strokeRect(zx - 24, FLOORY - 3, 48, 10);
        ctx.fillStyle = "#c93338";
        for (var fr = 0; fr < 5; fr++)
          ctx.fillRect(zx - 22 + fr * 10, FLOORY - 7, 3, 5);
      }
    }
    for (var st2 = 0; st2 < s.stations.length; st2++) {
      var q = s.stations[st2];
      if (q.taken) continue;
      var qx = q.x * PPM;
      ctx.fillStyle = "#7a4b96";
      ctx.fillRect(qx - 16, FLOORY - 30, 32, 30);
      ctx.strokeStyle = "#180722";
      ctx.lineWidth = 2.6;
      ctx.strokeRect(qx - 16, FLOORY - 30, 32, 30);
      ctx.save();
      ctx.translate(qx, FLOORY - 46 + Math.sin(s.t * 3 + st2) * 3);
      drawItem(ctx, q.item, 34, 22, 0, 0.8);
      ctx.restore();
      ctx.fillStyle = "#180722";
      ctx.font = '700 8px "Space Mono", monospace';
      ctx.textAlign = "center";
      ctx.fillText(q.item.n, qx, FLOORY - 64);
      ctx.textAlign = "left";
    }

    var tx = s.dist * PPM;
    ctx.fillStyle = "#fff4e0";
    ctx.fillRect(tx - 6, FLOORY - 56, 86, 10);
    ctx.strokeStyle = "#180722";
    ctx.lineWidth = 3;
    ctx.strokeRect(tx - 6, FLOORY - 56, 86, 10);
    ctx.fillStyle = "#ff5a5f";
    ctx.fillRect(tx + 2, FLOORY - 46, 70, 46);
    ctx.strokeRect(tx + 2, FLOORY - 46, 70, 46);
    ctx.fillStyle = "#4d1c66";
    ctx.fillRect(tx + 22, FLOORY - 108, 32, 52);
    ctx.strokeRect(tx + 22, FLOORY - 108, 32, 52);
    ctx.fillStyle = "#fff4e0";
    ctx.beginPath();
    ctx.arc(tx + 38, FLOORY - 118, 15, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#180722";
    ctx.beginPath();
    ctx.arc(tx + 33, FLOORY - 121, 2.4, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(tx + 43, FLOORY - 121, 2.4, 0, TAU);
    ctx.fill();
    ctx.fillRect(tx + 30, FLOORY - 113, 16, 3);
    ctx.fillStyle = "#ffc93c";
    ctx.fillRect(tx + 62, FLOORY - 76, 6, 20);
    ctx.strokeRect(tx + 62, FLOORY - 76, 6, 20);
    ctx.fillStyle = "#ff9f1c";
    ctx.beginPath();
    ctx.ellipse(tx + 65, FLOORY - 80, 3, 5.5, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#180722";
    ctx.font = '700 10px "Space Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText("TABLE 9", tx + 38, FLOORY + 22);
    ctx.textAlign = "left";

    var pts = stackPoints();
    var bx = pts[0][0],
      by = pts[0][1];
    ctx.fillStyle = "rgba(24,7,34,.28)";
    ctx.beginPath();
    ctx.ellipse(bx, FLOORY + 6, 26, 7, 0, 0, TAU);
    ctx.fill();
    var lean = clamp(s.vx * 0.06, -0.22, 0.22);
    var bob = Math.abs(Math.sin(s.walk)) * Math.min(3, Math.abs(s.vx) * 1.4);
    ctx.save();
    ctx.translate(bx, FLOORY - bob);
    ctx.rotate(lean * 0.3);
    var legA = Math.sin(s.walk) * 7,
      legB = -legA;
    ctx.strokeStyle = "#180722";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-3, -24);
    ctx.lineTo(-3 + legA, -2 + bob);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(3, -24);
    ctx.lineTo(3 + legB, -2 + bob);
    ctx.stroke();
    ctx.fillStyle = "#3d1652";
    ctx.beginPath();
    ctx.moveTo(-13, -26);
    ctx.lineTo(-11, -62);
    ctx.quadraticCurveTo(0, -74, 11, -62);
    ctx.lineTo(13, -26);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#180722";
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.fillStyle = "#fff4e0";
    ctx.beginPath();
    ctx.moveTo(-5, -62);
    ctx.lineTo(5, -62);
    ctx.lineTo(3, -34);
    ctx.lineTo(-3, -34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ff5a5f";
    ctx.beginPath();
    ctx.moveTo(-6, -64);
    ctx.lineTo(0, -60);
    ctx.lineTo(6, -64);
    ctx.lineTo(0, -57);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#180722";
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = "#f0d9b8";
    ctx.beginPath();
    ctx.arc(0, -80, 11, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#180722";
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.fillStyle = "#180722";
    var eye = clamp(s.th[s.n - 1] * 7, -2.6, 2.6);
    ctx.beginPath();
    ctx.arc(-4 + eye, -83, 2.2, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(4 + eye, -83, 2.2, 0, TAU);
    ctx.fill();
    ctx.fillRect(-5, -75, 10, 2.4);
    if (Math.abs(s.th[s.n - 1]) / s.fail > 0.55) {
      ctx.strokeStyle = "#180722";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -71, 3.4, 0, Math.PI);
      ctx.stroke();
    }
    ctx.strokeStyle = "#f0d9b8";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(8, -58);
    ctx.lineTo(2, -92);
    ctx.stroke();
    ctx.strokeStyle = "#180722";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(8, -58);
    ctx.lineTo(2, -92);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "#ffc93c";
    ctx.beginPath();
    ctx.ellipse(bx, by - bob, 26, 6, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#180722";
    ctx.lineWidth = 2.6;
    ctx.stroke();

    for (var i = 0; i < s.n; i++) {
      var a2 = pts[i],
        b2 = pts[i + 1];
      var mx2 = (a2[0] + b2[0]) / 2,
        my = (a2[1] + b2[1]) / 2 - bob;
      var it = s.items[i] || ITEMS[0];
      var sc2 = 1 + (s.popI === i ? s.pop * 0.9 : 0);
      ctx.save();
      ctx.translate(mx2, my);
      ctx.rotate(s.th[i]);
      drawItem(ctx, it, 40, 24, i, sc2);
      ctx.restore();
    }
    if (s.bird > 0) {
      var tp = pts[s.n];
      ctx.save();
      ctx.translate(tp[0], tp[1] - 10 - bob);
      ctx.fillStyle = "#b9a3cc";
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 8, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "#180722";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(8, -7, 5, 0, TAU);
      ctx.fillStyle = "#b9a3cc";
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffc93c";
      ctx.beginPath();
      ctx.moveTo(12, -7);
      ctx.lineTo(18, -5);
      ctx.lineTo(12, -4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#180722";
      ctx.beginPath();
      ctx.arc(9, -8, 1.3, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    for (var p = 0; p < s.parts.length; p++) {
      var q2 = s.parts[p],
        al = clamp(q2.life / q2.max, 0, 1);
      ctx.globalAlpha = al;
      ctx.fillStyle = q2.c;
      if (q2.conf) {
        ctx.save();
        ctx.translate(q2.x, q2.y);
        ctx.rotate(q2.rot);
        ctx.fillRect(-q2.r, -q2.r * 0.5, q2.r * 2, q2.r);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(q2.x, q2.y, q2.r * (0.4 + al * 0.6), 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    var fear = Math.abs(s.th[s.n - 1]) / s.fail;
    if (fear > 0.5) {
      var fa = ((fear - 0.5) / 0.5) * 0.4 * (0.6 + 0.4 * Math.sin(s.t * 14));
      var vg = ctx.createRadialGradient(
        LW / 2,
        LH / 2,
        LH * 0.28,
        LW / 2,
        LH / 2,
        LW * 0.7,
      );
      vg.addColorStop(0, "rgba(255,90,95,0)");
      vg.addColorStop(1, "rgba(255,90,95," + fa.toFixed(3) + ")");
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, LW, LH);
    }
    var vg2 = ctx.createRadialGradient(
      LW / 2,
      LH / 2,
      LH * 0.36,
      LW / 2,
      LH / 2,
      LW * 0.78,
    );
    vg2.addColorStop(0, "rgba(24,7,34,0)");
    vg2.addColorStop(1, "rgba(24,7,34,.55)");
    ctx.fillStyle = vg2;
    ctx.fillRect(0, 0, LW, LH);
    ctx.restore();
    if (s.flash > 0.003) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.6, s.flash);
      ctx.fillStyle = s.flashCol;
      ctx.fillRect(0, 0, LW, LH);
      ctx.restore();
    }
  }

  /* ============ hud ============ */
  var shown = {
    clock: "",
    spill: -1,
    tips: -1,
    course: -1,
    leanTxt: "",
    comp: -1,
    pace: "",
    down: null,
  };
  function syncHud(force) {
    var s = S;
    var left = Math.max(0, s.limit - s.t);
    var ct = left.toFixed(1);
    if (ct !== shown.clock) {
      shown.clock = ct;
      $("clockVal").textContent = ct;
      $("clockBox").classList.toggle("warn", left < 6);
    }
    if (G.spills !== shown.spill || force) {
      shown.spill = G.spills;
      $("spillVal").textContent = G.spills;
    }
    if (G.tips !== shown.tips || force) {
      shown.tips = G.tips;
      $("tipVal").textContent = G.tips.toLocaleString("en-US");
    }
    if (G.course !== shown.course || force) {
      shown.course = G.course;
      $("cNum").textContent = G.course + 1;
      $("cName").textContent = COURSES[G.course].n;
    }
    var nrm = clamp(s.th[s.n - 1] / s.fail, -1.25, 1.25);
    var pr = clamp(
      (s.th[s.n - 1] + s.om[s.n - 1] * 0.24) / s.fail,
      -1.25,
      1.25,
    );
    $("needle").style.left = 50 + nrm * 40 + "%";
    $("ghostN").style.left = 50 + pr * 40 + "%";
    var mag = Math.abs(nrm);
    var txt =
      mag > 0.82
        ? "CRITICAL"
        : mag > 0.55
          ? "WOBBLY"
          : mag > 0.28
            ? "LEANING"
            : "STEADY";
    if (txt !== shown.leanTxt || force) {
      shown.leanTxt = txt;
      var e = $("leanTxt");
      e.textContent = txt;
      e.style.color =
        mag > 0.82 ? "#ff5a5f" : mag > 0.55 ? "#ffc93c" : "#9be564";
    }
    var sp = Math.abs(s.vx);
    var pace = sp <= SWAY_THR ? "CRAWL" : sp <= 1.9 ? "BRISK" : "RECKLESS";
    if (pace !== shown.pace || force) {
      shown.pace = pace;
      var pe = $("paceTxt");
      pe.textContent = pace;
      pe.style.color =
        pace === "CRAWL" ? "#9be564" : pace === "BRISK" ? "#ffc93c" : "#ff5a5f";
    }
    var cp = Math.round(s.comp);
    if (cp !== shown.comp || force) {
      shown.comp = cp;
      $("compTxt").textContent = cp;
      var f = $("compFill");
      f.style.width = cp + "%";
      f.classList.toggle("low", cp < 25);
    }
    var down =
      G.state === "playing" && s.x >= s.dist - 1.2 && Math.abs(s.vx) >= 1.6;
    if (down !== shown.down || force) {
      shown.down = down;
      $("setdown").classList.toggle("on", down);
    }
  }

  /* ============ boot & loop ============ */
  G = newGame();
  S = newAttempt();
  setDiff(diffKey);
  $("btnSound").dataset.on = Snd.muted ? "false" : "true";
  refreshMenu();
  layout();
  syncHud(true);
  ov("menu", true);
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function () {
      layout();
    });
    ro.observe(stage);
    ro.observe(botEl);
    ro.observe(topEl);
  }
  window.addEventListener("resize", layout);
  window.addEventListener("orientationchange", function () {
    setTimeout(layout, 220);
  });

  var last = 0,
    acc = 0,
    idle = 0;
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
      while (acc >= DT && guard < 8) {
        physics(DT);
        acc -= DT;
        guard++;
        if (G.state !== "playing") break;
      }
      if (acc > DT * 8) acc = 0;
      world(dt);
      Snd.tempo = 1 + clamp(Math.abs(S.th[S.n - 1]) / S.fail, 0, 1) * 0.22;
      Snd.schedule();
      syncHud();
    } else {
      acc = 0;
      idle += dt;
      if (G.state === "menu") {
        S.t += dt;
        S.th[0] = Math.sin(idle * 1.1) * 0.1;
        S.th[1] = Math.sin(idle * 1.1 - 0.5) * 0.16;
        S.walk += dt * 1.2;
      }
      world(dt);
    }
    render();
  }
  requestAnimationFrame(loop);
})();
