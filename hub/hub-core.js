/* ADDICTIVE AI SLOP — hub: shared helpers, storage and interface sound.
   Loaded by index.html; keep the script order in index.html intact. */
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
var pad2 = function (n) {
  return (n < 10 ? "0" : "") + n;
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
var reduce =
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ================= sound ================= */
var Snd = {
  ctx: null,
  master: null,
  muted: load("slop.muted", false) === true,
  lastHover: 0,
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
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
  },
  unlock: function () {
    this.init();
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  },
  set: function (m) {
    this.muted = m;
    store("slop.muted", m);
    if (this.master)
      this.master.gain.setTargetAtTime(m ? 0 : 0.5, this.ctx.currentTime, 0.03);
  },
  tone: function (f, f2, dur, vol, type, delay) {
    if (!this.ctx || this.muted) return;
    var c = this.ctx,
      t = c.currentTime + (delay || 0);
    var o = c.createOscillator();
    o.type = type || "square";
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.03);
  },
  hover: function () {
    var n = performance.now();
    if (n - this.lastHover < 70) return;
    this.lastHover = n;
    this.tone(1500, 1900, 0.025, 0.016, "square");
  },
  click: function () {
    this.tone(420, 180, 0.07, 0.055, "square");
  },
  pop: function () {
    this.tone(760, 1180, 0.07, 0.04, "triangle");
  },
  lever: function () {
    this.tone(180, 760, 0.28, 0.07, "sawtooth");
    this.tone(900, 1500, 0.18, 0.035, "square", 0.16);
  },
  err: function () {
    this.tone(220, 120, 0.16, 0.06, "square");
  },
};
