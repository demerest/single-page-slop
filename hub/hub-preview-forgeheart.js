/* ADDICTIVE AI SLOP — hub: live tile preview: FORGEHEART.
   Loaded by index.html; keep the script order in index.html intact. */
"use strict";

/* ---------- preview: FORGEHEART ---------- */
registerPreview("forgeheart", {
  init: function (s) {
    var w = s.w,
      h = s.h;
    var areaW = Math.min(w * 0.88, 250);
    var laneW = areaW / 4;
    var x0 = (w - areaW) / 2;
    var hitY = h * 0.78;
    var embers = [];
    for (var i = 0; i < 12; i++)
      embers.push({
        x: rnd(0, w),
        y: rnd(0, h),
        vy: -rnd(6, 22),
        vx: rnd(-6, 6),
        r: rnd(0.4, 1.2),
        ph: rnd(0, TAU),
      });
    s.state = {
      areaW: areaW,
      laneW: laneW,
      x0: x0,
      hitY: hitY,
      speed: (hitY + 30) / 1.15,
      beat: 60 / 126,
      nextB: 0,
      notes: [],
      sparks: [],
      rings: [],
      flash: [0, 0, 0, 0],
      embers: embers,
    };
  },
  draw: function (s, dt) {
    var st = s.state;
    if (!st || st.notes === undefined) return;
    var c = s.ctx,
      w = s.w,
      h = s.h,
      t = s.t;
    dt = clamp(dt, 0, 0.05);

    /* back */
    var bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#1d140c");
    bg.addColorStop(0.7, "#150e08");
    bg.addColorStop(1, "#0d0805");
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    var beatPh = (((t / st.beat) % 1) + 1) % 1;
    var pulse = Math.max(0, 1 - beatPh * 3);

    /* heat glow */
    c.save();
    c.globalCompositeOperation = "lighter";
    var rg = c.createRadialGradient(
      w / 2,
      h * 1.05,
      4,
      w / 2,
      h * 1.05,
      h * 0.95,
    );
    rg.addColorStop(0, "rgba(255,106,0," + (0.16 + 0.2 * pulse) + ")");
    rg.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = rg;
    c.fillRect(0, 0, w, h);
    c.restore();

    /* chutes */
    c.fillStyle = "rgba(6,4,2,.5)";
    c.fillRect(st.x0, 0, st.areaW, h);
    c.strokeStyle = "rgba(255,106,0,.12)";
    c.lineWidth = 1;
    for (var l = 0; l <= 4; l++) {
      var lx = st.x0 + l * st.laneW;
      c.beginPath();
      c.moveTo(lx, 0);
      c.lineTo(lx, h);
      c.stroke();
    }

    /* spawn notes on the beat grid */
    while (st.nextB * st.beat < t + 1.3) {
      var b = st.nextB++;
      var lanes = [0, 2, 1, 3, 2, 0, 3, 1];
      var ln = lanes[b % 8];
      var pi = (b * 3) % 11;
      st.notes.push({
        t: b * st.beat,
        lane: ln,
        pi: pi,
        jump: b % 16 === 15,
      });
    }

    /* notes + auto-hit */
    var COLS = ["#ff6a00", "#ffc233", "#ffe9b0"];
    for (var i = st.notes.length - 1; i >= 0; i--) {
      var n = st.notes[i];
      var y = st.hitY - 4 - (n.t - t) * st.speed;
      if (t >= n.t) {
        /* strike! */
        st.flash[n.lane] = 1;
        st.rings.push({
          x: st.x0 + (n.lane + 0.5) * st.laneW,
          y: st.hitY - 4,
          t: 0,
        });
        for (var k = 0; k < 5; k++)
          st.sparks.push({
            x: st.x0 + (n.lane + 0.5) * st.laneW,
            y: st.hitY - 6,
            vx: rnd(-90, 90),
            vy: rnd(-150, -40),
            t: 0,
            life: rnd(0.25, 0.5),
            col: n.pi < 5 ? "#ff6a00" : "#ffc233",
          });
        if (n.jump)
          st.notes.push({
            t: n.t,
            lane: (n.lane + 2) % 4,
            pi: (n.pi + 3) % 11,
            jump: false,
          });
        st.notes.splice(i, 1);
        continue;
      }
      if (y < -20) continue;
      var x = st.x0 + (n.lane + 0.5) * st.laneW;
      var col = COLS[n.pi < 5 ? 0 : n.pi < 8 ? 1 : 2];
      var wdt = st.laneW * 0.56;
      c.shadowColor = col;
      c.shadowBlur = 8;
      c.fillStyle = col;
      c.fillRect(x - wdt / 2, y - 4, wdt, 8);
      c.shadowBlur = 0;
      c.fillStyle = "rgba(255,243,214,.8)";
      c.fillRect(x - wdt / 2 + 2, y - 1, wdt - 4, 2);
    }

    /* ports */
    for (var pl = 0; pl < 4; pl++) {
      var px = st.x0 + (pl + 0.5) * st.laneW;
      var pw = st.laneW * 0.72;
      if (st.flash[pl] > 0) {
        var fg = c.createLinearGradient(0, st.hitY - 60, 0, st.hitY);
        fg.addColorStop(0, "rgba(255,194,51,0)");
        fg.addColorStop(1, "rgba(255,194,51," + 0.35 * st.flash[pl] + ")");
        c.fillStyle = fg;
        c.fillRect(px - st.laneW / 2, st.hitY - 60, st.laneW, 60);
        st.flash[pl] = Math.max(0, st.flash[pl] - dt * 5);
      }
      c.fillStyle = "#241a12";
      c.fillRect(px - pw / 2, st.hitY, pw, 6);
      c.fillStyle = "rgba(255,106,0," + (0.4 + 0.5 * pulse) + ")";
      c.fillRect(px - pw * 0.34, st.hitY + 2, pw * 0.68, 2);
    }

    /* rings */
    for (var ri = st.rings.length - 1; ri >= 0; ri--) {
      var r = st.rings[ri];
      r.t += dt;
      if (r.t > 0.35) {
        st.rings.splice(ri, 1);
        continue;
      }
      var rk = r.t / 0.35;
      c.globalAlpha = (1 - rk) * 0.8;
      c.strokeStyle = "#2ee6c8";
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(r.x, r.y, 3 + rk * 20, 0, TAU);
      c.stroke();
    }
    c.globalAlpha = 1;

    /* sparks */
    for (var si = st.sparks.length - 1; si >= 0; si--) {
      var sp = st.sparks[si];
      sp.t += dt;
      if (sp.t > sp.life) {
        st.sparks.splice(si, 1);
        continue;
      }
      sp.vy += 500 * dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      c.globalAlpha = 1 - sp.t / sp.life;
      c.strokeStyle = sp.col;
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(sp.x, sp.y);
      c.lineTo(sp.x - sp.vx * 0.02, sp.y - sp.vy * 0.02);
      c.stroke();
    }
    c.globalAlpha = 1;

    /* embers */
    c.fillStyle = "#ff6a00";
    for (var ei = 0; ei < st.embers.length; ei++) {
      var em = st.embers[ei];
      em.x += em.vx * dt;
      em.y += em.vy * dt;
      if (em.y < -3) {
        em.y = h + 3;
        em.x = rnd(0, w);
      }
      c.globalAlpha = 0.25 + 0.2 * Math.sin(t * 5 + em.ph);
      c.beginPath();
      c.arc(em.x, em.y, em.r, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;

    /* vignette */
    var vg = c.createRadialGradient(
      w / 2,
      h * 0.5,
      Math.min(w, h) * 0.3,
      w / 2,
      h * 0.5,
      Math.max(w, h) * 0.75,
    );
    vg.addColorStop(0, "rgba(5,3,2,0)");
    vg.addColorStop(1, "rgba(5,3,2,.6)");
    c.fillStyle = vg;
    c.fillRect(0, 0, w, h);
  },
});
