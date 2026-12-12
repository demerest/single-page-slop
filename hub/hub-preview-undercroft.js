/* ADDICTIVE AI SLOP — hub: live tile preview: UNDERCROFT.
   Loaded by index.html; keep the script order in index.html intact. */
"use strict";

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
              if (cx > 0 && m.t[cur - 1] && u.dist[cur - 1] === u.dist[cur] - 1)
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
    var fgr = c.createRadialGradient(fx2, fy2, 0, fx2, fy2, cell * 0.3 * flick);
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
