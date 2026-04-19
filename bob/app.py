"""어린왕자 바오밧나무 게임 - Streamlit UI (타이핑 + 시뮬레이션)"""

import base64
import pathlib

import streamlit as st
from streamlit_autorefresh import st_autorefresh
from game_engine import (
    GameState,
    STAGE_LABEL,
)
from sim_engine import (
    APPROACH_META,
    PASSIVE_GROWTH_MAX,
    PASSIVE_GROWTH_MIN,
    TOTAL_ROUNDS,
    SimState,
    get_choice_effects,
)
from static_bundle import get_reading_html, get_pacman_html

# ── Page Config ──────────────────────────────────────────────
st.set_page_config(
    page_title="어린왕자 - 바오밥 게임",
    page_icon="🌟",
    layout="wide",
)

# ── 공통 SVG 파편 ────────────────────────────────────────────

_SVG_STARS = [
    (30,12,1,0.8,0), (80,30,1.2,0.5,0.7), (130,8,1.5,0.7,1.4),
    (170,38,1,0.4,2.1), (210,5,1.2,0.8,0.4), (260,28,1,0.6,1.8),
    (300,12,1.5,0.5,1.1), (340,35,1,0.7,2.5), (50,48,1,0.3,0.3),
    (110,42,1.2,0.6,1.6), (190,50,1,0.4,0.9), (250,55,1.5,0.5,2.2),
    (310,45,1,0.7,1.3), (370,18,1.2,0.6,0.6),
]

_SVG_ANIM_CSS = """
@keyframes twinkle { 0%,100%{opacity:0.3} 50%{opacity:1} }
@keyframes sway { 0%,100%{transform:rotate(0)} 25%{transform:rotate(-1.5deg)} 75%{transform:rotate(1.5deg)} }
@keyframes swayh { 0%,100%{transform:rotate(0)} 25%{transform:rotate(-2.5deg)} 75%{transform:rotate(2.5deg)} }
@keyframes tpop { 0%{transform:scale(0.3);opacity:0} 60%{transform:scale(1.1)} 100%{transform:scale(1);opacity:1} }
.twinkle { animation: twinkle 3s ease-in-out infinite }
.tree-sway { animation: sway 4s ease-in-out infinite; transform-box:fill-box; transform-origin:center bottom }
.tree-sway-heavy { animation: swayh 2.5s ease-in-out infinite; transform-box:fill-box; transform-origin:center bottom }
.tree-pop { animation: tpop 0.5s ease-out forwards; transform-box:fill-box; transform-origin:center bottom }
"""


def _svg_stars() -> str:
    return "\n        ".join(
        f'<circle cx="{x}" cy="{y}" r="{r}" fill="white" opacity="{o}" '
        f'class="twinkle" style="animation-delay:{d}s"/>'
        for x, y, r, o, d in _SVG_STARS
    )


def _svg_planet(c1="#F0D5A8", c2="#D4A574", c3="#8B6D4F") -> str:
    return (
        f'<defs><radialGradient id="pGrad" cx="50%" cy="20%" r="70%">'
        f'<stop offset="0%" stop-color="{c1}"/>'
        f'<stop offset="40%" stop-color="{c2}"/>'
        f'<stop offset="100%" stop-color="{c3}"/>'
        f'</radialGradient></defs>'
        f'<circle cx="200" cy="310" r="180" fill="url(#pGrad)"/>'
        f'<ellipse cx="145" cy="200" rx="25" ry="8" fill="#C4956A" opacity="0.3"/>'
        f'<ellipse cx="270" cy="195" rx="18" ry="6" fill="#C4956A" opacity="0.25"/>'
    )


def _svg_baobab_sprout(cx: int = 175, base_y: int = 130) -> str:
    """stage 0 — 새싹"""
    return f'''<g class="tree-pop tree-sway">
        <line x1="{cx}" y1="{base_y}" x2="{cx}" y2="{base_y - 20}" stroke="#4CAF50" stroke-width="2.5" stroke-linecap="round"/>
        <ellipse cx="{cx - 8}" cy="{base_y - 22}" rx="9" ry="4.5" fill="#66BB6A" transform="rotate(-25 {cx - 8} {base_y - 22})"/>
        <ellipse cx="{cx + 8}" cy="{base_y - 25}" rx="9" ry="4.5" fill="#66BB6A" transform="rotate(25 {cx + 8} {base_y - 25})"/>
        <ellipse cx="{cx}" cy="{base_y - 30}" rx="5" ry="8" fill="#81C784"/>
    </g>'''


def _svg_baobab_young(cx: int = 175, base_y: int = 130) -> str:
    """stage 1 — 어린 나무"""
    return f'''<g class="tree-pop tree-sway">
        <rect x="{cx - 4}" y="{base_y - 35}" width="8" height="35" fill="#8D6E63" rx="3"/>
        <ellipse cx="{cx}" cy="{base_y - 45}" rx="24" ry="18" fill="#4CAF50"/>
        <ellipse cx="{cx - 11}" cy="{base_y - 50}" rx="14" ry="11" fill="#66BB6A"/>
        <ellipse cx="{cx + 13}" cy="{base_y - 47}" rx="12" ry="9" fill="#66BB6A"/>
        <circle cx="{cx}" cy="{base_y - 57}" r="8" fill="#81C784" opacity="0.7"/>
    </g>'''


def _svg_baobab_mature(cx: int = 175, base_y: int = 130) -> str:
    """stage 2 — 성목"""
    by = base_y
    return f'''<g class="tree-pop tree-sway-heavy">
        <path d="M{cx-12} {by} Q{cx-16} {by-20} {cx-19} {by-38} Q{cx-22} {by-56} {cx-12} {by-68} L{cx+12} {by-68} Q{cx+22} {by-56} {cx+19} {by-38} Q{cx+16} {by-20} {cx+12} {by} Z" fill="#795548"/>
        <path d="M{cx-12} {by-63} Q{cx-33} {by-78} {cx-45} {by-72}" stroke="#795548" stroke-width="5" fill="none" stroke-linecap="round"/>
        <path d="M{cx+12} {by-63} Q{cx+33} {by-78} {cx+45} {by-72}" stroke="#795548" stroke-width="5" fill="none" stroke-linecap="round"/>
        <path d="M{cx-8} {by-66} Q{cx-20} {by-85} {cx-30} {by-92}" stroke="#795548" stroke-width="3.5" fill="none" stroke-linecap="round"/>
        <path d="M{cx+8} {by-66} Q{cx+20} {by-85} {cx+30} {by-92}" stroke="#795548" stroke-width="3.5" fill="none" stroke-linecap="round"/>
        <ellipse cx="{cx}" cy="{by-82}" rx="42" ry="20" fill="#388E3C"/>
        <ellipse cx="{cx-20}" cy="{by-87}" rx="20" ry="12" fill="#43A047"/>
        <ellipse cx="{cx+20}" cy="{by-85}" rx="18" ry="11" fill="#43A047"/>
        <ellipse cx="{cx}" cy="{by-95}" rx="25" ry="10" fill="#4CAF50" opacity="0.6"/>
        <path d="M{cx-12} {by} Q{cx-19} {by+9} {cx-27} {by+2}" stroke="#795548" stroke-width="3" fill="none"/>
        <path d="M{cx+12} {by} Q{cx+19} {by+9} {cx+27} {by+2}" stroke="#795548" stroke-width="3" fill="none"/>
    </g>'''


