/* ADDICTIVE AI SLOP — hub: live tile preview: VIA DOLOROSA.
   Loaded by index.html; keep the script order in index.html intact. */
"use strict";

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
