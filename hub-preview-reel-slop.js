/* ADDICTIVE AI SLOP — hub: live tile preview: REEL SLOP.
   Loaded by index.html; keep the script order in index.html intact. */
"use strict";

/* ---------- preview: REEL SLOP ---------- */
registerPreview("reel-slop", {
  init: function (s) {
    var w = s.w,
      h = s.h,
      SY = h * 0.36,
      i;
    var stars = [];
    for (i = 0; i < 12; i++) {
      stars.push({
        x: Math.random() * w,
        y: Math.random() * SY * 0.86,
        r: 0.5 + Math.random() * 0.9,
        tw: 1.5 + Math.random() * 3,
        ph: Math.random() * TAU,
      });
    }
    var fish = [];
    for (i = 0; i < 4; i++) {
      fish.push({
        fx: Math.random(),
        fy: 0.18 + Math.random() * 0.62,
        s: 4.5 + Math.random() * 3.5,
        vx: (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 10),
        ph: Math.random() * TAU,
        glow: i === 1,
      });
    }
    var motes = [];
    for (i = 0; i < 8; i++) {
      motes.push({
        fx: Math.random(),
        fy: Math.random(),
        r: 0.7 + Math.random() * 1.1,
        ph: Math.random() * TAU,
      });
    }
    var scum = [];
    for (i = 0; i < 3; i++) {
      scum.push({ x: Math.random() * w, w: 6 + Math.random() * 10 });
    }
    s.state = {
      SY: SY,
      stars: stars,
      fish: fish,
      motes: motes,
      scum: scum,
      bubbles: [],
      ripples: [],
      bubT: 0.4,
      dipT: rnd(2.5, 5),
      dip: 0,
      bang: 0,
      glow: { t: 0, dur: 2.6, x: 0.5, y: 0.8 },
      glowT: rnd(2, 6),
    };
  },
  draw: function (s, dt) {
    var st = s.state;
    if (!st || !st.stars) return;
    var c = s.ctx,
      w = s.w,
      h = s.h,
      t = s.t,
      i,
      x;
    dt = clamp(dt, 0, 0.05);
    var SY = st.SY;
    function waveY(px) {
      return (
        SY +
        Math.sin(px * 0.02 + t * 1.6) * 2.4 +
        Math.sin(px * 0.045 - t * 2.3) * 1.3
      );
    }

    /* sky, stars, crescent moon */
    var g = c.createLinearGradient(0, 0, 0, SY + 4);
    g.addColorStop(0, "#1a0f2e");
    g.addColorStop(1, "#0d0618");
    c.fillStyle = g;
    c.fillRect(0, 0, w, SY + 4);
    for (i = 0; i < st.stars.length; i++) {
      var sp = st.stars[i];
      c.globalAlpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * sp.tw + sp.ph));
      c.fillStyle = "#f4ead8";
      c.beginPath();
      c.arc(sp.x, sp.y, sp.r, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
    var mx = w * 0.14,
      my = SY * 0.42,
      mr = clamp(SY * 0.22, 6, 13);
    c.fillStyle = "#f4ead8";
    c.beginPath();
    c.arc(mx, my, mr, 0, TAU);
    c.fill();
    c.fillStyle = "#160c27";
    c.beginPath();
    c.arc(mx + mr * 0.42, my - mr * 0.28, mr * 0.86, 0, TAU);
    c.fill();

    /* water body + the occasional deep glow */
    var gw = c.createLinearGradient(0, SY, 0, h);
    gw.addColorStop(0, "#0e4a41");
    gw.addColorStop(0.35, "#0a2f33");
    gw.addColorStop(1, "#05030c");
    c.fillStyle = gw;
    c.fillRect(0, SY - 8, w, h - SY + 8);
    st.glowT -= dt;
    if (st.glowT <= 0 && st.glow.t <= 0) {
      st.glow.t = st.glow.dur;
      st.glow.x = 0.2 + Math.random() * 0.6;
      st.glow.y = 0.55 + Math.random() * 0.35;
      st.glowT = rnd(4, 9);
    }
    if (st.glow.t > 0) {
      st.glow.t -= dt;
      var env = Math.sin(Math.PI * clamp(1 - st.glow.t / st.glow.dur, 0, 1));
      var gx = st.glow.x * w,
        gy = SY + st.glow.y * (h - SY),
        gr = Math.max(w, h) * 0.4;
      var rg = c.createRadialGradient(gx, gy, 0, gx, gy, gr);
      rg.addColorStop(0, "rgba(255,61,240," + (0.13 * env).toFixed(3) + ")");
      rg.addColorStop(1, "rgba(255,61,240,0)");
      c.fillStyle = rg;
      c.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
    }

    /* drifting silhouettes */
    for (i = 0; i < st.fish.length; i++) {
      var f = st.fish[i];
      f.fx += (f.vx * dt) / w;
      if (f.fx < -0.12) f.fx = 1.12;
      if (f.fx > 1.12) f.fx = -0.12;
      var dir = f.vx > 0 ? 1 : -1;
      var wig = Math.sin(t * 5 + f.ph);
      c.save();
      c.translate(f.fx * w, SY + f.fy * (h - SY) * 0.85);
      c.scale(dir, 1);
      c.globalAlpha = f.glow ? 0.5 : 0.32;
      if (f.glow) {
        c.shadowColor = "#19ffd0";
        c.shadowBlur = 7;
      }
      c.fillStyle = "#03141c";
      c.beginPath();
      c.ellipse(0, 0, f.s, f.s * 0.42, wig * 0.15, 0, TAU);
      c.fill();
      c.beginPath();
      c.moveTo(-f.s * 0.9, 0);
      c.lineTo(-f.s * 1.7, -f.s * 0.5 + wig * f.s * 0.35);
      c.lineTo(-f.s * 1.7, f.s * 0.5 + wig * f.s * 0.35);
      c.closePath();
      c.fill();
      c.restore();
    }
    c.globalAlpha = 1;

    /* motes */
    c.save();
    c.fillStyle = "#19ffd0";
    for (i = 0; i < st.motes.length; i++) {
      var m = st.motes[i];
      c.globalAlpha = 0.06 + 0.08 * (0.5 + 0.5 * Math.sin(t * 1.3 + m.ph));
      c.beginPath();
      c.arc(m.fx * w, SY + m.fy * (h - SY), m.r, 0, TAU);
      c.fill();
    }
    c.restore();

    /* bubbles */
    st.bubT -= dt;
    if (st.bubT <= 0 && st.bubbles.length < 14) {
      st.bubT = rnd(0.25, 0.8);
      st.bubbles.push({
        x: Math.random() * w,
        y: h - 4 - Math.random() * (h - SY) * 0.5,
        r: 0.8 + Math.random() * 1.6,
        vy: 9 + Math.random() * 14,
        t: 0,
        life: rnd(1.2, 2.4),
        ph: Math.random() * TAU,
      });
    }
    c.strokeStyle = "rgba(191,254,240,0.55)";
    c.lineWidth = 1;
    for (i = st.bubbles.length - 1; i >= 0; i--) {
      var b = st.bubbles[i];
      b.t += dt;
      b.y -= b.vy * dt;
      b.x += Math.sin(t * 2 + b.ph) * 4 * dt;
      if (b.t >= b.life || b.y < SY + 4) {
        st.bubbles.splice(i, 1);
        continue;
      }
      c.globalAlpha = clamp(1 - b.t / b.life, 0, 1) * 0.7;
      c.beginPath();
      c.arc(b.x, b.y, b.r, 0, TAU);
      c.stroke();
    }
    c.globalAlpha = 1;

    /* scum drifting on the surface */
    c.fillStyle = "rgba(122,140,52,0.3)";
    for (i = 0; i < st.scum.length; i++) {
      var sc = st.scum[i];
      sc.x += 2.2 * dt;
      if (sc.x > w + 12) sc.x = -12;
      c.beginPath();
      c.ellipse(sc.x, waveY(sc.x) + 1.5, sc.w, 2.2, 0, 0, TAU);
      c.fill();
    }

    /* the surface itself: tint band, glowing wave, second offset line */
    c.save();
    c.beginPath();
    c.moveTo(0, waveY(0));
    for (x = 6; x <= w; x += 6) c.lineTo(x, waveY(x));
    c.lineTo(w, SY - 8);
    c.lineTo(0, SY - 8);
    c.closePath();
    c.fillStyle = "rgba(25,255,208,0.05)";
    c.fill();
    c.beginPath();
    c.moveTo(0, waveY(0));
    for (x = 6; x <= w; x += 6) c.lineTo(x, waveY(x));
    c.strokeStyle = "#19ffd0";
    c.lineWidth = 1.5;
    c.shadowColor = "#19ffd0";
    c.shadowBlur = 8;
    c.globalAlpha = 0.8;
    c.stroke();
    c.restore();
    c.save();
    c.beginPath();
    for (x = 0; x <= w; x += 8) {
      var y2 = SY + 5 + Math.sin(x * 0.03 - t * 1.2) * 2;
      if (x === 0) c.moveTo(x, y2);
      else c.lineTo(x, y2);
    }
    c.strokeStyle = "rgba(25,255,208,0.25)";
    c.lineWidth = 1;
    c.stroke();
    c.restore();

    /* ripples */
    c.save();
    c.strokeStyle = "#19ffd0";
    c.lineWidth = 1.1;
    for (i = st.ripples.length - 1; i >= 0; i--) {
      var rp = st.ripples[i];
      rp.t += dt;
      rp.r += rp.vr * dt;
      if (rp.t >= rp.life) {
        st.ripples.splice(i, 1);
        continue;
      }
      c.globalAlpha = clamp(1 - rp.t / rp.life, 0, 1) * 0.5;
      c.beginPath();
      c.ellipse(rp.x, rp.y, rp.r, rp.r * 0.26, 0, 0, TAU);
      c.stroke();
    }
    c.restore();

    /* the bobber: rides the wave, dips now and then — something is down there */
    var bx = w * 0.62;
    st.dipT -= dt;
    if (st.dipT <= 0) {
      st.dipT = rnd(3.5, 7);
      st.dip = 1;
      st.bang = 1;
      st.ripples.push({
        x: bx,
        y: waveY(bx) + 2,
        r: 2,
        vr: 30,
        t: 0,
        life: 0.9,
      });
    }
    if (st.dip > 0) st.dip = Math.max(0, st.dip - dt * 0.9);
    if (st.bang > 0) st.bang = Math.max(0, st.bang - dt * 0.7);
    var dipPhase = st.dip > 0 ? Math.sin(Math.PI * (1 - st.dip)) : 0;
    var by = waveY(bx) + dipPhase * 5 + Math.sin(t * 1.7) * 0.8;

    /* line from the off-tile rod down to the bobber */
    var rtX = w + 6,
      rtY = SY - Math.min(26, SY * 0.5);
    c.strokeStyle = "rgba(244,234,216,0.5)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(rtX, rtY);
    c.quadraticCurveTo((rtX + bx) / 2, (rtY + by) / 2 + 10, bx, by - 5);
    c.stroke();

    /* bobber body */
    c.save();
    if (by > SY) {
      c.globalAlpha = 0.92;
      c.shadowColor = "#ff5c7a";
      c.shadowBlur = 6;
    }
    c.strokeStyle = "#f4ead8";
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(bx, by - 4);
    c.lineTo(bx, by - 9);
    c.stroke();
    c.fillStyle = "#ffb43d";
    c.beginPath();
    c.arc(bx, by - 10, 1.5, 0, TAU);
    c.fill();
    c.fillStyle = "#ff5c7a";
    c.beginPath();
    c.arc(bx, by, 4.4, 0, TAU);
    c.fill();
    c.fillStyle = "#f4ead8";
    c.beginPath();
    c.arc(bx, by, 4.4, Math.PI, TAU);
    c.fill();
    c.restore();

    /* the bite mark */
    if (st.bang > 0.05) {
      c.save();
      c.globalAlpha = clamp(st.bang * 1.4, 0, 1);
      c.font =
        "700 " +
        Math.max(10, Math.round(h * 0.09)) +
        "px 'Space Mono', monospace";
      c.textAlign = "center";
      c.fillStyle = "#ff5c7a";
      c.shadowColor = "#ff5c7a";
      c.shadowBlur = 8;
      c.fillText("!", bx, by - 16 - Math.sin(t * 14) * 2);
      c.restore();
    }

    /* vignette */
    var vg = c.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * 0.34,
      w / 2,
      h / 2,
      Math.max(w, h) * 0.78,
    );
    vg.addColorStop(0, "rgba(3,1,8,0)");
    vg.addColorStop(1, "rgba(3,1,8,.6)");
    c.fillStyle = vg;
    c.fillRect(0, 0, w, h);
  },
});
