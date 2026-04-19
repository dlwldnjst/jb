"""어린왕자 바오밧나무 타이핑 게임 - 게임 로직 + 데이터"""

from __future__ import annotations

import random
import time
from dataclasses import dataclass

# ── 타이핑 명언 (따옴표/출처 제거한 순수 텍스트) ─────────────
TYPING_QUOTES: list[str] = [
    "가장 중요한 것은 눈에 보이지 않아",
    "네가 네 장미를 그토록 소중히 여기는 건 그 장미에게 네가 시간을 들였기 때문이야",
    "바오밥나무를 제때 뽑지 않으면 그것은 행성을 뒤덮어 버리고 뚫어 버린단다",
    "사막이 아름다운 것은 어딘가에 우물을 숨기고 있기 때문이야",
    "누군가를 길들인다는 건 눈물을 감수하는 일이야",
    "바르게 본다는 건 마음으로 보는 거야",
    "별들이 아름다운 건 보이지 않는 꽃이 하나 있기 때문이야",
    "내가 살던 별에는 하루에 마흔네 번 해가 떴어",
    "어른들은 숫자를 좋아하지",
    "만약 네가 오후 네 시에 온다면 나는 세 시부터 행복해지기 시작할 거야",
    "사람들은 어디에 있는지도 모르면서 자기가 원하는 것을 찾아",
    "물은 마음에도 좋은 거란다",
    "네 장미가 그토록 소중한 건 네가 그녀에게 시간을 들였기 때문이야",
    "길들인다는 건 서로에게 필요한 존재가 된다는 뜻이야",
    "행성을 청소하는 것은 규칙적인 일이란다",
    "이 별의 장미는 세상에 하나뿐이야",
    "별들 중에서 하나에 내가 웃고 있을 거야",
    "길들여진 것은 영원히 책임져야 해",
]

ROSE_TYPING_QUOTES: list[str] = [
    "이 별의 장미는 세상에 하나뿐이야",
    "네 장미가 그토록 소중한 건 네가 그녀에게 시간을 들였기 때문이야",
    "네가 네 장미를 그토록 소중히 여기는 건 그 장미에게 네가 시간을 들였기 때문이야",
    "별들이 아름다운 건 보이지 않는 꽃이 하나 있기 때문이야",
]

# 인용구 (명언 카드용 — 출처 포함)
QUOTES = [
    '"가장 중요한 것은 눈에 보이지 않아." — 여우',
    '"네가 네 장미를 그토록 소중히 여기는 건 그 장미에게 네가 시간을 들였기 때문이야." — 여우',
    '"바오밥나무를 제때 뽑지 않으면, 그것은 행성을 뒤덮어 버리고 뚫어 버린단다." — 어린왕자',
    '"사막이 아름다운 것은 어딘가에 우물을 숨기고 있기 때문이야." — 어린왕자',
    '"누군가를 길들인다는 건 눈물을 감수하는 일이야." — 여우',
    '"바르게 본다는 건 마음으로 보는 거야." — 여우',
    '"별들이 아름다운 건 보이지 않는 꽃이 하나 있기 때문이야." — 어린왕자',
    '"내가 살던 별에는 하루에 마흔네 번 해가 떴어." — 어린왕자',
    '"어른들은 숫자를 좋아하지." —飞行员',
    '"만약 네가 오후 네 시에 온다면, 나는 세 시부터 행복해지기 시작할 거야." — 여우',
    '"사람들은 어디에 있는지도 모르면서 자기가 원하는 것을 찾아." — 여우',
    '"물은 마음에도 좋은 거란다." — 어린왕자',
    '"네 장미가 그토록 소중한 건 네가 그녀에게 시간을 들였기 때문이야." — 여우',
    '"길들인다는 건 서로에게 필요한 존재가 된다는 뜻이야." — 여우',
    '"행성을 청소하는 것은 규칙적인 일이란다." — 어린왕자',
    '"이 별의 장미는 세상에 하나뿐이야." — 어린왕자',
    '"별들 중에서 하나에 내가 웃고 있을 거야." — 어린왕자',
    '"길들여진 것은 영원히 책임져야 해." — 여우',
]

