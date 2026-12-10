/* ADDICTIVE AI SLOP — hub: preview registry, scene management, fallback tile.
   Loaded by index.html; keep the script order in index.html intact. */
"use strict";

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
