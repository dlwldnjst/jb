# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# Bob — 어린왕자 바오밥나무 게임

> Korean-language codebase. All UI text, comments, and game content are in Korean.

## Running

```bash
pip install -r requirements.txt
streamlit run app.py
```

Dependencies: `streamlit>=1.37.0`, `streamlit-autorefresh`.

## Architecture

Python backend + static frontend, clean separation between UI and logic:

| File | Role |
|---|---|
| `app.py` | Streamlit UI layer. SVG rendering, CSS animations, screen routing, all visual output. |
| `game_engine.py` | Typing game engine. `GameState` / `TypingChallenge` dataclasses, level progression, input validation. |
| `sim_engine.py` | Simulation game engine. `SimState` dataclass, 12 events × 3 choices, chain reactions, result scoring. |
| `reading_engine.py` | Chapter data (`get_chapters()`) + local `ThreadingTCPServer` that serves `static/` for the reading page. |
| `pacman_engine.py` | Pacman game engine. Uses the same static file server as reading_engine to serve `static/pacman/`. |
| `static/reading.html` | Standalone reading page. White background, pretext-typeset Korean text, animated baobab SVGs. |
| `static/reading.js` | ES module. Imports pretext, renders chapters via `prepareWithSegments()` → `layoutWithLines()`, generates baobab SVG per chapter. |
| `static/pacman/` | Standalone pacman game (`index.html` + `game.js`). Embedded via iframe, same pattern as reading page. |
| `static/pretext/` | Pretext text-layout library (ES modules). Handles CJK line-breaking, canvas-based measurement. |

`app.py` imports from all four engine files and never contains game logic itself. The engines have zero UI imports.

## Key Patterns

### Session State Routing

`st.session_state` as a two-level router at the bottom of `app.py`:

```
game_mode (None | "typing" | "sim" | "reading" | "pacman")  →  which feature
  └─ phase (typing: start|playing|quote|gameover  /  sim: start|event|feedback|result)  →  which screen
```

Session objects initialized once: `game_mode`, `game` (GameState), `sim` (SimState). Screen functions read state, render, and write transitions. `st.rerun()` after mode changes. Pacman and reading modes are single-screen (iframe-embedded), no phase sub-states.

### SVG Rendering (app.py)

All visuals are inline SVG strings built by helper functions. CSS animations (`sway`, `sway-heavy`, `tree-pop`, `twinkle`) embedded in `<style>` inside each SVG. Key functions: `_svg_stars()`, `_svg_planet()`, `_svg_baobab_sprout/young/mature()`, `_svg_baobab_scaled()`, `_svg_rose()`, `_svg_wrap()`.

### Typing Game State Machine

`GameState.phase`: `start → playing → quote → playing → ... → gameover → start`

- 8 levels, decreasing time limits (20s → 9s), increasing text lengths (15 → 60 chars)
- Baobab grows through 3 stages as time elapses (progress ratio 0.33 / 0.66)
- `st_autorefresh` drives the timer; `check_input()` returns per-character feedback

### Simulation State Machine

`SimState.phase`: `start → event → feedback → event → ... → result`

- 8 rounds from 10 normal + 2 crisis events
- Three resources: baobab (keep low), health (keep high), rose (keep high)
- Passive baobab growth (+5/round); chain reactions: baobab > 70 → health -3, health < 25 → rose -3
- Crisis events × 1.5x; result type from choice pattern

### Reading Page Architecture

`screen_reading()` in `app.py` calls `get_reading_url()` which lazily starts a `ThreadingTCPServer` on a random port serving `static/`. It then uses `st.components.v1.iframe()` to embed the page. The reading page is fully standalone — it can also be opened directly in a browser by serving `static/` with any HTTP server.

`reading.js` uses pretext's `prepareWithSegments()` → `layoutWithLines()` to typeset Korean text with absolute-positioned line divs. Each chapter gets a baobab SVG scene (sprout → young → mature) with CSS animations: `sway`, `sway-heavy`, `leaf-fall`, `leaf-sway`, `root-grow`.

### Reading Page Text Wrapping

Text wraps around obstacles (baobab tree + draggable fox) using a multi-region system:

- `getTreeWrapMetrics(y, tree)` — samples 7 Y positions per line, intersects with SVG trunk/branches/canopy ellipses, returns `{ left, width, gap }` or null
- `getFoxWrapMetrics(y)` — reads `foxSilhouette[]` (pixel-accurate alpha channel profile built from `fox.png` via offscreen canvas), returns array of `{ left, width, gap }` regions per line
- `getCombinedWrapMetrics(y, tree)` — merges tree + fox regions, sorts and overlaps them into a unified array
- `renderPreparedParagraph()` — generalizes to N wrap regions: computes text segments between regions, layouts text into each segment independently

The fox is draggable (mouse + touch). `foxState.dirty` flag triggers text reflow on the next animation frame. Drag handlers on the fox element; move/end handlers on document for smooth tracking.

## Development Notes

- No test framework or linting configuration exists
- Static assets: `static/fox.png` (fox image), `static/little_prince.png` (menu hero image), `static/assets/baobab-tree.svg`, `static/pretext/` (CJK text layout library)
- The reading page can be tested standalone: `cd static && python3 -m http.server 8000`, then open `reading.html`
- The pacman game can be tested standalone: same server, then open `pacman/index.html`
- Local images (e.g. `little_prince.png`) are loaded at runtime via Pillow + base64 encoding to embed in HTML. White background removal is done pixel-by-pixel (R>230, G>230, B>230 → alpha=0).
