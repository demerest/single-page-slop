/* ADDICTIVE AI SLOP — hub: live tile preview: INKFALL.
   Loaded by index.html; keep the script order in index.html intact. */
"use strict";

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