GAMEOVER_REFLECTIONS = [
    "바오밥나무는 매일 조금씩 제거해야 해. 미루면 안 돼.",
    "소행성을 돌보는 일은 매일의 규칙적인 노력이 필요해.",
    "장미를 지키기엔 너무 많은 나무가 자라버렸네.",
    "다음엔 새싹일 때 빨리 뽑아야 해.",
    "작은 행성도 돌볼 줄 알아야 진짜 어른이 되는 거야.",
]

# ── 레벨 설정 ────────────────────────────────────────────────
# time_limit: 타이핑 제한 시간(초)
# max_length: 이 레벨에서 나올 문장의 최대 길이
# clears_to_next: 다음 레벨로 가려면 클리어해야 할 문제 수
LEVEL_CONFIG: list[dict] = [
    {"time_limit": 20, "max_length": 15, "clears_to_next": 3},
    {"time_limit": 18, "max_length": 20, "clears_to_next": 3},
    {"time_limit": 16, "max_length": 25, "clears_to_next": 4},
    {"time_limit": 14, "max_length": 30, "clears_to_next": 4},
    {"time_limit": 12, "max_length": 35, "clears_to_next": 5},
    {"time_limit": 11, "max_length": 40, "clears_to_next": 5},
    {"time_limit": 10, "max_length": 50, "clears_to_next": 5},
    {"time_limit": 9,  "max_length": 60, "clears_to_next": 6},
]

STAGE_EMOJI = {0: "🌱", 1: "🌿", 2: "🌳"}
STAGE_LABEL = {0: "새싹", 1: "어린나무", 2: "성목"}


@dataclass
class TypingChallenge:
    text: str
    started_at: float
    time_limit: float
    growth_stage: int = 0  # 0=새싹, 1=어린나무, 2=성목
    sprout_kind: str = "baobab"  # baobab | rose
    rose_revealed: bool = False

    @property
    def elapsed(self) -> float:
        return time.time() - self.started_at

    @property
    def remaining(self) -> float:
        return max(0.0, self.time_limit - self.elapsed)

    @property
    def progress_ratio(self) -> float:
        """0.0 ~ 1.0 (시간 경과 비율)"""
        return min(1.0, self.elapsed / self.time_limit)


