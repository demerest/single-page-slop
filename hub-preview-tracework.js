/* ADDICTIVE AI SLOP — hub: live tile preview: TRACEWORK.
   Loaded by index.html; keep the script order in index.html intact. */
"use strict";

/* ---------- preview: TRACEWORK ---------- */
var TWNET = ["", "#f0c04a", "#3fe0e8", "#ff5fa8", "#a8e83c"];
var TWDIR = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
var TWN = 7,
  TWOFF = [
    [0, -0.055],
    [0.055, 0],
    [0, 0.055],
    [-0.055, 0],
  ];
function twRng(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function twRot(e, r) {
  return [
    e[(0 - r + 4) % 4],
    e[(1 - r + 4) % 4],
    e[(2 - r + 4) % 4],
    e[(3 - r + 4) % 4],
  ];
}
function twKey(x, y, c) {
  return (y * TWN + x) * 8 + c;
}
function twFind(u, k) {
  while (u.p[k] !== k) {
    u.p[k] = u.p[u.p[k]];
    k = u.p[k];
  }
  return k;
}
function twGen(seed) {
  var rng = twRng(seed),
    board = {},
    tiles = [],
    cx = 3,
    cy = 3,
    guard = 0;
  function re(pref) {
    if (rng() < 0.44) return 0;
    if (pref.length && rng() < 0.45) return pref[(rng() * pref.length) | 0];
    return 1 + ((rng() * 4) | 0);
  }
  var se = [re([]), re([]), re([]), re([])];
  var nz = se.filter(function (v) {
    return v;
  });
  var sp = nz.length && rng() < 0.34 ? nz[(rng() * nz.length) | 0] : 0;
  board[cx + "," + cy] = { e: se, pad: sp };
  while (tiles.length < 16 && guard++ < 3000) {
    var fr = {},
      list = [];
    for (var k in board) {
      var p = k.split(","),
        x = +p[0],
        y = +p[1];
      for (var i = 0; i < 4; i++) {
        var nx = x + TWDIR[i][0],
          ny = y + TWDIR[i][1],
          nk = nx + "," + ny;
        if (board[nk] || nx < 0 || ny < 0 || nx >= TWN || ny >= TWN || fr[nk])
          continue;
        fr[nk] = 1;
        list.push([nx, ny]);
      }
    }
    if (!list.length) break;
    var cell = list[(rng() * list.length) | 0],
      x2 = cell[0],
      y2 = cell[1],
      e = [0, 0, 0, 0];
    for (var j = 0; j < 4; j++) {
      var nb = board[x2 + TWDIR[j][0] + "," + (y2 + TWDIR[j][1])];
      if (nb) e[j] = nb.e[(j + 2) % 4];
    }
    var pref = e.filter(function (v) {
      return v;
    });
    for (var m = 0; m < 4; m++)
      if (!board[x2 + TWDIR[m][0] + "," + (y2 + TWDIR[m][1])]) e[m] = re(pref);
    var nz2 = e.filter(function (v) {
      return v;
    });
    var pad = nz2.length && rng() < 0.34 ? nz2[(rng() * nz2.length) | 0] : 0;
    board[x2 + "," + y2] = { e: e.slice(), pad: pad };
    tiles.push({ e: e.slice(), pad: pad });
  }
  for (var s2 = tiles.length - 1; s2 > 0; s2--) {
    var j2 = (rng() * (s2 + 1)) | 0,
      t = tiles[s2];
    tiles[s2] = tiles[j2];
    tiles[j2] = t;
  }
  return { tiles: tiles, seedTile: { e: se, pad: sp }, cx: cx, cy: cy };
}
function twCheck(board, x, y, e) {
  if (x < 0 || y < 0 || x >= TWN || y >= TWN || board[x + "," + y]) return null;
  var n = 0,
    tr = 0,
    bl = 0;
  for (var i = 0; i < 4; i++) {
    var nb = board[x + TWDIR[i][0] + "," + (y + TWDIR[i][1])];
    if (!nb) continue;
    if (e[i] !== nb.e[(i + 2) % 4]) return null;
    n++;
    if (e[i]) tr++;
    else bl++;
  }
  if (n === 0) return null;
  return { n: n, tr: tr, bl: bl };
}
function twFrontier(board) {
  var fr = {},
    list = [];
  for (var k in board) {
    var p = k.split(","),
      x = +p[0],
      y = +p[1];
    for (var i = 0; i < 4; i++) {
      var nx = x + TWDIR[i][0],
        ny = y + TWDIR[i][1],
        nk = nx + "," + ny;
      if (board[nk] || nx < 0 || ny < 0 || nx >= TWN || ny >= TWN || fr[nk])
        continue;
      fr[nk] = 1;
      list.push([nx, ny]);
    }
  }
  return list;
}
function twUfAdd(st, x, y, t) {
  var u = st.uf,
    seen = {},
    i;
  for (i = 0; i < 4; i++) {
    var c = t.e[i];
    if (!c || seen[c]) continue;
    seen[c] = 1;
    var k = twKey(x, y, c);
    u.p[k] = k;
    u.pd[k] = t.pad === c ? 1 : 0;
    u.sc[k] = false;
    u.paid[k] = 0;
  }
  var touched = {};
  for (i = 0; i < 4; i++) {
    var col = t.e[i];
    if (!col) continue;
    var nb = st.board[x + TWDIR[i][0] + "," + (y + TWDIR[i][1])];
    if (!nb || nb.e[(i + 2) % 4] !== col) continue;
    var a = twFind(u, twKey(x, y, col)),
      b = twFind(u, twKey(nb.x, nb.y, col));
    if (a !== b) {
      u.p[b] = a;
      u.pd[a] += u.pd[b];
      u.sc[a] = u.sc[a] || u.sc[b];
      u.paid[a] += u.paid[b];
    }
    touched[twFind(u, twKey(x, y, col))] = 1;
  }
  for (i = 0; i < 4; i++)
    if (t.e[i]) touched[twFind(u, twKey(x, y, t.e[i]))] = 1;
  var nets = 0;
  for (var r in touched) {
    var rr = +r;
    if (u.pd[rr] >= 2) {
      if (!u.sc[rr]) {
        u.sc[rr] = true;
        u.paid[rr] = 2;
        nets++;
      } else if (u.pd[rr] > u.paid[rr]) {
        u.paid[rr] = u.pd[rr];
        nets += 0.5;
      }
    }
  }
  return nets;
}
function twRebuild(st) {
  st.routed = {};
  for (var k in st.uf.p) {
    var r = twFind(st.uf, +k);
    if (st.uf.pd[r] >= 2) st.routed[k] = 1;
  }
}
function twRefill(st) {
  for (var i = 0; i < 3; i++) {
    if (!st.hand[i] && st.deck.length) {
      var raw = st.deck.shift();
      st.hand[i] = { e: raw.e, pad: raw.pad, rot: 0 };
    }
  }
}
function twBest(st) {
  var fr = twFrontier(st.board),
    best = null;
  for (var h = 0; h < 3; h++) {
    var t = st.hand[h];
    if (!t) continue;
    for (var r = 0; r < 4; r++) {
      var e = twRot(t.e, r);
      for (var i = 0; i < fr.length; i++) {
        var res = twCheck(st.board, fr[i][0], fr[i][1], e);
        if (!res) continue;
        var sc = res.tr * 4 + res.bl + (res.n === 4 ? 8 : 0) + (t.pad ? 2 : 0);
        if (!best || sc > best.sc)
          best = {
            sc: sc,
            h: h,
            e: e,
            x: fr[i][0],
            y: fr[i][1],
            pad: t.pad,
            n: res.n,
            tr: res.tr,
          };
      }
    }
  }
  return best;
}
function twSetup(s, seed) {
  var gen = twGen(seed);
  var feederW = Math.max(26, Math.min(56, s.w * 0.15));
  var cell = Math.max(
    8,
    Math.min((s.w - feederW - 26) / (TWN + 0.5), s.h / (TWN + 0.9)),
  );
  var bw = cell * TWN;
  var st = {
    seed: seed,
    board: {},
    deck: gen.tiles.slice(),
    hand: [null, null, null],
    sel: 0,
    uf: { p: {}, pd: {}, sc: {}, paid: {} },
    routed: {},
    cell: cell,
    ox: feederW + 16 + Math.max(0, (s.w - feederW - 16 - bw) / 2),
    oy: (s.h - cell * TWN) / 2,
    feederW: feederW,
    mini: Math.max(16, Math.min(feederW - 10, (s.h - 26) / 3.4)),
    head: { x: 0, y: 0 },
    target: null,
    phase: "seek",
    timer: 0.55,
    placed: 0,
    total: gen.tiles.length,
    nets: 0,
    salv: 3,
    des: 2,
    parts: [],
    shake: 0,
    sx: 0,
    sy: 0,
    flash: 0,
    flashCol: "#a8e83c",
    done: false,
  };
  st.head.x = st.ox + bw / 2;
  st.head.y = st.oy + (cell * TWN) / 2;
  st.board[gen.cx + "," + gen.cy] = {
    x: gen.cx,
    y: gen.cy,
    e: gen.seedTile.e,
    pad: gen.seedTile.pad,
    anim: 1,
    des: "U1",
  };
  twUfAdd(st, gen.cx, gen.cy, gen.seedTile);
  twRefill(st);
  twRebuild(st);
  s.state = st;
}
function twPlace(st, b) {
  st.board[b.x + "," + b.y] = {
    x: b.x,
    y: b.y,
    e: b.e,
    pad: b.pad,
    anim: 0,
    des: (b.pad ? "R" : "U") + st.des++,
  };
  st.placed++;
  var gained = twUfAdd(st, b.x, b.y, { e: b.e, pad: b.pad });
  twRebuild(st);
  if (gained >= 1) {
    st.nets++;
    st.flash = 0.3;
    st.flashCol = "#a8e83c";
  }
  st.shake = Math.max(st.shake, b.n >= 3 ? 3.4 : 1.8);
  var cx = st.ox + (b.x + 0.5) * st.cell,
    cy = st.oy + (b.y + 0.5) * st.cell;
  for (var i = 0; i < 4; i++) {
    if (!b.e[i]) continue;
    var ex = cx + TWDIR[i][0] * st.cell * 0.5,
      ey = cy + TWDIR[i][1] * st.cell * 0.5;
    for (var k = 0; k < 5; k++) {
      var a = Math.random() * TAU,
        sp = 12 + Math.random() * 54;
      st.parts.push({
        x: ex,
        y: ey,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: 0.8 + Math.random() * 1.8,
        life: 0.25 + Math.random() * 0.35,
        max: 0.6,
        c: TWNET[b.e[i]],
      });
    }
  }
  if (st.parts.length > 200) st.parts.splice(0, st.parts.length - 200);
  st.hand[b.h] = null;
  twRefill(st);
  for (var j = 0; j < 3; j++)
    if (st.hand[j]) {
      st.sel = j;
      break;
    }
}
function twTile(c, px, py, S, e, pad, opt) {
  opt = opt || {};
  var cx = px + S / 2,
    cy = py + S / 2,
    i;
  c.save();
  if (opt.alpha !== undefined) c.globalAlpha = opt.alpha;
  c.beginPath();
  var r = S * 0.13,
    x = px + 1.5,
    y = py + 1.5,
    w = S - 3,
    h = S - 3;
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
  c.fillStyle = opt.ghost ? "rgba(20,88,63,.7)" : "#0f4634";
  c.fill();
  c.lineWidth = opt.ghost ? 1.8 : 1;
  c.strokeStyle = opt.ghost
    ? "#a8e83c"
    : opt.sel
      ? "#f0c04a"
      : "rgba(238,246,240,.14)";
  c.stroke();
  var ends = [
    [cx, py + 2],
    [px + S - 2, cy],
    [cx, py + S - 2],
    [px + 2, cy],
  ];
  var byCol = {};
  for (i = 0; i < 4; i++) if (e[i]) (byCol[e[i]] = byCol[e[i]] || []).push(i);
  for (var col in byCol) {
    var cc = +col,
      idxs = byCol[col];
    var ox = cx + TWOFF[cc - 1][0] * S,
      oy = cy + TWOFF[cc - 1][1] * S;
    c.lineCap = "round";
    for (var k = 0; k < idxs.length; k++) {
      var en = ends[idxs[k]];
      c.strokeStyle = "rgba(0,0,0,.45)";
      c.lineWidth = S * 0.19;
      c.beginPath();
      c.moveTo(ox, oy);
      c.lineTo(en[0], en[1]);
      c.stroke();
      c.strokeStyle = TWNET[cc];
      c.lineWidth = S * 0.125;
      c.beginPath();
      c.moveTo(ox, oy);
      c.lineTo(en[0], en[1]);
      c.stroke();
      if (opt.routed && opt.routed[cc]) {
        c.save();
        c.globalCompositeOperation = "lighter";
        c.shadowColor = TWNET[cc];
        c.shadowBlur = S * 0.36;
        c.strokeStyle = TWNET[cc];
        c.lineWidth = S * 0.07;
        c.beginPath();
        c.moveTo(ox, oy);
        c.lineTo(en[0], en[1]);
        c.stroke();
        c.restore();
      }
      c.strokeStyle = "rgba(255,255,255,.4)";
      c.lineWidth = Math.max(0.6, S * 0.03);
      c.beginPath();
      c.moveTo(ox, oy);
      c.lineTo(en[0], en[1]);
      c.stroke();
    }
    if (idxs.length > 1) {
      c.fillStyle = TWNET[cc];
      c.beginPath();
      c.arc(ox, oy, S * 0.075, 0, TAU);
      c.fill();
    }
  }
  for (i = 0; i < 4; i++) {
    var e2 = ends[i],
      hz = i === 1 || i === 3;
    var w2 = hz ? S * 0.07 : S * 0.2,
      h2 = hz ? S * 0.2 : S * 0.07;
    c.fillStyle = e[i] ? TWNET[e[i]] : "rgba(217,201,163,.55)";
    c.fillRect(e2[0] - w2 / 2, e2[1] - h2 / 2, w2, h2);
  }
  if (pad) {
    var px2 = cx + TWOFF[pad - 1][0] * S,
      py2 = cy + TWOFF[pad - 1][1] * S;
    if (opt.routed && opt.routed[pad]) {
      c.save();
      c.globalCompositeOperation = "lighter";
      c.globalAlpha = 0.4 + 0.3 * Math.sin((opt.t || 0) * 4);
      c.fillStyle = TWNET[pad];
      c.beginPath();
      c.arc(px2, py2, S * 0.26, 0, TAU);
      c.fill();
      c.restore();
    }
    c.fillStyle = TWNET[pad];
    c.beginPath();
    c.arc(px2, py2, S * 0.16, 0, TAU);
    c.fill();
    c.strokeStyle = "rgba(238,246,240,.75)";
    c.lineWidth = 1.1;
    c.stroke();
    c.fillStyle = "#041a13";
    c.beginPath();
    c.arc(px2, py2, S * 0.065, 0, TAU);
    c.fill();
  }
  if (opt.des && S > 34) {
    c.fillStyle = "rgba(238,246,240,.4)";
    c.font = "400 " + Math.round(S * 0.15) + 'px "Share Tech Mono", monospace';
    c.textAlign = "left";
    c.fillText(opt.des, px + S * 0.1, py + S * 0.25);
  }
  c.restore();
}
registerPreview("tracework", {
  init: function (s) {
    twSetup(s, 100000 + ((Math.random() * 899999) | 0));
  },
  draw: function (s, dt) {
    var st = s.state,
      c = s.ctx,
      w = s.w,
      h = s.h,
      i;
    st.timer -= dt;
    if (st.phase === "seek") {
      if (st.timer <= 0) {
        var alive = st.hand.some(function (t) {
          return !!t;
        });
        if (!alive && !st.deck.length) {
          st.phase = "done";
          st.timer = 1.6;
          st.flash = 0.42;
          st.flashCol = "#a8e83c";
          st.done = true;
        } else {
          var b = twBest(st);
          if (b) {
            st.sel = b.h;
            st.target = b;
            st.phase = "aim";
            st.timer = 0.42;
          } else if (st.salv > 0) {
            st.salv--;
            st.hand[0] = null;
            twRefill(st);
            st.flash = 0.22;
            st.flashCol = "#ff5fa8";
            st.timer = 0.3;
          } else {
            st.phase = "done";
            st.timer = 1.2;
            st.flash = 0.34;
            st.flashCol = "#ff5252";
            st.done = false;
          }
        }
      }
    } else if (st.phase === "aim") {
      if (st.timer <= 0) {
        twPlace(st, st.target);
        st.target = null;
        st.phase = "seek";
        st.timer = 0.2;
      }
    } else if (st.phase === "done") {
      if (st.timer <= 0) {
        twSetup(s, 100000 + ((Math.random() * 899999) | 0));
        return;
      }
    }
    var tx = st.target
      ? st.ox + (st.target.x + 0.5) * st.cell
      : st.ox + (TWN * st.cell) / 2;
    var ty = st.target
      ? st.oy + (st.target.y + 0.5) * st.cell
      : st.oy + (TWN * st.cell) / 2;
    var kk = 1 - Math.exp(-dt * 9);
    st.head.x += (tx - st.head.x) * kk;
    st.head.y += (ty - st.head.y) * kk;
    for (i = st.parts.length - 1; i >= 0; i--) {
      var q = st.parts[i];
      q.life -= dt;
      if (q.life <= 0) {
        st.parts.splice(i, 1);
        continue;
      }
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.vx *= 0.93;
      q.vy *= 0.93;
    }
    st.shake *= Math.exp(-dt * 8);
    st.sx = (Math.random() - 0.5) * st.shake;
    st.sy = (Math.random() - 0.5) * st.shake;
    if (st.flash > 0) st.flash = Math.max(0, st.flash - dt * 2.2);

    c.fillStyle = "#041a13";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "rgba(238,246,240,.022)";
    for (var gy = 0; gy < h; gy += 6)
      for (var gx = (gy / 6) % 2 ? 3 : 0; gx < w; gx += 6)
        c.fillRect(gx, gy, 3, 3);
    c.save();
    c.translate(st.sx, st.sy);
    var cell = st.cell,
      OX = st.ox,
      OY = st.oy,
      BW = TWN * cell;
    c.fillStyle = "rgba(10,50,38,.6)";
    c.fillRect(OX, OY, BW, BW);
    c.strokeStyle = "rgba(240,192,74,.34)";
    c.lineWidth = 1.2;
    c.strokeRect(OX - 0.5, OY - 0.5, BW + 1, BW + 1);
    c.strokeStyle = "rgba(238,246,240,.05)";
    c.lineWidth = 1;
    c.beginPath();
    for (i = 1; i < TWN; i++) {
      c.moveTo(OX + i * cell, OY);
      c.lineTo(OX + i * cell, OY + BW);
      c.moveTo(OX, OY + i * cell);
      c.lineTo(OX + BW, OY + i * cell);
    }
    c.stroke();
    c.fillStyle = "rgba(238,246,240,.12)";
    for (var yy = 0; yy <= TWN; yy++)
      for (var xx = 0; xx <= TWN; xx++)
        c.fillRect(OX + xx * cell - 1, OY + yy * cell - 1, 2, 2);
    var fid = [
      [0, 0],
      [TWN, 0],
      [0, TWN],
      [TWN, TWN],
    ];
    for (i = 0; i < 4; i++) {
      var fx = OX + fid[i][0] * cell,
        fy = OY + fid[i][1] * cell;
      c.strokeStyle = "rgba(240,192,74,.55)";
      c.lineWidth = 1.1;
      c.beginPath();
      c.arc(fx, fy, 4.5, 0, TAU);
      c.stroke();
      c.beginPath();
      c.moveTo(fx - 8, fy);
      c.lineTo(fx + 8, fy);
      c.moveTo(fx, fy - 8);
      c.lineTo(fx, fy + 8);
      c.stroke();
    }
    for (var k in st.board) {
      var t = st.board[k];
      if (t.anim < 1) t.anim = Math.min(1, t.anim + 0.11);
      var pop = 1 + (1 - t.anim) * 0.18;
      var rc = {};
      for (var cc = 1; cc <= 4; cc++)
        if (st.routed[twKey(t.x, t.y, cc)]) rc[cc] = 1;
      var px = OX + t.x * cell,
        py = OY + t.y * cell;
      c.save();
      c.translate(px + cell / 2, py + cell / 2);
      c.scale(pop, pop);
      c.translate(-cell / 2, -cell / 2);
      twTile(c, 0, 0, cell, t.e, t.pad, { routed: rc, des: t.des, t: s.t });
      c.restore();
    }
    if (st.target) {
      var gx2 = OX + st.target.x * cell,
        gy2 = OY + st.target.y * cell;
      twTile(c, gx2, gy2, cell, st.target.e, st.target.pad, {
        ghost: true,
        alpha: 0.62,
        t: s.t,
      });
    }
    var fW = st.feederW,
      mini = st.mini;
    var stackH = mini * 3 + 12,
      fy0 = (h - stackH) / 2;
    c.fillStyle = "rgba(6,37,28,.7)";
    c.fillRect(6, fy0 - 8, fW, stackH + 16);
    c.strokeStyle = "rgba(240,192,74,.2)";
    c.lineWidth = 1;
    c.strokeRect(6.5, fy0 - 7.5, fW - 1, stackH + 15);
    for (i = 0; i < 3; i++) {
      var ht = st.hand[i],
        mx = 6 + (fW - mini) / 2,
        my = fy0 + i * (mini + 6);
      if (ht)
        twTile(c, mx, my, mini, ht.e, ht.pad, { sel: st.sel === i, t: s.t });
      else {
        c.strokeStyle = "rgba(238,246,240,.13)";
        c.lineWidth = 1;
        c.strokeRect(mx + 0.5, my + 0.5, mini - 1, mini - 1);
      }
    }
    c.save();
    c.globalAlpha = 0.9;
    c.strokeStyle = "rgba(238,246,240,.22)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(st.head.x, OY - 14);
    c.lineTo(st.head.x, st.head.y - cell * 0.42);
    c.stroke();
    c.strokeStyle = st.target ? "#a8e83c" : "rgba(238,246,240,.4)";
    c.lineWidth = 1.5;
    var hr = cell * 0.42;
    c.beginPath();
    c.arc(st.head.x, st.head.y, hr, 0, TAU);
    c.stroke();
    c.beginPath();
    c.moveTo(st.head.x - hr - 4, st.head.y);
    c.lineTo(st.head.x - hr + 3, st.head.y);
    c.moveTo(st.head.x + hr - 3, st.head.y);
    c.lineTo(st.head.x + hr + 4, st.head.y);
    c.moveTo(st.head.x, st.head.y - hr - 4);
    c.lineTo(st.head.x, st.head.y - hr + 3);
    c.moveTo(st.head.x, st.head.y + hr - 3);
    c.lineTo(st.head.x, st.head.y + hr + 4);
    c.stroke();
    c.fillStyle = st.target ? "rgba(168,232,60,.85)" : "rgba(238,246,240,.4)";
    c.beginPath();
    c.arc(st.head.x, st.head.y, Math.max(1.6, cell * 0.07), 0, TAU);
    c.fill();
    c.restore();
    for (i = 0; i < st.parts.length; i++) {
      var p = st.parts[i],
        al = clamp(p.life / p.max, 0, 1);
      c.globalAlpha = al;
      c.fillStyle = p.c;
      c.beginPath();
      c.arc(p.x, p.y, p.r * (0.4 + al * 0.6), 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
    c.restore();
    c.fillStyle = "rgba(238,246,240,.34)";
    c.font =
      "400 " +
      Math.max(7, Math.round(h * 0.038)) +
      'px "Share Tech Mono", monospace';
    c.textAlign = "left";
    c.fillText("SEED " + st.seed, 8, h - 7);
    c.textAlign = "right";
    c.fillText(st.placed + "/" + st.total + " · NETS " + st.nets, w - 8, h - 7);
    c.textAlign = "left";
    var vg = c.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * 0.34,
      w / 2,
      h / 2,
      Math.max(w, h) * 0.78,
    );
    vg.addColorStop(0, "rgba(2,12,9,0)");
    vg.addColorStop(1, "rgba(2,12,9,.7)");
    c.fillStyle = vg;
    c.fillRect(0, 0, w, h);
    if (st.phase === "done") {
      c.fillStyle = "rgba(4,26,19,.72)";
      c.fillRect(0, h * 0.42, w, h * 0.16);
      c.fillStyle = st.done ? "#a8e83c" : "#ff5252";
      c.font =
        "700 " +
        Math.max(9, Math.round(h * 0.055)) +
        'px "Share Tech Mono", monospace';
      c.textAlign = "center";
      c.fillText(
        st.done ? "DRC PASSED · NEW SEED" : "DRC FAILED · NEW SEED",
        w / 2,
        h * 0.51,
      );
      c.textAlign = "left";
    }
    if (st.flash > 0.003) {
      c.save();
      c.globalAlpha = Math.min(0.4, st.flash);
      c.fillStyle = st.flashCol;
      c.fillRect(0, 0, w, h);
      c.restore();
    }
  },
});
