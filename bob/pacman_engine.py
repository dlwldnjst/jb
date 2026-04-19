"""바오밥 미로 게임 — 정적 파일 서버 URL 제공"""

from reading_engine import get_server_url


def get_pacman_url() -> str:
    return get_server_url() + "/pacman/index.html"