@dataclass
class GameState:
    score: int = 0
    level: int = 0
    lives: int = 5
    phase: str = "start"  # start, playing, quote, gameover
    quote_text: str = ""
    gameover_reflection: str = ""

    # 현재 챌린지
    current_challenge: TypingChallenge | None = None
    level_clears: int = 0  # 현재 레벨에서 클리어한 문제 수

    # 타이핑 통계
    total_chars_typed: int = 0
    total_correct_chars: int = 0
    challenges_completed: int = 0
    last_challenge_text: str = ""
    roses_earned: int = 0

    # ── helpers ──

    def _now(self) -> float:
        return time.time()

    @property
    def config(self) -> dict:
        idx = min(self.level, len(LEVEL_CONFIG) - 1)
        return LEVEL_CONFIG[idx]

    @property
    def accuracy(self) -> float:
        if self.total_chars_typed == 0:
            return 0.0
        return self.total_correct_chars / self.total_chars_typed

    # ── actions ──

    def start(self) -> None:
        self.score = 0
        self.level = 0
        self.lives = 5
        self.level_clears = 0
        self.phase = "playing"
        self.quote_text = ""
        self.gameover_reflection = ""
        self.current_challenge = None
        self.total_chars_typed = 0
        self.total_correct_chars = 0
        self.challenges_completed = 0
        self.last_challenge_text = ""
        self.roses_earned = 0
        self._new_challenge()

    def _pick_text(self, pool: list[str], max_length: int, exclude: set[str] | None = None) -> str:
        exclude = exclude or set()
        candidates = [q for q in pool if len(q) <= max_length]
        if not candidates:
            candidates = pool
        filtered = [q for q in candidates if q not in exclude]
        if filtered:
            candidates = filtered
        return random.choice(candidates)

    def _new_challenge(self) -> None:
        cfg = self.config
        exclude = {self.last_challenge_text} if self.last_challenge_text else set()
        text = self._pick_text(TYPING_QUOTES, cfg["max_length"], exclude)
        sprout_kind = "rose" if random.random() < 0.18 else "baobab"
        self.current_challenge = TypingChallenge(
            text=text,
            started_at=self._now(),
            time_limit=cfg["time_limit"],
            sprout_kind=sprout_kind,
        )
        self.last_challenge_text = text

    def check_input(self, user_input: str) -> dict:
        """사용자 입력 확인. 반환: {matched: bool, feedback: list[(char, status)]}"""
        if self.current_challenge is None:
            return {"matched": False, "feedback": [], "complete": False}

        target = self.current_challenge.text

        # 정확도 통계 누적
        self.total_chars_typed += len(user_input)
        correct_count = sum(
            1 for i, ch in enumerate(user_input)
            if i < len(target) and ch == target[i]
        )
        self.total_correct_chars += correct_count

        # 실시간 피드백 생성
        feedback = []
        for i, ch in enumerate(target):
            if i < len(user_input):
                if user_input[i] == ch:
                    feedback.append((ch, "correct"))
                else:
                    feedback.append((ch, "wrong"))
            else:
                feedback.append((ch, "pending"))

        if user_input == target:
            self._on_correct()
            return {
                "matched": True,
                "feedback": feedback,
                "complete": True,
                "notice": None,
            }

        return {"matched": False, "feedback": feedback, "complete": False, "notice": None}

    def _on_correct(self) -> None:
        challenge = self.current_challenge
        if challenge is None:
            return

        # 성장 단계에 따른 점수
        stage = challenge.growth_stage
        if stage == 0:
            pts = 10
        elif stage == 1:
            pts = 7
        else:
            pts = 4

        # 남은 시간 보너스
        remaining = challenge.remaining
        time_bonus = int(remaining * 2)
        pts += time_bonus

        self.score += pts
        self.level_clears += 1
        self.challenges_completed += 1

        # 레벨 클리어 체크
        if self.level_clears >= self.config["clears_to_next"]:
            self.level_clear()
        else:
            self._new_challenge()

    def _reveal_rose(self) -> tuple[str, str] | None:
        challenge = self.current_challenge
        if challenge is None or challenge.rose_revealed:
            return None

        rose_text = self._pick_text(
            ROSE_TYPING_QUOTES,
            self.config["max_length"],
            {challenge.text, self.last_challenge_text},
        )
        challenge.text = rose_text
        challenge.rose_revealed = True
        challenge.sprout_kind = "baobab"
        self.roses_earned += 1
        return ("info", "새싹이 장미로 드러났습니다. 문장이 바뀌었습니다.")

    def update(self) -> tuple[str, str] | None:
        """시간 경과에 따른 바오밥 성장 처리"""
        if self.phase != "playing" or self.current_challenge is None:
            return None

        challenge = self.current_challenge
        progress = challenge.progress_ratio

        # 성장 단계 계산
        new_stage = 0
        if progress >= 0.66:
            new_stage = 2
        elif progress >= 0.33:
            new_stage = 1

        old_stage = challenge.growth_stage
        challenge.growth_stage = new_stage

        # 일부 새싹은 장미로 드러나며, 이때 목표 문장이 중간에 바뀐다.
        if old_stage == 0 and new_stage >= 1 and challenge.sprout_kind == "rose":
            return self._reveal_rose()

        if old_stage == 0 and new_stage >= 1:
            challenge.sprout_kind = "baobab"

        # 성목 도달 → 생명 감소
        if new_stage == 2 and old_stage < 2:
            self.lives -= 1
            if self.lives <= 0:
                self.game_over()
                return None

        # 시간 초과 처리 (남은 시간 0)
        if challenge.remaining <= 0:
            # 이미 성목에서 생명 깎였으므로 새 문제 출제
            self._new_challenge()
        return None

    def level_clear(self) -> None:
        self.phase = "quote"
        idx = self.level % len(QUOTES)
        self.quote_text = QUOTES[idx]

    def dismiss_quote(self) -> None:
        self.level += 1
        self.level_clears = 0
        self.phase = "playing"
        self._new_challenge()

    def game_over(self) -> None:
        self.phase = "gameover"
        self.gameover_reflection = random.choice(GAMEOVER_REFLECTIONS)

    def reset(self) -> None:
        self.phase = "start"
        self.current_challenge = None
