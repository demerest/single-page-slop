/* ADDICTIVE AI SLOP — hub: main loop, page interactions and boot.
   Loaded by index.html; keep the script order in index.html intact. */
"use strict";

/* ================= main loop ================= */
var last = 0,
  clockAcc = 0,
  clockSec = 0,
  gaugeAcc = 0,
  scrollY = -1,
  parEls = document.querySelectorAll("[data-par]");
var gv = [$("gv1"), $("gv2"), $("gv3")],
  gf = [$("gf1"), $("gf2"), $("gf3")],
  gBase = [94, 12, 3],
  gShown = [-1, -1, -1];
function frame(ts) {
  requestAnimationFrame(frame);
  var dt = (ts - last) / 1000;
  last = ts;
  if (!(dt > 0)) dt = 0.016;
  if (dt > 0.05) dt = 0.05;
  if (!document.hidden) {
    for (var i = 0; i < scenes.length; i++) {
      var s = scenes[i];
      if (!s.visible || !s.w) continue;
      s.t += dt;
      drawScene(s, dt);
    }
  }
  clockAcc += dt;
  if (clockAcc >= 1) {
    clockAcc -= 1;
    clockSec++;
    var t = pad2(Math.floor(clockSec / 60)) + ":" + pad2(clockSec % 60);
    $("clock").textContent = t;
    $("footClock").textContent = t;
  }
  gaugeAcc += dt;
  if (gaugeAcc >= 0.7) {
    gaugeAcc = 0;
    for (var k = 0; k < 3; k++) {
      var val = Math.round(
        clamp(
          gBase[k] + Math.sin(clockSec * 0.35 + k * 2) * 2.2 + rnd(-1, 1),
          0,
          100,
        ),
      );
      if (val !== gShown[k]) {
        gShown[k] = val;
        gv[k].textContent = val + "%";
        gf[k].style.width = val + "%";
      }
    }
    $("vatState").textContent = clockSec % 14 < 7 ? "FERMENTING" : "BUBBLING";
  }
  var y = window.pageYOffset || 0;
  if (y !== scrollY) {
    scrollY = y;
    $("nav").classList.toggle("stuck", y > 10);
    if (!reduce)
      for (var p = 0; p < parEls.length; p++)
        parEls[p].style.transform =
          "translate3d(0," +
          (y * parseFloat(parEls[p].getAttribute("data-par"))).toFixed(1) +
          "px,0)";
  }
}

