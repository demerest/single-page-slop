/* ADDICTIVE AI SLOP — hub: live tile preview: SKYWARD.
   Loaded by index.html; keep the script order in index.html intact. */
"use strict";

/* ---------- preview: SKYWARD ---------- */
registerPreview("skyward", {
  init: function (s) {
    var st = {
      blocks: [{ x: 0, z: 0, w: 34, d: 34, y: 0, hue: 272 }],
      mv: null,
      cam: 0,
      delay: 0.3,
      side: 1,
      stars: [],
      t: 0,
    };
    for (var i = 0; i < 26; i++)
      st.stars.push({
        x: Math.random(),
        y: Math.random(),
        r: rnd(0.6, 1.6),
        p: rnd(0, 6.3),
      });
    s.state = st;
  },
  draw: function (s, dt) {
    var st = s.state,
      c = s.ctx,
      w = s.w,
      h = s.h,
      bh = 9,
      sc = h / 150,
      i;
    st.t += dt;
    function reset() {
      s.state = {
        blocks: [{ x: 0, z: 0, w: 34, d: 34, y: 0, hue: 272 }],
        mv: null,
        cam: 0,
        delay: 0.3,
        side: 1,
        stars: st.stars,
        t: st.t,
      };
    }
    if (!st.mv) {
      st.delay -= dt;
      if (st.delay <= 0) {
        var prev = st.blocks[st.blocks.length - 1],
          axis = st.blocks.length % 2 === 1 ? "x" : "z";
        st.side = -st.side;
        st.mv = {
          axis: axis,
          pos: prev[axis] + 42 * st.side,
          dir: -st.side,
          w: prev.w,
          d: prev.d,
          x: prev.x,
          z: prev.z,
          y: st.blocks.length * bh,
          hue: (272 + st.blocks.length * 11) % 360,
        };
      }
    } else {
      var m = st.mv,
        pv = st.blocks[st.blocks.length - 1],
        cc = pv[m.axis];
      m.pos += m.dir * 58 * dt;
      if (m.pos > cc + 42) {
        m.pos = cc + 42;
        m.dir = -1;
      }
      if (m.pos < cc - 42) {
        m.pos = cc - 42;
        m.dir = 1;
      }
      m[m.axis] = m.pos;
      if (Math.abs(m.pos - cc) < 1.9) {
        var ax = m.axis,
          err = rnd(-5.5, 5.5),
          size = ax === "x" ? pv.w : pv.d,
          ov = size - Math.abs(err);
        st.mv = null;
        if (ov < 7) {
          reset();
          return;
        }
        var nx = pv.x,
          nz = pv.z,
          nw = pv.w,
          nd = pv.d;
        if (Math.abs(err) < 1.6) {
          if (ax === "x") nw = Math.min(34, nw + 2);
          else nd = Math.min(34, nd + 2);
        } else {
          var mid = pv[ax] + err / 2;
          if (ax === "x") {
            nw = ov;
            nx = mid;
          } else {
            nd = ov;
            nz = mid;
          }
        }
        st.blocks.push({
          x: nx,
          z: nz,
          w: nw,
          d: nd,
          y: st.blocks.length * bh,
          hue: (272 + st.blocks.length * 11) % 360,
        });
        if (st.blocks.length > 22) {
          reset();
          return;
        }
        st.delay = 0.16;
      }
    }
    st.cam += (st.blocks.length * bh - st.cam) * (1 - Math.exp(-dt * 4));
    var g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#150733");
    g.addColorStop(0.55, "#3a1170");
    g.addColorStop(1, "#7d1f9c");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (i = 0; i < st.stars.length; i++) {
      var stt = st.stars[i],
        sy = (((stt.y * h + st.cam * sc * 0.05) % h) + h) % h;
      c.globalAlpha = 0.35 + 0.4 * Math.sin(st.t * 2 + stt.p);
      c.fillStyle = "#fff";
      c.fillRect(stt.x * w, sy, stt.r, stt.r);
    }
    c.globalAlpha = 1;
    var cx = w * 0.5,
      cy = h * 0.44;
    function PX(x, z) {
      return cx + (x - z) * 0.866 * sc;
    }
    function PY(x, y, z) {
      return cy + (x + z) * 0.5 * sc - (y - st.cam) * sc;
    }
    function box(b) {
      var x0 = b.x - b.w / 2,
        x1 = b.x + b.w / 2,
        z0 = b.z - b.d / 2,
        z1 = b.z + b.d / 2,
        yt = b.y + bh,
        yb = b.y;
      var N = [PX(x0, z0), PY(x0, yt, z0)],
        E = [PX(x1, z0), PY(x1, yt, z0)],
        S = [PX(x1, z1), PY(x1, yt, z1)],
        W = [PX(x0, z1), PY(x0, yt, z1)];
      var Sb = [PX(x1, z1), PY(x1, yb, z1)],
        Eb = [PX(x1, z0), PY(x1, yb, z0)],
        Wb = [PX(x0, z1), PY(x0, yb, z1)];
      function face(a, b2, c2, d2) {
        c.beginPath();
        c.moveTo(a[0], a[1]);
        c.lineTo(b2[0], b2[1]);
        c.lineTo(c2[0], c2[1]);
        c.lineTo(d2[0], d2[1]);
        c.closePath();
        c.fill();
      }
      c.fillStyle = "hsl(" + b.hue + ",70%,22%)";
      face(W, S, Sb, Wb);
      c.fillStyle = "hsl(" + b.hue + ",72%,34%)";
      face(E, S, Sb, Eb);
      c.fillStyle = "hsl(" + b.hue + ",90%,62%)";
      face(N, E, S, W);
      c.strokeStyle = "hsla(" + b.hue + ",100%,82%,.5)";
      c.lineWidth = 1;
      c.stroke();
    }
    for (i = 0; i < st.blocks.length; i++) {
      var b = st.blocks[i];
      if (PY(b.x, b.y, b.z) > h + 60) continue;
      box(b);
    }
    if (st.mv) box(st.mv);
    var vg = c.createRadialGradient(
      w * 0.5,
      h * 0.5,
      h * 0.2,
      w * 0.5,
      h * 0.5,
      h * 0.9,
    );
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(8,3,18,.6)");
    c.fillStyle = vg;
    c.fillRect(0, 0, w, h);
  },
});
