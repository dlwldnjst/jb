"""정적 파일을 self-contained HTML로 번들 — Streamlit Cloud 배포용"""

import base64
import functools
import re
from pathlib import Path

STATIC_DIR = Path(__file__).parent / "static"

# pretext 의존성 순서
_PRETEXT_FILES = [
    "pretext/generated/bidi-data.js",
    "pretext/analysis.js",
    "pretext/measurement.js",
    "pretext/bidi.js",
    "pretext/line-text.js",
    "pretext/line-break.js",
    "pretext/layout.js",
    "pretext/rich-inline.js",
]


def _strip_import_export(js: str) -> str:
    """import / export 키워드를 제거해 ES 모듈 → 일반 스크립트로 변환."""
    # import { ... } from '...' (multi-line 포함)
    js = re.sub(
        r"import\s*\{[^}]*\}\s*from\s*['\"][^'\"]*['\"];?",
        "",
        js,
        flags=re.MULTILINE,
    )
    # import '...'
    js = re.sub(r"import\s+['\"][^'\"]*['\"];?", "", js)
    # export function → function
    js = re.sub(r"\bexport\s+function\b", "function", js)
    # export const → const
    js = re.sub(r"\bexport\s+const\b", "const", js)
    # export let / export var
    js = re.sub(r"\bexport\s+(let|var)\b", r"\1", js)
    # export class
    js = re.sub(r"\bexport\s+class\b", "class", js)
    # export default
    js = re.sub(r"\bexport\s+default\s+", "", js)
    return js


@functools.lru_cache(maxsize=1)
def get_pacman_html() -> str:
    """pacman/index.html + game.js → self-contained HTML."""
    html = (STATIC_DIR / "pacman" / "index.html").read_text(encoding="utf-8")
    game_js = (STATIC_DIR / "pacman" / "game.js").read_text(encoding="utf-8")
    html = html.replace(
        '<script src="game.js"></script>',
        f"<script>{game_js}</script>",
    )
    return html


@functools.lru_cache(maxsize=1)
def get_reading_html() -> str:
    """reading.html + pretext libs + reading.js + fox.png → self-contained HTML."""
    html = (STATIC_DIR / "reading.html").read_text(encoding="utf-8")

    # 1) 번들링된 pretext 라이브러리
    pretext_parts = []
    for rel_path in _PRETEXT_FILES:
        js = (STATIC_DIR / rel_path).read_text(encoding="utf-8")
        pretext_parts.append(_strip_import_export(js))
    pretext_bundle = "\n".join(pretext_parts)

    # 2) reading.js — import 제거
    reading_js = (STATIC_DIR / "reading.js").read_text(encoding="utf-8")
    reading_js = _strip_import_export(reading_js)

    # 3) fox.png → base64 데이터 URI
    fox_png = (STATIC_DIR / "fox.png").read_bytes()
    fox_b64 = base64.b64encode(fox_png).decode()
    fox_data_uri = f"data:image/png;base64,{fox_b64}"
    reading_js = reading_js.replace("'fox.png'", f"'{fox_data_uri}'")

    # 4) <script type="module" src="reading.js"></script> 치환
    html = html.replace(
        '<script type="module" src="reading.js"></script>',
        f"<script>{pretext_bundle}</script>\n<script>{reading_js}</script>",
    )

    return html
