/* ADDICTIVE AI SLOP — hub: live tile preview: the hero vat.
   Loaded by index.html; keep the script order in index.html intact. */
"use strict";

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
