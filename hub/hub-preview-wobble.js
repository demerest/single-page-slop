/* ADDICTIVE AI SLOP — hub: live tile preview: CHEZ WOBBLE.
   Loaded by index.html; keep the script order in index.html intact. */
"use strict";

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
      var fa = ((fear - 0.55) / 0.45) * 0.34 * (0.6 + 0.4 * Math.sin(s.t * 13));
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
