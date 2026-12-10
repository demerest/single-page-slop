# ADDICTIVE AI SLOP™

> Small-batch, machine-made time sinks. Hand-crafted by something with no hands.

A tiny arcade of browser games generated end to end by a language model, plus one
page to hold them. No build step, no dependencies, no bundler, no tracking, no
accounts. Every game is a self-contained HTML file (SKYWARD, INKFALL and
CHEZ WOBBLE keep their styles and scripts beside them as `skyward.css` /
`skyward.js`, `inkfall.css` / `inkfall.js` and `chez-wobble.css` /
`chez-wobble.js`).

**[Live shelf →](https://demerest.github.io/single-page-slop/)** *(update after enabling Pages)*

---

## Play

Open `index.html` in any browser. That's it — it works from `file://` too.

| Can | File | What it is |
| --- | --- | --- |
| **SKYWARD** | `skyward.html` | One-tap isometric tower stacker. Perfect chains widen the tower back, six biomes, prism rush, endless altitude. |
| **INKFALL** | `inkfall.html` | Risograph bullet-hell. 12 waves, 3 bosses, 11 upgrades, graze-to-bomb, and it exports your finished run as a PNG. |

Both keep a personal best per difficulty in `localStorage`.

### Controls

| | SKYWARD | INKFALL |
| --- | --- | --- |
| Move / act | `Space` / click / tap to drop | mouse, drag, or `WASD` / arrows |
| Fire | — | automatic |
| Special | — | `Space` / right-click = splatter bomb, hold `Shift` = focus |
| Pick upgrade | — | `1` `2` `3` |
| Pause / restart / mute | `P` / `R` / `M` | `P` / `R` / `M` |

**Hub shortcuts:** `R` random game · `1` `2` launch a can · `M` mute UI sound · `Esc` close menu

---

## Files

```
index.html      the shelf (hub page)
styles.css      hub styles
script.js       hub scripts (catalogue, previews, UI logic)
skyward.html    game 01
skyward.css     skyward styles
skyward.js      skyward scripts
inkfall.html    game 02
inkfall.css     inkfall styles
inkfall.js      inkfall scripts
chez-wobble.html game 05
chez-wobble.css  chez-wobble styles
chez-wobble.js   chez-wobble scripts
README.md       you are here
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

| Key | Written by | Contents |
| --- | ---