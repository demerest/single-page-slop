/* FORGEHEART — game 10. Four-lane rhythm forge: procedural music, chart notes
   are the melody, the heartfire is the health bar.
   Save as games/forgeheart.js, reference it from games/forgeheart.html, then
   register a preview and add the catalogue entry (see GAME-GUIDE.md). */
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
  var rndi = function (a, b) {
    return a + Math.floor(Math.random() * (b - a + 1));
  };
  var pick = function (arr) {
    return arr[(Math.random() * arr.length) | 0];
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

  /* ================= content ================= */
  var DIFF = {
    ember: {
      k: "ember",
      label: "EMBER",
      bpm: 88,
      bpmCap: 116,
      bpmStep: 3,
      approach: 1.75,
      drain: 0.55,
      missPen: 7,
      gainP: 2.6,
      gainG: 1.7,
      winP: 0.06,
      winG: 0.15,
      dens: 0.8,
      start: 62,
    },
    roaring: {
      k: "roaring",
      label: "ROARING",
      bpm: 116,
      bpmCap: 152,
      bpmStep: 4,
      approach: 1.55,
      drain: 0.8,
      missPen: 9,
      gainP: 2.4,
      gainG: 1.5,
      winP: 0.055,
      winG: 0.13,
      dens: 1,
      start: 58,
    },
    inferno: {
      k: "inferno",
      label: "INFERNO",
      bpm: 144,
      bpmCap: 184,
      bpmStep: 4,
      approach: 1.4,
      drain: 1.05,
      missPen: 11,
      gainP: 2.2,
      gainG: 1.35,
      winP: 0.05,
      winG: 0.115,
      dens: 1.15,
      start: 55,
    },
  };
  var STAGE_STEPS = 128; /* 8 bars of 16 steps */
  var ROOT = 146.83; /* D3 */
  var PENTA = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24];
  var BASS = [73.42, 58.27, 87.31, 65.41]; /* D2 Bb1 F2 C2, 4-bar cycle */
  function noteFreq(i) {
    return ROOT * Math.pow(2, PENTA[clamp(i, 0, 10)] / 12);
  }
  function noteCol(pi) {
    return pi < 5 ? "#ff6a00" : pi < 8 ? "#ffc233" : "#ffe9b0";
  }

  var diffKey = load("forgeheart.diff", "roaring");
  if (!DIFF[diffKey]) diffKey = "roaring";
  var bests = load("forgeheart.best", {});
  if (!bests || typeof bests !== "object") bests = {};

  /* ================= audio ================= */
  var Snd = {
    ctx: null,
    master: null,
    noise: null,
    muted: load("forgeheart.muted", false) === true,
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
      var len = Math.floor(this.ctx.sampleRate * 1.2);
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      var d = this.noise.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    },
    unlock: function () {
      this.init();
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    },
    set: function (m) {
      this.muted = m;
      store("forgeheart.muted", m);
      if (this.master)
        this.master.gain.setTargetAtTime(
          m ? 0 : 0.8,
          this.ctx.currentTime,
          0.03,
        );
    },
    d: function (T) {
      return this.ctx ? Math.max(0, T - this.ctx.currentTime) : 0;
    },
    tone: function (f, f2, dur, vol, type, delay) {
      if (!this.ctx || this.muted) return;
      var c = this.ctx,
        t = c.currentTime + (delay || 0);
      var o = this.ctx.createOscillator();
      o.type = type || "sine";
      o.frequency.setValueAtTime(f, t);
      if (f2)
        o.frequency.exponentialRampToValueAtTime(Math.max(24, f2), t + dur);
      var g = this.ctx.createGain();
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
      var s = this.ctx.createBufferSource();
      s.buffer = this.noise;
      s.loop = true;
      var f = this.ctx.createBiquadFilter();
      f.type = type || "bandpass";
      f.Q.value = q || 1;
      f.frequency.setValueAtTime(Math.max(40, f0), t);
      f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
      var g = this.ctx.createGain();
      g.gain.setValueAtTime(Math.max(0.0002, vol), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f);
      f.connect(g);
      g.connect(this.master);
      s.start(t);
      s.stop(t + dur + 0.05);
    },
    /* --- drum kit + music beds (absolute-time scheduling) --- */
    kick: function (T, v) {
      var d = this.d(T);
      this.tone(150, 44, 0.13, 0.42 * v, "sine", d);
      this.nz(0.03, 0.09 * v, 2600, 700, "highpass", 1, d);
    },
    snare: function (T) {
      var d = this.d(T);
      this.nz(0.11, 0.19, 1900, 800, "bandpass", 0.7, d);
      this.tone(196, 130, 0.06, 0.09, "triangle", d);
    },
    hat: function (T, v) {
      this.nz(0.03, v, 7600, 5200, "highpass", 0.8, this.d(T));
    },
    bass: function (f, T, dur) {
      if (!this.ctx || this.muted) return;
      var c = this.ctx,
        t = Math.max(c.currentTime, T);
      var o = c.createOscillator();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(f, t);
      var flt = c.createBiquadFilter();
      flt.type = "lowpass";
      flt.frequency.setValueAtTime(340, t);
      var g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.13, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(flt);
      flt.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + dur + 0.05);
    },
    pad: function (f, T) {
      if (!this.ctx || this.muted) return;
      var c = this.ctx,
        t = Math.max(c.currentTime, T);
      var g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.03, t + 0.09);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
      var flt = c.createBiquadFilter();
      flt.type = "lowpass";
      flt.frequency.value = 480;
      flt.connect(g);
      g.connect(this.master);
      for (var i = 0; i < 2; i++) {
        var o = c.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = f * (i ? 1.006 : 0.994);
        o.connect(flt);
        o.start(t);
        o.stop(t + 1.6);
      }
    },
    /* --- player-triggered voices --- */
    melody: function (p, perfect) {
      this.tone(p, 0, 0.16, 0.18, "triangle");
      this.tone(p * 2, 0, 0.07, 0.05, "square");
      if (perfect) this.tone(p * 3, 0, 0.22, 0.05, "sine", 0.015);
    },
    clang: function (lane, perfect) {
      var m = rnd(0.94, 1.06);
      var f = 520 * (1 + lane * 0.14) * m;
      this.tone(f, f * 0.8, 0.07, 0.1, "square");
      this.tone(f * 1.48, f * 1.2, 0.05, 0.06, "square", 0.004);
      this.nz(0.035, 0.09, 3400, 1200, "highpass", 1);
      if (perfect) {
        this.tone(1568 * m, 1400 * m, 0.3, 0.08, "sine", 0.01);
        this.tone(2093 * m, 1900 * m, 0.24, 0.05, "sine", 0.03);
      }
    },
    ghost: function () {
      this.tone(880, 740, 0.03, 0.028, "square");
    },
    thud: function () {
      this.tone(rnd(92, 104), 46, 0.2, 0.16, "sine");
      this.nz(0.14, 0.06, 520, 130, "lowpass", 0.9);
    },
    tick: function (T, accent) {
      this.tone(1180, 1060, 0.035, accent ? 0.09 : 0.055, "square", this.d(T));
    },
    stageUp: function () {
      this.nz(0.75, 0.09, 260, 1500, "bandpass", 0.6);
      this.tone(220, 330, 0.35, 0.07, "triangle");
      this.tone(330, 440, 0.3, 0.06, "triangle", 0.12);
    },
    milestone: function () {
      var s = [440, 554.37, 659.25, 880];
      for (var i = 0; i < 4; i++)
        this.tone(s[i] * rnd(0.99, 1.01), 0, 0.3, 0.07, "triangle", i * 0.045);
      this.tone(110, 55, 0.4, 0.12, "sine");
    },
    death: function () {
      this.tone(120, 38, 0.9, 0.22, "sawtooth");
      this.nz(0.9, 0.14, 900, 90, "lowpass", 0.7);
      this.tone(73, 36, 1.3, 0.15, "sine", 0.12);
    },
  };
  function Anow() {
    return Snd.ctx ? Snd.ctx.currentTime : performance.now() / 1000;
  }

  /* ================= state ================= */
  var G = {
    state: "menu",
    diff: DIFF[diffKey],
    score: 0,
    combo: 0,
    maxCombo: 0,
    fire: 60,
    forged: 0,
    perfects: 0,
    stage: 1,
    runT: 0,
    newRecord: false,
    laneFlash: [0, 0, 0, 0],
    hurtT: 0,
    glowBoost: 0,
    shakeT: 0,
    shakeMag: 0,
    sparks: [],
    smoke: [],
    embers: [],
    rings: [],
    pops: [],
    banner: null,
    geo: { w: 0, h: 0, x0: 0, areaW: 0, laneW: 0, hitY: 0 },
    ctx: null,
    bg: null,
    lastScore: -1,
    lastCombo: -1,
    lastFire: -1,
    lastHint: "",
  };
  var Song = {
    running: false,
    timer: null,
    songStart: 0,
    curStep: 0,
    nextStepTime: 0,
    charts: {},
    spawnStage: 0,
    spawnIdx: 0,
    active: [],
    pauseWall: 0,
  };
  function bpmForStage(s) {
    var D = G.diff;
    return Math.min(D.bpmCap, D.bpm + s * D.bpmStep);
  }
  function stageStart(s) {
    var t = Song.songStart;
    for (var i = 0; i < s; i++) t += (STAGE_STEPS * 60) / bpmForStage(i) / 4;
    return t;
  }

  /* ================= chart generation ================= */
  function ensureChart(s) {
    if (Song.charts[s]) return;
    var sd = 60 / bpmForStage(s) / 4;
    var st = stageStart(s);
    var tier = Math.min(4, s);
    var dens = G.diff.dens * (tier === 0 ? 0.85 : 1);
    var notes = [];
    var lastLane = rndi(0, 3),
      lastStep = -99,
      pitch = 4;
    for (var step = 0; step < STAGE_STEPS; step++) {
      var inBar = step % 16;
      var p;
      if (inBar % 8 === 0) p = 0.9;
      else if (inBar % 4 === 0) p = 0.55;
      else if (inBar % 2 === 0) p = 0.14 + 0.09 * tier;
      else p = tier >= 2 ? 0.04 + 0.04 * tier : 0.015;
      p *= dens;
      var gap = tier >= 1 ? 1 : 2;
      if (Math.random() < p && step - lastStep >= gap) {
        pitch = clamp(pitch + pick([-2, -1, -1, 1, 1, 2]), 0, 10);
        lastLane = clamp(lastLane + pick([-2, -1, -1, 1, 1, 2]), 0, 3);
        notes.push({
          t: st + step * sd,
          lane: lastLane,
          p: noteFreq(pitch),
          pi: pitch,
          hit: false,
          miss: false,
        });
        lastStep = step;
        /* jumps: two lanes at once on bar heads, deeper stages */
        if (tier >= 2 && inBar === 0 && Math.random() < 0.22) {
          var l2 = (lastLane + pick([-1, 1]) + 4) % 4;
          if (l2 === lastLane) l2 = (lastLane + 2) % 4;
          notes.push({
            t: st + step * sd,
            lane: l2,
            p: noteFreq(pitch),
            pi: pitch,
            hit: false,
            miss: false,
          });
        }
      }
    }
    Song.charts[s] = notes;
  }

  /* ================= music scheduler ================= */
  function scheduleStep(step, T, s) {
    var inBar = step % 16;
    var bar = (step / 16) | 0;
    var chord = bar % 4;
    var tier = Math.min(4, s);
    var sd = 60 / bpmForStage(s) / 4;
    if (inBar === 0 || inBar === 8) Snd.kick(T, 1);
    if (tier >= 2 && inBar === 11) Snd.kick(T, 0.55);
    if (inBar === 4 || inBar === 12) Snd.snare(T);
    if (inBar % 2 === 0) Snd.hat(T, inBar % 4 === 2 ? 0.05 : 0.03);
    else if (tier >= 3) Snd.hat(T, 0.015);
    if (inBar % 2 === 0)
      Snd.bass(BASS[chord], T, inBar === 14 ? sd * 1.8 : sd * 1.6);
    if (inBar === 0) Snd.pad(BASS[chord] * 2, T);
  }
  function schedTick() {
    if (!Song.running) return;
    var now = Anow();
    while (Song.nextStepTime < now + 0.14) {
      var s = (Song.curStep / STAGE_STEPS) | 0;
      if (s + 1 > G.stage) {
        G.stage = s + 1;
        stageUp();
      }
      ensureChart(s);
      scheduleStep(Song.curStep, Song.nextStepTime, s);
      Song.curStep++;
      Song.nextStepTime += 60 / bpmForStage(s) / 4;
    }
    /* spawn chart notes that are about to become visible */
    var appr = G.diff.approach + 0.6;
    for (;;) {
      ensureChart(Song.spawnStage);
      var ch = Song.charts[Song.spawnStage];
      if (Song.spawnIdx >= ch.length) {
        Song.spawnStage++;
        Song.spawnIdx = 0;
        if (stageStart(Song.spawnStage) > now + appr + 1) break;
        continue;
      }
      var n = ch[Song.spawnIdx];
      if (n.t < now + appr) {
        Song.active.push(n);
        Song.spawnIdx++;
      } else break;
    }
  }
  function songStop() {
    Song.running = false;
    if (Song.timer) {
      clearInterval(Song.timer);
      Song.timer = null;
    }
  }

  /* ================= effects ================= */
  function shake(mag, t) {
    G.shakeMag = mag;
    G.shakeT = t;
  }
  function sparksAt(x, y, n, col, up) {
    for (var i = 0; i < n; i++) {
      G.sparks.push({
        x: x + rnd(-6, 6),
        y: y + rnd(-3, 3),
        vx: rnd(-260, 260),
        vy: rnd(up ? -460 : -260, up ? -80 : -40),
        life: rnd(0.3, 0.65),
        t: 0,
        col: col,
      });
    }
    if (G.sparks.length > 240) G.sparks.splice(0, G.sparks.length - 240);
  }
  function smokeAt(x, y, n) {
    for (var i = 0; i < n; i++) {
      G.smoke.push({
        x: x + rnd(-8, 8),
        y: y + rnd(-4, 4),
        vx: rnd(-22, 22),
        vy: rnd(-72, -28),
        r: rnd(5, 10),
        life: rnd(0.7, 1.3),
        t: 0,
      });
    }
    if (G.smoke.length > 70) G.smoke.splice(0, G.smoke.length - 70);
  }
  function emberSurge(n) {
    for (var i = 0; i < n; i++) {
      G.embers.push({
        x: rnd(0, G.geo.w),
        y: G.geo.h + rnd(0, 30),
        vy: -rnd(50, 150),
        vx: rnd(-14, 14),
        r: rnd(0.8, 2.2),
        life: rnd(1.4, 2.6),
        t: 0,
        hot: true,
      });
    }
    if (G.embers.length > 90) G.embers.splice(0, G.embers.length - 90);
  }
  function ringAt(x, y, col) {
    G.rings.push({ x: x, y: y, r: 6, life: 0.4, t: 0, col: col });
  }
  function popAt(lane, txt, col) {
    var g = G.geo;
    G.pops.push({
      x: g.x0 + (lane + 0.5) * g.laneW,
      y: g.hitY - 36,
      txt: txt,
      col: col,
      t: 0,
      life: 0.55,
    });
    if (G.pops.length > 12) G.pops.shift();
  }
  function showBanner(txt, sub) {
    G.banner = { txt: txt, sub: sub, t: 0, life: 1.3 };
  }
  function toast(msg) {
    var el = $("toast");
    el.textContent = msg;
    el.classList.add("on");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () {
      el.classList.remove("on");
    }, 1800);
  }
  function laneX(lane) {
    return G.geo.x0 + (lane + 0.5) * G.geo.laneW;
  }

  /* ================= judging ================= */
  function stageUp() {
    Snd.stageUp();
    G.glowBoost = 1;
    emberSurge(22);
    toast(
      "HEAT UP · STAGE " +
        G.stage +
        " — TEMPO " +
        Math.round(bpmForStage(G.stage - 1)),
    );
    shake(5, 0.22);
  }
  function milestone() {
    showBanner("FORGE ROARS", "COMBO ×" + G.combo);
    Snd.milestone();
    shake(10, 0.35);
    emberSurge(28);
    G.fire = clamp(G.fire + 4, 0, 100);
  }
  function doHit(n, perfect, lane) {
    var D = G.diff;
    G.combo++;
    if (G.combo > G.maxCombo) G.maxCombo = G.combo;
    G.forged++;
    if (perfect) G.perfects++;
    var mult = clamp(1 + ((G.combo / 10) | 0), 1, 8);
    G.score += (perfect ? 100 : 55) * mult;
    G.fire = clamp(G.fire + (perfect ? D.gainP : D.gainG), 0, 100);
    Snd.melody(n.p, perfect);
    Snd.clang(lane, perfect);
    var x = laneX(lane),
      y = G.geo.hitY - 8;
    if (perfect) {
      sparksAt(x, y, 16, "#2ee6c8", true);
      sparksAt(x, y, 10, "#ffc233", true);
      ringAt(x, y, "#2ee6c8");
      popAt(lane, "PERFECT", "#2ee6c8");
    } else {
      sparksAt(x, y, 10, "#ff6a00", false);
      popAt(lane, "GOOD", "#ffc233");
    }
    if (G.combo % 25 === 0) milestone();
  }
  function doMiss(n) {
    G.combo = 0;
    G.fire = clamp(G.fire - G.diff.missPen, 0, 100);
    Snd.thud();
    smokeAt(laneX(n.lane), G.geo.hitY - 6, 7);
    popAt(n.lane, "MISS", "#9a8c7d");
    shake(6, 0.18);
    G.hurtT = 1;
  }
  function judge(lane) {
    if (G.state !== "playing") return;
    G.laneFlash[lane] = 1;
    var now = Anow();
    var best = null,
      bestD = 1e9,
      bi = -1;
    for (var i = 0; i < Song.active.length; i++) {
      var n = Song.active[i];
      if (n.lane !== lane || n.hit || n.miss) continue;
      var d = Math.abs(n.t - now);
      if (d < bestD) {
        bestD = d;
        best = n;
        bi = i;
      }
    }
    if (best && bestD <= G.diff.winG) {
      Song.active.splice(bi, 1);
      doHit(best, bestD <= G.diff.winP, lane);
    } else {
      Snd.ghost();
    }
  }

  /* ================= run lifecycle ================= */
  function setState(st) {
    G.state = st;
    document.body.setAttribute("data-state", st);
  }
  function showOv(id) {
    var ids = ["menu", "pause", "result"];
    for (var i = 0; i < ids.length; i++) {
      var el = $(ids[i]);
      var on = ids[i] === id;
      el.classList.toggle("on", on);
      el.setAttribute("aria-hidden", on ? "false" : "true");
    }
  }
  function refreshBests() {
    $("bestEmber").textContent = bests.ember
      ? bests.ember + " forged"
      : "no log yet";
    $("bestRoaring").textContent = bests.roaring
      ? bests.roaring + " forged"
      : "no log yet";
    $("bestInferno").textContent = bests.inferno
      ? bests.inferno + " forged"
      : "no log yet";
    $("bestVal").textContent = bests[diffKey] || 0;
  }
  function startRun() {
    Snd.unlock();
    if (Snd.ctx && Snd.ctx.state === "suspended") Snd.ctx.resume();
    G.diff = DIFF[diffKey];
    G.score = 0;
    G.combo = 0;
    G.maxCombo = 0;
    G.fire = G.diff.start;
    G.forged = 0;
    G.perfects = 0;
    G.stage = 1;
    G.runT = 0;
    G.newRecord = false;
    G.laneFlash = [0, 0, 0, 0];
    G.hurtT = 0;
    G.glowBoost = 0;
    G.shakeT = 0;
    G.sparks.length = 0;
    G.smoke.length = 0;
    G.rings.length = 0;
    G.pops.length = 0;
    G.banner = null;
    Song.charts = {};
    Song.spawnStage = 0;
    Song.spawnIdx = 0;
    Song.active.length = 0;
    Song.curStep = 0;
    var beat = 60 / G.diff.bpm;
    Song.songStart = Anow() + 0.25 + 4 * beat;
    Song.nextStepTime = Song.songStart;
    for (var i = 0; i < 4; i++)
      Snd.tick(Song.songStart - (4 - i) * beat, i === 3);
    songStop();
    Song.running = true;
    Song.timer = setInterval(schedTick, 25);
    schedTick();
    setState("playing");
    showOv(null);
    $("btnPause").setAttribute("data-paused", "false");
    hud();
  }
  function pause() {
    if (G.state !== "playing") return;
    setState("paused");
    showOv("pause");
    $("pScore").textContent = G.score;
    $("pCombo").textContent = G.combo;
    $("pStage").textContent = G.stage;
    $("btnPause").setAttribute("data-paused", "true");
    if (Snd.ctx) Snd.ctx.suspend();
    else Song.pauseWall = performance.now() / 1000;
  }
  function resume() {
    if (G.state !== "paused") return;
    showOv(null);
    setState("playing");
    $("btnPause").setAttribute("data-paused", "false");
    if (Snd.ctx) Snd.ctx.resume();
    else {
      var d = performance.now() / 1000 - Song.pauseWall;
      Song.songStart += d;
      Song.nextStepTime += d;
      for (var s in Song.charts)
        for (var i = 0; i < Song.charts[s].length; i++)
          Song.charts[s][i].t += d;
      for (var j = 0; j < Song.active.length; j++) Song.active[j].t += d;
    }
  }
  function goMenu() {
    songStop();
    if (Snd.ctx && Snd.ctx.state === "suspended") Snd.ctx.resume();
    setState("menu");
    showOv("menu");
    refreshBests();
    $("btnPause").setAttribute("data-paused", "false");
  }
  function die() {
    if (G.state !== "playing") return;
    setState("dead");
    songStop();
    if (Snd.ctx && Snd.ctx.state === "suspended") Snd.ctx.resume();
    Snd.death();
    shake(14, 0.5);
    for (var l = 0; l < 4; l++) smokeAt(laneX(l), G.geo.hitY - 6, 5);
    var b = bests[diffKey] || 0;
    G.newRecord = G.score > b;
    if (G.newRecord) {
      bests[diffKey] = G.score;
      store("forgeheart.best", bests);
    }
    refreshBests();
    setTimeout(function () {
      if (G.state !== "dead") return;
      $("rScore").textContent = G.score;
      $("rCombo").textContent = G.maxCombo;
      $("rForged").textContent = G.forged;
      $("rPerfect").textContent = G.perfects;
      $("rStage").textContent = G.stage;
      $("rBest").textContent = bests[diffKey] || 0;
      $("rRecord").hidden = !G.newRecord;
      showOv("result");
    }, 800);
  }

  /* ================= canvas + background ================= */
  var stage = $("stage");
  var cv = $("forge");
  G.ctx = cv.getContext("2d");

  function fit() {
    var w = stage.clientWidth || window.innerWidth;
    var h = stage.clientHeight || window.innerHeight;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    G.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    G.geo.w = w;
    G.geo.h = h;
    G.geo.areaW = Math.min(w - 12, 660);
    G.geo.laneW = G.geo.areaW / 4;
    G.geo.x0 = (w - G.geo.areaW) / 2;
    G.geo.hitY = h - Math.max(96, h * 0.18);
    bakeBg(w, h, dpr);
  }
  function bakeBg(w, h, dpr) {
    var b = document.createElement("canvas");
    b.width = Math.round(w * dpr);
    b.height = Math.round(h * dpr);
    var c = b.getContext("2d");
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    var g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#1d140c");
    g.addColorStop(0.65, "#150e08");
    g.addColorStop(1, "#0d0805");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    /* brick side margins */
    var gx = G.geo.x0,
      aw = G.geo.areaW;
    c.save();
    c.beginPath();
    c.rect(0, 0, gx, h);
    c.rect(gx + aw, 0, w - gx - aw, h);
    c.clip();
    var bh = 24,
      bw = 52;
    c.strokeStyle = "rgba(0,0,0,.35)";
    c.lineWidth = 1.5;
    for (var y = 0, row = 0; y < h + bh; y += bh, row++) {
      var off = row % 2 ? bw / 2 : 0;
      for (var x = -bw; x < w + bw; x += bw) {
        c.strokeRect(x + off, y, bw, bh);
      }
    }
    c.fillStyle = "rgba(255,106,0,.028)";
    c.fillRect(0, 0, w, h);
    c.restore();
    /* lane chutes */
    c.fillStyle = "rgba(6,4,2,.5)";
    c.fillRect(gx, 0, aw, h);
    for (var l = 0; l <= 4; l++) {
      var lx = gx + l * (aw / 4);
      c.strokeStyle =
        l === 0 || l === 4 ? "rgba(255,106,0,.22)" : "rgba(255,106,0,.09)";
      c.lineWidth = l === 0 || l === 4 ? 2 : 1;
      c.beginPath();
      c.moveTo(lx, 0);
      c.lineTo(lx, h);
      c.stroke();
    }
    /* floor line under the ports */
    c.strokeStyle = "rgba(255,106,0,.14)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(gx, G.geo.hitY + 12.5);
    c.lineTo(gx + aw, G.geo.hitY + 12.5);
    c.stroke();
    /* vignette */
    var vg = c.createRadialGradient(
      w / 2,
      h * 0.55,
      Math.min(w, h) * 0.35,
      w / 2,
      h * 0.55,
      Math.max(w, h) * 0.78,
    );
    vg.addColorStop(0, "rgba(5,3,2,0)");
    vg.addColorStop(1, "rgba(5,3,2,.62)");
    c.fillStyle = vg;
    c.fillRect(0, 0, w, h);
    G.bg = b;
  }

  /* ================= drawing ================= */
  function drawNotes(now) {
    var c = G.ctx,
      g = G.geo,
      D = G.diff;
    var speed = (g.hitY + 90) / D.approach;
    for (var i = 0; i < Song.active.length; i++) {
      var n = Song.active[i];
      if (n.hit || n.miss) continue;
      var y = g.hitY - 6 - (n.t - now) * speed;
      if (y < -50 || y > g.h + 30) continue;
      var x = laneX(n.lane);
      var wdt = g.laneW * 0.58,
        hg = 13;
      var col = noteCol(n.pi);
      /* motion streak */
      var tg = c.createLinearGradient(0, y - 46, 0, y);
      tg.addColorStop(0, "rgba(0,0,0,0)");
      tg.addColorStop(1, col);
      c.globalAlpha = 0.22;
      c.fillStyle = tg;
      c.fillRect(x - wdt * 0.18, y - 46, wdt * 0.36, 46);
      c.globalAlpha = 1;
      /* billet */
      c.shadowColor = col;
      c.shadowBlur = 14;
      c.fillStyle = col;
      c.fillRect(x - wdt / 2, y - hg / 2, wdt, hg);
      c.shadowBlur = 0;
      c.fillStyle = "rgba(255,243,214,.85)";
      c.fillRect(x - wdt / 2 + 3, y - 1.5, wdt - 6, 3);
      c.fillStyle = "rgba(20,13,7,.5)";
      c.fillRect(x - wdt / 2, y + hg / 2 - 2.5, wdt, 2.5);
    }
  }
  function drawPorts(now) {
    var c = G.ctx,
      g = G.geo;
    var beat = 60 / G.diff.bpm;
    var ph =
      G.state === "playing"
        ? ((((now - Song.songStart) / beat) % 1) + 1) % 1
        : 0.5;
    var pulse = G.state === "playing" ? Math.max(0, 1 - ph * 3.2) : 0.3;
    for (var l = 0; l < 4; l++) {
      var x = laneX(l);
      var wdt = g.laneW * 0.74;
      /* lane flash */
      if (G.laneFlash[l] > 0.01) {
        var fg = c.createLinearGradient(0, g.hitY - 150, 0, g.hitY);
        fg.addColorStop(0, "rgba(255,194,51,0)");
        fg.addColorStop(1, "rgba(255,194,51," + 0.3 * G.laneFlash[l] + ")");
        c.fillStyle = fg;
        c.fillRect(x - g.laneW / 2, g.hitY - 150, g.laneW, 150);
      }
      /* anvil slab */
      c.fillStyle = "#241a12";
      c.fillRect(x - wdt / 2, g.hitY, wdt, 9);
      c.fillStyle = "#31241a";
      c.fillRect(x - wdt / 2, g.hitY, wdt, 3);
      c.fillStyle = "#1a120b";
      c.fillRect(x - wdt * 0.3, g.hitY + 9, wdt * 0.6, 7);
      /* glowing slit */
      c.fillStyle = "rgba(255,106,0," + (0.45 + 0.5 * pulse) + ")";
      c.fillRect(x - wdt * 0.34, g.hitY + 3, wdt * 0.68, 2.6);
      /* target brackets */
      c.strokeStyle = "rgba(255,194,51," + (0.35 + 0.45 * pulse) + ")";
      c.lineWidth = 2;
      var bw = g.laneW * 0.34,
        bh = 7,
        by = g.hitY - 15;
      c.beginPath();
      c.moveTo(x - bw, by - bh);
      c.lineTo(x - bw, by);
      c.lineTo(x - bw + 7, by);
      c.moveTo(x + bw, by - bh);
      c.lineTo(x + bw, by);
      c.lineTo(x + bw - 7, by);
      c.stroke();
    }
  }
  function drawParticles(dt) {
    var c = G.ctx,
      g = G.geo,
      i,
      p;
    /* ambient embers */
    for (i = G.embers.length - 1; i >= 0; i--) {
      p = G.embers[i];
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.hot) {
        if (p.t > p.life) G.embers.splice(i, 1);
      } else if (p.y < -6) {
        p.y = g.h + 6;
        p.x = rnd(0, g.w);
        p.t = 0;
      }
      var fl = 0.4 + 0.35 * Math.sin(p.t * 9 + p.x);
      c.globalAlpha = p.hot ? clamp(1 - p.t / p.life, 0, 1) * 0.9 : fl * 0.5;
      c.fillStyle = p.hot ? "#ffc233" : "#ff6a00";
      c.beginPath();
      c.arc(p.x, p.y, p.r, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
    /* rings */
    for (i = G.rings.length - 1; i >= 0; i--) {
      p = G.rings[i];
      p.t += dt;
      if (p.t > p.life) {
        G.rings.splice(i, 1);
        continue;
      }
      var k = p.t / p.life;
      c.globalAlpha = (1 - k) * 0.8;
      c.strokeStyle = p.col;
      c.lineWidth = 3 * (1 - k) + 1;
      c.beginPath();
      c.arc(p.x, p.y, p.r + k * 54, 0, TAU);
      c.stroke();
    }
    c.globalAlpha = 1;
    /* sparks */
    for (i = G.sparks.length - 1; i >= 0; i--) {
      p = G.sparks[i];
      p.t += dt;
      if (p.t > p.life) {
        G.sparks.splice(i, 1);
        continue;
      }
      p.vy += 1400 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      var a = 1 - p.t / p.life;
      c.globalAlpha = a;
      c.strokeStyle = p.col;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.lineTo(p.x - p.vx * 0.02, p.y - p.vy * 0.02);
      c.stroke();
    }
    c.globalAlpha = 1;
    /* smoke */
    for (i = G.smoke.length - 1; i >= 0; i--) {
      p = G.smoke[i];
      p.t += dt;
      if (p.t > p.life) {
        G.smoke.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy *= 1 - 0.6 * dt;
      var k2 = p.t / p.life;
      c.globalAlpha = (1 - k2) * 0.4;
      c.fillStyle = "#6b625a";
      c.beginPath();
      c.arc(p.x, p.y, p.r + k2 * 18, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
  }
  function drawPopsAndBanner(dt) {
    var c = G.ctx,
      g = G.geo,
      i;
    for (i = G.pops.length - 1; i >= 0; i--) {
      var p = G.pops[i];
      p.t += dt;
      if (p.t > p.life) {
        G.pops.splice(i, 1);
        continue;
      }
      var k = p.t / p.life;
      c.globalAlpha = 1 - k * k;
      c.fillStyle = p.col;
      c.font = "700 " + (15 + 3 * (1 - k)) + 'px "Space Mono", monospace';
      c.textAlign = "center";
      c.fillText(p.txt, p.x, p.y - k * 34);
    }
    c.globalAlpha = 1;
    c.textAlign = "left";
    if (G.banner) {
      var b = G.banner;
      b.t += dt;
      if (b.t > b.life) {
        G.banner = null;
      } else {
        var bk = b.t / b.life;
        var sc = bk < 0.15 ? 0.6 + (bk / 0.15) * 0.5 : 1.1 - 0.1 * bk;
        c.save();
        c.translate(g.w / 2, g.h * 0.3);
        c.scale(sc, sc);
        c.globalAlpha = bk > 0.7 ? (1 - bk) / 0.3 : 1;
        c.textAlign = "center";
        c.fillStyle = "#ffc233";
        c.shadowColor = "rgba(255,106,0,.8)";
        c.shadowBlur = 18;
        c.font = '400 30px "Bungee", "Arial Black", sans-serif';
        c.fillText(b.txt, 0, 0);
        c.shadowBlur = 0;
        c.fillStyle = "#f2e7d5";
        c.font = '700 12px "Space Mono", monospace';
        c.fillText(b.sub, 0, 22);
        c.restore();
        c.textAlign = "left";
      }
    }
  }
  function draw(now, dt) {
    var c = G.ctx,
      g = G.geo,
      w = g.w,
      h = g.h;
    c.save();
    if (G.shakeT > 0) {
      var amp = G.shakeMag * clamp(G.shakeT / 0.3, 0, 1);
      c.translate(rnd(-amp, amp), rnd(-amp, amp));
    }
    if (G.bg) c.drawImage(G.bg, 0, 0, w, h);
    /* heat glow from the fire */
    var fireK = clamp(G.fire / 100, 0, 1);
    var flick = 0.92 + 0.08 * Math.sin(now * 13.7) * Math.sin(now * 7.3);
    var ga = (0.08 + fireK * 0.24 + G.glowBoost * 0.2) * flick;
    c.save();
    c.globalCompositeOperation = "lighter";
    var rg = c.createRadialGradient(
      w / 2,
      h * 1.02,
      10,
      w / 2,
      h * 1.02,
      h * 0.95,
    );
    rg.addColorStop(0, "rgba(255,106,0," + ga + ")");
    rg.addColorStop(0.5, "rgba(255,60,0," + ga * 0.4 + ")");
    rg.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = rg;
    c.fillRect(0, 0, w, h);
    c.restore();
    if (G.state === "playing" || G.state === "paused") drawNotes(now);
    drawPorts(now);
    drawParticles(G.state === "paused" ? 0 : dt);
    drawPopsAndBanner(G.state === "paused" ? 0 : dt);
    /* count-in */
    if (G.state === "playing" && now < Song.songStart) {
      c.textAlign = "center";
      c.fillStyle = "#f2e7d5";
      c.shadowColor = "rgba(255,106,0,.7)";
      c.shadowBlur = 16;
      c.font = '400 26px "Bungee", "Arial Black", sans-serif';
      c.fillText("GET READY", w / 2, h * 0.42);
      c.shadowBlur = 0;
      c.textAlign = "left";
    }
    /* hurt vignette */
    if (G.hurtT > 0.01) {
      var hv = c.createRadialGradient(
        w / 2,
        h / 2,
        Math.min(w, h) * 0.3,
        w / 2,
        h / 2,
        Math.max(w, h) * 0.7,
      );
      hv.addColorStop(0, "rgba(120,20,8,0)");
      hv.addColorStop(1, "rgba(120,20,8," + 0.4 * G.hurtT + ")");
      c.fillStyle = hv;
      c.fillRect(0, 0, w, h);
    }
    c.restore();
  }

  /* ================= HUD ================= */
  function hud() {
    if (G.score !== G.lastScore) {
      G.lastScore = G.score;
      $("scoreVal").textContent = G.score;
    }
    if (G.combo !== G.lastCombo) {
      G.lastCombo = G.combo;
      $("comboVal").textContent = G.combo;
    }
    var fr = Math.round(G.fire);
    if (fr !== G.lastFire) {
      G.lastFire = fr;
      var f = $("fireFill");
      f.style.width = fr + "%";
      f.classList.toggle("low", fr < 25);
    }
  }
  function hint() {
    var el = $("phint");
    var now = Anow();
    var txt = "",
      alert = false;
    if (G.state === "playing") {
      if (now < Song.songStart) txt = "GET READY";
      else if (G.fire < 25) {
        txt = "THE FIRE IS DYING";
        alert = true;
      } else if (G.runT < 3.5) txt = "STRIKE WHEN THE BILLET COVERS THE PORT";
    }
    var key = txt + (alert ? "!" : "");
    if (key !== G.lastHint) {
      G.lastHint = key;
      el.textContent = txt;
      el.classList.toggle("on", !!txt);
      el.classList.toggle("alert", alert);
    }
  }

  /* ================= main loop ================= */
  var lastTs = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    var dt = clamp((ts - lastTs) / 1000, 0, 0.05);
    lastTs = ts;
    var now = Anow();
    if (G.state === "playing") {
      G.runT += dt;
      G.fire = clamp(G.fire - G.diff.drain * dt, 0, 100);
      if (G.fire <= 0) die();
      /* miss sweep */
      for (var i = Song.active.length - 1; i >= 0; i--) {
        var n = Song.active[i];
        if (n.hit || n.miss) {
          if (now > n.t + 0.4) Song.active.splice(i, 1);
          continue;
        }
        if (now > n.t + G.diff.winG) {
          n.miss = true;
          doMiss(n);
        }
      }
      hud();
    }
    if (G.shakeT > 0) G.shakeT -= dt;
    if (G.hurtT > 0) G.hurtT = Math.max(0, G.hurtT - dt * 2.2);
    if (G.glowBoost > 0) G.glowBoost = Math.max(0, G.glowBoost - dt * 1.4);
    for (var l = 0; l < 4; l++)
      if (G.laneFlash[l] > 0)
        G.laneFlash[l] = Math.max(0, G.laneFlash[l] - dt * 5);
    hint();
    draw(now, dt);
  }

  /* ================= input ================= */
  var LANE_KEYS = {
    KeyD: 0,
    KeyF: 1,
    KeyJ: 2,
    KeyK: 3,
    ArrowLeft: 0,
    ArrowDown: 1,
    ArrowUp: 2,
    ArrowRight: 3,
  };
  window.addEventListener("keydown", function (e) {
    if (e.repeat) return;
    var code = e.code,
      k = e.key ? e.key.toLowerCase() : "";
    if (code in LANE_KEYS) {
      if (G.state === "playing") {
        e.preventDefault();
        judge(LANE_KEYS[code]);
      }
      return;
    }
    if (code === "Space" || code === "Enter" || code === "NumpadEnter") {
      e.preventDefault();
      if (G.state === "menu" || G.state === "dead" || G.state === "paused")
        startRun();
      return;
    }
    if (k === "p") {
      if (G.state === "playing") pause();
      else if (G.state === "paused") resume();
      return;
    }
    if (k === "r") {
      startRun();
      return;
    }
    if (k === "m") {
      setMuted(!Snd.muted);
      return;
    }
  });
  cv.addEventListener("pointerdown", function (e) {
    if (G.state !== "playing") return;
    e.preventDefault();
    var r = cv.getBoundingClientRect();
    var x = e.clientX - r.left;
    var lane = clamp(Math.floor((x - G.geo.x0) / G.geo.laneW), 0, 3);
    judge(lane);
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && G.state === "playing") pause();
  });

  /* ================= ui wiring ================= */
  function setMuted(m) {
    Snd.set(m);
    $("btnSound").setAttribute("data-on", m ? "false" : "true");
  }
  $("btnSound").addEventListener("click", function () {
    setMuted(!Snd.muted);
  });
  $("btnPause").addEventListener("click", function () {
    if (G.state === "playing") pause();
    else if (G.state === "paused") resume();
  });
  $("btnRestart").addEventListener("click", function () {
    startRun();
  });
  $("btnStart").addEventListener("click", startRun);
  $("btnAgain").addEventListener("click", startRun);
  $("btnResume").addEventListener("click", resume);
  $("btnPRestart").addEventListener("click", startRun);
  $("btnPMenu").addEventListener("click", goMenu);
  $("btnRMenu").addEventListener("click", goMenu);
  $("mark").addEventListener("click", function (e) {
    e.preventDefault();
    if (G.state !== "menu") goMenu();
  });
  var diffBtns = document.querySelectorAll(".diff");
  for (var di = 0; di < diffBtns.length; di++) {
    diffBtns[di].addEventListener("click", function () {
      diffKey = this.getAttribute("data-diff");
      store("forgeheart.diff", diffKey);
      G.diff = DIFF[diffKey];
      for (var i = 0; i < diffBtns.length; i++)
        diffBtns[i].setAttribute(
          "aria-pressed",
          diffBtns[i] === this ? "true" : "false",
        );
      refreshBests();
    });
  }
  /* reflect the stored difficulty selection on boot */
  for (var dj = 0; dj < diffBtns.length; dj++) {
    diffBtns[dj].setAttribute(
      "aria-pressed",
      diffBtns[dj].getAttribute("data-diff") === diffKey ? "true" : "false",
    );
  }
  $("btnSound").setAttribute("data-on", Snd.muted ? "false" : "true");
  window.addEventListener("resize", fit);

  /* ================= boot ================= */
  if (!G.embers.length)
    for (var ei = 0; ei < 30; ei++)
      G.embers.push({
        x: rnd(0, 800),
        y: rnd(0, 600),
        vy: -rnd(8, 30),
        vx: rnd(-8, 8),
        r: rnd(0.6, 1.8),
        life: 1,
        t: rnd(0, 5),
        hot: false,
      });
  fit();
  refreshBests();
  hud();
  requestAnimationFrame(function (t) {
    lastTs = t;
    requestAnimationFrame(frame);
  });
})();
