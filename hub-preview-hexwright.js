/* ADDICTIVE AI SLOP — hub: live tile preview: HEXWRIGHT.
   Loaded by index.html; keep the script order in index.html intact. */
"use strict";

/* ---------- preview: HEXWRIGHT ---------- */
registerPreview("hexwright", {
  init: function (s) {
    var w = s.w,
      h = s.h;
    var r = Math.min(w * 0.24, h * 0.25);
    var cx = w * 0.5;
    var cy = h * 0.44;
    var slate = { x: w * 0.16, y: h * 0.77, w: w * 0.68, h: h * 0.19 };
    var inner = {
      x: slate.x + 12,
      y: slate.y + 8,
      w: slate.w - 24,
      h: slate.h - 16,
    };
    var raw = [
      { x: 0.08, y: 0.18 },
      { x: 0.92, y: 0.12 },
      { x: 0.4, y: 0.56 },
      { x: 0.9, y: 0.84 },
      { x: 0.16, y: 0.7 },
    ];
    var minx = 2,
      miny = 2,
      maxx = -2,
      maxy = -2,
      i;
    for (i = 0; i < raw.length; i++) {
      if (raw[i].x < minx) minx = raw[i].x;
      if (raw[i].x > maxx) maxx = raw[i].x;
      if (raw[i].y < miny) miny = raw[i].y;
      if (raw[i].y > maxy) maxy = raw[i].y;
    }
    var bw = Math.max(0.001, maxx - minx);
    var bh = Math.max(0.001, maxy - miny);
    var sc = Math.min((inner.w - 10) / bw, (inner.h - 8) / bh);
    var ox = inner.x + (inner.w - bw * sc) / 2 - minx * sc;
    var oy = inner.y + (inner.h - bh * sc) / 2 - miny * sc;
    var sig = [];
    for (i = 0; i < raw.length; i++)
      sig.push({ x: ox + raw[i].x * sc, y: oy + raw[i].y * sc });

    var ents = [];
    var kinds = ["wisp", "shade", "moth"];
    for (i = 0; i < 3; i++) {
      ents.push({
        kind: kinds[i],
        ang: -0.4 + i * 2.1 + rnd(-0.3, 0.3),
        d: r * (1.3 + i * 0.32),
        sp: 10 + i * 4,
        ph: rnd(0, TAU),
      });
    }
    var motes = [];
    for (i = 0; i < 12; i++) {
      motes.push({
        x: rnd(0, w),
        y: rnd(0, h * 0.72),
        r: rnd(0.5, 1.3),
        vy: rnd(3, 9),
        ph: rnd(0, TAU),
      });
    }
    s.state = {
      cx: cx,
      cy: cy,
      r: r,
      slate: slate,
      inner: inner,
      sig: sig,
      head: 0,
      hold: 0,
      flash: 0,
      ents: ents,
      motes: motes,
      t0: s.t,
    };
  },
  draw: function (s, dt) {
    var st = s.state;
    if (!st || !st.sig) return;
    var c = s.ctx,
      w = s.w,
      h = s.h,
      t = s.t,
      i,
      a;
    dt = clamp(dt, 0, 0.05);
    var cx = st.cx,
      cy = st.cy,
      r = st.r;

    /* back */
    var bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#0b0609");
    bg.addColorStop(0.6, "#160b14");
    bg.addColorStop(1, "#080407");
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    var rg = c.createRadialGradient(cx, cy, 0, cx, cy, w * 0.55);
    rg.addColorStop(0, "rgba(140,36,60,.16)");
    rg.addColorStop(1, "rgba(140,36,60,0)");
    c.fillStyle = rg;
    c.fillRect(0, 0, w, h);

    /* motes */
    c.save();
    c.fillStyle = "#e8c46a";
    for (i = 0; i < st.motes.length; i++) {
      var m = st.motes[i];
      m.y -= m.vy * dt;
      if (m.y < -4) {
        m.y = h * 0.72;
        m.x = Math.random() * w;
      }
      c.globalAlpha = 0.15 + 0.24 * (0.5 + 0.5 * Math.sin(t * 1.2 + m.ph));
      c.beginPath();
      c.arc(m.x, m.y, m.r, 0, TAU);
      c.fill();
    }
    c.restore();

    /* rings */
    c.save();
    c.translate(cx, cy);
    c.strokeStyle = "rgba(232,196,106,.5)";
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(0, 0, r, 0, TAU);
    c.stroke();
    c.strokeStyle = "rgba(232,196,106,.16)";
    c.lineWidth = 1;
    c.beginPath();
    c.arc(0, 0, r - 6, 0, TAU);
    c.stroke();
    c.save();
    c.rotate(t * 0.06);
    c.setLineDash([2, 7]);
    c.strokeStyle = "rgba(232,196,106,.24)";
    c.beginPath();
    c.arc(0, 0, r + 6, 0, TAU);
    c.stroke();
    c.restore();
    for (i = 0; i < 16; i++) {
      a = (i * TAU) / 16;
      var ln = i % 4 === 0 ? 5 : 2.5;
      c.strokeStyle =
        i % 4 === 0 ? "rgba(232,196,106,.36)" : "rgba(232,196,106,.16)";
      c.beginPath();
      c.moveTo(Math.cos(a) * (r - 6), Math.sin(a) * (r - 6));
      c.lineTo(Math.cos(a) * (r - 6 - ln), Math.sin(a) * (r - 6 - ln));
      c.stroke();
    }
    c.save();
    c.rotate(-t * 0.03);
    c.strokeStyle = "rgba(179,24,42,.24)";
    for (i = 0; i < 6; i++) {
      a = (i * TAU) / 6 - Math.PI / 2;
      c.beginPath();
      c.moveTo(Math.cos(a) * r * 0.24, Math.sin(a) * r * 0.24);
      c.lineTo(
        Math.cos(a + TAU / 3) * r * 0.24,
        Math.sin(a + TAU / 3) * r * 0.24,
      );
      c.stroke();
    }
    c.restore();
    var mg = c.createRadialGradient(0, 0, 0, 0, 0, r * 0.32);
    mg.addColorStop(0, "rgba(2,1,3,.95)");
    mg.addColorStop(1, "rgba(20,6,16,0)");
    c.fillStyle = mg;
    c.beginPath();
    c.arc(0, 0, r * 0.32, 0, TAU);
    c.fill();
    c.restore();

    /* candles */
    for (i = 0; i < 3; i++) {
      a = -Math.PI / 2 + (i * TAU) / 3;
      var x = cx + Math.cos(a) * r;
      var y = cy + Math.sin(a) * r;
      c.fillStyle = "rgba(239,230,210,.7)";
      c.fillRect(x - 1.6, y - 2, 3.2, 7);
      var fg = c.createRadialGradient(x, y - 7, 0, x, y - 7, 9);
      fg.addColorStop(0, "rgba(255,233,168,.55)");
      fg.addColorStop(1, "rgba(232,160,60,0)");
      c.fillStyle = fg;
      c.beginPath();
      c.arc(x, y - 7, 9, 0, TAU);
      c.fill();
      c.fillStyle = "#ffe9a8";
      c.beginPath();
      c.moveTo(x, y - 12);
      c.bezierCurveTo(x + 2.6, y - 8, x + 2, y - 5, x, y - 3);
      c.bezierCurveTo(x - 2, y - 5, x - 2.6, y - 8, x, y - 12);
      c.fill();
    }

    /* visitors crawling inward */
    for (i = 0; i < st.ents.length; i++) {
      var e = st.ents[i];
      e.d -= e.sp * dt;
      if (e.d < r + 4) {
        e.d = r * 2.1;
        e.ang = Math.random() * TAU;
      }
      var ex = cx + Math.cos(e.ang) * e.d;
      var ey = cy + Math.sin(e.ang) * e.d * 0.7;
      if (ey > st.slate.y - 4) continue;
      c.save();
      c.translate(ex, ey);
      if (e.kind === "wisp") {
        c.fillStyle = "rgba(16,52,46,.9)";
        c.beginPath();
        c.moveTo(0, -4);
        c.bezierCurveTo(4, -1, 3, 2.5, 0, 3.5);
        c.bezierCurveTo(-3, 2.5, -4, -1, 0, -4);
        c.fill();
        c.fillStyle = "#8ff0c6";
        c.beginPath();
        c.ellipse(0, 0, 1.4, 2, 0, 0, TAU);
        c.fill();
      } else if (e.kind === "shade") {
        c.fillStyle = "#160a1e";
        c.beginPath();
        c.moveTo(0, -6);
        c.bezierCurveTo(5, -3, 4, 3, 2.5, 6);
        c.lineTo(0, 4);
        c.lineTo(-2.5, 6);
        c.bezierCurveTo(-4, 3, -5, -3, 0, -6);
        c.fill();
        c.fillStyle = "#c77dff";
        c.beginPath();
        c.arc(-1.2, -1, 0.7, 0, TAU);
        c.fill();
        c.beginPath();
        c.arc(1.2, -1, 0.7, 0, TAU);
        c.fill();
      } else {
        var flap = 0.4 + 0.6 * Math.abs(Math.sin(t * 7 + e.ph));
        c.fillStyle = "rgba(216,203,168,.3)";
        c.strokeStyle = "rgba(232,196,106,.45)";
        c.lineWidth = 0.6;
        for (var side = -1; side <= 1; side += 2) {
          c.save();
          c.scale(side, 1);
          c.beginPath();
          c.ellipse(2.6, -0.6, 3, 1.7 * flap, -0.5, 0, TAU);
          c.fill();
          c.stroke();
          c.restore();
        }
        c.fillStyle = "#ffe9a8";
        c.beginPath();
        c.arc(0, -2.2, 0.7, 0, TAU);
        c.fill();
      }
      c.restore();
      /* mark ring on the nearest */
      if (i === 0) {
        c.strokeStyle = "rgba(255,233,168,.5)";
        c.lineWidth = 0.8;
        c.setLineDash([2, 3]);
        c.beginPath();
        c.arc(ex, ey, 8, 0, TAU);
        c.stroke();
        c.setLineDash([]);
      }
    }

    /* slate */
    var sl = st.slate,
      sg = st.sig;
    c.fillStyle = "rgba(10,5,9,.94)";
    c.fillRect(sl.x, sl.y, sl.w, sl.h);
    c.strokeStyle = "rgba(232,196,106,.32)";
    c.lineWidth = 1;
    c.strokeRect(sl.x + 0.5, sl.y + 0.5, sl.w - 1, sl.h - 1);
    c.strokeStyle = "rgba(232,196,106,.55)";
    c.beginPath();
    c.moveTo(sl.x, sl.y + 7);
    c.lineTo(sl.x, sl.y);
    c.lineTo(sl.x + 7, sl.y);
    c.moveTo(sl.x + sl.w - 7, sl.y);
    c.lineTo(sl.x + sl.w, sl.y);
    c.lineTo(sl.x + sl.w, sl.y + 7);
    c.stroke();
    c.font = '700 5px "Space Mono", monospace';
    c.fillStyle = "rgba(232,196,106,.6)";
    c.textAlign = "left";
    c.fillText("SIGIL OF THE MARKED", sl.x + 8, sl.y + 8);

    /* segments */
    var total = 0,
      lens = [];
    for (i = 0; i < sg.length - 1; i++) {
      ldx = sg[i + 1].x - sg[i].x;
      ldy = sg[i + 1].y - sg[i].y;
      var l = Math.sqrt(ldx * ldx + ldy * ldy);
      lens.push(l);
      total += l;
    }
    var cycle = 3.2;
    var ph = (t % cycle) / cycle;
    var progress = ph < 0.75 ? ph / 0.75 : 1;
    var dist0 = progress * total;
    var head = { x: sg[0].x, y: sg[0].y };
    var acc = 0;
    var ldx, ldy;
    for (i = 0; i < lens.length; i++) {
      if (dist0 <= acc + lens[i]) {
        var f = (dist0 - acc) / (lens[i] || 1);
        head.x = sg[i].x + (sg[i + 1].x - sg[i].x) * f;
        head.y = sg[i].y + (sg[i + 1].y - sg[i].y) * f;
        break;
      }
      acc += lens[i];
      head.x = sg[i + 1].x;
      head.y = sg[i + 1].y;
    }
    c.lineCap = "round";
    c.lineJoin = "round";
    acc = 0;
    for (i = 0; i < sg.length - 1; i++) {
      var segDone = dist0 >= acc + lens[i] - 0.01;
      var isCurrent = dist0 > acc && dist0 <= acc + lens[i];
      c.strokeStyle = segDone
        ? "rgba(255,233,168,.95)"
        : isCurrent
          ? "rgba(255,233,168,.75)"
          : "rgba(232,196,106,.18)";
      c.lineWidth = segDone ? 1.6 : 1;
      c.beginPath();
      c.moveTo(sg[i].x, sg[i].y);
      c.lineTo(sg[i + 1].x, sg[i + 1].y);
      c.stroke();
      acc += lens[i];
    }

    /* nodes */
    for (i = 0; i < sg.length; i++) {
      c.fillStyle =
        i === 0 || progress > i / (sg.length - 1)
          ? "rgba(255,233,168,.95)"
          : "rgba(232,196,106,.35)";
      c.beginPath();
      c.moveTo(sg[i].x, sg[i].y - 2);
      c.lineTo(sg[i].x + 2, sg[i].y);
      c.lineTo(sg[i].x, sg[i].y + 2);
      c.lineTo(sg[i].x - 2, sg[i].y);
      c.closePath();
      c.fill();
    }

    /* trace head */
    if (progress < 1) {
      c.strokeStyle = "rgba(255,233,168,.9)";
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(head.x, head.y, 3.4, 0, TAU);
      c.stroke();
      c.fillStyle = "#ffe9a8";
      c.beginPath();
      c.arc(head.x, head.y, 1.4, 0, TAU);
      c.fill();
    } else {
      var fade = (ph - 0.75) / 0.25;
      c.globalAlpha = clamp(1 - fade, 0, 1);
      c.strokeStyle = "rgba(255,233,168,.7)";
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(head.x, head.y, 3 + fade * 10, 0, TAU);
      c.stroke();
      c.globalAlpha = 1;
    }

    /* vignette */
    var vg = c.createRadialGradient(
      w / 2,
      h * 0.44,
      Math.min(w, h) * 0.3,
      w / 2,
      h * 0.44,
      Math.max(w, h) * 0.75,
    );
    vg.addColorStop(0, "rgba(3,1,4,0)");
    vg.addColorStop(1, "rgba(3,1,4,.62)");
    c.fillStyle = vg;
    c.fillRect(0, 0, w, h);
  },
});
