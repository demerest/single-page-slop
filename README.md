# ADDICTIVE AI SLOP™

> Small-batch, machine-made time sinks. Hand-crafted by something with no hands.

A tiny arcade of browser games generated end to end by a language model, plus one
page to hold them. No build step, no dependencies, no bundler, no tracking, no
accounts. Every game is a self-contained HTML file — SKYWARD, INKFALL,
UNDERCROFT and CHEZ WOBBLE keep their styles and scripts beside them as
`skyward.css` / `skyward.js`, `inkfall.css` / `inkfall.js`, `undercroft.css` /
`undercroft.js` and `chez-wobble.css` / `chez-wobble.js`.

**[Live shelf →](https://demerest.github.io/single-page-slop/)** *(update after enabling Pages)*

---

## Play

Open `index.html` in any browser. That's it — it works from `file://` too.

| Can | File | What it is |
| --- | --- | --- |
| **SKYWARD** | `skyward.html` | One-tap isometric tower stacker. Perfect chains widen the tower back, six biomes, prism rush, endless altitude. |
| **INKFALL** | `inkfall.html` | Risograph bullet-hell. 12 waves, 3 bosses, 11 upgrades, graze-to-bomb, and it exports your finished run as a PNG. |
| **UNDERCROFT** | `undercroft.html` | Medieval procedural-labyrinth roguelite. Your torch is both lantern and hourglass, every depth is dug anew, relics hide in the dead ends — and something down there counts your steps. |
| **VIA DOLOROSA** | `via-dolorosa.html` | Precision platformer. Twelve chambers of iron teeth, dash and wall-jumps, death in a third of a second — and every death stays painted on the stone. |
| **CHEZ WOBBLE** | `chez-wobble.html` | Balance-physics service sim. One tray, eight courses, a live goose. Walk fast and it wobbles; crawl and the soup gets cold. |
| **TRACEWORK** | `tracework.html` | Seeded layout puzzle. A fabricated tray of copper tiles where every touching edge must match — route the nets, clear the tray, then blame the seed. |

Every game keeps a personal best per difficulty (and a mute preference) in
`localStorage`.

### Controls

| | SKYWARD | INKFALL | UNDERCROFT | VIA DOLOROSA | CHEZ WOBBLE | TRACEWORK |
| --- | --- | --- | --- | --- | --- | --- |
| Move / act | `Space` / click / tap to drop | mouse, drag, or `WASD` / arrows | `WASD` / arrows / tap a lit stone | `A` `D` move · `Space` jump | `A` `D` shuffle | `1` `2` `3` pick tile · click to place |
| Special | — | auto-fire · `Space` / right-click = splatter bomb · hold `Shift` = focus | hold `Space` = raise torch | `Shift` = dash | hold `Space` = steady | `R` rotate · `X` salvage |
| Board / upgrades | — | `1` `2` `3` pick upgrade | — | — | — | drag = pan · wheel = zoom |
| Pause / restart / mute | `P` / `R` / `M` | `P` / `R` / `M` | `P` / `R` / `M` | `P` / `R` / `M` | `P` / `R` / `M` | `P` / `N`, `R` / `M` |

**Hub shortcuts:** `R` random game · `1`–`6` launch a can · `M` mute UI sound · `Esc` close menu

---

## Files

```
index.html        the shelf (hub page)
styles.css        hub styles
script.js         hub scripts (catalogue, previews, UI logic)
skyward.html      game 01
skyward.css       skyward styles
skyward.js        skyward scripts
inkfall.html      game 02
inkfall.css       inkfall styles
inkfall.js        inkfall scripts
undercroft.html   game 03
undercroft.css    undercroft styles
undercroft.js     undercroft scripts
via-dolorosa.html game 04 (still one file)
chez-wobble.html  game 05
chez-wobble.css   chez-wobble styles
chez-wobble.js    chez-wobble scripts
tracework.html    game 06 (still one file)
README.md         you are here
```

---

## Adding the next batch

The hub is data-driven. Drop the new file next to `index.html`, then push one
object onto the `GAMES` array near the top of `script.js`:

```js
GAMES.push({
  id: "snake-oil",
  title: "SNAKE OIL",
  href: "snake-oil.html",
  preview: "none",            // "skyward" | "inkfall" | "none" → animated tile preview
  key: "3",                   // keyboard shortcut on the hub
  badge: "NEW BATCH",
  kind: "ARCADE · ONE BUTTON",
  line: "One sentence that sells the whole thing.",
  acc: "#ffb020",             // tile accent (buttons, borders, hover glow)
  acc2: "#ff2d6f",
  shadow: "rgba(255,176,32,.22)",
  flav: ["#ffb020", "#ff2d6f", "#2de1ff", "#b8ff2e"],  // flavour strip
  stats: { DOPAMINE: 70, SKILL: 55, REGRET: 80 },      // 0–100 bars
  meta: ["1 BUTTON", "~2 MIN RUNS"]
});
```

The tile, footer link, product counter, keyboard shortcut and random dispenser all
update from that one array. Nothing else needs editing.

**Not finished yet?** Put it in the `FERMENTING` array instead — it renders as a
"still in the vat" card with a progress bar:

```js
FERMENTING.push({
  n: "SNAKE OIL", d: "Snake, but you are selling the snake.",
  p: 63, s: "FERMENTING", c: "#b8ff2e"
});
```

FAQ entries live in the `FAQ` array (`{q, a}`); answers accept inline HTML.

---

## What's stored locally

No cookies, no accounts, no analytics — just `localStorage` on your own
machine. Clear your site data and it is all gone.

| Key | Written by | Contents |
| --- | --- | --- |
| `slop.muted` · `slop.requests` | the hub (`script.js`) | UI mute preference · flavour requests |
| `skyward.diff` · `skyward.best` · `skyward.muted` | `skyward.js` | difficulty · per-difficulty bests · mute |
| `inkfall.diff` · `inkfall.best` · `inkfall.muted` · `inkfall.last` · `inkfall.runno` | `inkfall.js` | difficulty · per-difficulty bests · mute · last finished run · run counter (PNG report number) |
| `undercroft.diff` · `undercroft.best` · `undercroft.muted` | `undercroft.js` | difficulty · per-difficulty bests · mute |
| `via.diff` · `via.rec` · `via.unlocked` · `via.bestRun` · `via.muted` | `via-dolorosa.html` | difficulty · per-station bests (time, deaths) · unlocked stations · best run per difficulty · mute |
| `wobble.diff` · `wobble.best` · `wobble.muted` | `chez-wobble.js` | difficulty · best service · mute |
| `trace.diff` · `trace.best` · `trace.muted` | `tracework.html` | difficulty · best boards (score + seed) · mute |