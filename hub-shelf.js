/* ADDICTIVE AI SLOP — hub: shelf rendering and the SLOP public API.
   Loaded by index.html; keep the script order in index.html intact. */
"use strict";

/* ================= shelf rendering ================= */
function esc(s) {
  return String(s).replace(/[&<>"]/g, function (ch) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch];
  });
}
function tileHTML(g, idx, feature) {
  var stats = "";
  for (var k in g.stats)
    stats +=
      '<div class="nm"><u>' +
      esc(k) +
      '</u><span class="bar"><i data-w="' +
      g.stats[k] +
      '"></i></span><b>' +
      g.stats[k] +
      "</b></div>";
  var flav = "";
  for (var i = 0; i < g.flav.length; i++)
    flav += '<i style="background:' + g.flav[i] + '"></i>';
  var meta = "";
  for (var m = 0; m < g.meta.length; m++)
    meta += "<span>" + esc(g.meta[m]) + "</span>";
  return (
    '<article class="tile' +
    (feature ? " feature" : "") +
    '" data-reveal style="--acc:' +
    g.acc +
    ";--acc-shadow:" +
    g.shadow +
    ";--i:" +
    (idx % 2) +
    '">' +
    '<div class="thumb"><canvas data-preview="' +
    esc(g.preview || "none") +
    '"></canvas>' +
    '<span class="badge">' +
    esc(g.badge) +
    '</span><span class="keycap">KEY ' +
    esc(g.key) +
    "</span>" +
    '<span class="live"><i></i>LIVE PREVIEW</span><span class="flav">' +
    flav +
    "</span></div>" +
    '<div class="tile-body">' +
    '<div class="tile-kind">' +
    esc(g.kind) +
    "</div>" +
    '<h3 class="tile-title">' +
    esc(g.title) +
    "</h3>" +
    '<p class="tile-line">' +
    esc(g.line) +
    "</p>" +
    '<div class="nutri-mini">' +
    stats +
    "</div>" +
    '<div class="tile-meta">' +
    meta +
    "</div>" +
    '<div class="tile-foot">' +
    '<a class="play" href="' +
    esc(g.href) +
    '" data-sfx>PLAY ' +
    esc(g.title) +
    " →</a>" +
    '<a class="newtab" href="' +
    esc(g.href) +
    '" target="_blank" rel="noopener" aria-label="Open ' +
    esc(g.title) +
    ' in a new tab" data-sfx>' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg></a>' +
    "</div></div></article>"
  );
}
function renderShelf() {
  var odd = GAMES.length % 2 === 1,
    html = "";
  for (var i = 0; i < GAMES.length; i++)
    html += tileHTML(GAMES[i], i, odd && i === GAMES.length - 1);
  html +=
    '<div class="slot" data-reveal><div class="sn">' +
    pad2(GAMES.length + 1) +
    '</div><div class="st"><b>YOUR SLOP HERE</b>' +
    "<span>Batch №" +
    pad2(GAMES.length + 1) +
    " is in the vat. Call <code>SLOP.addGame({...})</code> and, optionally, " +
    "<code>SLOP.registerPreview(id,{init,draw})</code> — the tile, footer, counts, shortcut and dispenser all follow.</span></div>" +
    '<a class="btn ghost" href="#vat">SEE WHAT IS FERMENTING</a></div>';
  $("shelf").innerHTML = html;
  $("chipCount").textContent = GAMES.length;
  $("shelfCount").textContent = pad2(GAMES.length) + " PRODUCTS IN STOCK";
  var fg = "",
    ff = "";
  for (var j = 0; j < GAMES.length; j++) {
    fg +=
      '<a href="' +
      esc(GAMES[j].href) +
      '" data-sfx>' +
      esc(GAMES[j].title) +
      "</a>";
    ff += '<a href="' + esc(GAMES[j].href) + '">' + esc(GAMES[j].href) + "</a>";
  }
  $("footGames").innerHTML = fg;
  $("footFiles").innerHTML = ff;
  pruneScenes();
  var cs = $("shelf").querySelectorAll("canvas[data-preview]");
  for (var k = 0; k < cs.length; k++)
    makeScene(cs[k], cs[k].getAttribute("data-preview"));
  observeReveals();
  bindSfx();
}
function addGame(g) {
  GAMES.push(g);
  renderShelf();
  return g;
}
window.SLOP = {
  addGame: addGame,
  registerPreview: registerPreview,
  games: GAMES,
  previews: PREVIEWS,
};

var vh = "";
for (var vi = 0; vi < FERMENTING.length; vi++) {
  var vv = FERMENTING[vi];
  vh +=
    '<article class="vcard" data-reveal style="--vc:' +
    vv.c +
    ";--i:" +
    vi +
    '"><span class="vstatus">' +
    esc(vv.s) +
    "</span>" +
    "<h4>" +
    esc(vv.n) +
    "</h4><p>" +
    esc(vv.d) +
    '</p><div class="vprog"><u><span>SLOPPED</span><span>' +
    vv.p +
    "%</span></u>" +
    '<div class="gtrack"><i class="gfill" data-w="' +
    vv.p +
    '"></i></div></div></article>';
}
$("vats").innerHTML = vh;
var ah = "";
for (var ai = 0; ai < FAQ.length; ai++) {
  ah +=
    '<div class="acc-item"><button class="acc-btn" type="button" aria-expanded="false">' +
    '<span class="q">Q' +
    pad2(ai + 1) +
    '</span><span class="t">' +
    FAQ[ai].q +
    '</span><span class="pm">+</span></button>' +
    '<div class="acc-panel"><div class="acc-inner"><div>' +
    FAQ[ai].a +
    "</div></div></div></div>";
}
$("acc").innerHTML = ah;
var tickerText =
  "<span>CERTIFIED SLOP <em>◆</em> SEVEN CANS IN STOCK <em>◆</em> NO THOUGHTS, JUST LOOPS <em>◆</em> SOURCE AVAILABLE <em>◆</em> ZERO TRACKING <em>◆</em> MAY CONTAIN TRACES OF TASTE <em>◆</em> ONE MORE GO <em>◆</em> </span>";
$("ttrack").innerHTML = tickerText + tickerText;