/* ================= reveal + zones ================= */
var revObs = null;
function observeReveals() {
  if (!window.IntersectionObserver) {
    var all = document.querySelectorAll("[data-reveal]");
    for (var a = 0; a < all.length; a++) all[a].classList.add("in");
    var bw = document.querySelectorAll("[data-w]");
    for (var b = 0; b < bw.length; b++)
      bw[b].style.width = bw[b].getAttribute("data-w") + "%";
    return;
  }
  if (!revObs) {
    revObs = new IntersectionObserver(
      function (en) {
        for (var i = 0; i < en.length; i++) {
          if (en[i].isIntersecting) {
            en[i].target.classList.add("in");
            var bars = en[i].target.querySelectorAll("[data-w]");
            for (var b = 0; b < bars.length; b++)
              bars[b].style.width = bars[b].getAttribute("data-w") + "%";
            revObs.unobserve(en[i].target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
  }
  var rev = document.querySelectorAll("[data-reveal]");
  for (var r = 0; r < rev.length; r++) {
    if (rev[r].dataset.revBound || rev[r].classList.contains("in")) continue;
    rev[r].dataset.revBound = "1";
    revObs.observe(rev[r]);
  }
}
if (window.IntersectionObserver) {
  var zoneObs = new IntersectionObserver(
    function (en) {
      for (var z = 0; z < en.length; z++)
        if (en[z].isIntersecting) {
          var id = en[z].target.id;
          document.body.setAttribute("data-zone", id);
          var links = document.querySelectorAll("[data-nav]");
          for (var l = 0; l < links.length; l++)
            links[l].classList.toggle(
              "active",
              links[l].getAttribute("data-nav") === id,
            );
        }
    },
    { rootMargin: "-45% 0px -50% 0px" },
  );
  var secs = document.querySelectorAll("section[id]");
  for (var s2 = 0; s2 < secs.length; s2++) zoneObs.observe(secs[s2]);
}

/* ================= toast ================= */
var toastTimer = 0,
  undoFn = null;
function toast(msg, undo) {
  $("toastMsg").textContent = msg;
  undoFn = undo || null;
  $("toastAct").hidden = !undo;
  var el = $("toast");
  el.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(
    function () {
      el.classList.remove("on");
    },
    undo ? 5200 : 2400,
  );
}
$("toastAct").addEventListener("click", function () {
  if (undoFn) {
    undoFn();
    undoFn = null;
  }
  $("toast").classList.remove("on");
  Snd.pop();
});

/* ================= flavour requests ================= */
var reqs = load("slop.requests", null);
if (!Array.isArray(reqs))
  reqs = ["a game about parallel parking", "tetris but the pieces apologise"];
function saveReqs() {
  store("slop.requests", reqs);
}
function renderReqs() {
  var host = $("reqList");
  $("reqCount").textContent = pad2(reqs.length) + " / 12 SLOTS";
  if (!reqs.length) {
    host.innerHTML =
      '<span class="req-empty">The vat is taking requests. Type something regrettable above.</span>';
    return;
  }
  host.innerHTML = "";
  for (var i = 0; i < reqs.length; i++) {
    (function (idx) {
      var chip = document.createElement("span");
      chip.className = "req";
      var txt = document.createElement("span");
      txt.textContent = reqs[idx];
      var btn = document.createElement("button");
      btn.type = "button";
      btn.innerHTML = "&times;";
      btn.setAttribute("aria-label", "Remove request: " + reqs[idx]);
      btn.addEventListener("click", function () {
        var removed = reqs[idx],
          at = idx;
        reqs.splice(idx, 1);
        saveReqs();
        renderReqs();
        Snd.click();
        toast("FLAVOUR DUMPED", function () {
          reqs.splice(Math.min(at, reqs.length), 0, removed);
          saveReqs();
          renderReqs();
          toast("FLAVOUR RESTORED");
        });
      });
      chip.appendChild(txt);
      chip.appendChild(btn);
      host.appendChild(chip);
    })(i);
  }
}
renderReqs();
$("reqForm").addEventListener("submit", function (ev) {
  ev.preventDefault();
  Snd.unlock();
  var v = $("reqInput").value.trim().replace(/\s+/g, " ");
  if (v.length < 3) {
    Snd.err();
    toast("TOO SHORT TO FERMENT");
    return;
  }
  if (reqs.length >= 12) {
    Snd.err();
    toast("VAT IS FULL — DUMP ONE FIRST");
    return;
  }
  for (var i = 0; i < reqs.length; i++)
    if (reqs[i].toLowerCase() === v.toLowerCase()) {
      Snd.err();
      toast("ALREADY IN THE VAT");
      return;
    }
  reqs.unshift(v);
  saveReqs();
  renderReqs();
  $("reqInput").value = "";
  Snd.pop();
  toast("FLAVOUR LOGGED");
});

/* ================= accordion ================= */
(function () {
  var items = $("acc").querySelectorAll(".acc-item");
  for (var i = 0; i < items.length; i++) {
    (function (item) {
      var btn = item.querySelector(".acc-btn");
      btn.addEventListener("click", function () {
        var open = item.classList.contains("open");
        for (var k = 0; k < items.length; k++) {
          items[k].classList.remove("open");
          items[k]
            .querySelector(".acc-btn")
            .setAttribute("aria-expanded", "false");
        }
        if (!open) {
          item.classList.add("open");
          btn.setAttribute("aria-expanded", "true");
          Snd.unlock();
          Snd.pop();
        } else Snd.click();
      });
    })(items[i]);
  }
})();

/* ================= dispenser ================= */
var dispensing = false;
function dispense() {
  if (dispensing || !GAMES.length) return;
  dispensing = true;
  Snd.unlock();
  Snd.lever();
  var g = GAMES[(Math.random() * GAMES.length) | 0];
  $("dispName").textContent = g.title;
  var el = $("dispense");
  el.classList.add("on");
  el.setAttribute("aria-hidden", "false");
  var bar = el.querySelector(".db i");
  bar.style.animation = "none";
  void bar.offsetWidth;
  bar.style.animation = "";
  setTimeout(function () {
    window.location.href = g.href;
  }, 660);
}
$("random").addEventListener("click", dispense);
$("random2").addEventListener("click", dispense);
$("lever").addEventListener("click", dispense);

/* ================= sound toggle ================= */
function syncSound() {
  var b = $("sound");
  b.setAttribute("data-on", Snd.muted ? "false" : "true");
  b.setAttribute(
    "aria-label",
    Snd.muted ? "Unmute interface sound" : "Mute interface sound",
  );
  b.title = Snd.muted ? "Sound off" : "Sound on";
}
$("sound").addEventListener("click", function () {
  Snd.unlock();
  Snd.set(!Snd.muted);
  syncSound();
  if (!Snd.muted) Snd.pop();
});
syncSound();

/* ================= nav / drawer / keys ================= */
var drawer = $("drawer"),
  burger = $("burger");
function closeDrawer() {
  drawer.classList.remove("open");
  burger.setAttribute("aria-expanded", "false");
}
burger.addEventListener("click", function () {
  var open = drawer.classList.toggle("open");
  burger.setAttribute("aria-expanded", open ? "true" : "false");
  Snd.unlock();
  Snd.click();
});
(function () {
  var dl = drawer.querySelectorAll("a");
  for (var i = 0; i < dl.length; i++)
    dl[i].addEventListener("click", closeDrawer);
})();
document.addEventListener("keydown", function (ev) {
  var tag = (ev.target && ev.target.tagName) || "";
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  var k = ev.key;
  if (k === "Escape") {
    closeDrawer();
    return;
  }
  if (k === "r" || k === "R") {
    dispense();
    return;
  }
  if (k === "m" || k === "M") {
    Snd.unlock();
    Snd.set(!Snd.muted);
    syncSound();
    return;
  }
  for (var i = 0; i < GAMES.length; i++)
    if (k === GAMES[i].key) {
      Snd.unlock();
      Snd.lever();
      window.location.href = GAMES[i].href;
      return;
    }
});
window.addEventListener(
  "pointerdown",
  function () {
    Snd.unlock();
  },
  { once: true },
);
document.addEventListener("visibilitychange", function () {
  if (document.hidden) closeDrawer();
});

function bindSfx() {
  var hot = document.querySelectorAll(
    ".tile,.btn,.lever,.icon-btn,.acc-btn,.vcard",
  );
  for (var i = 0; i < hot.length; i++) {
    if (hot[i].dataset.hovBound) continue;
    hot[i].dataset.hovBound = "1";
    hot[i].addEventListener("pointerenter", function () {
      Snd.hover();
    });
  }
  var links = document.querySelectorAll("a[data-sfx],.btn,.icon-btn");
  for (var j = 0; j < links.length; j++) {
    if (links[j].dataset.sfxBound) continue;
    links[j].dataset.sfxBound = "1";
    links[j].addEventListener("click", function () {
      Snd.unlock();
      Snd.click();
    });
  }
}

/* ================= boot ================= */
renderShelf();
makeScene($("vatCanvas"), "vat");
observeReveals();
bindSfx();
requestAnimationFrame(frame);