def _svg_baobab_scaled(cx: int, base_y: int, scale: float, heavy: bool) -> str:
    """임의 크기 바오밥 (시뮬레이션용). scale 0~1."""
    s = max(0.25, scale)
    trunk_h = int(35 * s)
    canopy_rx = int(22 * s)
    canopy_ry = int(16 * s)
    leaf_rx = int(14 * s)
    leaf_ry = int(10 * s)
    top_rx = int(10 * s)
    top_ry = int(8 * s)
    top_cy = base_y - trunk_h - canopy_ry
    cls = "tree-sway-heavy" if heavy else "tree-sway"
    return f'''<g class="tree-pop {cls}">
        <rect x="{cx - 3}" y="{base_y - trunk_h}" width="6" height="{trunk_h}" fill="#8D6E63" rx="2"/>
        <ellipse cx="{cx}" cy="{base_y - trunk_h - canopy_ry + 4}" rx="{canopy_rx}" ry="{canopy_ry}" fill="#4CAF50"/>
        <ellipse cx="{cx - canopy_rx//2}" cy="{base_y - trunk_h - canopy_ry + 2}" rx="{leaf_rx}" ry="{leaf_ry}" fill="#66BB6A"/>
        <ellipse cx="{cx + canopy_rx//2}" cy="{base_y - trunk_h - canopy_ry + 4}" rx="{leaf_rx}" ry="{leaf_ry}" fill="#66BB6A"/>
        <circle cx="{cx}" cy="{top_cy}" r="{top_rx}" fill="#81C784" opacity="0.7"/>
    </g>'''


def _svg_rose(cx: int, base_y: int, health_pct: float = 1.0) -> str:
    """장미. health_pct 0~1."""
    opacity = 0.4 + health_pct * 0.6
    r = 3 + health_pct * 5
    color = "#E91E63" if health_pct > 0.5 else "#CE93D8" if health_pct > 0.25 else "#9E9E9E"
    stem_h = int(r * 3)
    return f'''<g>
        <line x1="{cx}" y1="{base_y}" x2="{cx}" y2="{base_y - stem_h}" stroke="#388E3C" stroke-width="2" stroke-linecap="round"/>
        <ellipse cx="{cx - r * 0.4}" cy="{base_y - stem_h * 0.55}" rx="{r * 0.6}" ry="{r * 0.3}" fill="#4CAF50" opacity="0.7"/>
        <circle cx="{cx}" cy="{base_y - stem_h - r}" r="{r}" fill="{color}" opacity="{opacity:.2f}"/>
        <circle cx="{cx - r * 0.3}" cy="{base_y - stem_h - r * 1.15}" r="{r * 0.55}" fill="{color}" opacity="{opacity * 0.85:.2f}"/>
        <circle cx="{cx + r * 0.3}" cy="{base_y - stem_h - r * 0.85}" r="{r * 0.45}" fill="{color}" opacity="{opacity * 0.75:.2f}"/>
    </g>'''


def _svg_wrap(inner: str) -> str:
    return f'''<svg viewBox="0 0 400 210" width="100%" xmlns="http://www.w3.org/2000/svg" style="display:block;">
<style>{_SVG_ANIM_CSS}</style>
<rect width="400" height="210" fill="#0a0a2e" rx="10"/>
{_svg_stars()}
{_svg_planet()}
{inner}
</svg>'''


# ── Planet Scene Renderer (타이핑 게임용) ───────────────────

def render_planet_scene(stage: int, roses: int = 0) -> str:
    trees = {
        0: _svg_baobab_sprout(),
        1: _svg_baobab_young(),
        2: _svg_baobab_mature(),
    }
    tree_svg = trees.get(stage, trees[0])
    danger = ""
    if stage == 2:
        danger = '<circle cx="175" cy="95" r="45" fill="none" stroke="#F44336" stroke-width="1.5" opacity="0.3" class="twinkle" style="animation-delay:0.5s"/>'
    roses_svg = ""
    rose_positions = [
        (250, 130, 1.0), (280, 125, 0.85), (230, 135, 0.75),
        (265, 140, 0.7), (295, 130, 0.65),
    ]
    for i in range(min(roses, len(rose_positions))):
        rx, ry, s = rose_positions[i]
        roses_svg += _svg_rose(rx, ry, s)
    return _svg_wrap(tree_svg + roses_svg + danger)


# ── Sim Planet Renderer (시뮬레이션용) ──────────────────────

