/* ADDICTIVE AI SLOP — hub: live tile preview: COLD FRONT.
   Loaded by index.html; keep the script order in index.html intact. */
"use strict";

/* ---------- preview: COLD FRONT ---------- */
registerPreview("coldfront", {
  init: function (s) {
    var w = s.w,
      h = s.h;
    var z = Math.min(w / 260, h / 150) * 1.05;
    var cx = w * 0.5,
      cy = h * 0.46;
    var ix = 13 * z,
      iy = 6.5 * z,
      zs = 9 * z,
      dep = 5 * z;
    var tiles = [],
      rim = [];
    var R = 4.6,
      C = 4.5;
    for (var x = 0; x < 9; x++)
      for (var y = 0; y < 9; y++) {
        var dx = x + 0.5 - C,
          dy = y + 0.5 - C;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d > R) continue;
        var t = { x: x, y: y, d: d, crack: Math.random() < 0.16 };
        tiles.push(t);
        if (d > R - 1.4) rim.push(t);
      }
    tiles.sort(function (a, b) {
      return a.x + a.y - (b.x + b.y);
    });
    var ents = [];
    var kinds = [
      { c: "#8fc4e4", seam: "#ff5470" },
      { c: "#a9e8c6", seam: "#7cffb2" },
      { c: "#cbb2ff", seam: "#b388ff" },
    ];
    for (var i = 0; i < 3; i++)
      ents.push({
        kind: kinds[i],
        ang: rnd(0, TAU),
        r: rnd(1.6, 3.2),
        sp: rnd(0.5, 1.1) * (i % 2 ? 1 : -1),
        fly: 0,
        fx: 0,
        fy: 0,
        fvx: 0,
        fvy: 0,
        ph: rnd(0, TAU),
      });
    var snow = [];
    for (var j = 0; j < 26; j++)
      snow.push({
        x: rnd(0, w),
        y: rnd(0, h),
        r: rnd(0.4, 1.2),
        vx: rnd(-8, -2),
        vy: rnd(5, 14),
        a: rnd(0.15, 0.5),
      });
    s.state = {
      z: z,
      cx: cx,
      cy: cy,
      ix: ix,
      iy: iy,
      zs: zs,
      dep: dep,
      tiles: tiles,
      rim: rim,
      ents: ents,
      snow: snow,
      trail: null,
      trailT: 0,
      ringT: rnd(2, 4),
    };
  },
  draw: function (s, dt) {
    var st = s.state;
    if (!st || !st.tiles) return;
    var c = s.ctx,
      w = s.w,
      h = s.h,
      t = s.t;
    dt = clamp(dt, 0, 0.05);
    var cx = st.cx,
      cy = st.cy,
      ix = st.ix,
      iy = st.iy;

    /* back */
    var bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#081524");
    bg.addColorStop(0.6, "#0a1d30");
    bg.addColorStop(1, "#061019");
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    function P(gx, gy, gz) {
      return {
        x: cx + (gx - gy) * ix,
        y: cy + ((gx + gy) * iy - (gz || 0) * st.zs) - 58 * st.iy,
      };
    }
    function quad(gx, gy) {
      var a = P(gx, gy, 0),
        b = P(gx + 1, gy, 0),
        cc = P(gx + 1, gy + 1, 0),
        d = P(gx, gy + 1, 0);
      return [a, b, cc, d];
    }

    /* ice */
    for (var i = 0; i < st.tiles.length; i++) {
      var tl = st.tiles[i];
      var q = quad(tl.x, tl.y);
      c.fillStyle = "#6fa5c8";
      c.beginPath();
      c.moveTo(q[3].x, q[3].y);
      c.lineTo(q[2].x, q[2].y);
      c.lineTo(q[2].x, q[2].y + st.dep);
      c.lineTo(q[3].x, q[3].y + st.dep);
      c.closePath();
      c.fill();
      c.fillStyle = "#588db2";
      c.beginPath();
      c.moveTo(q[1].x, q[1].y);
      c.lineTo(q[2].x, q[2].y);
      c.lineTo(q[2].x, q[2].y + st.dep);
      c.lineTo(q[1].x, q[1].y + st.dep);
      c.closePath();
      c.fill();
      c.fillStyle = tl.crack
        ? "hsl(198,40%,52%)"
        : "hsl(198,62%," + (60 + ((tl.x * 7 + tl.y * 13) % 5)) + "%)";
      c.beginPath();
      c.moveTo(q[0].x, q[0].y);
      c.lineTo(q[1].x, q[1].y);
      c.lineTo(q[2].x, q[2].y);
      c.lineTo(q[3].x, q[3].y);
      c.closePath();
      c.fill();
      c.strokeStyle = "rgba(223,244,255,.14)";
      c.lineWidth = 0.7;
      c.stroke();
      if (tl.crack) {
        c.strokeStyle = "rgba(10,30,50,.6)";
        c.lineWidth = 0.8;
        var ctr = P(tl.x + 0.5, tl.y + 0.5, 0);
        c.beginPath();
        for (var k = 0; k < 3; k++) {
          var a2 = (k * TAU) / 3 + tl.x;
          c.moveTo(ctr.x, ctr.y);
          c.lineTo(
            ctr.x + Math.cos(a2) * ix * 0.42,
            ctr.y + Math.sin(a2) * iy * 0.42,
          );
        }
        c.stroke();
      }
    }

    /* skater orbiting the middle */
    var pa = t * 0.9;
    var px = 4.5 + Math.cos(pa) * 1.5,
      py = 4.5 + Math.sin(pa) * 1.5;
    var pp = P(px, py, 0);
    c.fillStyle = "rgba(4,16,28,.3)";
    c.beginPath();
    c.ellipse(pp.x, pp.y, 5 * st.z, 2.6 * st.z, 0, 0, TAU);
    c.fill();
    /* dash trail */
    st.trailT -= dt;
    if (st.trailT <= 0) {
      st.trailT = 0.05;
      if (!st.trail) st.trail = [];
      st.trail.push({ x: pp.x, y: pp.y, a: 1 });
      if (st.trail.length > 12) st.trail.shift();
    }
    if (st.trail)
      for (var ti = 0; ti < st.trail.length; ti++) {
        var tr = st.trail[ti];
        tr.a -= dt * 1.6;
        if (tr.a <= 0) continue;
        c.globalAlpha = tr.a * 0.3;
        c.fillStyle = "#ffd166";
        c.beginPath();
        c.ellipse(tr.x, tr.y, 3.4 * st.z, 1.8 * st.z, 0, 0, TAU);
        c.fill();
      }
    c.globalAlpha = 1;
    /* player body */
    c.fillStyle = "#e8f6ff";
    c.beginPath();
    c.ellipse(pp.x, pp.y - 6 * st.z, 3.4 * st.z, 4.4 * st.z, 0, 0, TAU);
    c.fill();
    c.fillStyle = "#ff5470";
    c.fillRect(pp.x - 3 * st.z, pp.y - 8.6 * st.z, 6 * st.z, 1.6 * st.z);
    c.fillStyle = "#cfeaf8";
    c.beginPath();
    c.arc(pp.x, pp.y - 11 * st.z, 2.4 * st.z, 0, TAU);
    c.fill();

    /* rivals: orbit, occasionally ring-out */
    st.ringT -= dt;
    var ringOut = st.ringT <= 0;
    if (ringOut) st.ringT = rnd(2.5, 5);
    for (var ei = 0; ei < st.ents.length; ei++) {
      var e = st.ents[ei];
      if (e.fly > 0) {
        e.fly -= dt;
        e.fx += e.fvx * dt;
        e.fy += e.fvy * dt;
        if (e.fly <= 0) {
          e.ang = rnd(0, TAU);
          e.r = rnd(1.6, 3.2);
        }
        var fp = P(e.fx, e.fy, 0);
        var al = clamp(e.fly / 0.8, 0, 1);
        c.globalAlpha = al;
        c.fillStyle = e.kind.c;
        c.beginPath();
        c.ellipse(fp.x, fp.y, 3 * st.z, 3.4 * st.z, 0, 0, TAU);
        c.fill();
        c.globalAlpha = 1;
        continue;
      }
      e.ang += e.sp * dt;
      var rr = e.r + Math.sin(t * 1.3 + e.ph) * 0.25;
      var ex = 4.5 + Math.cos(e.ang) * rr,
        ey = 4.5 + Math.sin(e.ang) * rr;
      if (ringOut && ei === 0) {
        e.fly = 0.8;
        e.fx = ex;
        e.fy = ey;
        var od =
          Math.sqrt((ex - 4.5) * (ex - 4.5) + (ey - 4.5) * (ey - 4.5)) || 1;
        e.fvx = ((ex - 4.5) / od) * 5;
        e.fvy = ((ey - 4.5) / od) * 5;
        continue;
      }
      var ep = P(ex, ey, 0);
      c.fillStyle = "rgba(4,16,28,.3)";
      c.beginPath();
      c.ellipse(ep.x, ep.y, 3.4 * st.z, 1.8 * st.z, 0, 0, TAU);
      c.fill();
      c.fillStyle = e.kind.c;
      c.beginPath();
      c.ellipse(ep.x, ep.y - 4.4 * st.z, 3 * st.z, 3.8 * st.z, 0, 0, TAU);
      c.fill();
      c.fillStyle = e.kind.seam;
      c.fillRect(ep.x - 2.4 * st.z, ep.y - 6.4 * st.z, 4.8 * st.z, 1.2 * st.z);
    }

    /* snow */
    c.save();
    c.fillStyle = "#e8f6ff";
    for (var si = 0; si < st.snow.length; si++) {
      var sn = st.snow[si];
      sn.x += sn.vx * dt;
      sn.y += sn.vy * dt;
      if (sn.y > h + 3) {
        sn.y = -3;
        sn.x = Math.random() * w;
      }
      if (sn.x < -3) sn.x = w + 3;
      c.globalAlpha = sn.a;
      c.beginPath();
      c.arc(sn.x, sn.y, sn.r, 0, TAU);
      c.fill();
    }
    c.restore();

    /* vignette */
    var vg = c.createRadialGradient(
      w / 2,
      h * 0.44,
      Math.min(w, h) * 0.3,
      w / 2,
      h * 0.44,
      Math.max(w, h) * 0.75,
    );
    vg.addColorStop(0, "rgba(3,10,18,0)");
    vg.addColorStop(1, "rgba(3,10,18,.6)");
    c.fillStyle = vg;
    c.fillRect(0, 0, w, h);
  },
});
