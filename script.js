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

  /* =====================================================================
   CATALOGUE — one entry per can. Nothing else needs editing to add a game.
   ===================================================================== */
  var GAMES = [
    {
      id: "skyward",
      title: "SKYWARD",
      href: "skyward.html",
      preview: "skyward",
      key: "1",
      kind: "ONE-TAP · ISOMETRIC · ENDLESS",
      badge: "BEST SELLER",
      line: "Stack drifting slabs into the aurora. Land them dead-centre for PERFECT chains, or miss by nine pixels and watch physics eat your evening.",
      acc: "#ff2fb9",
      acc2: "#c04bff",
      shadow: "rgba(255,47,185,.22)",
      flav: ["#ff2fb9", "#c04bff", "#22e6ff", "#b6ff3c"],
      stats: { DOPAMINE: 88, SKILL: 74, REGRET: 41 },
      meta: ["1 BUTTON", "3 DIFFICULTIES", "~4 MIN RUNS", "SAVES BEST"],
    },
    {
      id: "inkfall",
      title: "INKFALL",
      href: "inkfall.html",
      preview: "inkfall",
      key: "2",
      kind: "RISOGRAPH · BULLET-HELL · 12 WAVES",
      badge: "STAFF PICK",
      line: "A print shop having a very bad day. Graze the wet ink to build pressure, mount a plate between waves, then save your run as an actual PNG.",
      acc: "#ff3b1f",
      acc2: "#1f3bff",
      shadow: "rgba(255,59,31,.22)",
      flav: ["#ff3b1f", "#1f3bff", "#ffc21f", "#00a88f"],
      stats: { DOPAMINE: 79, SKILL: 91, REGRET: 63 },
      meta: ["MOUSE + SPACE", "3 BOSSES", "11 UPGRADES", "EXPORTS ART"],
    },
    {
      id: "undercroft",
      title: "UNDERCROFT",
      href: "undercroft.html",
      preview: "undercroft",
      key: "3",
      kind: "MEDIEVAL · PROCEDURAL LABYRINTH · ROGUELITE",
      badge: "DEEP CUT",
      line: "Your torch is both lantern and hourglass. Every depth is dug anew, relics hide in the dead ends, and something down there is counting your steps.",
      acc: "#e8b23a",
      acc2: "#d8402c",
      shadow: "rgba(232,178,58,.22)",
      flav: ["#e8b23a", "#ff6a2a", "#3a63c8", "#3fa88a"],
      stats: { DOPAMINE: 84, SKILL: 82, REGRET: 57 },
      meta: ["WASD / TAP", "10 DEPTHS + ENDLESS", "10 RELICS", "TORCH TIMER"],
    },
    {
      id: "via-dolorosa",
      title: "VIA DOLOROSA",
      href: "via-dolorosa.html",
      preview: "via",
      key: "4",
      kind: "PRECISION PLATFORMER · 12 STATIONS · INSTANT RESPAWN",
      badge: "MOST PAINFUL",
      line: "Twelve chambers of iron teeth. Dash, wall-jump, die in a third of a second — and every death stays painted on the stone. The room remembers.",
      acc: "#e01b34",
      acc2: "#c3d92e",
      shadow: "rgba(224,27,52,.24)",
      flav: ["#e01b34", "#ff6a2b", "#8fa8bd", "#c3d92e"],
      stats: { DOPAMINE: 90, SKILL: 96, REGRET: 88 },
      meta: ["WASD + SPACE", "DASH & WALL-JUMP", "GHOST REPLAY", "BLOOD MURAL"],
    },
    {
      id: "chez-wobble",
      title: "CHEZ WOBBLE",
      href: "chez-wobble.html",
      preview: "wobble",
      key: "5",
      kind: "BALANCE PHYSICS · 6 COURSES · ONE TRAY",
      badge: "MOST STUPID",
      line: "Eight courses stacked to the ceiling, including a live goose. Every footfall shakes the tray, so walking fast ruins it — but the soup is getting cold, so crawling ruins it too.",
      acc: "#17c9c0",
      acc2: "#ff5a5f",
      shadow: "rgba(23,201,192,.24)",
      flav: ["#17c9c0", "#ff5a5f", "#ffc93c", "#9be564"],
      stats: { DOPAMINE: 76, SKILL: 94, REGRET: 71 },
      meta: ["2 KEYS + STEADY", "6 COURSES", "8-ITEM STACK", "SAD TROMBONE"],
    },
    {
      id: "tracework",
      title: "TRACEWORK",
      href: "tracework.html",
      preview: "tracework",
      key: "6",
      kind: "SEEDED RNG · LAYOUT PUZZLE · EDGE MATCHING",
      badge: "JUST SHIPPED",
      line: "A randomly fabricated tray of copper tiles. Every touching edge must match exactly. Route the nets, clear the tray, then blame the seed and roll another.",
      acc: "#f0c04a",
      acc2: "#3fe0e8",
      shadow: "rgba(240,192,74,.22)",
      flav: ["#f0c04a", "#3fe0e8", "#ff5fa8", "#a8e83c"],
      stats: { DOPAMINE: 72, SKILL: 88, REGRET: 34 },
      meta: ["MOUSE / TAP", "SEED REPLAY", "3 SETTINGS", "CLEAR THE TRAY"],
    },
  ];
  var FERMENTING = [
    {
      n: "SNAKE OIL",
      d: "Snake, but you are selling the snake. Every apple is a lead. Every lead is a quarter.",
      p: 63,
      s: "FERMENTING",
      c: "#b8ff2e",
    },
    {
      n: "IDLE SPREADSHEET",
      d: "A clicker where the number going up is your quarterly forecast. Prestige by restructuring.",
      p: 28,
      s: "CURDLING",
      c: "#2de1ff",
    },
    {
      n: "FLAPPY INSURANCE",
      d: "Navigate one claim through forty pages of terms and conditions. The pipes are exclusions.",
      p: 12,
      s: "TASTING",
      c: "#ffb020",
    },
    {
      n: "MERGE EVERYTHING",
      d: "Two of anything become one bigger anything. Cars, cats, currencies, regrets. Forever.",
      p: 47,
      s: "FERMENTING",
      c: "#ff2d6f",
    },
  ];
  var FAQ = [
    {
      q: "Is this actually AI-generated?",
      a: "Yes — art direction, code, wave design, sound engine and this very sentence. A human typed a short brief, clicked a few things, and took the credit. That is the whole pipeline, and it is the joke the site is named after.",
    },
    {
      q: "Why call your own work slop?",
      a: "Because it is funnier than calling it a studio. Slop implies volume, speed and no discernible craft. Two of those are true. The third is arguable, which is exactly the tension this page is built on.",
    },
    {
      q: "Are the tile previews videos?",
      a: "No. Every label on the shelf is a live canvas running a miniature of that game's own renderer — the same isometric maths, the same risograph paper, the same torch falloff and line-of-sight, the same spike geometry and accumulating blood, the same tray physics, and the same seeded copper generator with a pick-and-place head solving it. They pause when scrolled out of view and all share one animation loop.",
    },
    {
      q: "How do I add a game to the shelf?",
      a: 'Two calls, and the tile, footer link, source link, product count, keyboard shortcut and random dispenser all update themselves. Register a preview first if you want one, then add the game.<pre><i>// 1. optional: a live preview, same contract as every other tile</i>\nSLOP.registerPreview(<b>"snake-oil"</b>, {\n  init: function(s){ <i>// runs on create AND on every resize</i>\n    s.state = { t: 0 };      <i>// s.ctx, s.w, s.h are ready</i>\n  },\n  draw: function(s, dt){    <i>// one frame, only while visible</i>\n    s.ctx.fillStyle = <b>"#10160a"</b>;\n    s.ctx.fillRect(0, 0, s.w, s.h);\n  }\n});\n\n<i>// 2. the can itself</i>\nSLOP.addGame({\n  id: <b>"snake-oil"</b>, title: <b>"SNAKE OIL"</b>, href: <b>"snake-oil.html"</b>,\n  preview: <b>"snake-oil"</b>, key: <b>"7"</b>, badge: <b>"NEW BATCH"</b>,\n  kind: <b>"ARCADE · ONE BUTTON"</b>,\n  line: <b>"One sentence that sells the whole thing."</b>,\n  acc: <b>"#ffb020"</b>, acc2: <b>"#ff2d6f"</b>, shadow: <b>"rgba(255,176,32,.22)"</b>,\n  flav: [<b>"#ffb020"</b>,<b>"#ff2d6f"</b>,<b>"#2de1ff"</b>,<b>"#b8ff2e"</b>],\n  stats: { DOPAMINE: 70, SKILL: 55, REGRET: 80 },\n  meta: [<b>"1 BUTTON"</b>,<b>"~2 MIN RUNS"</b>]\n});</pre>Omit <code>preview</code> (or point it at an unregistered id) and the tile falls back to the built-in <code>none</code> label. Registered ids: <code>skyward</code>, <code>inkfall</code>, <code>undercroft</code>, <code>via</code>, <code>wobble</code>, <code>tracework</code>, <code>vat</code>, <code>none</code>. Odd product counts automatically promote the newest can to a full-width feature tile, so the grid never leaves a hole.',
    },
    {
      q: "Are you tracking me?",
      a: "No analytics, no cookies, no accounts, no network calls except the font files. The games keep a personal best and a sound preference in <code>localStorage</code>, and this page keeps your flavour requests there too. Clear your site data and it is all gone.",
    },
    {
      q: "Can I take these games?",
      a: "Please do. Every game is one self-contained HTML file with no build step and no dependencies. Save it, rename it, gut it, ship it. Attribution is appreciated and entirely optional.",
    },
    {
      q: "A game will not open. What now?",
      a: "Links are plain relative paths, so each file must sit beside <code>index.html</code> with the exact lowercase name — <code>skyward.html</code>, <code>inkfall.html</code>, <code>undercroft.html</code>, <code>via-dolorosa.html</code>, <code>chez-wobble.html</code>, <code>tracework.html</code>. On GitHub Pages, wait a minute after pushing and hard-refresh. Fonts come from a CDN, so offline the type falls back but the games still run.",
    },
  ];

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
        this.master.gain.setTargetAtTime(
          m ? 0 : 0.5,
          this.ctx.currentTime,
          0.03,
        );
    },
    tone: function (f, f2, dur, vol, type, delay) {
      if (!this.ctx || this.muted) return;
      var c = this.ctx,
        t = c.currentTime + (delay || 0);
      var o = c.createOscillator();
      o.type = type || "square";
      o.frequency.setValueAtTime(f, t);
      if (f2)
        o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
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

  /* =====================================================================
   PREVIEW ENGINE + REGISTRY
   A preview is just { init(scene), draw(scene, dt) }.
   init runs on creation and on every resize; draw runs each visible frame.
   scene = { ctx, w, h, t, state }.  Register one, reference it by id.
   ===================================================================== */
  var PREVIEWS = {};
  function registerPreview(id, def) {
    PREVIEWS[id] = def;
    return def;
  }
  var scenes = [];
  function makeScene(canvas, id) {
    var s = {
      c: canvas,
      ctx: canvas.getContext("2d"),
      id: id,
      def: null,
      w: 0,
      h: 0,
      dpr: 1,
      visible: true,
      t: rnd(0, 20),
      state: {},
    };
    sizeScene(s);
    scenes.push(s);
    if (window.ResizeObserver) {
      s.ro = new ResizeObserver(function () {
        sizeScene(s);
      });
      s.ro.observe(canvas);
    }
    if (window.IntersectionObserver) {
      s.io = new IntersectionObserver(
        function (en) {
          s.visible = en[0].isIntersecting;
        },
        { rootMargin: "120px" },
      );
      s.io.observe(canvas);
    }
    return s;
  }
  function sizeScene(s) {
    var r = s.c.getBoundingClientRect();
    var w = Math.max(40, Math.round(r.width)),
      h = Math.max(40, Math.round(r.height));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (w === s.w && h === s.h && dpr === s.dpr) return;
    s.w = w;
    s.h = h;
    s.dpr = dpr;
    s.c.width = Math.round(w * dpr);
    s.c.height = Math.round(h * dpr);
    s.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    s.state = {};
    s.def = PREVIEWS[s.id] || PREVIEWS.none;
    if (s.def && s.def.init) s.def.init(s);
  }
  function drawScene(s, dt) {
    var def = PREVIEWS[s.id] || PREVIEWS.none;
    if (def !== s.def) {
      s.def = def;
      s.state = {};
      if (def && def.init) def.init(s);
    }
    if (def && def.draw) def.draw(s, dt);
  }
  function pruneScenes() {
    for (var i = scenes.length - 1; i >= 0; i--) {
      if (!document.body.contains(scenes[i].c)) {
        if (scenes[i].ro) scenes[i].ro.disconnect();
        if (scenes[i].io) scenes[i].io.disconnect();
        scenes.splice(i, 1);
      }
    }
  }

  /* ---------- preview: fallback ---------- */
  registerPreview("none", {
    init: function (s) {
      s.state = {};
    },
    draw: function (s) {
      var c = s.ctx,
        w = s.w,
        h = s.h;
      c.fillStyle = "#10160a";
      c.fillRect(0, 0, w, h);
      var off = (s.t * 26) % 28;
      c.save();
      c.beginPath();
      c.rect(0, 0, w, h);
      c.clip();
      c.strokeStyle = "rgba(184,255,46,.18)";
      c.lineWidth = 10;
      for (var x = -h; x < w + h; x += 28) {
        c.beginPath();
        c.moveTo(x + off, 0);
        c.lineTo(x + off - h, h);
        c.stroke();
      }
      c.restore();
      c.fillStyle = "rgba(10,13,7,.72)";
      c.fillRect(0, h * 0.5 - 16, w, 32);
      c.fillStyle = "#b8ff2e";
      c.font = '700 11px "Space Mono", monospace';
      c.textAlign = "center";
      c.fillText("PREVIEW PENDING", w * 0.5, h * 0.5 + 4);
      c.textAlign = "left";
    },
  });

  /* ---------- preview: SKYWARD ---------- */
  registerPreview("skyward", {
    init: function (s) {
      var st = {
        blocks: [{ x: 0, z: 0, w: 34, d: 34, y: 0, hue: 272 }],
        mv: null,
        cam: 0,
        delay: 0.3,
        side: 1,
        stars: [],
        t: 0,
      };
      for (var i = 0; i < 26; i++)
        st.stars.push({
          x: Math.random(),
          y: Math.random(),
          r: rnd(0.6, 1.6),
          p: rnd(0, 6.3),
        });
      s.state = st;
    },
    draw: function (s, dt) {
      var st = s.state,
        c = s.ctx,
        w = s.w,
        h = s.h,
        bh = 9,
        sc = h / 150,
        i;
      st.t += dt;
      function reset() {
        s.state = {
          blocks: [{ x: 0, z: 0, w: 34, d: 34, y: 0, hue: 272 }],
          mv: null,
          cam: 0,
          delay: 0.3,
          side: 1,
          stars: st.stars,
          t: st.t,
        };
      }
      if (!st.mv) {
        st.delay -= dt;
        if (st.delay <= 0) {
          var prev = st.blocks[st.blocks.length - 1],
            axis = st.blocks.length % 2 === 1 ? "x" : "z";
          st.side = -st.side;
          st.mv = {
            axis: axis,
            pos: prev[axis] + 42 * st.side,
            dir: -st.side,
            w: prev.w,
            d: prev.d,
            x: prev.x,
            z: prev.z,
            y: st.blocks.length * bh,
            hue: (272 + st.blocks.length * 11) % 360,
          };
        }
      } else {
        var m = st.mv,
          pv = st.blocks[st.blocks.length - 1],
          cc = pv[m.axis];
        m.pos += m.dir * 58 * dt;
        if (m.pos > cc + 42) {
          m.pos = cc + 42;
          m.dir = -1;
        }
        if (m.pos < cc - 42) {
          m.pos = cc - 42;
          m.dir = 1;
        }
        m[m.axis] = m.pos;
        if (Math.abs(m.pos - cc) < 1.9) {
          var ax = m.axis,
            err = rnd(-5.5, 5.5),
            size = ax === "x" ? pv.w : pv.d,
            ov = size - Math.abs(err);
          st.mv = null;
          if (ov < 7) {
            reset();
            return;
          }
          var nx = pv.x,
            nz = pv.z,
            nw = pv.w,
            nd = pv.d;
          if (Math.abs(err) < 1.6) {
            if (ax === "x") nw = Math.min(34, nw + 2);
            else nd = Math.min(34, nd + 2);
          } else {
            var mid = pv[ax] + err / 2;
            if (ax === "x") {
              nw = ov;
              nx = mid;
            } else {
              nd = ov;
              nz = mid;
            }
          }
          st.blocks.push({
            x: nx,
            z: nz,
            w: nw,
            d: nd,
            y: st.blocks.length * bh,
            hue: (272 + st.blocks.length * 11) % 360,
          });
          if (st.blocks.length > 22) {
            reset();
            return;
          }
          st.delay = 0.16;
        }
      }
      st.cam += (st.blocks.length * bh - st.cam) * (1 - Math.exp(-dt * 4));
      var g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#150733");
      g.addColorStop(0.55, "#3a1170");
      g.addColorStop(1, "#7d1f9c");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      for (i = 0; i < st.stars.length; i++) {
        var stt = st.stars[i],
          sy = (((stt.y * h + st.cam * sc * 0.05) % h) + h) % h;
        c.globalAlpha = 0.35 + 0.4 * Math.sin(st.t * 2 + stt.p);
        c.fillStyle = "#fff";
        c.fillRect(stt.x * w, sy, stt.r, stt.r);
      }
      c.globalAlpha = 1;
      var cx = w * 0.5,
        cy = h * 0.44;
      function PX(x, z) {
        return cx + (x - z) * 0.866 * sc;
      }
      function PY(x, y, z) {
        return cy + (x + z) * 0.5 * sc - (y - st.cam) * sc;
      }
      function box(b) {
        var x0 = b.x - b.w / 2,
          x1 = b.x + b.w / 2,
          z0 = b.z - b.d / 2,
          z1 = b.z + b.d / 2,
          yt = b.y + bh,
          yb = b.y;
        var N = [PX(x0, z0), PY(x0, yt, z0)],
          E = [PX(x1, z0), PY(x1, yt, z0)],
          S = [PX(x1, z1), PY(x1, yt, z1)],
          W = [PX(x0, z1), PY(x0, yt, z1)];
        var Sb = [PX(x1, z1), PY(x1, yb, z1)],
          Eb = [PX(x1, z0), PY(x1, yb, z0)],
          Wb = [PX(x0, z1), PY(x0, yb, z1)];
        function face(a, b2, c2, d2) {
          c.beginPath();
          c.moveTo(a[0], a[1]);
          c.lineTo(b2[0], b2[1]);
          c.lineTo(c2[0], c2[1]);
          c.lineTo(d2[0], d2[1]);
          c.closePath();
          c.fill();
        }
        c.fillStyle = "hsl(" + b.hue + ",70%,22%)";
        face(W, S, Sb, Wb);
        c.fillStyle = "hsl(" + b.hue + ",72%,34%)";
        face(E, S, Sb, Eb);
        c.fillStyle = "hsl(" + b.hue + ",90%,62%)";
        face(N, E, S, W);
        c.strokeStyle = "hsla(" + b.hue + ",100%,82%,.5)";
        c.lineWidth = 1;
        c.stroke();
      }
      for (i = 0; i < st.blocks.length; i++) {
        var b = st.blocks[i];
        if (PY(b.x, b.y, b.z) > h + 60) continue;
        box(b);
      }
      if (st.mv) box(st.mv);
      var vg = c.createRadialGradient(
        w * 0.5,
        h * 0.5,
        h * 0.2,
        w * 0.5,
        h * 0.5,
        h * 0.9,
      );
      vg.addColorStop(0, "rgba(0,0,0,0)");
      vg.addColorStop(1, "rgba(8,3,18,.6)");
      c.fillStyle = vg;
      c.fillRect(0, 0, w, h);
    },
  });

  /* ---------- preview: INKFALL ---------- */
  registerPreview("inkfall", {
    init: function (s) {
      var st = { b: [], stains: [], spawn: 0, paper: null };
      var p = document.createElement("canvas");
      p.width = Math.max(1, s.w);
      p.height = Math.max(1, s.h);
      var c = p.getContext("2d");
      c.fillStyle = "#f2e8d8";
      c.fillRect(0, 0, s.w, s.h);
      c.fillStyle = "rgba(20,16,13,.07)";
      for (var y = 0; y < s.h; y += 6)
        for (var x = (y / 6) % 2 ? 3 : 0; x < s.w; x += 6) {
          c.beginPath();
          c.arc(x, y, 0.8, 0, TAU);
          c.fill();
        }
      c.strokeStyle = "#14100d";
      c.lineWidth = 2;
      var m = [
        [10, 10, 1, 1],
        [s.w - 10, 10, -1, 1],
        [10, s.h - 10, 1, -1],
        [s.w - 10, s.h - 10, -1, -1],
      ];
      for (var k = 0; k < 4; k++) {
        var q = m[k];
        c.beginPath();
        c.moveTo(q[0], q[1]);
        c.lineTo(q[0] + 12 * q[2], q[1]);
        c.moveTo(q[0], q[1]);
        c.lineTo(q[0], q[1] + 12 * q[3]);
        c.stroke();
      }
      st.paper = p;
      s.state = st;
    },
    draw: function (s, dt) {
      var st = s.state,
        c = s.ctx,
        w = s.w,
        h = s.h,
        i;
      st.spawn -= dt;
      if (st.spawn <= 0 && st.b.length < 44) {
        st.spawn = 0.1;
        var cols = ["#ff3b1f", "#1f3bff", "#ffc21f", "#ff2e88"];
        st.b.push({
          x: rnd(16, w - 16),
          y: -8,
          vy: rnd(52, 104),
          vx: rnd(-14, 14),
          r: rnd(2.6, 4.6),
          c: cols[(Math.random() * 4) | 0],
        });
      }
      var nx = w * 0.5 + Math.sin(s.t * 0.85) * w * 0.31,
        ny = h - 24;
      for (i = st.b.length - 1; i >= 0; i--) {
        var b = st.b[i];
        b.y += b.vy * dt;
        b.x += b.vx * dt;
        if (b.y > h + 10) {
          st.b.splice(i, 1);
          continue;
        }
        var dx = b.x - nx,
          dy = b.y - ny;
        if (dx * dx + dy * dy < 100) {
          st.stains.push({ x: b.x, y: b.y, r: rnd(5, 11), c: b.c, life: 2.6 });
          st.b.splice(i, 1);
        }
      }
      for (i = st.stains.length - 1; i >= 0; i--) {
        st.stains[i].life -= dt;
        if (st.stains[i].life <= 0) st.stains.splice(i, 1);
      }
      if (st.paper) c.drawImage(st.paper, 0, 0, w, h);
      else {
        c.fillStyle = "#f2e8d8";
        c.fillRect(0, 0, w, h);
      }
      for (i = 0; i < st.stains.length; i++) {
        var sn = st.stains[i];
        c.globalAlpha = clamp(sn.life / 2.6, 0, 1) * 0.34;
        c.fillStyle = sn.c;
        c.beginPath();
        c.arc(sn.x, sn.y, sn.r, 0, TAU);
        c.fill();
        c.beginPath();
        c.arc(sn.x + sn.r * 0.7, sn.y - sn.r * 0.4, sn.r * 0.45, 0, TAU);
        c.fill();
      }
      c.globalAlpha = 1;
      for (i = 0; i < st.b.length; i++) {
        var bb = st.b[i];
        c.beginPath();
        c.arc(bb.x, bb.y, bb.r + 1.4, 0, TAU);
        c.fillStyle = "#14100d";
        c.fill();
        c.beginPath();
        c.arc(bb.x, bb.y, bb.r, 0, TAU);
        c.fillStyle = bb.c;
        c.fill();
      }
      c.beginPath();
      c.moveTo(nx, ny - 12);
      c.lineTo(nx + 9, ny + 8);
      c.lineTo(nx, ny + 4);
      c.lineTo(nx - 9, ny + 8);
      c.closePath();
      c.fillStyle = "#1f3bff";
      c.fill();
      c.lineWidth = 2;
      c.strokeStyle = "#14100d";
      c.stroke();
      c.beginPath();
      c.arc(nx, ny, 2.6, 0, TAU);
      c.fillStyle = "#ff3b1f";
      c.fill();
      c.fillStyle = "rgba(20,16,13,.4)";
      c.font = '400 7px "Space Mono", monospace';
      c.fillText("INKFALL PRESS CO. · SHEET 001", 14, h - 12);
    },
  });

  /* ---------- preview: UNDERCROFT ---------- */
  function ucGen(cols, rows) {
    var w = cols * 2 + 1,
      h = rows * 2 + 1,
      t = new Uint8Array(w * h),
      vis = new Uint8Array(cols * rows),
      st = [[0, 0]];
    t[w + 1] = 1;
    vis[0] = 1;
    while (st.length) {
      var c = st[st.length - 1],
        cx = c[0],
        cy = c[1],
        nb = [];
      if (cx > 0 && !vis[cy * cols + cx - 1]) nb.push([-1, 0]);
      if (cx < cols - 1 && !vis[cy * cols + cx + 1]) nb.push([1, 0]);
      if (cy > 0 && !vis[(cy - 1) * cols + cx]) nb.push([0, -1]);
      if (cy < rows - 1 && !vis[(cy + 1) * cols + cx]) nb.push([0, 1]);
      if (!nb.length) {
        st.pop();
        continue;
      }
      var d = nb[(Math.random() * nb.length) | 0],
        nx = cx + d[0],
        ny = cy + d[1];
      vis[ny * cols + nx] = 1;
      t[(2 * ny + 1) * w + (2 * nx + 1)] = 1;
      t[(2 * cy + 1 + d[1]) * w + (2 * cx + 1 + d[0])] = 1;
      st.push([nx, ny]);
    }
    var dd = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (var y = 0; y < rows; y++)
      for (var x = 0; x < cols; x++) {
        var tx = 2 * x + 1,
          ty = 2 * y + 1,
          cl = [],
          op = 0;
        for (var k = 0; k < 4; k++) {
          var ax = x + dd[k][0],
            ay = y + dd[k][1];
          if (ax < 0 || ay < 0 || ax >= cols || ay >= rows) continue;
          if (t[(ty + dd[k][1]) * w + (tx + dd[k][0])]) op++;
          else cl.push((ty + dd[k][1]) * w + (tx + dd[k][0]));
        }
        if (op === 1 && cl.length && Math.random() < 0.35)
          t[cl[(Math.random() * cl.length) | 0]] = 1;
      }
    return { w: w, h: h, t: t };
  }
  function ucBfs(m, start, out) {
    out.fill(-1);
    out[start] = 0;
    var q = [start];
    for (var i = 0; i < q.length; i++) {
      var p = q[i],
        x = p % m.w,
        y = (p / m.w) | 0,
        d = out[p] + 1;
      if (x > 0 && m.t[p - 1] && out[p - 1] < 0) {
        out[p - 1] = d;
        q.push(p - 1);
      }
      if (x < m.w - 1 && m.t[p + 1] && out[p + 1] < 0) {
        out[p + 1] = d;
        q.push(p + 1);
      }
      if (y > 0 && m.t[p - m.w] && out[p - m.w] < 0) {
        out[p - m.w] = d;
        q.push(p - m.w);
      }
      if (y < m.h - 1 && m.t[p + m.w] && out[p + m.w] < 0) {
        out[p + m.w] = d;
        q.push(p + m.w);
      }
    }
  }
  function ucInit(s) {
    var m = ucGen(9, 5),
      cell = Math.min(s.w / m.w, s.h / m.h),
      open = [],
      i;
    for (i = 0; i < m.w * m.h; i++) if (m.t[i]) open.push(i);
    var gold = [];
    for (i = 0; i < 5; i++) gold.push(open[(Math.random() * open.length) | 0]);
    var far = [];
    for (i = 0; i < open.length; i++) if (open[i] > m.w * 4) far.push(open[i]);
    var mi = far.length
      ? far[(Math.random() * far.length) | 0]
      : open[open.length - 1];
    var u = {
      m: m,
      cell: cell,
      ox: (s.w - m.w * cell) / 2,
      oy: (s.h - m.h * cell) / 2,
      seen: new Uint8Array(m.w * m.h),
      lit: new Float32Array(m.w * m.h),
      dist: new Int32Array(m.w * m.h),
      tx: 1,
      ty: 1,
      px: 1.5 * cell,
      py: 1.5 * cell,
      fx: 1.5 * cell,
      fy: 1.5 * cell,
      tt: 1,
      step: 0,
      path: [],
      mx: mi % m.w,
      my: (mi / m.w) | 0,
      mpx: 0,
      mpy: 0,
      mfx: 0,
      mfy: 0,
      mtt: 1,
      mt: 0.4,
      gold: gold,
      regen: 26,
      face: 1,
    };
    u.mpx = (u.mx + 0.5) * cell;
    u.mpy = (u.my + 0.5) * cell;
    u.mfx = u.mpx;
    u.mfy = u.mpy;
    s.state = u;
    ucBfs(m, m.w + 1, u.dist);
  }
  registerPreview("undercroft", {
    init: ucInit,
    draw: function (s, dt) {
      var u = s.state,
        c = s.ctx,
        m = u.m,
        cell = u.cell,
        i,
        x,
        y;
      u.regen -= dt;
      if (u.regen <= 0) {
        ucInit(s);
        return;
      }
      var txp = (u.tx + 0.5) * cell,
        typ = (u.ty + 0.5) * cell;
      if (u.tt < 1) {
        u.tt = Math.min(1, u.tt + dt / 0.17);
        var e = u.tt * u.tt * (3 - 2 * u.tt);
        u.px = u.fx + (txp - u.fx) * e;
        u.py = u.fy + (typ - u.fy) * e;
      } else {
        u.step -= dt;
        if (u.step <= 0) {
          u.step = 0.17;
          if (!u.path.length) {
            var best = -1,
              bs = -1e9;
            for (var q = 0; q < 26; q++) {
              var ti = (Math.random() * m.w * m.h) | 0;
              if (!m.t[ti] || u.dist[ti] < 3) continue;
              var sc = (u.seen[ti] ? 0 : 20) - Math.abs(u.dist[ti] - 9);
              if (sc > bs) {
                bs = sc;
                best = ti;
              }
            }
            if (best >= 0) {
              var pth = [],
                cur = best,
                guard = 0;
              while (u.dist[cur] > 0 && guard++ < 600) {
                var cx = cur % m.w,
                  cy = (cur / m.w) | 0,
                  nx = -1;
                if (
                  cx > 0 &&
                  m.t[cur - 1] &&
                  u.dist[cur - 1] === u.dist[cur] - 1
                )
                  nx = cur - 1;
                else if (
                  cx < m.w - 1 &&
                  m.t[cur + 1] &&
                  u.dist[cur + 1] === u.dist[cur] - 1
                )
                  nx = cur + 1;
                else if (
                  cy > 0 &&
                  m.t[cur - m.w] &&
                  u.dist[cur - m.w] === u.dist[cur] - 1
                )
                  nx = cur - m.w;
                else if (
                  cy < m.h - 1 &&
                  m.t[cur + m.w] &&
                  u.dist[cur + m.w] === u.dist[cur] - 1
                )
                  nx = cur + m.w;
                if (nx < 0) break;
                pth.push(nx);
                cur = nx;
              }
              pth.reverse();
              u.path = pth;
            }
          }
          if (u.path.length) {
            var nt = u.path.shift(),
              ntx = nt % m.w;
            u.face = ntx > u.tx ? 1 : ntx < u.tx ? -1 : u.face;
            u.fx = u.px;
            u.fy = u.py;
            u.tx = ntx;
            u.ty = (nt / m.w) | 0;
            u.tt = 0;
            ucBfs(m, u.ty * m.w + u.tx, u.dist);
          }
        }
      }
      u.mt -= dt;
      if (u.mtt < 1) {
        u.mtt = Math.min(1, u.mtt + dt / 0.3);
        var me = u.mtt * u.mtt * (3 - 2 * u.mtt);
        u.mpx = u.mfx + ((u.mx + 0.5) * cell - u.mfx) * me;
        u.mpy = u.mfy + ((u.my + 0.5) * cell - u.mfy) * me;
      } else if (u.mt <= 0) {
        u.mt = 0.34;
        var mi = u.my * m.w + u.mx,
          dd = u.dist[mi],
          bx = -1,
          by = -1,
          best2 = dd;
        var dirs = [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ],
          opts = [];
        for (i = 0; i < 4; i++) {
          var ax2 = u.mx + dirs[i][0],
            ay2 = u.my + dirs[i][1];
          if (ax2 < 0 || ay2 < 0 || ax2 >= m.w || ay2 >= m.h) continue;
          var ni = ay2 * m.w + ax2;
          if (!m.t[ni]) continue;
          opts.push([ax2, ay2]);
          if (dd >= 0 && dd <= 8 && u.dist[ni] >= 0 && u.dist[ni] < best2) {
            best2 = u.dist[ni];
            bx = ax2;
            by = ay2;
          }
        }
        if (bx < 0 && opts.length) {
          var o = opts[(Math.random() * opts.length) | 0];
          bx = o[0];
          by = o[1];
        }
        if (bx >= 0) {
          u.mfx = u.mpx;
          u.mfy = u.mpy;
          u.mx = bx;
          u.my = by;
          u.mtt = 0;
        }
      }
      var pr = 3.8 * cell,
        r = 4;
      u.lit.fill(0);
      for (y = u.ty - r; y <= u.ty + r; y++) {
        if (y < 0 || y >= m.h) continue;
        for (x = u.tx - r; x <= u.tx + r; x++) {
          if (x < 0 || x >= m.w) continue;
          var wx = (x + 0.5) * cell,
            wy = (y + 0.5) * cell;
          var dx = wx - u.px,
            dy = wy - u.py,
            d = Math.sqrt(dx * dx + dy * dy);
          if (d > pr) continue;
          var f = 1 - d / pr;
          f = f * f * (3 - 2 * f);
          var steps = Math.ceil(d / (cell * 0.45)),
            ok = true;
          for (var k = 1; k < steps; k++) {
            var tt = k / steps,
              lx = ((u.px + dx * tt) / cell) | 0,
              ly = ((u.py + dy * tt) / cell) | 0;
            if (
              lx < 0 ||
              ly < 0 ||
              lx >= m.w ||
              ly >= m.h ||
              !m.t[ly * m.w + lx]
            ) {
              ok = false;
              break;
            }
          }
          if (!ok) continue;
          var idx = y * m.w + x;
          u.lit[idx] = f;
          if (f > 0.03) u.seen[idx] = 1;
        }
      }
      c.fillStyle = "#07090d";
      c.fillRect(0, 0, s.w, s.h);
      var OX = u.ox,
        OY = u.oy;
      c.beginPath();
      for (i = 0; i < m.w * m.h; i++) {
        if (!u.seen[i] || !m.t[i]) continue;
        c.rect(
          OX + (i % m.w) * cell,
          OY + ((i / m.w) | 0) * cell,
          cell + 0.6,
          cell + 0.6,
        );
      }
      c.fillStyle = "#141b24";
      c.fill();
      c.beginPath();
      for (i = 0; i < m.w * m.h; i++) {
        if (!u.seen[i] || m.t[i]) continue;
        c.rect(
          OX + (i % m.w) * cell,
          OY + ((i / m.w) | 0) * cell,
          cell + 0.6,
          cell + 0.6,
        );
      }
      c.fillStyle = "#1d2734";
      c.fill();
      for (var b = 0; b < 4; b++) {
        c.globalAlpha = ((b + 1) / 4) * 0.95;
        c.beginPath();
        for (i = 0; i < m.w * m.h; i++) {
          if (!m.t[i] || u.lit[i] <= 0.02) continue;
          if (Math.min(3, Math.floor(u.lit[i] * 4)) !== b) continue;
          c.rect(
            OX + (i % m.w) * cell,
            OY + ((i / m.w) | 0) * cell,
            cell + 0.6,
            cell + 0.6,
          );
        }
        c.fillStyle = "#6d5943";
        c.fill();
        c.beginPath();
        for (i = 0; i < m.w * m.h; i++) {
          if (m.t[i] || u.lit[i] <= 0.02) continue;
          if (Math.min(3, Math.floor(u.lit[i] * 4)) !== b) continue;
          c.rect(
            OX + (i % m.w) * cell,
            OY + ((i / m.w) | 0) * cell,
            cell + 0.6,
            cell + 0.6,
          );
        }
        c.fillStyle = "#96795a";
        c.fill();
      }
      c.globalAlpha = 1;
      for (i = 0; i < u.gold.length; i++) {
        var gi = u.gold[i];
        if (!u.seen[gi]) continue;
        c.globalAlpha = 0.35 + Math.max(u.lit[gi], 0) * 0.65;
        c.fillStyle = "#e8b23a";
        c.beginPath();
        c.arc(
          OX + ((gi % m.w) + 0.5) * cell,
          OY + (((gi / m.w) | 0) + 0.5) * cell,
          cell * 0.14,
          0,
          TAU,
        );
        c.fill();
      }
      c.globalAlpha = 1;
      var pdx = u.mpx - u.px,
        pdy = u.mpy - u.py,
        pd = Math.sqrt(pdx * pdx + pdy * pdy) / cell;
      var mlx = OX + u.mpx,
        mly = OY + u.mpy;
      if (u.lit[u.my * m.w + u.mx] > 0.06) {
        c.fillStyle = "#1c1518";
        c.beginPath();
        c.ellipse(mlx, mly, cell * 0.34, cell * 0.4, 0, 0, TAU);
        c.fill();
        c.strokeStyle = "#c9b48a";
        c.lineWidth = Math.max(1.4, cell * 0.07);
        c.beginPath();
        c.moveTo(mlx - cell * 0.16, mly - cell * 0.2);
        c.quadraticCurveTo(
          mlx - cell * 0.36,
          mly - cell * 0.4,
          mlx - cell * 0.26,
          mly - cell * 0.5,
        );
        c.stroke();
        c.beginPath();
        c.moveTo(mlx + cell * 0.16, mly - cell * 0.2);
        c.quadraticCurveTo(
          mlx + cell * 0.36,
          mly - cell * 0.4,
          mlx + cell * 0.26,
          mly - cell * 0.5,
        );
        c.stroke();
      }
      if (pd < 9) {
        c.save();
        c.globalCompositeOperation = "lighter";
        c.globalAlpha = clamp(1 - pd / 9, 0.2, 1);
        for (var e2 = -1; e2 <= 1; e2 += 2) {
          var ex = mlx + e2 * cell * 0.11,
            ey = mly - cell * 0.16;
          var eg = c.createRadialGradient(ex, ey, 0, ex, ey, cell * 0.22);
          eg.addColorStop(0, "rgba(255,120,50,.95)");
          eg.addColorStop(1, "rgba(255,60,20,0)");
          c.fillStyle = eg;
          c.beginPath();
          c.arc(ex, ey, cell * 0.22, 0, TAU);
          c.fill();
        }
        c.restore();
      }
      var plx = OX + u.px,
        ply = OY + u.py;
      var flick = 0.88 + Math.sin(s.t * 13) * 0.06 + Math.sin(s.t * 29) * 0.04;
      c.save();
      c.globalCompositeOperation = "lighter";
      var lg = c.createRadialGradient(plx, ply, 0, plx, ply, pr * flick);
      lg.addColorStop(0, "rgba(255,196,110,.26)");
      lg.addColorStop(0.45, "rgba(255,140,60,.11)");
      lg.addColorStop(1, "rgba(255,110,40,0)");
      c.fillStyle = lg;
      c.fillRect(0, 0, s.w, s.h);
      c.restore();
      c.fillStyle = "#2b3a52";
      c.beginPath();
      c.moveTo(plx, ply - cell * 0.3);
      c.quadraticCurveTo(
        plx + cell * 0.22,
        ply - cell * 0.05,
        plx + cell * 0.18,
        ply + cell * 0.22,
      );
      c.lineTo(plx - cell * 0.18, ply + cell * 0.22);
      c.quadraticCurveTo(
        plx - cell * 0.22,
        ply - cell * 0.05,
        plx,
        ply - cell * 0.3,
      );
      c.closePath();
      c.fill();
      c.strokeStyle = "#0f151d";
      c.lineWidth = 1.2;
      c.stroke();
      var fx2 = plx + u.face * cell * 0.26,
        fy2 = ply - cell * 0.3;
      c.save();
      c.globalCompositeOperation = "lighter";
      var fgr = c.createRadialGradient(
        fx2,
        fy2,
        0,
        fx2,
        fy2,
        cell * 0.3 * flick,
      );
      fgr.addColorStop(0, "rgba(255,244,210,.95)");
      fgr.addColorStop(0.4, "rgba(255,181,69,.6)");
      fgr.addColorStop(1, "rgba(255,106,42,0)");
      c.fillStyle = fgr;
      c.beginPath();
      c.arc(fx2, fy2, cell * 0.3 * flick, 0, TAU);
      c.fill();
      c.restore();
      var vgr = c.createRadialGradient(
        s.w / 2,
        s.h / 2,
        s.h * 0.28,
        s.w / 2,
        s.h / 2,
        s.w * 0.72,
      );
      vgr.addColorStop(0, "rgba(4,6,9,0)");
      vgr.addColorStop(1, "rgba(4,6,9,.85)");
      c.fillStyle = vgr;
      c.fillRect(0, 0, s.w, s.h);
    },
  });

  /* ---------- preview: VIA DOLOROSA ---------- */
  var VMAP = [
    "####################",
    "#   vvvv           #",
    "#                 E#",
    "#           ########",
    "#                  #",
    "#      o           #",
    "#    #####         #",
    "#                  #",
    "# S                #",
    "###^^^^^^###########",
    "####################",
  ];
  var VOK = [
    { a: [2.5, 9], b: [6.5, 6], d: 0.62, arc: 3 },
    { a: [6.5, 6], b: [13.5, 3], d: 0.74, arc: 3.2 },
    { a: [13.5, 3], b: [18.2, 3], d: 0.36, arc: 0, dash: true },
    { hold: 0.6 },
  ];
  var VDIE = [
    { a: [2.5, 9], b: [6.5, 6], d: 0.62, arc: 3 },
    { a: [6.5, 6], b: [5.5, 9], d: 0.44, arc: 0.5 },
    { die: true, hold: 0.55 },
  ];
  registerPreview("via", {
    init: function (s) {
      var cell = Math.min(s.w / 20, s.h / 11);
      var v = {
        cell: cell,
        ox: (s.w - 20 * cell) / 2,
        oy: (s.h - 11 * cell) / 2,
        seg: 0,
        st: 0,
        loop: 0,
        x: 2.5 * cell,
        y: 9 * cell,
        face: 1,
        dead: 0,
        clear: 0,
        parts: [],
        trail: [],
        saw: 2.5,
        sawDir: 1,
        mote: true,
        flash: 0,
      };
      v.bake = document.createElement("canvas");
      v.bake.width = Math.max(1, s.w);
      v.bake.height = Math.max(1, s.h);
      v.gore = document.createElement("canvas");
      v.gore.width = Math.max(1, s.w);
      v.gore.height = Math.max(1, s.h);
      v.gctx = v.gore.getContext("2d");
      s.state = v;
      var c = v.bake.getContext("2d"),
        OX = v.ox,
        OY = v.oy,
        x,
        y;
      var g = c.createLinearGradient(0, 0, 0, s.h);
      g.addColorStop(0, "#160408");
      g.addColorStop(0.6, "#0f0306");
      g.addColorStop(1, "#1a0509");
      c.fillStyle = g;
      c.fillRect(0, 0, s.w, s.h);
      c.fillStyle = "rgba(240,228,210,.025)";
      for (var i = 0; i < 220; i++)
        c.fillRect(rnd(0, s.w), rnd(0, s.h), rnd(0.6, 1.6), rnd(0.6, 1.6));
      for (y = 0; y < 11; y++)
        for (x = 0; x < 20; x++) {
          if (VMAP[y][x] !== "#") continue;
          var px = OX + x * cell,
            py = OY + y * cell;
          c.fillStyle = "#241d20";
          c.fillRect(px, py, cell + 0.5, cell + 0.5);
          c.fillStyle = "rgba(143,168,189,.09)";
          c.fillRect(px, py, cell + 0.5, 2);
          c.fillStyle = "rgba(0,0,0,.4)";
          c.fillRect(px, py + cell - 2, cell + 0.5, 2);
          c.strokeStyle = "rgba(0,0,0,.5)";
          c.lineWidth = 1;
          c.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
        }
      for (y = 0; y < 11; y++)
        for (x = 0; x < 20; x++) {
          var t = VMAP[y][x];
          if (t !== "^" && t !== "v") continue;
          var sx = OX + x * cell,
            sy = OY + y * cell,
            n = 3,
            sw = cell / n;
          c.save();
          c.translate(sx + cell / 2, sy + cell / 2);
          if (t === "v") c.rotate(Math.PI);
          c.translate(-cell / 2, -cell / 2);
          c.fillStyle = "#1b1416";
          c.fillRect(0, cell - 3, cell, 3);
          for (var k = 0; k < n; k++) {
            var x0 = k * sw,
              grd = c.createLinearGradient(x0, cell, x0 + sw, 2);
            grd.addColorStop(0, "#5d7183");
            grd.addColorStop(0.45, "#b9cbd9");
            grd.addColorStop(1, "#7d93a6");
            c.beginPath();
            c.moveTo(x0 + 0.5, cell - 2);
            c.lineTo(x0 + sw / 2, 2);
            c.lineTo(x0 + sw - 0.5, cell - 2);
            c.closePath();
            c.fillStyle = grd;
            c.fill();
            c.strokeStyle = "rgba(8,4,6,.7)";
            c.lineWidth = 0.8;
            c.stroke();
            c.beginPath();
            c.moveTo(x0 + sw / 2, 2);
            c.lineTo(x0 + sw / 2 + 1.4, 6);
            c.lineTo(x0 + sw / 2 - 1.4, 6);
            c.closePath();
            c.fillStyle = "#b0122a";
            c.fill();
          }
          c.restore();
        }
    },
    draw: function (s, dt) {
      var v = s.state,
        c = s.ctx,
        cell = v.cell,
        OX = v.ox,
        OY = v.oy,
        i;
      var segs = v.loop % 2 === 1 ? VDIE : VOK;
      if (v.dead > 0) {
        v.dead -= dt;
        if (v.dead <= 0) {
          v.seg = 0;
          v.st = 0;
          v.loop++;
          v.mote = true;
          v.x = 2.5 * cell;
          v.y = 9 * cell;
        }
      } else if (v.clear > 0) {
        v.clear -= dt;
        if (v.clear <= 0) {
          v.seg = 0;
          v.st = 0;
          v.loop++;
          v.mote = true;
          v.x = 2.5 * cell;
          v.y = 9 * cell;
        }
      } else {
        var sg = segs[v.seg];
        if (!sg) {
          v.seg = 0;
          v.st = 0;
          v.loop++;
          sg = segs[0];
        }
        if (sg.hold !== undefined) {
          v.st += dt;
          if (sg.die) {
            var gc = v.gctx;
            gc.save();
            for (i = 0; i < 10; i++) {
              var aa = rnd(0, TAU),
                dd = rnd(0, cell * 0.7);
              gc.globalAlpha = rnd(0.35, 0.7);
              gc.fillStyle = i % 3 === 0 ? "#c4152a" : "#7d0d1a";
              gc.beginPath();
              gc.arc(
                OX + v.x + Math.cos(aa) * dd,
                OY + v.y - cell * 0.3 + Math.sin(aa) * dd,
                rnd(1.5, 4.5),
                0,
                TAU,
              );
              gc.fill();
            }
            gc.restore();
            for (i = 0; i < 20; i++) {
              var a = rnd(0, TAU),
                sp = rnd(30, 150);
              v.parts.push({
                x: OX + v.x,
                y: OY + v.y - cell * 0.3,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp - 40,
                r: rnd(1, 3),
                life: rnd(0.3, 0.7),
                max: 0.7,
              });
            }
            v.flash = 0.4;
            v.dead = sg.hold;
            v.st = 0;
            v.seg = 0;
          } else if (v.st >= sg.hold) {
            v.clear = 0.35;
            v.flash = 0.3;
            v.st = 0;
            v.seg = 0;
          }
        } else {
          v.st += dt;
          var t = clamp(v.st / sg.d, 0, 1);
          var ax = sg.a[0] + (sg.b[0] - sg.a[0]) * t;
          var ay =
            sg.a[1] +
            (sg.b[1] - sg.a[1]) * t -
            (sg.arc || 0) * Math.sin(Math.PI * t);
          v.x = ax * cell;
          v.y = ay * cell;
          v.face = sg.b[0] >= sg.a[0] ? 1 : -1;
          if (sg.dash)
            v.trail.push({ x: OX + v.x, y: OY + v.y, life: 0.2, max: 0.2 });
          if (v.mote && Math.abs(ax - 7.5) < 1 && Math.abs(ay - 5.5) < 1.2)
            v.mote = false;
          if (t >= 1) {
            v.st = 0;
            v.seg++;
          }
        }
      }
      v.saw += v.sawDir * dt * 2.6;
      if (v.saw >= 8.5) {
        v.saw = 8.5;
        v.sawDir = -1;
      }
      if (v.saw <= 2.5) {
        v.saw = 2.5;
        v.sawDir = 1;
      }
      for (i = v.parts.length - 1; i >= 0; i--) {
        var q = v.parts[i];
        q.life -= dt;
        if (q.life <= 0) {
          v.parts.splice(i, 1);
          continue;
        }
        q.vy += 700 * dt;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.vx *= 0.98;
      }
      for (i = v.trail.length - 1; i >= 0; i--) {
        v.trail[i].life -= dt;
        if (v.trail[i].life <= 0) v.trail.splice(i, 1);
      }
      if (v.flash > 0) v.flash = Math.max(0, v.flash - dt * 2.4);
      v.gctx.save();
      v.gctx.globalCompositeOperation = "destination-out";
      v.gctx.fillStyle = "rgba(0,0,0," + (0.03 * dt).toFixed(4) + ")";
      v.gctx.fillRect(0, 0, s.w, s.h);
      v.gctx.restore();
      c.drawImage(v.bake, 0, 0, s.w, s.h);
      c.drawImage(v.gore, 0, 0, s.w, s.h);
      var sx = OX + 10.5 * cell,
        sy = OY + v.saw * cell,
        sr = cell * 0.44;
      c.strokeStyle = "rgba(143,168,189,.2)";
      c.lineWidth = 1.5;
      c.setLineDash([4, 6]);
      c.beginPath();
      c.moveTo(sx, OY + 2.5 * cell);
      c.lineTo(sx, OY + 8.5 * cell);
      c.stroke();
      c.setLineDash([]);
      c.save();
      c.translate(sx, sy);
      c.rotate(s.t * 13);
      c.beginPath();
      for (i = 0; i < 10; i++) {
        var a0 = (i / 10) * TAU,
          a1 = ((i + 0.5) / 10) * TAU,
          a2 = ((i + 1) / 10) * TAU;
        c.lineTo(Math.cos(a0) * sr * 0.78, Math.sin(a0) * sr * 0.78);
        c.lineTo(Math.cos(a1) * sr, Math.sin(a1) * sr);
        c.lineTo(Math.cos(a2) * sr * 0.78, Math.sin(a2) * sr * 0.78);
      }
      c.closePath();
      var sg2 = c.createLinearGradient(-sr, -sr, sr, sr);
      sg2.addColorStop(0, "#5d7183");
      sg2.addColorStop(0.45, "#c3d3de");
      sg2.addColorStop(1, "#6d8296");
      c.fillStyle = sg2;
      c.fill();
      c.strokeStyle = "rgba(8,4,6,.8)";
      c.lineWidth = 1;
      c.stroke();
      c.beginPath();
      c.arc(0, 0, sr * 0.32, 0, TAU);
      c.fillStyle = "#2a1418";
      c.fill();
      c.strokeStyle = "#8e0f1e";
      c.lineWidth = 1.6;
      c.stroke();
      c.restore();
      if (v.mote) {
        var mx = OX + 7.5 * cell,
          my = OY + 5.5 * cell + Math.sin(s.t * 2.6) * 2;
        c.save();
        c.globalCompositeOperation = "lighter";
        var mg = c.createRadialGradient(mx, my, 0, mx, my, cell * 0.7);
        mg.addColorStop(0, "rgba(164,79,196,.55)");
        mg.addColorStop(1, "rgba(164,79,196,0)");
        c.fillStyle = mg;
        c.beginPath();
        c.arc(mx, my, cell * 0.7, 0, TAU);
        c.fill();
        c.restore();
        c.fillStyle = "#c4152a";
        c.beginPath();
        c.moveTo(mx, my - cell * 0.3);
        c.quadraticCurveTo(
          mx + cell * 0.2,
          my + cell * 0.04,
          mx,
          my + cell * 0.26,
        );
        c.quadraticCurveTo(
          mx - cell * 0.2,
          my + cell * 0.04,
          mx,
          my - cell * 0.3,
        );
        c.closePath();
        c.fill();
        c.strokeStyle = "#e6c9f2";
        c.lineWidth = 1;
        c.stroke();
      }
      var ex = OX + 18.5 * cell,
        ey = OY + 2.5 * cell,
        pulse = 0.5 + 0.5 * Math.sin(s.t * 3);
      c.save();
      c.globalCompositeOperation = "lighter";
      var eg = c.createRadialGradient(
        ex,
        ey,
        0,
        ex,
        ey,
        cell * (1 + pulse * 0.3),
      );
      eg.addColorStop(0, "rgba(195,217,46,.45)");
      eg.addColorStop(1, "rgba(195,217,46,0)");
      c.fillStyle = eg;
      c.beginPath();
      c.arc(ex, ey, cell * (1 + pulse * 0.3), 0, TAU);
      c.fill();
      c.restore();
      c.fillStyle = "#12040a";
      c.beginPath();
      c.ellipse(ex, ey, cell * 0.3, cell * 0.42, 0, 0, TAU);
      c.fill();
      c.fillStyle = "#c3d92e";
      c.beginPath();
      c.ellipse(
        ex,
        ey,
        cell * 0.19 + pulse * 1.2,
        cell * 0.3 + pulse * 1.4,
        0,
        0,
        TAU,
      );
      c.fill();
      for (i = 0; i < v.trail.length; i++) {
        var tr = v.trail[i];
        c.globalAlpha = (tr.life / tr.max) * 0.4;
        c.fillStyle = "#ff6a2b";
        c.fillRect(
          tr.x - cell * 0.19,
          tr.y - cell * 0.6,
          cell * 0.38,
          cell * 0.6,
        );
      }
      c.globalAlpha = 1;
      if (v.dead <= 0) {
        var px = OX + v.x,
          py = OY + v.y,
          pw = cell * 0.38,
          ph = cell * 0.6;
        c.fillStyle = "rgba(0,0,0,.4)";
        c.beginPath();
        c.ellipse(px, py + 1, pw * 0.6, 2, 0, 0, TAU);
        c.fill();
        c.fillStyle = "#a80f22";
        c.beginPath();
        c.moveTo(px - v.face * 2, py - ph * 0.82);
        c.lineTo(px - v.face * cell * 0.32, py - ph * 0.28);
        c.lineTo(px - v.face * 3, py - ph * 0.05);
        c.closePath();
        c.fill();
        c.fillStyle = "#1c1013";
        c.beginPath();
        c.moveTo(px - pw / 2, py);
        c.lineTo(px - pw / 2, py - ph * 0.62);
        c.quadraticCurveTo(px, py - ph * 1.06, px + pw / 2, py - ph * 0.62);
        c.lineTo(px + pw / 2, py);
        c.closePath();
        c.fill();
        c.strokeStyle = "#f0e4d2";
        c.lineWidth = 1.2;
        c.stroke();
        c.fillStyle = "#f0e4d2";
        c.beginPath();
        c.arc(px + v.face * 1.2, py - ph * 0.78, cell * 0.13, 0, TAU);
        c.fill();
        c.fillStyle = "#ff6a2b";
        c.beginPath();
        c.arc(px, py - ph * 0.36, cell * 0.07, 0, TAU);
        c.fill();
      }
      for (i = 0; i < v.parts.length; i++) {
        var pp = v.parts[i],
          al = clamp(pp.life / pp.max, 0, 1);
        c.globalAlpha = al;
        c.fillStyle = "#c4152a";
        c.beginPath();
        c.arc(pp.x, pp.y, pp.r * (0.4 + al * 0.6), 0, TAU);
        c.fill();
      }
      c.globalAlpha = 1;
      var vg = c.createRadialGradient(
        s.w / 2,
        s.h / 2,
        s.h * 0.3,
        s.w / 2,
        s.h / 2,
        s.w * 0.72,
      );
      vg.addColorStop(0, "rgba(6,1,2,0)");
      vg.addColorStop(1, "rgba(24,2,6,.8)");
      c.fillStyle = vg;
      c.fillRect(0, 0, s.w, s.h);
      if (v.flash > 0.003) {
        c.save();
        c.globalAlpha = Math.min(0.5, v.flash);
        c.fillStyle = v.dead > 0 ? "#e01b34" : "#c3d92e";
        c.fillRect(0, 0, s.w, s.h);
        c.restore();
      }
    },
  });

  /* ---------- preview: CHEZ WOBBLE ---------- */
  var WITEMS = ["soup", "roll", "fish", "cone", "cake"];
  function wobbleItem(c, kind, W, H) {
    c.lineWidth = 2;
    c.strokeStyle = "#180722";
    if (kind === "soup") {
      c.fillStyle = "#ff9f1c";
      c.beginPath();
      c.moveTo(-W / 2, -H / 2);
      c.lineTo(W / 2, -H / 2);
      c.lineTo(W / 2 - 3, H / 2);
      c.lineTo(-W / 2 + 3, H / 2);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = "#ffc93c";
      c.beginPath();
      c.ellipse(0, -H / 2, W / 2, H * 0.24, 0, 0, TAU);
      c.fill();
      c.stroke();
    } else if (kind === "roll") {
      c.fillStyle = "#e8b06a";
      c.beginPath();
      c.ellipse(0, 0, W / 2, H / 2, 0, 0, TAU);
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(-W * 0.2, -H * 0.18);
      c.lineTo(W * 0.2, -H * 0.18);
      c.stroke();
    } else if (kind === "fish") {
      c.fillStyle = "#4cc9f0";
      c.beginPath();
      c.ellipse(2, 0, W * 0.4, H * 0.44, 0, 0, TAU);
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(-W * 0.32, 0);
      c.lineTo(-W * 0.5, -H * 0.42);
      c.lineTo(-W * 0.5, H * 0.42);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = "#fff4e0";
      c.beginPath();
      c.arc(W * 0.2, -H * 0.1, 2.6, 0, TAU);
      c.fill();
      c.stroke();
      c.fillStyle = "#180722";
      c.beginPath();
      c.arc(W * 0.22, -H * 0.1, 1.2, 0, TAU);
      c.fill();
    } else if (kind === "cone") {
      c.fillStyle = "#ff5a5f";
      c.beginPath();
      c.moveTo(0, -H * 0.58);
      c.lineTo(W * 0.36, H * 0.4);
      c.lineTo(-W * 0.36, H * 0.4);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = "#fff4e0";
      c.fillRect(-W * 0.2, -H * 0.04, W * 0.4, H * 0.16);
      c.fillStyle = "#c93338";
      c.fillRect(-W * 0.44, H * 0.34, W * 0.88, H * 0.18);
      c.strokeRect(-W * 0.44, H * 0.34, W * 0.88, H * 0.18);
    } else {
      c.fillStyle = "#ff9ecb";
      c.fillRect(-W * 0.4, -H * 0.18, W * 0.8, H * 0.6);
      c.strokeRect(-W * 0.4, -H * 0.18, W * 0.8, H * 0.6);
      c.fillStyle = "#fff4e0";
      c.fillRect(-W * 0.4, -H * 0.3, W * 0.8, H * 0.14);
      c.strokeRect(-W * 0.4, -H * 0.3, W * 0.8, H * 0.14);
      c.strokeStyle = "#ff5a5f";
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(0, -H * 0.3);
      c.lineTo(0, -H * 0.62);
      c.stroke();
      c.fillStyle = "#ffc93c";
      c.beginPath();
      c.ellipse(0, -H * 0.72, 2, 3.4, 0, 0, TAU);
      c.fill();
    }
  }
  registerPreview("wobble", {
    init: function (s) {
      s.state = {
        x: 0,
        vx: 0,
        th: [0, 0, 0, 0, 0],
        om: [0, 0, 0, 0, 0],
        n: 5,
        phase: 0,
        walk: 0,
        mode: "run",
        mt: 0,
        parts: [],
        flash: 0,
        flashCol: "#9be564",
      };
    },
    draw: function (s, dt) {
      var v = s.state,
        c = s.ctx,
        w = s.w,
        h = s.h,
        i;
      var u = h / 240,
        floorY = h * 0.84,
        ppm = w / 13,
        seg = h * 0.075,
        wh = h * 0.21;
      var K0 = 30,
        G0 = 5.2,
        D0 = 6,
        IN0 = 0.75,
        ISC = 0.18,
        ACC = 6.4,
        DRAG = 2.1,
        SWAY = 2.2,
        THR = 0.9,
        HS = 0.18,
        FAIL = 0.74;
      v.mt += dt;
      if (v.mode === "run" && v.mt > 9) {
        v.mode = "reckless";
        v.mt = 0;
      } else if (v.mode === "reckless" && v.mt > 1.8) {
        v.mode = "run";
        v.mt = 0;
      } else if (v.mode === "fall" && v.mt > 0.9) {
        v.mode = "run";
        v.mt = 0;
        v.x = 0;
        v.vx = 0;
        v.th = [0, 0, 0, 0, 0];
        v.om = [0, 0, 0, 0, 0];
        v.flash = 0.3;
        v.flashCol = "#9be564";
      }
      if (v.mode !== "fall") {
        var target = Math.sin(s.t * 0.33) * 3;
        var pred = v.th[v.n - 1] + v.om[v.n - 1] * 0.24;
        var vd = clamp((target - v.x) * 1.1, -2.3, 2.3);
        var inp =
          v.mode === "reckless"
            ? 1
            : clamp(2.2 * pred + 0.6 * (vd - v.vx), -1, 1);
        var ax = inp * ACC - v.vx * DRAG;
        v.vx += ax * dt;
        v.x += v.vx * dt;
        v.walk += Math.abs(v.vx) * dt * 7;
        v.phase += Math.abs(v.vx) * dt * 1.7;
        var pump = SWAY * Math.max(0, Math.abs(v.vx) - THR) * Math.sin(v.phase);
        for (i = 0; i < v.n; i++) {
          var b = i ? v.th[i - 1] : 0,
            ob = i ? v.om[i - 1] : 0;
          v.om[i] +=
            (-ax * IN0 * (1 + ISC * i) * Math.cos(v.th[i]) +
              G0 * (1 + 0.35 * i) * Math.sin(v.th[i]) +
              K0 * (1 - 0.09 * i) * (b - v.th[i]) -
              D0 * (v.om[i] - ob) +
              pump * (1 + HS * i)) *
            dt;
          v.th[i] += v.om[i] * dt;
        }
        if (Math.abs(v.th[v.n - 1]) > FAIL) {
          v.mode = "fall";
          v.mt = 0;
          v.flash = 0.45;
          v.flashCol = "#ff5a5f";
          var bx0 = w * 0.5 + v.x * ppm,
            by0 = floorY - wh - v.n * seg;
          for (i = 0; i < 22; i++) {
            var a = rnd(0, TAU),
              sp = rnd(40, 190) * u;
            v.parts.push({
              x: bx0 + rnd(-14, 14) * u,
              y: by0 + rnd(0, 60) * u,
              vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp - 60 * u,
              r: rnd(1.6, 4.4) * u,
              life: rnd(0.4, 0.9),
              max: 0.9,
              col: ["#ffc93c", "#ff5a5f", "#17c9c0", "#9be564", "#fff4e0"][
                (Math.random() * 5) | 0
              ],
            });
          }
        }
      }
      for (i = v.parts.length - 1; i >= 0; i--) {
        var q = v.parts[i];
        q.life -= dt;
        if (q.life <= 0) {
          v.parts.splice(i, 1);
          continue;
        }
        q.vy += 560 * u * dt;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.vx *= 0.99;
        if (q.y > floorY + 3 * u) {
          q.y = floorY + 3 * u;
          q.vy *= -0.3;
          q.vx *= 0.6;
        }
      }
      if (v.flash > 0) v.flash = Math.max(0, v.flash - dt * 2.2);
      var g = c.createLinearGradient(0, 0, 0, floorY);
      g.addColorStop(0, "#1fb5ad");
      g.addColorStop(0.62, "#17c9c0");
      g.addColorStop(1, "#0e8f89");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.fillStyle = "rgba(255,244,224,.07)";
      for (var sx = 0; sx < w; sx += Math.max(18, 30 * u))
        c.fillRect(sx, 0, 13 * u, floorY - h * 0.15);
      c.fillStyle = "#ffc93c";
      c.fillRect(0, floorY - h * 0.15, w, h * 0.15);
      c.fillStyle = "#e8ae2a";
      for (var wx2 = 0; wx2 < w; wx2 += Math.max(26, 44 * u))
        c.fillRect(wx2, floorY - h * 0.15, 20 * u, h * 0.15);
      c.strokeStyle = "#180722";
      c.lineWidth = 2.4 * u;
      c.beginPath();
      c.moveTo(0, floorY - h * 0.15);
      c.lineTo(w, floorY - h * 0.15);
      c.stroke();
      for (var f = 0; f < 2; f++) {
        var fx = w * (0.18 + f * 0.34);
        c.save();
        c.translate(fx, h * 0.24);
        c.fillStyle = "#fff4e0";
        c.fillRect(-17 * u, -13 * u, 34 * u, 26 * u);
        c.strokeStyle = "#180722";
        c.lineWidth = 2.2 * u;
        c.strokeRect(-17 * u, -13 * u, 34 * u, 26 * u);
        c.fillStyle = f ? "#9be564" : "#ff5a5f";
        c.beginPath();
        c.arc(0, 1 * u, 8 * u, 0, TAU);
        c.fill();
        c.stroke();
        c.restore();
      }
      var lx = w * 0.72;
      c.strokeStyle = "#180722";
      c.lineWidth = 1.8 * u;
      c.beginPath();
      c.moveTo(lx, 0);
      c.lineTo(lx, h * 0.12);
      c.stroke();
      c.fillStyle = "#ff5a5f";
      c.beginPath();
      c.moveTo(lx - 13 * u, h * 0.2);
      c.lineTo(lx + 13 * u, h * 0.2);
      c.lineTo(lx + 7 * u, h * 0.12);
      c.lineTo(lx - 7 * u, h * 0.12);
      c.closePath();
      c.fill();
      c.strokeStyle = "#180722";
      c.lineWidth = 2 * u;
      c.stroke();
      c.save();
      c.globalCompositeOperation = "lighter";
      c.globalAlpha = 0.18;
      var lg = c.createRadialGradient(lx, h * 0.22, 0, lx, h * 0.22, 60 * u);
      lg.addColorStop(0, "#ffc93c");
      lg.addColorStop(1, "rgba(255,201,60,0)");
      c.fillStyle = lg;
      c.beginPath();
      c.arc(lx, h * 0.22, 60 * u, 0, TAU);
      c.fill();
      c.restore();
      var tile = Math.max(14, 22 * u);
      for (var yy = floorY; yy < h; yy += tile * 0.5) {
        var row = ((yy - floorY) / (tile * 0.5)) | 0;
        for (var xx = (row % 2 ? tile * 0.5 : 0) - tile; xx < w; xx += tile) {
          c.fillStyle = (((xx / tile) | 0) + row) % 2 ? "#ffc93c" : "#fff4e0";
          c.fillRect(xx, yy, tile, tile * 0.5);
        }
      }
      var tx = w * 0.9;
      c.fillStyle = "#fff4e0";
      c.fillRect(tx - 4 * u, floorY - 26 * u, 44 * u, 5 * u);
      c.strokeStyle = "#180722";
      c.lineWidth = 2.2 * u;
      c.strokeRect(tx - 4 * u, floorY - 26 * u, 44 * u, 5 * u);
      c.fillStyle = "#ff5a5f";
      c.fillRect(tx, floorY - 21 * u, 36 * u, 21 * u);
      c.strokeRect(tx, floorY - 21 * u, 36 * u, 21 * u);
      c.fillStyle = "#4d1c66";
      c.fillRect(tx + 11 * u, floorY - 50 * u, 16 * u, 24 * u);
      c.strokeRect(tx + 11 * u, floorY - 50 * u, 16 * u, 24 * u);
      c.fillStyle = "#fff4e0";
      c.beginPath();
      c.arc(tx + 19 * u, floorY - 55 * u, 7.5 * u, 0, TAU);
      c.fill();
      c.stroke();
      c.fillStyle = "#180722";
      c.beginPath();
      c.arc(tx + 16.5 * u, floorY - 56 * u, 1.3 * u, 0, TAU);
      c.fill();
      c.beginPath();
      c.arc(tx + 21.5 * u, floorY - 56 * u, 1.3 * u, 0, TAU);
      c.fill();
      c.fillRect(tx + 15 * u, floorY - 52 * u, 8 * u, 1.6 * u);
      var bx = w * 0.5 + v.x * ppm;
      var bob =
        Math.abs(Math.sin(v.walk)) * Math.min(3 * u, Math.abs(v.vx) * 1.2 * u);
      c.fillStyle = "rgba(24,7,34,.26)";
      c.beginPath();
      c.ellipse(bx, floorY + 3 * u, 15 * u, 4 * u, 0, 0, TAU);
      c.fill();
      var lean = clamp(v.vx * 0.06, -0.22, 0.22);
      c.save();
      c.translate(bx, floorY - bob);
      c.rotate(lean * 0.3);
      var legA = Math.sin(v.walk) * 4.5 * u;
      c.strokeStyle = "#180722";
      c.lineWidth = 4.4 * u;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(-2 * u, -wh * 0.32);
      c.lineTo(-2 * u + legA, -1 * u + bob);
      c.stroke();
      c.beginPath();
      c.moveTo(2 * u, -wh * 0.32);
      c.lineTo(2 * u - legA, -1 * u + bob);
      c.stroke();
      c.fillStyle = "#3d1652";
      c.beginPath();
      c.moveTo(-8 * u, -wh * 0.34);
      c.lineTo(-7 * u, -wh * 0.8);
      c.quadraticCurveTo(0, -wh * 0.96, 7 * u, -wh * 0.8);
      c.lineTo(8 * u, -wh * 0.34);
      c.closePath();
      c.fill();
      c.strokeStyle = "#180722";
      c.lineWidth = 2 * u;
      c.stroke();
      c.fillStyle = "#fff4e0";
      c.beginPath();
      c.moveTo(-3 * u, -wh * 0.8);
      c.lineTo(3 * u, -wh * 0.8);
      c.lineTo(2 * u, -wh * 0.44);
      c.lineTo(-2 * u, -wh * 0.44);
      c.closePath();
      c.fill();
      c.fillStyle = "#ff5a5f";
      c.beginPath();
      c.moveTo(-4 * u, -wh * 0.83);
      c.lineTo(0, -wh * 0.78);
      c.lineTo(4 * u, -wh * 0.83);
      c.lineTo(0, -wh * 0.74);
      c.closePath();
      c.fill();
      c.fillStyle = "#f0d9b8";
      c.beginPath();
      c.arc(0, -wh * 1.04, 7 * u, 0, TAU);
      c.fill();
      c.strokeStyle = "#180722";
      c.lineWidth = 1.8 * u;
      c.stroke();
      c.fillStyle = "#180722";
      var eye = clamp(v.th[v.n - 1] * 4.5 * u, -1.8 * u, 1.8 * u);
      c.beginPath();
      c.arc(-2.6 * u + eye, -wh * 1.07, 1.5 * u, 0, TAU);
      c.fill();
      c.beginPath();
      c.arc(2.6 * u + eye, -wh * 1.07, 1.5 * u, 0, TAU);
      c.fill();
      c.fillRect(-3.2 * u, -wh * 0.99, 6.4 * u, 1.5 * u);
      c.strokeStyle = "#f0d9b8";
      c.lineWidth = 4 * u;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(5 * u, -wh * 0.76);
      c.lineTo(1 * u, -wh * 1.2);
      c.stroke();
      c.restore();
      var px = bx,
        py = floorY - wh - bob;
      c.fillStyle = "#ffc93c";
      c.beginPath();
      c.ellipse(px, py, 15 * u, 3.6 * u, 0, 0, TAU);
      c.fill();
      c.strokeStyle = "#180722";
      c.lineWidth = 2 * u;
      c.stroke();
      if (v.mode !== "fall") {
        for (i = 0; i < v.n; i++) {
          var nx2 = px + Math.sin(v.th[i]) * seg,
            ny2 = py - Math.cos(v.th[i]) * seg;
          c.save();
          c.translate((px + nx2) / 2, (py + ny2) / 2);
          c.rotate(v.th[i]);
          wobbleItem(c, WITEMS[i], 24 * u, 15 * u);
          c.restore();
          px = nx2;
          py = ny2;
        }
      }
      for (i = 0; i < v.parts.length; i++) {
        var p = v.parts[i],
          al = clamp(p.life / p.max, 0, 1);
        c.globalAlpha = al;
        c.fillStyle = p.col;
        c.beginPath();
        c.arc(p.x, p.y, p.r * (0.4 + al * 0.6), 0, TAU);
        c.fill();
      }
      c.globalAlpha = 1;
      var fear = clamp(Math.abs(v.th[v.n - 1]) / FAIL, 0, 1);
      if (fear > 0.55) {
        var fa =
          ((fear - 0.55) / 0.45) * 0.34 * (0.6 + 0.4 * Math.sin(s.t * 13));
        var vg = c.createRadialGradient(
          w / 2,
          h / 2,
          h * 0.28,
          w / 2,
          h / 2,
          w * 0.7,
        );
        vg.addColorStop(0, "rgba(255,90,95,0)");
        vg.addColorStop(1, "rgba(255,90,95," + fa.toFixed(3) + ")");
        c.fillStyle = vg;
        c.fillRect(0, 0, w, h);
      }
      var vg2 = c.createRadialGradient(
        w / 2,
        h / 2,
        h * 0.36,
        w / 2,
        h / 2,
        w * 0.78,
      );
      vg2.addColorStop(0, "rgba(24,7,34,0)");
      vg2.addColorStop(1, "rgba(24,7,34,.5)");
      c.fillStyle = vg2;
      c.fillRect(0, 0, w, h);
      if (v.flash > 0.003) {
        c.save();
        c.globalAlpha = Math.min(0.5, v.flash);
        c.fillStyle = v.flashCol;
        c.fillRect(0, 0, w, h);
        c.restore();
      }
      c.fillStyle = "rgba(24,7,34,.55)";
      c.font = "700 " + Math.max(7, 8 * u) + 'px "Space Mono", monospace';
      c.fillText("CHEZ WOBBLE · TABLE 9", 10 * u, h - 8 * u);
    },
  });

  /* ---------- preview: TRACEWORK ---------- */
  var TWNET = ["", "#f0c04a", "#3fe0e8", "#ff5fa8", "#a8e83c"];
  var TWDIR = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
  var TWN = 7,
    TWOFF = [
      [0, -0.055],
      [0.055, 0],
      [0, 0.055],
      [-0.055, 0],
    ];
  function twRng(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function twRot(e, r) {
    return [
      e[(0 - r + 4) % 4],
      e[(1 - r + 4) % 4],
      e[(2 - r + 4) % 4],
      e[(3 - r + 4) % 4],
    ];
  }
  function twKey(x, y, c) {
    return (y * TWN + x) * 8 + c;
  }
  function twFind(u, k) {
    while (u.p[k] !== k) {
      u.p[k] = u.p[u.p[k]];
      k = u.p[k];
    }
    return k;
  }
  function twGen(seed) {
    var rng = twRng(seed),
      board = {},
      tiles = [],
      cx = 3,
      cy = 3,
      guard = 0;
    function re(pref) {
      if (rng() < 0.44) return 0;
      if (pref.length && rng() < 0.45) return pref[(rng() * pref.length) | 0];
      return 1 + ((rng() * 4) | 0);
    }
    var se = [re([]), re([]), re([]), re([])];
    var nz = se.filter(function (v) {
      return v;
    });
    var sp = nz.length && rng() < 0.34 ? nz[(rng() * nz.length) | 0] : 0;
    board[cx + "," + cy] = { e: se, pad: sp };
    while (tiles.length < 16 && guard++ < 3000) {
      var fr = {},
        list = [];
      for (var k in board) {
        var p = k.split(","),
          x = +p[0],
          y = +p[1];
        for (var i = 0; i < 4; i++) {
          var nx = x + TWDIR[i][0],
            ny = y + TWDIR[i][1],
            nk = nx + "," + ny;
          if (board[nk] || nx < 0 || ny < 0 || nx >= TWN || ny >= TWN || fr[nk])
            continue;
          fr[nk] = 1;
          list.push([nx, ny]);
        }
      }
      if (!list.length) break;
      var cell = list[(rng() * list.length) | 0],
        x2 = cell[0],
        y2 = cell[1],
        e = [0, 0, 0, 0];
      for (var j = 0; j < 4; j++) {
        var nb = board[x2 + TWDIR[j][0] + "," + (y2 + TWDIR[j][1])];
        if (nb) e[j] = nb.e[(j + 2) % 4];
      }
      var pref = e.filter(function (v) {
        return v;
      });
      for (var m = 0; m < 4; m++)
        if (!board[x2 + TWDIR[m][0] + "," + (y2 + TWDIR[m][1])])
          e[m] = re(pref);
      var nz2 = e.filter(function (v) {
        return v;
      });
      var pad = nz2.length && rng() < 0.34 ? nz2[(rng() * nz2.length) | 0] : 0;
      board[x2 + "," + y2] = { e: e.slice(), pad: pad };
      tiles.push({ e: e.slice(), pad: pad });
    }
    for (var s2 = tiles.length - 1; s2 > 0; s2--) {
      var j2 = (rng() * (s2 + 1)) | 0,
        t = tiles[s2];
      tiles[s2] = tiles[j2];
      tiles[j2] = t;
    }
    return { tiles: tiles, seedTile: { e: se, pad: sp }, cx: cx, cy: cy };
  }
  function twCheck(board, x, y, e) {
    if (x < 0 || y < 0 || x >= TWN || y >= TWN || board[x + "," + y])
      return null;
    var n = 0,
      tr = 0,
      bl = 0;
    for (var i = 0; i < 4; i++) {
      var nb = board[x + TWDIR[i][0] + "," + (y + TWDIR[i][1])];
      if (!nb) continue;
      if (e[i] !== nb.e[(i + 2) % 4]) return null;
      n++;
      if (e[i]) tr++;
      else bl++;
    }
    if (n === 0) return null;
    return { n: n, tr: tr, bl: bl };
  }
  function twFrontier(board) {
    var fr = {},
      list = [];
    for (var k in board) {
      var p = k.split(","),
        x = +p[0],
        y = +p[1];
      for (var i = 0; i < 4; i++) {
        var nx = x + TWDIR[i][0],
          ny = y + TWDIR[i][1],
          nk = nx + "," + ny;
        if (board[nk] || nx < 0 || ny < 0 || nx >= TWN || ny >= TWN || fr[nk])
          continue;
        fr[nk] = 1;
        list.push([nx, ny]);
      }
    }
    return list;
  }
  function twUfAdd(st, x, y, t) {
    var u = st.uf,
      seen = {},
      i;
    for (i = 0; i < 4; i++) {
      var c = t.e[i];
      if (!c || seen[c]) continue;
      seen[c] = 1;
      var k = twKey(x, y, c);
      u.p[k] = k;
      u.pd[k] = t.pad === c ? 1 : 0;
      u.sc[k] = false;
      u.paid[k] = 0;
    }
    var touched = {};
    for (i = 0; i < 4; i++) {
      var col = t.e[i];
      if (!col) continue;
      var nb = st.board[x + TWDIR[i][0] + "," + (y + TWDIR[i][1])];
      if (!nb || nb.e[(i + 2) % 4] !== col) continue;
      var a = twFind(u, twKey(x, y, col)),
        b = twFind(u, twKey(nb.x, nb.y, col));
      if (a !== b) {
        u.p[b] = a;
        u.pd[a] += u.pd[b];
        u.sc[a] = u.sc[a] || u.sc[b];
        u.paid[a] += u.paid[b];
      }
      touched[twFind(u, twKey(x, y, col))] = 1;
    }
    for (i = 0; i < 4; i++)
      if (t.e[i]) touched[twFind(u, twKey(x, y, t.e[i]))] = 1;
    var nets = 0;
    for (var r in touched) {
      var rr = +r;
      if (u.pd[rr] >= 2) {
        if (!u.sc[rr]) {
          u.sc[rr] = true;
          u.paid[rr] = 2;
          nets++;
        } else if (u.pd[rr] > u.paid[rr]) {
          u.paid[rr] = u.pd[rr];
          nets += 0.5;
        }
      }
    }
    return nets;
  }
  function twRebuild(st) {
    st.routed = {};
    for (var k in st.uf.p) {
      var r = twFind(st.uf, +k);
      if (st.uf.pd[r] >= 2) st.routed[k] = 1;
    }
  }
  function twRefill(st) {
    for (var i = 0; i < 3; i++) {
      if (!st.hand[i] && st.deck.length) {
        var raw = st.deck.shift();
        st.hand[i] = { e: raw.e, pad: raw.pad, rot: 0 };
      }
    }
  }
  function twBest(st) {
    var fr = twFrontier(st.board),
      best = null;
    for (var h = 0; h < 3; h++) {
      var t = st.hand[h];
      if (!t) continue;
      for (var r = 0; r < 4; r++) {
        var e = twRot(t.e, r);
        for (var i = 0; i < fr.length; i++) {
          var res = twCheck(st.board, fr[i][0], fr[i][1], e);
          if (!res) continue;
          var sc =
            res.tr * 4 + res.bl + (res.n === 4 ? 8 : 0) + (t.pad ? 2 : 0);
          if (!best || sc > best.sc)
            best = {
              sc: sc,
              h: h,
              e: e,
              x: fr[i][0],
              y: fr[i][1],
              pad: t.pad,
              n: res.n,
              tr: res.tr,
            };
        }
      }
    }
    return best;
  }
  function twSetup(s, seed) {
    var gen = twGen(seed);
    var feederW = Math.max(26, Math.min(56, s.w * 0.15));
    var cell = Math.max(
      8,
      Math.min((s.w - feederW - 26) / (TWN + 0.5), s.h / (TWN + 0.9)),
    );
    var bw = cell * TWN;
    var st = {
      seed: seed,
      board: {},
      deck: gen.tiles.slice(),
      hand: [null, null, null],
      sel: 0,
      uf: { p: {}, pd: {}, sc: {}, paid: {} },
      routed: {},
      cell: cell,
      ox: feederW + 16 + Math.max(0, (s.w - feederW - 16 - bw) / 2),
      oy: (s.h - cell * TWN) / 2,
      feederW: feederW,
      mini: Math.max(16, Math.min(feederW - 10, (s.h - 26) / 3.4)),
      head: { x: 0, y: 0 },
      target: null,
      phase: "seek",
      timer: 0.55,
      placed: 0,
      total: gen.tiles.length,
      nets: 0,
      salv: 3,
      des: 2,
      parts: [],
      shake: 0,
      sx: 0,
      sy: 0,
      flash: 0,
      flashCol: "#a8e83c",
      done: false,
    };
    st.head.x = st.ox + bw / 2;
    st.head.y = st.oy + (cell * TWN) / 2;
    st.board[gen.cx + "," + gen.cy] = {
      x: gen.cx,
      y: gen.cy,
      e: gen.seedTile.e,
      pad: gen.seedTile.pad,
      anim: 1,
      des: "U1",
    };
    twUfAdd(st, gen.cx, gen.cy, gen.seedTile);
    twRefill(st);
    twRebuild(st);
    s.state = st;
  }
  function twPlace(st, b) {
    st.board[b.x + "," + b.y] = {
      x: b.x,
      y: b.y,
      e: b.e,
      pad: b.pad,
      anim: 0,
      des: (b.pad ? "R" : "U") + st.des++,
    };
    st.placed++;
    var gained = twUfAdd(st, b.x, b.y, { e: b.e, pad: b.pad });
    twRebuild(st);
    if (gained >= 1) {
      st.nets++;
      st.flash = 0.3;
      st.flashCol = "#a8e83c";
    }
    st.shake = Math.max(st.shake, b.n >= 3 ? 3.4 : 1.8);
    var cx = st.ox + (b.x + 0.5) * st.cell,
      cy = st.oy + (b.y + 0.5) * st.cell;
    for (var i = 0; i < 4; i++) {
      if (!b.e[i]) continue;
      var ex = cx + TWDIR[i][0] * st.cell * 0.5,
        ey = cy + TWDIR[i][1] * st.cell * 0.5;
      for (var k = 0; k < 5; k++) {
        var a = Math.random() * TAU,
          sp = 12 + Math.random() * 54;
        st.parts.push({
          x: ex,
          y: ey,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          r: 0.8 + Math.random() * 1.8,
          life: 0.25 + Math.random() * 0.35,
          max: 0.6,
          c: TWNET[b.e[i]],
        });
      }
    }
    if (st.parts.length > 200) st.parts.splice(0, st.parts.length - 200);
    st.hand[b.h] = null;
    twRefill(st);
    for (var j = 0; j < 3; j++)
      if (st.hand[j]) {
        st.sel = j;
        break;
      }
  }
  function twTile(c, px, py, S, e, pad, opt) {
    opt = opt || {};
    var cx = px + S / 2,
      cy = py + S / 2,
      i;
    c.save();
    if (opt.alpha !== undefined) c.globalAlpha = opt.alpha;
    c.beginPath();
    var r = S * 0.13,
      x = px + 1.5,
      y = py + 1.5,
      w = S - 3,
      h = S - 3;
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
    c.fillStyle = opt.ghost ? "rgba(20,88,63,.7)" : "#0f4634";
    c.fill();
    c.lineWidth = opt.ghost ? 1.8 : 1;
    c.strokeStyle = opt.ghost
      ? "#a8e83c"
      : opt.sel
        ? "#f0c04a"
        : "rgba(238,246,240,.14)";
    c.stroke();
    var ends = [
      [cx, py + 2],
      [px + S - 2, cy],
      [cx, py + S - 2],
      [px + 2, cy],
    ];
    var byCol = {};
    for (i = 0; i < 4; i++) if (e[i]) (byCol[e[i]] = byCol[e[i]] || []).push(i);
    for (var col in byCol) {
      var cc = +col,
        idxs = byCol[col];
      var ox = cx + TWOFF[cc - 1][0] * S,
        oy = cy + TWOFF[cc - 1][1] * S;
      c.lineCap = "round";
      for (var k = 0; k < idxs.length; k++) {
        var en = ends[idxs[k]];
        c.strokeStyle = "rgba(0,0,0,.45)";
        c.lineWidth = S * 0.19;
        c.beginPath();
        c.moveTo(ox, oy);
        c.lineTo(en[0], en[1]);
        c.stroke();
        c.strokeStyle = TWNET[cc];
        c.lineWidth = S * 0.125;
        c.beginPath();
        c.moveTo(ox, oy);
        c.lineTo(en[0], en[1]);
        c.stroke();
        if (opt.routed && opt.routed[cc]) {
          c.save();
          c.globalCompositeOperation = "lighter";
          c.shadowColor = TWNET[cc];
          c.shadowBlur = S * 0.36;
          c.strokeStyle = TWNET[cc];
          c.lineWidth = S * 0.07;
          c.beginPath();
          c.moveTo(ox, oy);
          c.lineTo(en[0], en[1]);
          c.stroke();
          c.restore();
        }
        c.strokeStyle = "rgba(255,255,255,.4)";
        c.lineWidth = Math.max(0.6, S * 0.03);
        c.beginPath();
        c.moveTo(ox, oy);
        c.lineTo(en[0], en[1]);
        c.stroke();
      }
      if (idxs.length > 1) {
        c.fillStyle = TWNET[cc];
        c.beginPath();
        c.arc(ox, oy, S * 0.075, 0, TAU);
        c.fill();
      }
    }
    for (i = 0; i < 4; i++) {
      var e2 = ends[i],
        hz = i === 1 || i === 3;
      var w2 = hz ? S * 0.07 : S * 0.2,
        h2 = hz ? S * 0.2 : S * 0.07;
      c.fillStyle = e[i] ? TWNET[e[i]] : "rgba(217,201,163,.55)";
      c.fillRect(e2[0] - w2 / 2, e2[1] - h2 / 2, w2, h2);
    }
    if (pad) {
      var px2 = cx + TWOFF[pad - 1][0] * S,
        py2 = cy + TWOFF[pad - 1][1] * S;
      if (opt.routed && opt.routed[pad]) {
        c.save();
        c.globalCompositeOperation = "lighter";
        c.globalAlpha = 0.4 + 0.3 * Math.sin((opt.t || 0) * 4);
        c.fillStyle = TWNET[pad];
        c.beginPath();
        c.arc(px2, py2, S * 0.26, 0, TAU);
        c.fill();
        c.restore();
      }
      c.fillStyle = TWNET[pad];
      c.beginPath();
      c.arc(px2, py2, S * 0.16, 0, TAU);
      c.fill();
      c.strokeStyle = "rgba(238,246,240,.75)";
      c.lineWidth = 1.1;
      c.stroke();
      c.fillStyle = "#041a13";
      c.beginPath();
      c.arc(px2, py2, S * 0.065, 0, TAU);
      c.fill();
    }
    if (opt.des && S > 34) {
      c.fillStyle = "rgba(238,246,240,.4)";
      c.font =
        "400 " + Math.round(S * 0.15) + 'px "Share Tech Mono", monospace';
      c.textAlign = "left";
      c.fillText(opt.des, px + S * 0.1, py + S * 0.25);
    }
    c.restore();
  }
  registerPreview("tracework", {
    init: function (s) {
      twSetup(s, 100000 + ((Math.random() * 899999) | 0));
    },
    draw: function (s, dt) {
      var st = s.state,
        c = s.ctx,
        w = s.w,
        h = s.h,
        i;
      st.timer -= dt;
      if (st.phase === "seek") {
        if (st.timer <= 0) {
          var alive = st.hand.some(function (t) {
            return !!t;
          });
          if (!alive && !st.deck.length) {
            st.phase = "done";
            st.timer = 1.6;
            st.flash = 0.42;
            st.flashCol = "#a8e83c";
            st.done = true;
          } else {
            var b = twBest(st);
            if (b) {
              st.sel = b.h;
              st.target = b;
              st.phase = "aim";
              st.timer = 0.42;
            } else if (st.salv > 0) {
              st.salv--;
              st.hand[0] = null;
              twRefill(st);
              st.flash = 0.22;
              st.flashCol = "#ff5fa8";
              st.timer = 0.3;
            } else {
              st.phase = "done";
              st.timer = 1.2;
              st.flash = 0.34;
              st.flashCol = "#ff5252";
              st.done = false;
            }
          }
        }
      } else if (st.phase === "aim") {
        if (st.timer <= 0) {
          twPlace(st, st.target);
          st.target = null;
          st.phase = "seek";
          st.timer = 0.2;
        }
      } else if (st.phase === "done") {
        if (st.timer <= 0) {
          twSetup(s, 100000 + ((Math.random() * 899999) | 0));
          return;
        }
      }
      var tx = st.target
        ? st.ox + (st.target.x + 0.5) * st.cell
        : st.ox + (TWN * st.cell) / 2;
      var ty = st.target
        ? st.oy + (st.target.y + 0.5) * st.cell
        : st.oy + (TWN * st.cell) / 2;
      var kk = 1 - Math.exp(-dt * 9);
      st.head.x += (tx - st.head.x) * kk;
      st.head.y += (ty - st.head.y) * kk;
      for (i = st.parts.length - 1; i >= 0; i--) {
        var q = st.parts[i];
        q.life -= dt;
        if (q.life <= 0) {
          st.parts.splice(i, 1);
          continue;
        }
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.vx *= 0.93;
        q.vy *= 0.93;
      }
      st.shake *= Math.exp(-dt * 8);
      st.sx = (Math.random() - 0.5) * st.shake;
      st.sy = (Math.random() - 0.5) * st.shake;
      if (st.flash > 0) st.flash = Math.max(0, st.flash - dt * 2.2);

      c.fillStyle = "#041a13";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "rgba(238,246,240,.022)";
      for (var gy = 0; gy < h; gy += 6)
        for (var gx = (gy / 6) % 2 ? 3 : 0; gx < w; gx += 6)
          c.fillRect(gx, gy, 3, 3);
      c.save();
      c.translate(st.sx, st.sy);
      var cell = st.cell,
        OX = st.ox,
        OY = st.oy,
        BW = TWN * cell;
      c.fillStyle = "rgba(10,50,38,.6)";
      c.fillRect(OX, OY, BW, BW);
      c.strokeStyle = "rgba(240,192,74,.34)";
      c.lineWidth = 1.2;
      c.strokeRect(OX - 0.5, OY - 0.5, BW + 1, BW + 1);
      c.strokeStyle = "rgba(238,246,240,.05)";
      c.lineWidth = 1;
      c.beginPath();
      for (i = 1; i < TWN; i++) {
        c.moveTo(OX + i * cell, OY);
        c.lineTo(OX + i * cell, OY + BW);
        c.moveTo(OX, OY + i * cell);
        c.lineTo(OX + BW, OY + i * cell);
      }
      c.stroke();
      c.fillStyle = "rgba(238,246,240,.12)";
      for (var yy = 0; yy <= TWN; yy++)
        for (var xx = 0; xx <= TWN; xx++)
          c.fillRect(OX + xx * cell - 1, OY + yy * cell - 1, 2, 2);
      var fid = [
        [0, 0],
        [TWN, 0],
        [0, TWN],
        [TWN, TWN],
      ];
      for (i = 0; i < 4; i++) {
        var fx = OX + fid[i][0] * cell,
          fy = OY + fid[i][1] * cell;
        c.strokeStyle = "rgba(240,192,74,.55)";
        c.lineWidth = 1.1;
        c.beginPath();
        c.arc(fx, fy, 4.5, 0, TAU);
        c.stroke();
        c.beginPath();
        c.moveTo(fx - 8, fy);
        c.lineTo(fx + 8, fy);
        c.moveTo(fx, fy - 8);
        c.lineTo(fx, fy + 8);
        c.stroke();
      }
      for (var k in st.board) {
        var t = st.board[k];
        if (t.anim < 1) t.anim = Math.min(1, t.anim + 0.11);
        var pop = 1 + (1 - t.anim) * 0.18;
        var rc = {};
        for (var cc = 1; cc <= 4; cc++)
          if (st.routed[twKey(t.x, t.y, cc)]) rc[cc] = 1;
        var px = OX + t.x * cell,
          py = OY + t.y * cell;
        c.save();
        c.translate(px + cell / 2, py + cell / 2);
        c.scale(pop, pop);
        c.translate(-cell / 2, -cell / 2);
        twTile(c, 0, 0, cell, t.e, t.pad, { routed: rc, des: t.des, t: s.t });
        c.restore();
      }
      if (st.target) {
        var gx2 = OX + st.target.x * cell,
          gy2 = OY + st.target.y * cell;
        twTile(c, gx2, gy2, cell, st.target.e, st.target.pad, {
          ghost: true,
          alpha: 0.62,
          t: s.t,
        });
      }
      var fW = st.feederW,
        mini = st.mini;
      var stackH = mini * 3 + 12,
        fy0 = (h - stackH) / 2;
      c.fillStyle = "rgba(6,37,28,.7)";
      c.fillRect(6, fy0 - 8, fW, stackH + 16);
      c.strokeStyle = "rgba(240,192,74,.2)";
      c.lineWidth = 1;
      c.strokeRect(6.5, fy0 - 7.5, fW - 1, stackH + 15);
      for (i = 0; i < 3; i++) {
        var ht = st.hand[i],
          mx = 6 + (fW - mini) / 2,
          my = fy0 + i * (mini + 6);
        if (ht)
          twTile(c, mx, my, mini, ht.e, ht.pad, { sel: st.sel === i, t: s.t });
        else {
          c.strokeStyle = "rgba(238,246,240,.13)";
          c.lineWidth = 1;
          c.strokeRect(mx + 0.5, my + 0.5, mini - 1, mini - 1);
        }
      }
      c.save();
      c.globalAlpha = 0.9;
      c.strokeStyle = "rgba(238,246,240,.22)";
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(st.head.x, OY - 14);
      c.lineTo(st.head.x, st.head.y - cell * 0.42);
      c.stroke();
      c.strokeStyle = st.target ? "#a8e83c" : "rgba(238,246,240,.4)";
      c.lineWidth = 1.5;
      var hr = cell * 0.42;
      c.beginPath();
      c.arc(st.head.x, st.head.y, hr, 0, TAU);
      c.stroke();
      c.beginPath();
      c.moveTo(st.head.x - hr - 4, st.head.y);
      c.lineTo(st.head.x - hr + 3, st.head.y);
      c.moveTo(st.head.x + hr - 3, st.head.y);
      c.lineTo(st.head.x + hr + 4, st.head.y);
      c.moveTo(st.head.x, st.head.y - hr - 4);
      c.lineTo(st.head.x, st.head.y - hr + 3);
      c.moveTo(st.head.x, st.head.y + hr - 3);
      c.lineTo(st.head.x, st.head.y + hr + 4);
      c.stroke();
      c.fillStyle = st.target ? "rgba(168,232,60,.85)" : "rgba(238,246,240,.4)";
      c.beginPath();
      c.arc(st.head.x, st.head.y, Math.max(1.6, cell * 0.07), 0, TAU);
      c.fill();
      c.restore();
      for (i = 0; i < st.parts.length; i++) {
        var p = st.parts[i],
          al = clamp(p.life / p.max, 0, 1);
        c.globalAlpha = al;
        c.fillStyle = p.c;
        c.beginPath();
        c.arc(p.x, p.y, p.r * (0.4 + al * 0.6), 0, TAU);
        c.fill();
      }
      c.globalAlpha = 1;
      c.restore();
      c.fillStyle = "rgba(238,246,240,.34)";
      c.font =
        "400 " +
        Math.max(7, Math.round(h * 0.038)) +
        'px "Share Tech Mono", monospace';
      c.textAlign = "left";
      c.fillText("SEED " + st.seed, 8, h - 7);
      c.textAlign = "right";
      c.fillText(
        st.placed + "/" + st.total + " · NETS " + st.nets,
        w - 8,
        h - 7,
      );
      c.textAlign = "left";
      var vg = c.createRadialGradient(
        w / 2,
        h / 2,
        Math.min(w, h) * 0.34,
        w / 2,
        h / 2,
        Math.max(w, h) * 0.78,
      );
      vg.addColorStop(0, "rgba(2,12,9,0)");
      vg.addColorStop(1, "rgba(2,12,9,.7)");
      c.fillStyle = vg;
      c.fillRect(0, 0, w, h);
      if (st.phase === "done") {
        c.fillStyle = "rgba(4,26,19,.72)";
        c.fillRect(0, h * 0.42, w, h * 0.16);
        c.fillStyle = st.done ? "#a8e83c" : "#ff5252";
        c.font =
          "700 " +
          Math.max(9, Math.round(h * 0.055)) +
          'px "Share Tech Mono", monospace';
        c.textAlign = "center";
        c.fillText(
          st.done ? "DRC PASSED · NEW SEED" : "DRC FAILED · NEW SEED",
          w / 2,
          h * 0.51,
        );
        c.textAlign = "left";
      }
      if (st.flash > 0.003) {
        c.save();
        c.globalAlpha = Math.min(0.4, st.flash);
        c.fillStyle = st.flashCol;
        c.fillRect(0, 0, w, h);
        c.restore();
      }
    },
  });

  /* ---------- preview: the vat ---------- */
  registerPreview("vat", {
    init: function (s) {
      var st = { bub: [] };
      for (var i = 0; i < 22; i++)
        st.bub.push({
          x: Math.random(),
          y: Math.random(),
          r: rnd(1.6, 5.2),
          v: rnd(0.06, 0.2),
          p: rnd(0, 6.3),
        });
      s.state = st;
    },
    draw: function (s, dt) {
      var c = s.ctx,
        w = s.w,
        h = s.h,
        st = s.state,
        i;
      c.fillStyle = "#0b1206";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "rgba(184,255,46,.07)";
      c.lineWidth = 1;
      for (i = 0; i < w; i += 20) {
        c.beginPath();
        c.moveTo(i + 0.5, 0);
        c.lineTo(i + 0.5, h);
        c.stroke();
      }
      for (i = 0; i < h; i += 20) {
        c.beginPath();
        c.moveTo(0, i + 0.5);
        c.lineTo(w, i + 0.5);
        c.stroke();
      }
      var lvl = h * 0.42 + Math.sin(s.t * 0.8) * 3;
      c.beginPath();
      c.moveTo(0, h);
      c.lineTo(0, lvl);
      for (var x = 0; x <= w; x += 6)
        c.lineTo(
          x,
          lvl +
            Math.sin(x * 0.035 + s.t * 1.7) * 4 +
            Math.sin(x * 0.012 - s.t * 0.9) * 3,
        );
      c.lineTo(w, h);
      c.closePath();
      var g = c.createLinearGradient(0, lvl, 0, h);
      g.addColorStop(0, "#b8ff2e");
      g.addColorStop(0.45, "#69b81a");
      g.addColorStop(1, "#1d3a06");
      c.fillStyle = g;
      c.fill();
      c.strokeStyle = "rgba(226,255,180,.85)";
      c.lineWidth = 1.6;
      c.beginPath();
      for (var x2 = 0; x2 <= w; x2 += 6) {
        var yy =
          lvl +
          Math.sin(x2 * 0.035 + s.t * 1.7) * 4 +
          Math.sin(x2 * 0.012 - s.t * 0.9) * 3;
        if (x2 === 0) c.moveTo(x2, yy);
        else c.lineTo(x2, yy);
      }
      c.stroke();
      for (i = 0; i < st.bub.length; i++) {
        var b = st.bub[i];
        b.y -= b.v * dt;
        if (b.y < 0) {
          b.y = 1.05;
          b.x = Math.random();
          b.r = rnd(1.6, 5.2);
        }
        var by = lvl + (h - lvl) * b.y,
          bx = b.x * w + Math.sin(s.t * 1.4 + b.p) * 5;
        if (by < lvl + 3) continue;
        c.beginPath();
        c.arc(bx, by, b.r, 0, TAU);
        c.fillStyle = "rgba(226,255,180,.22)";
        c.fill();
        c.strokeStyle = "rgba(226,255,180,.5)";
        c.lineWidth = 1;
        c.stroke();
      }
      c.fillStyle = "rgba(184,255,46,.05)";
      for (var y2 = 0; y2 < h; y2 += 3) c.fillRect(0, y2, w, 1);
    },
  });

  /* ================= shelf rendering ================= */
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch];
    });
  }
  function tileHTML(g, idx, feature) {
    var stats = "";
    for (var k in g.stats)
      stats +=
        '<div class="nm"><u>' +
        esc(k) +
        '</u><span class="bar"><i data-w="' +
        g.stats[k] +
        '"></i></span><b>' +
        g.stats[k] +
        "</b></div>";
    var flav = "";
    for (var i = 0; i < g.flav.length; i++)
      flav += '<i style="background:' + g.flav[i] + '"></i>';
    var meta = "";
    for (var m = 0; m < g.meta.length; m++)
      meta += "<span>" + esc(g.meta[m]) + "</span>";
    return (
      '<article class="tile' +
      (feature ? " feature" : "") +
      '" data-reveal style="--acc:' +
      g.acc +
      ";--acc-shadow:" +
      g.shadow +
      ";--i:" +
      (idx % 2) +
      '">' +
      '<div class="thumb"><canvas data-preview="' +
      esc(g.preview || "none") +
      '"></canvas>' +
      '<span class="badge">' +
      esc(g.badge) +
      '</span><span class="keycap">KEY ' +
      esc(g.key) +
      "</span>" +
      '<span class="live"><i></i>LIVE PREVIEW</span><span class="flav">' +
      flav +
      "</span></div>" +
      '<div class="tile-body">' +
      '<div class="tile-kind">' +
      esc(g.kind) +
      "</div>" +
      '<h3 class="tile-title">' +
      esc(g.title) +
      "</h3>" +
      '<p class="tile-line">' +
      esc(g.line) +
      "</p>" +
      '<div class="nutri-mini">' +
      stats +
      "</div>" +
      '<div class="tile-meta">' +
      meta +
      "</div>" +
      '<div class="tile-foot">' +
      '<a class="play" href="' +
      esc(g.href) +
      '" data-sfx>PLAY ' +
      esc(g.title) +
      " →</a>" +
      '<a class="newtab" href="' +
      esc(g.href) +
      '" target="_blank" rel="noopener" aria-label="Open ' +
      esc(g.title) +
      ' in a new tab" data-sfx>' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg></a>' +
      "</div></div></article>"
    );
  }
  function renderShelf() {
    var odd = GAMES.length % 2 === 1,
      html = "";
    for (var i = 0; i < GAMES.length; i++)
      html += tileHTML(GAMES[i], i, odd && i === GAMES.length - 1);
    html +=
      '<div class="slot" data-reveal><div class="sn">' +
      pad2(GAMES.length + 1) +
      '</div><div class="st"><b>YOUR SLOP HERE</b>' +
      "<span>Batch №" +
      pad2(GAMES.length + 1) +
      " is in the vat. Call <code>SLOP.addGame({...})</code> and, optionally, " +
      "<code>SLOP.registerPreview(id,{init,draw})</code> — the tile, footer, counts, shortcut and dispenser all follow.</span></div>" +
      '<a class="btn ghost" href="#vat">SEE WHAT IS FERMENTING</a></div>';
    $("shelf").innerHTML = html;
    $("chipCount").textContent = GAMES.length;
    $("shelfCount").textContent = pad2(GAMES.length) + " PRODUCTS IN STOCK";
    var fg = "",
      ff = "";
    for (var j = 0; j < GAMES.length; j++) {
      fg +=
        '<a href="' +
        esc(GAMES[j].href) +
        '" data-sfx>' +
        esc(GAMES[j].title) +
        "</a>";
      ff +=
        '<a href="' + esc(GAMES[j].href) + '">' + esc(GAMES[j].href) + "</a>";
    }
    $("footGames").innerHTML = fg;
    $("footFiles").innerHTML = ff;
    pruneScenes();
    var cs = $("shelf").querySelectorAll("canvas[data-preview]");
    for (var k = 0; k < cs.length; k++)
      makeScene(cs[k], cs[k].getAttribute("data-preview"));
    observeReveals();
    bindSfx();
  }
  function addGame(g) {
    GAMES.push(g);
    renderShelf();
    return g;
  }
  window.SLOP = {
    addGame: addGame,
    registerPreview: registerPreview,
    games: GAMES,
    previews: PREVIEWS,
  };

  var vh = "";
  for (var vi = 0; vi < FERMENTING.length; vi++) {
    var vv = FERMENTING[vi];
    vh +=
      '<article class="vcard" data-reveal style="--vc:' +
      vv.c +
      ";--i:" +
      vi +
      '"><span class="vstatus">' +
      esc(vv.s) +
      "</span>" +
      "<h4>" +
      esc(vv.n) +
      "</h4><p>" +
      esc(vv.d) +
      '</p><div class="vprog"><u><span>SLOPPED</span><span>' +
      vv.p +
      "%</span></u>" +
      '<div class="gtrack"><i class="gfill" data-w="' +
      vv.p +
      '"></i></div></div></article>';
  }
  $("vats").innerHTML = vh;
  var ah = "";
  for (var ai = 0; ai < FAQ.length; ai++) {
    ah +=
      '<div class="acc-item"><button class="acc-btn" type="button" aria-expanded="false">' +
      '<span class="q">Q' +
      pad2(ai + 1) +
      '</span><span class="t">' +
      FAQ[ai].q +
      '</span><span class="pm">+</span></button>' +
      '<div class="acc-panel"><div class="acc-inner"><div>' +
      FAQ[ai].a +
      "</div></div></div></div>";
  }
  $("acc").innerHTML = ah;
  var tickerText =
    "<span>CERTIFIED SLOP <em>◆</em> SIX CANS IN STOCK <em>◆</em> NO THOUGHTS, JUST LOOPS <em>◆</em> SOURCE AVAILABLE <em>◆</em> ZERO TRACKING <em>◆</em> MAY CONTAIN TRACES OF TASTE <em>◆</em> ONE MORE GO <em>◆</em> </span>";
  $("ttrack").innerHTML = tickerText + tickerText;

  /* ================= main loop ================= */
  var last = 0,
    clockAcc = 0,
    clockSec = 0,
    gaugeAcc = 0,
    scrollY = -1,
    parEls = document.querySelectorAll("[data-par]");
  var gv = [$("gv1"), $("gv2"), $("gv3")],
    gf = [$("gf1"), $("gf2"), $("gf3")],
    gBase = [94, 12, 3],
    gShown = [-1, -1, -1];
  function frame(ts) {
    requestAnimationFrame(frame);
    var dt = (ts - last) / 1000;
    last = ts;
    if (!(dt > 0)) dt = 0.016;
    if (dt > 0.05) dt = 0.05;
    if (!document.hidden) {
      for (var i = 0; i < scenes.length; i++) {
        var s = scenes[i];
        if (!s.visible || !s.w) continue;
        s.t += dt;
        drawScene(s, dt);
      }
    }
    clockAcc += dt;
    if (clockAcc >= 1) {
      clockAcc -= 1;
      clockSec++;
      var t = pad2(Math.floor(clockSec / 60)) + ":" + pad2(clockSec % 60);
      $("clock").textContent = t;
      $("footClock").textContent = t;
    }
    gaugeAcc += dt;
    if (gaugeAcc >= 0.7) {
      gaugeAcc = 0;
      for (var k = 0; k < 3; k++) {
        var val = Math.round(
          clamp(
            gBase[k] + Math.sin(clockSec * 0.35 + k * 2) * 2.2 + rnd(-1, 1),
            0,
            100,
          ),
        );
        if (val !== gShown[k]) {
          gShown[k] = val;
          gv[k].textContent = val + "%";
          gf[k].style.width = val + "%";
        }
      }
      $("vatState").textContent = clockSec % 14 < 7 ? "FERMENTING" : "BUBBLING";
    }
    var y = window.pageYOffset || 0;
    if (y !== scrollY) {
      scrollY = y;
      $("nav").classList.toggle("stuck", y > 10);
      if (!reduce)
        for (var p = 0; p < parEls.length; p++)
          parEls[p].style.transform =
            "translate3d(0," +
            (y * parseFloat(parEls[p].getAttribute("data-par"))).toFixed(1) +
            "px,0)";
    }
  }

  /* ================= reveal + zones ================= */
  var revObs = null;
  function observeReveals() {
    if (!window.IntersectionObserver) {
      var all = document.querySelectorAll("[data-reveal]");
      for (var a = 0; a < all.length; a++) all[a].classList.add("in");
      var bw = document.querySelectorAll("[data-w]");
      for (var b = 0; b < bw.length; b++)
        bw[b].style.width = bw[b].getAttribute("data-w") + "%";
      return;
    }
    if (!revObs) {
      revObs = new IntersectionObserver(
        function (en) {
          for (var i = 0; i < en.length; i++) {
            if (en[i].isIntersecting) {
              en[i].target.classList.add("in");
              var bars = en[i].target.querySelectorAll("[data-w]");
              for (var b = 0; b < bars.length; b++)
                bars[b].style.width = bars[b].getAttribute("data-w") + "%";
              revObs.unobserve(en[i].target);
            }
          }
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
      );
    }
    var rev = document.querySelectorAll("[data-reveal]");
    for (var r = 0; r < rev.length; r++) {
      if (rev[r].dataset.revBound || rev[r].classList.contains("in")) continue;
      rev[r].dataset.revBound = "1";
      revObs.observe(rev[r]);
    }
  }
  if (window.IntersectionObserver) {
    var zoneObs = new IntersectionObserver(
      function (en) {
        for (var z = 0; z < en.length; z++)
          if (en[z].isIntersecting) {
            var id = en[z].target.id;
            document.body.setAttribute("data-zone", id);
            var links = document.querySelectorAll("[data-nav]");
            for (var l = 0; l < links.length; l++)
              links[l].classList.toggle(
                "active",
                links[l].getAttribute("data-nav") === id,
              );
          }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    var secs = document.querySelectorAll("section[id]");
    for (var s2 = 0; s2 < secs.length; s2++) zoneObs.observe(secs[s2]);
  }

  /* ================= toast ================= */
  var toastTimer = 0,
    undoFn = null;
  function toast(msg, undo) {
    $("toastMsg").textContent = msg;
    undoFn = undo || null;
    $("toastAct").hidden = !undo;
    var el = $("toast");
    el.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(
      function () {
        el.classList.remove("on");
      },
      undo ? 5200 : 2400,
    );
  }
  $("toastAct").addEventListener("click", function () {
    if (undoFn) {
      undoFn();
      undoFn = null;
    }
    $("toast").classList.remove("on");
    Snd.pop();
  });

  /* ================= flavour requests ================= */
  var reqs = load("slop.requests", null);
  if (!Array.isArray(reqs))
    reqs = ["a game about parallel parking", "tetris but the pieces apologise"];
  function saveReqs() {
    store("slop.requests", reqs);
  }
  function renderReqs() {
    var host = $("reqList");
    $("reqCount").textContent = pad2(reqs.length) + " / 12 SLOTS";
    if (!reqs.length) {
      host.innerHTML =
        '<span class="req-empty">The vat is taking requests. Type something regrettable above.</span>';
      return;
    }
    host.innerHTML = "";
    for (var i = 0; i < reqs.length; i++) {
      (function (idx) {
        var chip = document.createElement("span");
        chip.className = "req";
        var txt = document.createElement("span");
        txt.textContent = reqs[idx];
        var btn = document.createElement("button");
        btn.type = "button";
        btn.innerHTML = "&times;";
        btn.setAttribute("aria-label", "Remove request: " + reqs[idx]);
        btn.addEventListener("click", function () {
          var removed = reqs[idx],
            at = idx;
          reqs.splice(idx, 1);
          saveReqs();
          renderReqs();
          Snd.click();
          toast("FLAVOUR DUMPED", function () {
            reqs.splice(Math.min(at, reqs.length), 0, removed);
            saveReqs();
            renderReqs();
            toast("FLAVOUR RESTORED");
          });
        });
        chip.appendChild(txt);
        chip.appendChild(btn);
        host.appendChild(chip);
      })(i);
    }
  }
  renderReqs();
  $("reqForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    Snd.unlock();
    var v = $("reqInput").value.trim().replace(/\s+/g, " ");
    if (v.length < 3) {
      Snd.err();
      toast("TOO SHORT TO FERMENT");
      return;
    }
    if (reqs.length >= 12) {
      Snd.err();
      toast("VAT IS FULL — DUMP ONE FIRST");
      return;
    }
    for (var i = 0; i < reqs.length; i++)
      if (reqs[i].toLowerCase() === v.toLowerCase()) {
        Snd.err();
        toast("ALREADY IN THE VAT");
        return;
      }
    reqs.unshift(v);
    saveReqs();
    renderReqs();
    $("reqInput").value = "";
    Snd.pop();
    toast("FLAVOUR LOGGED");
  });

  /* ================= accordion ================= */
  (function () {
    var items = $("acc").querySelectorAll(".acc-item");
    for (var i = 0; i < items.length; i++) {
      (function (item) {
        var btn = item.querySelector(".acc-btn");
        btn.addEventListener("click", function () {
          var open = item.classList.contains("open");
          for (var k = 0; k < items.length; k++) {
            items[k].classList.remove("open");
            items[k]
              .querySelector(".acc-btn")
              .setAttribute("aria-expanded", "false");
          }
          if (!open) {
            item.classList.add("open");
            btn.setAttribute("aria-expanded", "true");
            Snd.unlock();
            Snd.pop();
          } else Snd.click();
        });
      })(items[i]);
    }
  })();

  /* ================= dispenser ================= */
  var dispensing = false;
  function dispense() {
    if (dispensing || !GAMES.length) return;
    dispensing = true;
    Snd.unlock();
    Snd.lever();
    var g = GAMES[(Math.random() * GAMES.length) | 0];
    $("dispName").textContent = g.title;
    var el = $("dispense");
    el.classList.add("on");
    el.setAttribute("aria-hidden", "false");
    var bar = el.querySelector(".db i");
    bar.style.animation = "none";
    void bar.offsetWidth;
    bar.style.animation = "";
    setTimeout(function () {
      window.location.href = g.href;
    }, 660);
  }
  $("random").addEventListener("click", dispense);
  $("random2").addEventListener("click", dispense);
  $("lever").addEventListener("click", dispense);

  /* ================= sound toggle ================= */
  function syncSound() {
    var b = $("sound");
    b.setAttribute("data-on", Snd.muted ? "false" : "true");
    b.setAttribute(
      "aria-label",
      Snd.muted ? "Unmute interface sound" : "Mute interface sound",
    );
    b.title = Snd.muted ? "Sound off" : "Sound on";
  }
  $("sound").addEventListener("click", function () {
    Snd.unlock();
    Snd.set(!Snd.muted);
    syncSound();
    if (!Snd.muted) Snd.pop();
  });
  syncSound();

  /* ================= nav / drawer / keys ================= */
  var drawer = $("drawer"),
    burger = $("burger");
  function closeDrawer() {
    drawer.classList.remove("open");
    burger.setAttribute("aria-expanded", "false");
  }
  burger.addEventListener("click", function () {
    var open = drawer.classList.toggle("open");
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    Snd.unlock();
    Snd.click();
  });
  (function () {
    var dl = drawer.querySelectorAll("a");
    for (var i = 0; i < dl.length; i++)
      dl[i].addEventListener("click", closeDrawer);
  })();
  document.addEventListener("keydown", function (ev) {
    var tag = (ev.target && ev.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    var k = ev.key;
    if (k === "Escape") {
      closeDrawer();
      return;
    }
    if (k === "r" || k === "R") {
      dispense();
      return;
    }
    if (k === "m" || k === "M") {
      Snd.unlock();
      Snd.set(!Snd.muted);
      syncSound();
      return;
    }
    for (var i = 0; i < GAMES.length; i++)
      if (k === GAMES[i].key) {
        Snd.unlock();
        Snd.lever();
        window.location.href = GAMES[i].href;
        return;
      }
  });
  window.addEventListener(
    "pointerdown",
    function () {
      Snd.unlock();
    },
    { once: true },
  );
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) closeDrawer();
  });

  function bindSfx() {
    var hot = document.querySelectorAll(
      ".tile,.btn,.lever,.icon-btn,.acc-btn,.vcard",
    );
    for (var i = 0; i < hot.length; i++) {
      if (hot[i].dataset.hovBound) continue;
      hot[i].dataset.hovBound = "1";
      hot[i].addEventListener("pointerenter", function () {
        Snd.hover();
      });
    }
    var links = document.querySelectorAll("a[data-sfx],.btn,.icon-btn");
    for (var j = 0; j < links.length; j++) {
      if (links[j].dataset.sfxBound) continue;
      links[j].dataset.sfxBound = "1";
      links[j].addEventListener("click", function () {
        Snd.unlock();
        Snd.click();
      });
    }
  }

  /* ================= boot ================= */
  renderShelf();
  makeScene($("vatCanvas"), "vat");
  observeReveals();
  bindSfx();
  requestAnimationFrame(frame);
})();