def render_sim_planet(baobab: int, energy: int, rose: int) -> str:
    baobab_pct = baobab * 10
    rose_pct = rose * 10
    # 바오밥 나무 — 수치에 따라 크기·개수
    tree_count = min(4, max(0, baobab_pct // 20))
    tree_scale = 0.3 + (baobab_pct / 100) * 0.7
    heavy = baobab_pct > 50
    positions = [125, 175, 225, 275]
    trees_svg = "".join(
        _svg_baobab_scaled(positions[i], 130, tree_scale * (0.7 + 0.3 * (i % 2)), heavy)
        for i in range(tree_count)
    )

    # 장미 — rose 수치에 따라
    rose_svg = _svg_rose(95, 130, rose_pct / 100)

    # 위험 표시
    danger_svg = ""
    if baobab_pct > 60:
        r = 35 + baobab_pct // 5
        danger_svg = f'<circle cx="200" cy="95" r="{r}" fill="none" stroke="#F44336" stroke-width="1.5" opacity="0.4" class="twinkle"/>'

    return _svg_wrap(rose_svg + trees_svg + danger_svg)


# ── CSS ──────────────────────────────────────────────────────
st.markdown(
    """
<style>
    #MainMenu, footer, header {visibility: hidden;}
    .block-container {
        max-width: 860px;
        padding-top: 0.5rem;
        padding-bottom: 0.5rem;
        margin: 0 auto;
    }
    section[data-testid="stSidebar"] {display: none;}

    /* Status bar (typing) */
    .status-bar {
        display: flex; justify-content: space-between; align-items: center;
        padding: 6px 14px; background: #1e1e2f; border-radius: 8px;
        margin-bottom: 4px; font-size: 16px; font-weight: bold;
        border: 1px solid #333; color: #e0e0e0;
    }

    /* Timer bar */
    .timer-container { background: #1a1a2e; border-radius: 4px; height: 6px; margin: 2px 0; overflow: hidden; }
    .timer-fill { height: 100%; border-radius: 4px; transition: width 0.3s, background-color 0.3s; }

    /* Planet scene */
    .planet-scene { border-radius: 10px; overflow: hidden; margin: 4px auto; max-width: 360px; }

    /* Typing target */
    .typing-target {
        font-size: 20px; letter-spacing: 1.5px; line-height: 1.6;
        padding: 10px 12px; background: #e0e0e0; border-radius: 10px;
        margin: 6px 0; text-align: center; word-break: keep-all;
    }
    .typing-target .correct { color: #2e7d32; font-weight: bold; }
    .typing-target .wrong   { color: #c62828; font-weight: bold; text-decoration: underline; }
    .typing-target .pending { color: #555; }
    .baobab-label { text-align: center; font-size: 13px; color: #888; margin: 2px 0; }

    /* Form */
    .stProgress > div > div > div { height: 6px !important; }
    div[data-testid="stForm"] { padding: 8px 0 0 0; border: none; }
    div[data-testid="stTextInput"] { padding-bottom: 0 !important; }
    div[data-testid="stTextInput"] label { font-size: 0px; }
    div[data-testid="stCaption"] { margin-top: 0; font-size: 12px; }

    /* Card (quote / result) */
    .quote-card {
        background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
        border: 2px solid #e94560; border-radius: 16px; padding: 32px 24px;
        text-align: center; color: #e0e0e0;
    }
    .quote-card h2 { color: #f0f0f0; }

    /* Stats grid */
    .stats-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 12px 0; }
    .stat-card { background: #16213e; border-radius: 10px; padding: 14px; text-align: center; }
    .stat-card .value { font-size: 24px; font-weight: bold; color: #f0f0f0; }
    .stat-card .label { font-size: 12px; color: #999; margin-top: 2px; }

    /* Menu hero + cards */
    .menu-hero {
        position: relative;
        overflow: hidden;
        margin: 0 0 20px 0;
        padding: 28px 26px 24px;
        border-radius: 26px;
        border: 1px solid rgba(255,255,255,0.08);
        background:
            radial-gradient(circle at top right, rgba(233,69,96,0.18), transparent 34%),
            radial-gradient(circle at left 18% bottom 18%, rgba(255,215,0,0.16), transparent 30%),
            linear-gradient(145deg, #11182f 0%, #182748 58%, #10182f 100%);
        box-shadow: 0 18px 42px rgba(4, 8, 18, 0.34);
    }
    .menu-hero::before,
    .menu-hero::after {
        content: "";
        position: absolute;
        border-radius: 999px;
        opacity: 0.28;
        pointer-events: none;
    }
    .menu-hero::before {
        width: 180px;
        height: 180px;
        right: -52px;
        top: -78px;
        background: radial-gradient(circle, rgba(255,255,255,0.22), transparent 68%);
    }
    .menu-hero::after {
        width: 120px;
        height: 120px;
        left: -36px;
        bottom: -52px;
        background: radial-gradient(circle, rgba(255,215,0,0.2), transparent 72%);
    }
    .menu-hero-badge {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 7px 12px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.18em;
        text-transform: uppercase;
        color: #f6e3b0;
        background: rgba(255,255,255,0.08);
        border: 1px solid rgba(255,255,255,0.12);
    }
    .menu-hero-img {
        display: block;
        margin: 14px auto 0;
        width: 120px;
        filter: drop-shadow(0 4px 12px rgba(0,0,0,0.35));
    }
    .menu-hero h1 {
        margin: 16px 0 0 0;
        font-size: 2.3rem;
        line-height: 1.08;
        color: #f7f2e8;
        letter-spacing: -0.03em;
    }
    .menu-card {
        position: relative;
        min-height: 140px;
        padding: 22px 20px;
        border-radius: 22px;
        border: 1px solid rgba(255,255,255,0.08);
        background: linear-gradient(180deg, rgba(24,34,60,0.96) 0%, rgba(15,23,42,0.98) 100%);
        box-shadow: inset 0 1px 0 rgba(255,255,255,0.05), 0 16px 32px rgba(5, 10, 24, 0.18);
    }
    .menu-card-link {
        display: block;
        text-decoration: none;
        color: inherit;
        text-align: center;
    }
    .menu-card-link:hover,
    .menu-card-link:visited,
    .menu-card-link:active {
        color: inherit;
        text-decoration: none;
    }
    .menu-card-link:hover .menu-card {
        transform: translateY(-3px);
        box-shadow: inset 0 1px 0 rgba(255,255,255,0.06), 0 20px 36px rgba(5, 10, 24, 0.26);
    }
    .menu-card::before {
        content: "";
        position: absolute;
        inset: 0;
        background: linear-gradient(180deg, rgba(255,255,255,0.05), transparent 42%);
        pointer-events: none;
    }
    .menu-card-typing { border-color: rgba(233,69,96,0.45); }
    .menu-card-sim { border-color: rgba(79,195,247,0.45); }
    .menu-card-reading { border-color: rgba(255,215,0,0.45); }
    .menu-card-pacman { border-color: rgba(156,39,176,0.45); }
    .menu-card-top {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 16px;
        margin: 0;
        text-align: center;
    }
    .menu-card-top > div:last-child {
        width: 100%;
        text-align: center;
    }
    .menu-icon {
        width: 76px;
        height: 76px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: 24px;
        font-size: 34px;
        background: rgba(255,255,255,0.08);
        border: 1px solid rgba(255,255,255,0.08);
        box-shadow: inset 0 1px 0 rgba(255,255,255,0.08);
    }
    .menu-label {
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: #a5b4d4;
        margin-bottom: 4px;
    }
    .menu-card h3 {
        margin: 0;
        color: #f4f6fb;
        font-size: 1.08rem;
        line-height: 1.35;
        text-align: center;
    }

    /* Sim guide */
    .sim-guide-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 12px;
        margin: 14px 0 18px;
    }
    .sim-guide-card {
        background: linear-gradient(180deg, rgba(29,41,74,0.96), rgba(18,27,49,0.96));
        border: 1px solid rgba(255,255,255,0.08);
        border-radius: 14px;
        padding: 16px;
        color: #eef2ff;
    }
    .sim-guide-card h4 {
        margin: 0 0 8px;
        font-size: 18px;
    }
    .sim-guide-card p {
        margin: 0;
        line-height: 1.55;
        color: #d7def5;
        font-size: 14px;
    }
    .sim-guide-card strong {
        color: #ffffff;
    }
    .sim-guide-card-face { border-color: rgba(255,120,85,0.45); }
    .sim-guide-card-tune { border-color: rgba(79,195,247,0.45); }
    .sim-guide-card-avoid { border-color: rgba(255,214,102,0.35); }

    /* Sim status bars */
    .sim-status-panel {
        background: linear-gradient(180deg, rgba(20,29,50,0.98), rgba(14,20,36,0.98));
        border: 1px solid rgba(255,255,255,0.08);
        border-radius: 16px;
        padding: 14px 16px;
        margin: 10px 0 14px;
    }
    .sim-status-caption {
        font-size: 13px;
        color: #c9d5f3;
        margin-bottom: 8px;
        line-height: 1.5;
    }
    .sim-bar-wrap {
        display: flex;
        align-items: center;
        gap: 10px;
        margin: 8px 0;
        padding: 8px 10px;
        border-radius: 12px;
        background: rgba(255,255,255,0.03);
    }
    .sim-bar-wrap-energy {
        background: linear-gradient(90deg, rgba(255,193,7,0.14), rgba(255,87,34,0.08));
        box-shadow: inset 0 0 0 1px rgba(255,193,7,0.18);
    }
    .sim-bar-label { min-width: 78px; font-size: 14px; font-weight: bold; text-align: right; color: #f1f5ff; }
    .sim-bar-track { flex: 1; height: 18px; background: #101728; border-radius: 999px; overflow: hidden; }
    .sim-bar-fill  { height: 100%; border-radius: 999px; transition: width 0.4s; }
    .sim-bar-val   { min-width: 34px; font-size: 14px; text-align: left; color: #f8fafc; font-weight: bold; }
    .sim-energy-alert {
        margin-top: 10px;
        border-radius: 12px;
        padding: 10px 12px;
        font-size: 13px;
        line-height: 1.5;
        color: #fff1c9;
        background: rgba(255,193,7,0.14);
        border: 1px solid rgba(255,193,7,0.18);
    }

    /* Sim event card */
    .sim-event-card {
        background: linear-gradient(180deg, rgba(18,26,46,0.98), rgba(12,18,34,0.98));
        border: 1px solid rgba(255,255,255,0.08);
        border-radius: 12px;
        padding: 16px;
        margin: 10px 0;
    }
    .sim-crisis-card {
        background: linear-gradient(180deg, rgba(51,24,35,0.98), rgba(35,18,28,0.98));
        border: 2px solid #F44336;
        border-radius: 12px;
        padding: 16px;
        margin: 10px 0;
        box-shadow: 0 0 12px rgba(244,67,54,0.2);
    }
    .sim-event-text {
        font-size: 20px;
        line-height: 1.6;
        margin-bottom: 10px;
        word-break: keep-all;
        color: #ffffff;
        font-weight: 800;
        letter-spacing: -0.01em;
    }
    .sim-event-cat  { font-size: 12px; color: #aaa; margin-bottom: 6px; }
    .sim-event-help {
        font-size: 12px;
        color: #b8c7eb;
        line-height: 1.5;
        margin-top: 6px;
    }

    /* Sim choice cards */
    .sim-choice-card {
        background: linear-gradient(180deg, rgba(247,249,255,0.98), rgba(235,240,251,0.98));
        border: 1px solid rgba(55,74,121,0.18);
        border-radius: 12px;
        padding: 12px 14px;
        margin: 0;
        box-shadow: none;
        font-family: "Source Sans Pro", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif;
    }
    .sim-choice-card-face,
    .sim-choice-card-tune,
    .sim-choice-card-avoid {
        background: linear-gradient(180deg, rgba(247,249,255,0.98), rgba(235,240,251,0.98));
    }
    .sim-choice-top {
        display: flex;
        justify-content: space-between;
        gap: 8px;
        align-items: center;
        margin-bottom: 8px;
        flex-wrap: wrap;
    }
    .sim-choice-badge,
    .sim-choice-cost {
        display: inline-flex;
        align-items: center;
        border-radius: 999px;
        padding: 3px 8px;
        font-size: 11px;
        font-weight: 700;
    }
    .sim-choice-card-face .sim-choice-badge { background: rgba(255,120,85,0.18); }
    .sim-choice-card-tune .sim-choice-badge { background: rgba(79,195,247,0.18); }
    .sim-choice-card-avoid .sim-choice-badge { background: rgba(255,214,102,0.18); }
    .sim-choice-badge {
        background: rgba(38, 56, 96, 0.12);
        color: #1f2f52;
    }
    .sim-choice-cost {
        background: rgba(38, 56, 96, 0.08);
        color: #31456f;
    }
    .sim-choice-title {
        color: #18263f;
        font-size: 15px;
        font-weight: 700;
        margin-bottom: 4px;
        line-height: 1.45;
    }
    .sim-choice-hint,
    .sim-choice-note {
        color: #31456f;
        font-size: 12px;
        line-height: 1.5;
    }
    .sim-choice-note {
        margin-top: 8px;
        color: #4a5d86;
    }
    .sim-choice-row-spacer {
        height: 6px;
    }
    [class*="st-key-choice_"] button {
        min-height: 92px;
        border-radius: 12px;
        background: linear-gradient(180deg, rgba(247,249,255,0.98), rgba(235,240,251,0.98));
        color: #18263f;
        border: 1px solid rgba(55,74,121,0.18);
        box-shadow: inset 0 1px 0 rgba(255,255,255,0.55);
        font-size: 21px;
        font-weight: 800;
        line-height: 1.1;
        font-family: "Source Sans Pro", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif;
    }
    [class*="st-key-choice_"] button p {
        white-space: pre-line;
        line-height: 1.25;
        font-weight: 800;
    }
    [class*="st-key-choice_"] button:hover {
        border-color: rgba(55,74,121,0.28);
        background: linear-gradient(180deg, rgba(255,255,255,1), rgba(239,244,255,1));
        color: #0f172a;
        box-shadow: inset 0 1px 0 rgba(255,255,255,0.7), 0 0 0 1px rgba(55,74,121,0.06);
    }
    .sim-choice-preview-label {
        margin-top: 8px;
        margin-bottom: 5px;
        color: #5a6f9b;
        font-size: 11px;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        font-weight: 700;
    }
    .sim-choice-deltas {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
        margin-top: 0;
    }
    .sim-delta {
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 34px;
        border-radius: 12px;
        padding: 5px 7px;
        font-size: 11px;
        font-weight: 700;
        border: 1px solid transparent;
        text-align: center;
    }
    .sim-delta-good {
        color: #14532d;
        background: rgba(40,167,69,0.16);
        border-color: rgba(40,167,69,0.26);
    }
    .sim-delta-bad {
        color: #7f1d1d;
        background: rgba(244,67,54,0.16);
        border-color: rgba(244,67,54,0.26);
    }
    .sim-delta-neutral {
        color: #21304f;
        background: rgba(148,163,184,0.16);
        border-color: rgba(148,163,184,0.22);
    }

    /* Sim feedback card */
    .sim-feedback-card {
        background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
        border: 2px solid #e94560; border-radius: 12px; padding: 24px;
        margin: 12px 0; text-align: center;
    }
    .sim-feedback-card p { color: #f0f0f0; }
    .sim-feedback-title {
        color: #ffffff;
        font-size: 19px;
        font-weight: 700;
        margin: 10px 0 8px;
    }
    .sim-feedback-section {
        margin-top: 14px;
        text-align: left;
    }
    .sim-feedback-section-label {
        font-size: 12px;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: #96a8d6;
        margin-bottom: 6px;
    }
    .sim-feedback-body {
        color: #eef2ff;
        line-height: 1.6;
        font-size: 15px;
    }
    .sim-feedback-chain {
        margin-top: 10px;
        color: #ffd7d3;
        font-size: 14px;
        line-height: 1.5;
    }

    /* Sim result msg */
    .sim-result-msg {
        background: #16213e; border-radius: 12px; padding: 20px;
        margin: 12px 0; line-height: 1.6; word-break: keep-all; color: #f0f0f0;
    }

    /* Animations */
    @keyframes twinkle { 0%,100%{opacity:0.3} 50%{opacity:1} }
    @keyframes sway { 0%,100%{transform:rotate(0)} 25%{transform:rotate(-1.5deg)} 75%{transform:rotate(1.5deg)} }
    @keyframes sway-heavy { 0%,100%{transform:rotate(0)} 25%{transform:rotate(-2.5deg)} 75%{transform:rotate(2.5deg)} }
    @keyframes tree-pop { 0%{transform:scale(0.3);opacity:0} 60%{transform:scale(1.1)} 100%{transform:scale(1);opacity:1} }
    .twinkle { animation: twinkle 3s ease-in-out infinite; }
    .tree-sway { animation: sway 4s ease-in-out infinite; transform-box:fill-box; transform-origin:center bottom; }
    .tree-sway-heavy { animation: sway-heavy 2.5s ease-in-out infinite; transform-box:fill-box; transform-origin:center bottom; }
    .tree-pop { animation: tree-pop 0.5s ease-out forwards; transform-box:fill-box; transform-origin:center bottom; }

    @media (max-width: 640px) {
        .sim-guide-grid {
            grid-template-columns: 1fr;
        }
        .sim-choice-deltas {
            grid-template-columns: 1fr;
        }
        [class*="st-key-choice_"] button {
            min-height: 64px;
            font-size: 18px;
        }
        .sim-choice-top {
            align-items: flex-start;
        }
        .sim-bar-label {
            min-width: 68px;
        }
    }
</style>
""",
    unsafe_allow_html=True,
)

# ── Session State ────────────────────────────────────────────
if "game_mode" not in st.session_state:
    st.session_state.game_mode = None
if "game" not in st.session_state:
    st.session_state.game = GameState()
if "sim" not in st.session_state:
    st.session_state.sim = SimState()
if "last_feedback" not in st.session_state:
    st.session_state.last_feedback = []
if "typing_notice" not in st.session_state:
    st.session_state.typing_notice = None


def g() -> GameState:
    return st.session_state.game


def s() -> SimState:
    return st.session_state.sim


def _sim_delta_chip(resource: str, value: int) -> str:
    if resource == "baobab":
        label = "🌳 바오밥"
        is_good = value < 0
    elif resource == "energy":
        label = "⚡ 에너지"
        is_good = value > 0
    else:
        label = "🌹 장미"
        is_good = value > 0

    cls = "sim-delta-neutral"
    if value != 0:
        cls = "sim-delta-good" if is_good else "sim-delta-bad"

    display_value = abs(value)

    sign = "+" if value > 0 else "-" if value < 0 else ""
    return f'<span class="sim-delta {cls}">{label} {sign}{display_value}</span>'


def _sim_choice_card(event: dict, choice: dict, index: int) -> str:
    approach = choice["approach"]
    effects = get_choice_effects(event, choice)
    class_suffix = {"직면": "face", "조율": "tune", "회피": "avoid"}[approach]
    deltas = "".join(
        _sim_delta_chip(resource, effects[resource])
        for resource in ("baobab", "energy", "rose")
    )
    cost_text = APPROACH_META[approach]["cost"]
    cost_html = f'<span class="sim-choice-cost">{cost_text}</span>'
    return (
        f'<div class="sim-choice-card sim-choice-card-{class_suffix}">'
        f'<div class="sim-choice-top">'
        f'{cost_html}'
        f'</div>'
        f'<div class="sim-choice-title">{choice["label"]}</div>'
        f'<div class="sim-choice-deltas">{deltas}</div>'
        f'</div>'
    )


def _sim_feedback_card(sim: SimState) -> str:
    feedback = sim.last_feedback
    approach = feedback["approach"]
    meta = feedback["approach_meta"]
    class_suffix = {"직면": "face", "조율": "tune", "회피": "avoid"}[approach]
    effect_chips = "".join(
        _sim_delta_chip(resource, feedback["effects"][resource])
        for resource in ("baobab", "energy", "rose")
    )
    growth_chip = _sim_delta_chip("baobab", feedback["growth"])
    chain_html = ""
    if feedback["chain_msgs"]:
        chain_html = "".join(
            f'<div class="sim-feedback-chain">{msg}</div>'
            for msg in feedback["chain_msgs"]
        )

    crisis_note = ""
    if feedback["crisis"]:
        crisis_note = (
            '<div class="sim-feedback-chain">위기 상황이라 모든 변화가 1.5배로 적용되었어.</div>'
        )

    return (
        f'<div class="sim-feedback-card sim-choice-card-{class_suffix}">'
        f'<span class="sim-choice-badge">{meta["emoji"]} {approach}</span>'
        f'<div class="sim-feedback-title">{feedback["choice_label"]}</div>'
        f'<div class="sim-feedback-body">{feedback["choice_msg"]}</div>'
        f'<div class="sim-feedback-section">'
        f'<div class="sim-feedback-section-label">이 선택의 의미</div>'
        f'<div class="sim-feedback-body">{meta["reflection"]} {feedback["choice_hint"]}</div>'
        f'</div>'
        f'<div class="sim-feedback-section">'
        f'<div class="sim-feedback-section-label">즉시 변화</div>'
        f'<div class="sim-choice-deltas">{effect_chips}</div>'
        f'</div>'
        f'<div class="sim-feedback-section">'
        f'<div class="sim-feedback-section-label">라운드 종료 효과</div>'
        f'<div class="sim-choice-deltas">{growth_chip}</div>'
        f'<div class="sim-feedback-chain">{feedback["growth_msg"]}</div>'
        f'</div>'
        f'{crisis_note}'
        f'{chain_html}'
        f'</div>'
    )


def _set_game_mode(mode: str | None) -> None:
    st.session_state.game_mode = mode
    if mode is None:
        st.query_params.clear()
    else:
        st.query_params["mode"] = mode


def _sync_game_mode_from_query() -> None:
    mode = st.query_params.get("mode")
    if mode in {"typing", "sim", "reading", "pacman"} and st.session_state.game_mode != mode:
        st.session_state.game_mode = mode


# ── Screens: Typing Game ─────────────────────────────────────


def screen_start():
    st.markdown(
        """
        <div style="text-align:center; padding: 10px 0;">
            <h1>🌟 어린왕자</h1>
            <h2>바오밥나무 타이핑 게임</h2>
        </div>
        """,
        unsafe_allow_html=True,
    )

    st.markdown("### 📜 게임 규칙")
    st.markdown(
        """
        - 🌍 소행성 B-612에 바오밥나무가 자라납니다
        - ⌨️ 화면에 표시된 **명언을 타이핑**하여 바오밥을 제거하세요
        - 🌱 빨리 타이핑할수록 **더 높은 점수**를 얻습니다
        - ⏰ 시간이 지나면 바오밥이 **🌱→🌿→🌳** 성장합니다
        - 🌹 어떤 새싹은 타이핑 도중 **장미로 드러나며 문장이 바뀔 수 있습니다**
        - 🌳 성목이 되면 생명이 **-1** 감소합니다
        - 각 레벨의 목표 문제 수를 클리어하면 레벨업!
        - 생명이 0이 되면 게임 오버
        """
    )

    if st.button("🚀 게임 시작", key="start_btn", use_container_width=True):
        st.session_state.last_feedback = []
        st.session_state.typing_notice = None
        g().start()
        st.rerun()

    st.markdown("")
    if st.button("🏠 메뉴로 돌아가기", key="back_menu_start", use_container_width=True):
        st.session_state.typing_notice = None
        _set_game_mode(None)
        st.rerun()


def screen_playing():
    game = g()
    st_autorefresh(interval=1000, key="autorefresh")
    update_notice = game.update()
    if update_notice:
        st.session_state.typing_notice = update_notice
        st.session_state.last_feedback = []

    if game.phase != "playing":
        st.rerun()

    cfg = game.config
    challenge = game.current_challenge

    # ── Status Bar ──
    lives_str = "❤️" * game.lives + "🖤" * (5 - game.lives)
    st.markdown(
        f"""
        <div class="status-bar">
            <span>레벨 {game.level + 1}</span>
            <span>{lives_str}</span>
            <span>⭐ {game.score}점</span>
        </div>
        """,
        unsafe_allow_html=True,
    )

    if challenge is not None:
        notice = st.session_state.typing_notice
        if notice:
            level, message = notice
            if level == "success":
                st.success(message)
            elif level == "warning":
                st.warning(message)
            else:
                st.info(message)
            st.session_state.typing_notice = None

        remaining = challenge.remaining
        total = challenge.time_limit
        ratio = remaining / total
        timer_color = "#4caf50" if ratio > 0.5 else "#ff9800" if ratio > 0.25 else "#f44336"
        level_progress = game.level_clears / cfg["clears_to_next"]

        col_p, col_t = st.columns([3, 1])
        with col_p:
            st.progress(level_progress)
        with col_t:
            st.markdown(
                f'<div style="text-align:right; font-size:13px; color:#888; padding-top:4px;">⏱ {remaining:.1f}s</div>',
                unsafe_allow_html=True,
            )
        st.caption(
            f"클리어: {game.level_clears}/{cfg['clears_to_next']} | 정확도: {game.accuracy * 100:.0f}%"
        )

        st.markdown(
            f'<div class="timer-container"><div class="timer-fill" style="width: {ratio * 100}%; background-color: {timer_color};"></div></div>',
            unsafe_allow_html=True,
        )

        # ── Planet Scene ──
        stage = challenge.growth_stage
        planet_html = render_planet_scene(stage, game.roses_earned)
        st.markdown(f'<div class="planet-scene">{planet_html}</div>', unsafe_allow_html=True)
        stage_message = "위험!" if stage == 2 else "서두르세요!" if stage == 1 else "문장이 바뀔 수 있어요."
        st.markdown(
            f'<div class="baobab-label">{STAGE_LABEL[stage]} — {stage_message}</div>',
            unsafe_allow_html=True,
        )

        # ── Typing Target ──
        feedback = st.session_state.last_feedback
        if feedback:
            chars_html = ""
            for ch, status in feedback:
                display = "&nbsp;" if ch == " " else ch
                chars_html += f'<span class="{status}">{display}</span>'
            target_html = f'<div class="typing-target">{chars_html}</div>'
        else:
            chars_html = ""
            for ch in challenge.text:
                display = "&nbsp;" if ch == " " else ch
                chars_html += f'<span class="pending">{display}</span>'
            target_html = f'<div class="typing-target">{chars_html}</div>'

        st.markdown(target_html, unsafe_allow_html=True)

        # ── Input ──
        with st.form("typing_form", clear_on_submit=True):
            st.text_input(" ", value="", key="typing_input", placeholder="여기에 타이핑 후 Enter...")
            submitted = st.form_submit_button("제출", use_container_width=True)

        if submitted:
            user_val = st.session_state.typing_input
            result = game.check_input(user_val)
            st.session_state.typing_notice = result.get("notice")
            if result["complete"]:
                st.session_state.last_feedback = []
            else:
                st.session_state.last_feedback = result["feedback"]
            st.rerun()

        if game.phase != "playing":
            st.rerun()

        # ── Auto-focus: rerun 후에도 입력창에 커서 유지 ──
        st.components.v1.html(
            """
            <script>
            function tryFocus() {
                var input = window.parent.document.querySelector(
                    'div[data-testid="stForm"] input[type="text"]'
                );
                if (input) {
                    input.focus();
                } else {
                    setTimeout(tryFocus, 100);
                }
            }
            setTimeout(tryFocus, 100);
            </script>
            """,
            height=0,
        )


def screen_quote():
    game = g()
    st.markdown(
        f"""
        <div class="quote-card">
            <h2>🎉 레벨 {game.level + 1} 클리어!</h2>
            <p style="font-size:18px; margin: 24px 0; color: #e0e0e0;">
                {game.quote_text}
            </p>
            <p style="font-size:14px; color: #bbb;">
                총 점수: ⭐ {game.score}점 | 생명: {"❤️" * game.lives}
            </p>
        </div>
        """,
        unsafe_allow_html=True,
    )
    st.markdown("")
    if st.button("➡️ 다음 레벨로", key="next_level", use_container_width=True):
        st.session_state.last_feedback = []
        st.session_state.typing_notice = None
        game.dismiss_quote()
        st.rerun()


def screen_gameover():
    game = g()
    st.markdown(
        f"""
        <div class="quote-card" style="border-color: #888;">
            <h2>💀 게임 오버</h2>
            <p style="font-size:32px; margin: 16px 0; color:#f0f0f0;">⭐ {game.score}점</p>
            <p style="font-size:14px; color:#bbb;">
                레벨 {game.level + 1} | 클리어 {game.challenges_completed}문제
            </p>
            <p style="font-size:16px; margin: 20px 0; color:#e0e0e0; font-style:italic;">
                "{game.gameover_reflection}"
            </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    st.markdown("### 📊 타이핑 통계")
    st.markdown(
        f"""
        <div class="stats-grid">
            <div class="stat-card">
                <div class="value">{game.accuracy * 100:.0f}%</div>
                <div class="label">정확도</div>
            </div>
            <div class="stat-card">
                <div class="value">{game.challenges_completed}</div>
                <div class="label">클리어 문제</div>
            </div>
            <div class="stat-card">
                <div class="value">{game.total_chars_typed}</div>
                <div class="label">총 타이핑 수</div>
            </div>
            <div class="stat-card">
                <div class="value">{game.total_correct_chars}</div>
                <div class="label">정확한 글자</div>
            </div>
        </div>
        """,
        unsafe_allow_html=True,
    )

    st.markdown("")
    col1, col2 = st.columns(2)
    with col1:
        if st.button("🔄 다시 시작", key="restart", use_container_width=True):
            st.session_state.last_feedback = []
            st.session_state.typing_notice = None
            game.start()
            st.rerun()
    with col2:
        if st.button("🏠 메뉴로", key="home_gameover", use_container_width=True):
            st.session_state.typing_notice = None
            game.reset()
            _set_game_mode(None)
            st.rerun()


# ── Screens: Simulation Game ─────────────────────────────────


def screen_sim_start():
    st.markdown(
        """
        <div style="text-align:center; padding: 10px 0;">
            <h1>🌍 내 별 지키기</h1>
            <h2>시뮬레이션</h2>
        </div>
        """,
        unsafe_allow_html=True,
    )

    st.markdown("### 📜 게임 소개")
    st.markdown(
        """
        <div class="sim-guide-grid">
            <div class="sim-guide-card sim-guide-card-face">
                <h4>🔥 직면</h4>
                <p><strong>문제를 바로 다룹니다.</strong><br>바오밥은 크게 줄지만, 마음 에너지 소모가 큽니다.</p>
            </div>
            <div class="sim-guide-card sim-guide-card-tune">
                <h4>🧭 조율</h4>
                <p><strong>문제를 피하지 않고 나눠 다룹니다.</strong><br>효과는 조금 느리지만 에너지를 남기며 버틸 수 있습니다.</p>
            </div>
            <div class="sim-guide-card sim-guide-card-avoid">
                <h4>🌫️ 회피</h4>
                <p><strong>당장은 편합니다.</strong><br>하지만 문제를 건드리지 않아 바오밥이 다시 자랍니다.</p>
            </div>
        </div>
        """,
        unsafe_allow_html=True,
    )
    st.markdown(
        f"""
        어린왕자의 별, 소행성 B-612를 지키는 게임이에요.

        - 선택지마다 **🌳 바오밥 / ⚡ 에너지 / 🌹 장미**가 얼마나 변하는지 미리 표시됩니다.
        - 8번의 상황에서 내 별을 지킬 방법을 선택합니다.
        - 모든 라운드가 끝날 때마다 바오밥은 자동으로 **{PASSIVE_GROWTH_MIN}~{PASSIVE_GROWTH_MAX}개** 자랍니다.
        - 바오밥이 너무 많으면 에너지가 깎이고, 에너지가 너무 낮으면 장미를 돌볼 힘이 부족해집니다.
        - 8번 중 2번은 **위기 상황**이라 변화량이 더 크게 적용됩니다.

        > *"바오밥나무를 제때 뽑지 않으면, 그것은 행성을 뒤덮어 버린단다."*
        """
    )

    if st.button("🚀 시뮬레이션 시작", key="sim_start_btn", use_container_width=True):
        s().start()
        st.rerun()

    st.markdown("")
    if st.button("🏠 메뉴로 돌아가기", key="back_menu_sim_start", use_container_width=True):
        _set_game_mode(None)
        st.rerun()


def _sim_status_bars(sim: SimState) -> None:
    baobab_color = "#4caf50" if sim.baobab <= 2 else "#ff9800" if sim.baobab <= 5 else "#f44336"
    energy_color = "#f44336" if sim.energy <= 2 else "#ff9800" if sim.energy <= 5 else "#4caf50"
    rose_color   = "#f44336" if sim.rose <= 2 else "#ff9800" if sim.rose <= 5 else "#E91E63"

    energy_alert = ""
    if sim.energy <= 2:
        energy_alert = (
            "<div class=\"sim-energy-alert\">"
            "에너지가 많이 낮아요. 지금 직면을 택하면 효과는 크지만 더 크게 지칠 수 있어요. "
            "에너지가 2 아래로 떨어지면 장미를 돌볼 힘도 부족해집니다."
            "</div>"
        )
    elif sim.energy <= 4:
        energy_alert = (
            "<div class=\"sim-energy-alert\">"
            "에너지가 줄어드는 중이에요. 직면은 강력하지만, 조율이 더 지속 가능한 선택일 수 있어요."
            "</div>"
        )

    st.markdown(
        f"""
        <div class="sim-status-panel">
            <div class="sim-status-caption">
                바오밥은 문제의 크기, 에너지는 지금 버틸 수 있는 마음 체력, 장미는 지키고 싶은 소중한 것입니다. 수치는 10점 척도로 보여 줍니다.
            </div>
            <div class="sim-bar-wrap">
                <span class="sim-bar-label">🌳 바오밥</span>
                <div class="sim-bar-track"><div class="sim-bar-fill" style="width:{sim.baobab * 10}%;background:{baobab_color};"></div></div>
                <span class="sim-bar-val">{sim.baobab}/10</span>
            </div>
            <div class="sim-bar-wrap sim-bar-wrap-energy">
                <span class="sim-bar-label">⚡ 에너지</span>
                <div class="sim-bar-track"><div class="sim-bar-fill" style="width:{sim.energy * 10}%;background:{energy_color};"></div></div>
                <span class="sim-bar-val">{sim.energy}/10</span>
            </div>
            <div class="sim-bar-wrap">
                <span class="sim-bar-label">🌹 장미</span>
                <div class="sim-bar-track"><div class="sim-bar-fill" style="width:{sim.rose * 10}%;background:{rose_color};"></div></div>
                <span class="sim-bar-val">{sim.rose}/10</span>
            </div>
            {energy_alert}
        </div>
        """,
        unsafe_allow_html=True,
    )


def screen_sim_event():
    sim = s()

    st.markdown(
        f'<div style="text-align:center; margin-bottom:4px; font-size:14px; color:#888;">'
        f'라운드 {sim.round + 1} / {TOTAL_ROUNDS} &nbsp;|&nbsp; 바오밥 매 라운드 {PASSIVE_GROWTH_MIN}~{PASSIVE_GROWTH_MAX}개 자동 성장</div>',
        unsafe_allow_html=True,
    )
    st.progress((sim.round + 1) / TOTAL_ROUNDS)

    planet_html = render_sim_planet(sim.baobab, sim.energy, sim.rose)
    st.markdown(f'<div class="planet-scene">{planet_html}</div>', unsafe_allow_html=True)
    _sim_status_bars(sim)

    if sim.current_event is None:
        return
    evt = sim.current_event
    is_crisis = evt.get("crisis", False)
    category_emoji = {
        "관계": "🤝", "학업": "📚", "감정": "💭",
        "습관": "🔄", "가족": "👨‍👩‍👧", "진실": "💎",
        "위기": "⚡",
    }
    emoji = category_emoji.get(evt["category"], "❓")

    card_cls = "sim-crisis-card" if is_crisis else "sim-event-card"
    cat_label = f'{emoji} ⚠️ 위기 — 수치 변화 1.5배!' if is_crisis else f'{emoji} {evt["category"]}'

    st.markdown(
        f'<div class="{card_cls}">'
        f'<div class="sim-event-cat">{cat_label}</div>'
        f'<div class="sim-event-text">{evt["text"]}</div>'
        f'<div class="sim-event-help">선택 전 예상 변화량을 보고, 지금 이 상황을 직면할지, 조율할지, 회피할지 판단해 보세요.</div>'
        f'</div>',
        unsafe_allow_html=True,
    )

    for i in range(3):
        ch = evt["choices"][i]
        col_pick, col_info = st.columns([1.15, 4.85], vertical_alignment="center")
        with col_pick:
            choice_label = f"선택 {i + 1}\n{ch['approach']}"
            if st.button(choice_label, key=f"choice_{i}", use_container_width=True, type="primary"):
                sim.choose(i)
                st.rerun()
        with col_info:
            st.markdown(_sim_choice_card(evt, ch, i), unsafe_allow_html=True)
        if i < 2:
            st.markdown('<div class="sim-choice-row-spacer"></div>', unsafe_allow_html=True)

    st.markdown("")
    if st.button("🏠 메뉴로", key="back_menu_sim_event", use_container_width=True):
        sim.reset()
        _set_game_mode(None)
        st.rerun()


def screen_sim_feedback():
    sim = s()

    planet_html = render_sim_planet(sim.baobab, sim.energy, sim.rose)
    st.markdown(f'<div class="planet-scene">{planet_html}</div>', unsafe_allow_html=True)
    _sim_status_bars(sim)

    st.markdown(_sim_feedback_card(sim), unsafe_allow_html=True)

    remaining = TOTAL_ROUNDS - sim.round - 1
    btn_label = f"➡️ 다음 라운드 ({remaining}남음)" if remaining > 0 else "🏁 결과 보기"
    if st.button(btn_label, key="sim_next_round", use_container_width=True):
        sim.next_round()
        st.rerun()


def screen_sim_result():
    sim = s()

    st.markdown(
        f"""
        <div class="quote-card">
            <h2>🌍 시뮬레이션 완료!</h2>
            <p style="font-size:24px; margin: 16px 0; color:#f0f0f0;">{sim.result_title}</p>
            <p style="font-size:14px; color:#bbb; margin-bottom:8px;">선택 패턴: {sim.result_type} 중심</p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    planet_html = render_sim_planet(sim.baobab, sim.energy, sim.rose)
    st.markdown(f'<div class="planet-scene">{planet_html}</div>', unsafe_allow_html=True)
    _sim_status_bars(sim)

    st.markdown(
        f'<div class="sim-result-msg">{sim.result_message}</div>',
        unsafe_allow_html=True,
    )

    c = sim.choice_counts
    st.markdown("### 📊 선택 통계")
    st.markdown(
        f"""
        <div class="stats-grid">
            <div class="stat-card">
                <div class="value">✊ {c[0]}</div>
                <div class="label">직면</div>
            </div>
            <div class="stat-card">
                <div class="value">🧭 {c[1]}</div>
                <div class="label">조율</div>
            </div>
            <div class="stat-card">
                <div class="value">🌫️ {c[2]}</div>
                <div class="label">회피</div>
            </div>
            <div class="stat-card">
                <div class="value">{sim.baobab}/10</div>
                <div class="label">최종 바오밥</div>
            </div>
        </div>
        """,
        unsafe_allow_html=True,
    )

    st.markdown("")
    col1, col2 = st.columns(2)
    with col1:
        if st.button("🔄 다시 하기", key="sim_restart", use_container_width=True):
            s().start()
            st.rerun()
    with col2:
        if st.button("🏠 메뉴로", key="sim_home", use_container_width=True):
            sim.reset()
            _set_game_mode(None)
            st.rerun()


# ── Screens: Reading ────────────────────────────────────────


def screen_reading():
    html = get_reading_html()
    st.components.v1.html(html, height=800, scrolling=True)

    if st.button("🏠 메뉴로 돌아가기", key="back_menu_reading", use_container_width=True):
        _set_game_mode(None)
        st.rerun()


# ── Screens: Pac-Man ──────────────────────────────────────


def screen_pacman():
    html = get_pacman_html()
    st.components.v1.html(html, height=680, scrolling=False)

    if st.button("🏠 메뉴로 돌아가기", key="back_menu_pacman", use_container_width=True):
        _set_game_mode(None)
        st.rerun()


# ── Menu Screen ──────────────────────────────────────────────


def screen_menu():
    _img = pathlib.Path(__file__).parent / "static" / "little_prince.png"
    _im = __import__("PIL.Image", fromlist=["Image"]).open(_img).convert("RGBA")
    _px = _im.load()
    for _x in range(_im.width):
        for _y in range(_im.height):
            _r, _g, _b, _a = _px[_x, _y]
            if _r > 230 and _g > 230 and _b > 230:
                _px[_x, _y] = (_r, _g, _b, 0)
    import io
    _buf = io.BytesIO()
    _im.save(_buf, format="PNG")
    _b64 = base64.b64encode(_buf.getvalue()).decode()
    st.markdown(
        f"""
        <section class="menu-hero">
            <div class="menu-hero-badge">🌟 The Little Prince</div>
            <img class="menu-hero-img" src="data:image/png;base64,{_b64}" alt="어린왕자">
            <h1>어린왕자의 별로 들어가기</h1>
        </section>
        """,
        unsafe_allow_html=True,
    )

    st.markdown("")

    col1, col2 = st.columns(2)
    with col1:
        st.markdown(
            """
            <a class="menu-card-link" href="?mode=typing">
                <div class="menu-card menu-card-typing">
                    <div class="menu-card-top">
                        <div class="menu-icon">⌨️</div>
                        <div style="text-align:center;width:100%">
                            <div class="menu-label">Game 1</div>
                            <h3 style="text-align:center">바오밥 타이핑 게임</h3>
                        </div>
                    </div>
                </div>
            </a>
            """,
            unsafe_allow_html=True,
        )

    with col2:
        st.markdown(
            """
            <a class="menu-card-link" href="?mode=sim">
                <div class="menu-card menu-card-sim">
                    <div class="menu-card-top">
                        <div class="menu-icon">🌍</div>
                        <div style="text-align:center;width:100%">
                            <div class="menu-label">Game 2</div>
                            <h3 style="text-align:center">내 별 지키기</h3>
                        </div>
                    </div>
                </div>
            </a>
            """,
            unsafe_allow_html=True,
        )

    col3, col4 = st.columns(2)
    with col3:
        st.markdown(
            """
            <a class="menu-card-link" href="?mode=reading">
                <div class="menu-card menu-card-reading">
                    <div class="menu-card-top">
                        <div class="menu-icon">📖</div>
                        <div style="text-align:center;width:100%">
                            <div class="menu-label">Reading</div>
                            <h3 style="text-align:center">어린왕자 본문 읽기</h3>
                        </div>
                    </div>
                </div>
            </a>
            """,
            unsafe_allow_html=True,
        )

    with col4:
        st.markdown(
            """
            <a class="menu-card-link" href="?mode=pacman">
                <div class="menu-card menu-card-pacman">
                    <div class="menu-card-top">
                        <div class="menu-icon">🏃</div>
                        <div style="text-align:center;width:100%">
                            <div class="menu-label">Game 3</div>
                            <h3 style="text-align:center">바오밥 미로 탈출</h3>
                        </div>
                    </div>
                </div>
            </a>
            """,
            unsafe_allow_html=True,
        )


# ── Main Router ──────────────────────────────────────────────
_sync_game_mode_from_query()
mode = st.session_state.game_mode

if mode is None:
    screen_menu()

elif mode == "typing":
    phase = g().phase
    if phase == "start":
        screen_start()
    elif phase == "playing":
        screen_playing()
    elif phase == "quote":
        screen_quote()
    elif phase == "gameover":
        screen_gameover()

elif mode == "sim":
    sim_phase = s().phase
    if sim_phase == "start":
        screen_sim_start()
    elif sim_phase == "event":
        screen_sim_event()
    elif sim_phase == "feedback":
        screen_sim_feedback()
    elif sim_phase == "result":
        screen_sim_result()

elif mode == "reading":
    screen_reading()

elif mode == "pacman":
    screen_pacman()
