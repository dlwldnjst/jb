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


def _extract_exports(js: str) -> set[str]:
    """export된 심볼 이름 목록 추출."""
    names = set()
    for m in re.finditer(r"\bexport\s+function\s+(\w+)", js):
        names.add(m.group(1))
    for m in re.finditer(r"\bexport\s+(?:const|let|var)\s+(\w+)", js):
        names.add(m.group(1))
    for m in re.finditer(r"\bexport\s+class\s+(\w+)", js):
        names.add(m.group(1))
    return names


def _extract_imports(js: str) -> list[str]:
    """import된 심볼 이름 목록 추출."""
    names = []
    for m in re.finditer(r"import\s*\{([^}]+)\}\s*from", js):
        for name in m.group(1).split(","):
            name = name.strip()
            if name:
                # handle `as` aliases: take the local name
                parts = name.split(" as ")
                names.append(parts[-1].strip())
    return names


def _strip_imports(js: str) -> str:
    """import 문 제거."""
    js = re.sub(
        r"import\s*\{[^}]*\}\s*from\s*['\"][^'\"]*['\"];?",
        "",
        js,
        flags=re.MULTILINE,
    )
    js = re.sub(r"import\s+['\"][^'\"]*['\"];?", "", js)
    return js


def _strip_exports(js: str) -> str:
    """export 키워드 제거."""
    js = re.sub(r"\bexport\s+function\b", "function", js)
    js = re.sub(r"\bexport\s+(const|let|var)\b", r"\1", js)
    js = re.sub(r"\bexport\s+class\b", "class", js)
    js = re.sub(r"\bexport\s+default\s+", "", js)
    return js


def _wrap_iife(js: str, exported_names: list[str]) -> str:
    """코드를 IIFE로 감싸고 export 심볼을 window에 등록."""
    if not exported_names:
        return f"(function(){{\n{js}\n}})();"

    assignments = "\n".join(
        f"  window.{name} = typeof {name} !== 'undefined' ? {name} : undefined;"
        for name in exported_names
    )
    return f"(function(){{\n{js}\n{assignments}\n}})();"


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

    # 1) 각 pretext 파일을 IIFE로 스코프 분리
    #    - import된 심볼은 window에서 읽도록 지역 변수로 매핑
    #    - export된 심볼은 window에 등록
    pretext_parts = []
    for rel_path in _PRETEXT_FILES:
        js = (STATIC_DIR / rel_path).read_text(encoding="utf-8")

        imported = _extract_imports(js)
        exported = sorted(_extract_exports(js))

        js = _strip_imports(js)
        js = _strip_exports(js)

        # import된 심볼을 window에서 가져오는 지역 선언 추가
        if imported:
            local_decls = "\n".join(
                f"var {name} = window.{name};" for name in imported
            )
            js = local_decls + "\n" + js

        pretext_parts.append(_wrap_iife(js, exported))
    pretext_bundle = "\n".join(pretext_parts)

    # 2) reading.js — import → window 참조로 변환
    reading_js = (STATIC_DIR / "reading.js").read_text(encoding="utf-8")
    reading_imports = _extract_imports(reading_js)
    reading_js = _strip_imports(reading_js)
    if reading_imports:
        local_decls = "\n".join(
            f"var {name} = window.{name};" for name in reading_imports
        )
        reading_js = local_decls + "\n" + reading_js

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
