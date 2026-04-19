"""어린왕자 내 별 지키기 시뮬레이션 - 게임 로직 + 데이터

핵심 메커니즘:
  - 매 라운드 바오밥 자동 성장 (+1~2): 가만히 있어도 자라니 적극 관리해야 함
  - 직면/조율/회피의 차이를 선택 전부터 확인할 수 있음
  - 상태 연쇄: baobab>7 → energy-1, energy<3 → rose-1
  - 위기 이벤트: 수치 변화가 더 크고, 에너지 소모도 더 직접적으로 체감됨
"""

from __future__ import annotations

import random
from dataclasses import dataclass, field

TOTAL_ROUNDS = 8
PASSIVE_GROWTH_MIN = 1
PASSIVE_GROWTH_MAX = 2

APPROACH_ORDER = ("직면", "조율", "회피")
APPROACH_META = {
    "직면": {
        "emoji": "🔥",
        "summary": "문제를 바로 건드립니다. 바오밥은 크게 줄지만 에너지 소모가 큽니다.",
        "cost": "에너지 소모 큼",
        "reflection": "문제를 정면으로 다뤘습니다.",
    },
    "조율": {
        "emoji": "🧭",
        "summary": "문제를 피하지 않고 감당 가능한 크기로 나눠 다룹니다.",
        "cost": "에너지 소모 중간",
        "reflection": "문제를 피하지 않되, 지속 가능한 방식으로 다뤘습니다.",
    },
    "회피": {
        "emoji": "🌫️",
        "summary": "당장은 편하지만 핵심 문제를 남겨 바오밥이 다시 자랍니다.",
        "cost": "당장은 편함",
        "reflection": "불편함을 잠시 피했지만 문제는 남았습니다.",
    },
}


def _choice(
    label: str,
    baobab: int,
    energy: int,
    rose: int,
    msg: str,
    approach: str,
    hint: str,
) -> dict:
    return {
        "label": label,
        "baobab": baobab,
        "energy": energy,
        "rose": rose,
        "msg": msg,
        "approach": approach,
        "hint": hint,
    }


def _to_ten_scale_delta(value: float) -> int:
    amount = abs(value)
    if amount == 0:
        return 0
    if amount <= 2:
        level = 1
    elif amount <= 6:
        level = 2
    else:
        level = 3
    return level if value > 0 else -level


def get_choice_effects(event: dict, choice: dict) -> dict[str, int]:
    mult = 1.5 if event.get("crisis") else 1.0
    return {
        "baobab": _to_ten_scale_delta(choice["baobab"] * mult),
        "energy": _to_ten_scale_delta(choice["energy"] * mult),
        "rose": _to_ten_scale_delta(choice["rose"] * mult),
    }


def get_approach_index(approach: str) -> int:
    return APPROACH_ORDER.index(approach)


def _pattern_message(choice_counts: list[int]) -> str:
    face, tune, avoid = choice_counts
    if face >= 5:
        return "어려움을 피하지 않는 힘이 컸어요. 다만 에너지 소모도 함께 관리해야 합니다."
    if avoid >= 4:
        return "당장 편한 선택이 많았어요. 그만큼 바오밥이 조용히 자라기 쉬웠습니다."
    if tune >= 4:
        return "감당 가능한 크기로 문제를 나눠 다루려는 경향이 뚜렷했어요."
    return "한 가지 방식에 치우치지 않고 상황마다 다른 선택을 시도했어요."


# ── 상황 이벤트 데이터 ─────────────────────────────────────────
EVENTS: list[dict] = [
    {
        "text": "친구가 자꾸 거짓말을 하고 있어. 관계가 예전 같지 않아.",
        "category": "관계",
        "crisis": False,
        "choices": [
            _choice(
                "지금 바로 만나 왜 그랬는지 끝까지 묻기",
                -8,
                -6,
                5,
                "대화로 깊이 들어갔어. 진실은 가까워졌지만 마음 에너지가 크게 소모됐어.",
                "직면",
                "문제를 바로 꺼내지만 감정 소모가 큽니다.",
            ),
            _choice(
                "편지로 내 감정을 정리해 차분히 전하기",
                -3,
                -1,
                3,
                "차분하게 마음을 전했어. 속도는 느리지만 관계를 다룰 실마리가 생겼어.",
                "조율",
                "문제를 피하지 않고, 감당 가능한 방식으로 다룹니다.",
            ),
            _choice(
                "괜히 피곤하니 그냥 모른 척 넘어가기",
                10,
                2,
                -6,
                "당장은 편했어. 하지만 관계의 바오밥이 더 깊게 뿌리내렸어.",
                "회피",
                "당장은 편하지만 문제는 남고 더 자랍니다.",
            ),
        ],
    },
    {
        "text": "과제가 밀려 있어. 오늘 안 하면 큰일 날 것 같아.",
        "category": "학업",
        "crisis": False,
        "choices": [
            _choice(
                "오늘 끝낼 분량을 정하고 무조건 마무리하기",
                -10,
                -8,
                3,
                "과제는 끝냈지만 에너지가 크게 깎였어. 오늘은 버텼지만 오래 가긴 힘들어.",
                "직면",
                "문제를 바로 줄이지만 에너지를 많이 씁니다.",
            ),
            _choice(
                "가장 급한 것부터 하고 나머지 일정표 세우기",
                -5,
                -2,
                2,
                "완벽하진 않지만 우선순위를 세웠어. 불안이 줄고 계속 갈 힘도 남았어.",
                "조율",
                "핵심을 놓치지 않으면서도 버틸 힘을 남깁니다.",
            ),
            _choice(
                "오늘은 쉬고 내일의 나에게 맡기기",
                8,
                3,
                -4,
                "쉬긴 했지만 마음의 짐이 더 커졌어. 미룬 만큼 바오밥이 자랐어.",
                "회피",
                "당장 숨은 돌리지만 문제는 더 커집니다.",
            ),
        ],
    },
    {
        "text": "누군가에게 서운한 감정이 계속 쌓이고 있어.",
        "category": "감정",
        "crisis": False,
        "choices": [
            _choice(
                "서운했던 일을 정리해서 직접 말하기",
                -7,
                -5,
                -2,
                "하고 싶은 말을 꺼냈어. 감정은 건드렸지만 에너지가 많이 들었고 분위기도 흔들렸어.",
                "직면",
                "묵은 감정을 바로 다루지만 에너지 소모가 큽니다.",
            ),
            _choice(
                "일기와 메모로 감정을 정리한 뒤 천천히 이야기하기",
                -3,
                2,
                4,
                "감정을 먼저 정리했어. 문제를 피하지 않으면서도 내 마음을 지킬 수 있었어.",
                "조율",
                "감정을 정돈해 지속 가능한 방식으로 접근합니다.",
            ),
            _choice(
                "운동이나 다른 일로 잊어버리려 하기",
                4,
                3,
                -2,
                "몸은 잠깐 가벼워졌지만 서운함은 그대로 남았어. 바오밥이 작게 자랐어.",
                "회피",
                "기분 전환은 되지만 핵심 감정은 남습니다.",
            ),
        ],
    },
    {
        "text": "매일 밤늦게 스마트폰을 보는 습관이 생겼어.",
        "category": "습관",
        "crisis": False,
        "choices": [
            _choice(
                "오늘부터 폰을 침대 밖에 두고 자기",
                -8,
                -4,
                3,
                "습관을 강하게 끊었어. 효과는 컸지만 의지와 에너지를 꽤 썼어.",
                "직면",
                "습관을 바로 끊지만 버티는 힘이 많이 듭니다.",
            ),
            _choice(
                "사용 시간을 30분 줄이고 알람을 걸기",
                -3,
                -1,
                1,
                "조금 덜 보게 됐어. 바오밥은 천천히 줄고, 에너지도 크게 무너지지 않았어.",
                "조율",
                "완전히 끊지 않아도 방향을 바꾸는 선택입니다.",
            ),
            _choice(
                "스트레스 푸는 시간이라며 계속 보기",
                8,
                1,
                -3,
                "합리화하는 동안 습관이 굳어졌어. 당장은 편했지만 바오밥이 자랐어.",
                "회피",
                "짧은 위안은 주지만 문제를 남깁니다.",
            ),
        ],
    },
    {
        "text": "가족과의 대화가 점점 줄어들고 있어.",
        "category": "가족",
        "crisis": False,
        "choices": [
            _choice(
                "오늘 저녁 시간을 비워 가족과 길게 이야기하기",
                -6,
                -3,
                7,
                "시간을 내서 마주 앉았어. 에너지는 들었지만 장미가 크게 살아났어.",
                "직면",
                "관계를 직접 돌보는 대신 에너지가 듭니다.",
            ),
            _choice(
                "짧은 안부와 사진으로 대화의 문부터 열기",
                -1,
                0,
                3,
                "작은 연결을 시작했어. 근본 해결은 아니지만 관계가 다시 움직이기 시작했어.",
                "조율",
                "부담을 줄여 관계 회복의 첫 단추를 채웁니다.",
            ),
            _choice(
                "바쁘다는 이유로 또 미루기",
                9,
                1,
                -7,
                "당장은 편했지만 관계의 거리가 더 벌어졌어. 장미가 외로워해.",
                "회피",
                "불편한 시간을 피하는 만큼 바오밥이 자랍니다.",
            ),
        ],
    },
    {
        "text": "내 마음속 진실을 외면하고 있는 것 같아.",
        "category": "진실",
        "crisis": False,
        "choices": [
            _choice(
                "솔직한 질문을 적고 내 답을 끝까지 써보기",
                -8,
                -4,
                8,
                "아프지만 진실을 붙잡았어. 에너지는 소모됐지만 장미가 크게 살아났어.",
                "직면",
                "내면을 바로 마주하는 만큼 감정소모가 큽니다.",
            ),
            _choice(
                "명상이나 산책으로 마음을 가라앉힌 뒤 하나씩 보기",
                -3,
                2,
                3,
                "천천히 마음을 들여다봤어. 문제를 피하지 않으면서도 내 호흡을 지켰어.",
                "조율",
                "진실을 너무 세게 건드리지 않고 접근합니다.",
            ),
            _choice(
                "생각하기 싫으니 다른 자극으로 덮어두기",
                10,
                1,
                -7,
                "외면한 질문이 더 커졌어. 바오밥이 자라고 장미는 시들기 시작했어.",
                "회피",
                "질문을 미루는 만큼 바오밥이 커집니다.",
            ),
        ],
    },
    {
        "text": "새로운 사람이 다가오는데, 마음의 문을 열기 두려워.",
        "category": "관계",
        "crisis": False,
        "choices": [
            _choice(
                "두려워도 내 마음을 먼저 솔직하게 말하기",
                -5,
                -5,
                8,
                "용기를 냈어. 장미는 활짝 피었지만 에너지가 크게 소모됐어.",
                "직면",
                "관계를 바로 열지만 심리적 부담이 큽니다.",
            ),
            _choice(
                "편안한 장소에서 천천히 서로를 알아가기",
                -2,
                -1,
                3,
                "급하게 열지 않았어. 부담을 줄이며 관계를 앞으로 움직였어.",
                "조율",
                "속도를 조절해 관계를 다루는 선택입니다.",
            ),
            _choice(
                "괜히 피곤하니 사람을 피하기",
                7,
                2,
                -8,
                "당장은 편했지만 외로움이 남았어. 장미가 시들고 바오밥이 자랐어.",
                "회피",
                "불편을 피하는 만큼 관계 문제는 쌓입니다.",
            ),
        ],
    },
    {
        "text": "중요한 시험이 일주일 남았어. 아직 준비가 덜 됐어.",
        "category": "학업",
        "crisis": False,
        "choices": [
            _choice(
                "오늘부터 바로 집중 계획을 실행하기",
                -9,
                -7,
                4,
                "불안을 줄이기 위해 바로 달렸어. 바오밥은 줄었지만 에너지가 크게 깎였어.",
                "직면",
                "문제를 크게 줄이지만 오래 버티긴 어렵습니다.",
            ),
            _choice(
                "하루 공부량을 정하고 꾸준히 쌓기",
                -4,
                -2,
                3,
                "천천히라도 확실하게 움직였어. 에너지를 남기며 불안을 줄였어.",
                "조율",
                "속도보다 지속 가능성을 택한 선택입니다.",
            ),
            _choice(
                "오늘은 쉬고 내일부터 하기로 미루기",
                9,
                3,
                -5,
                "잠깐은 편해졌지만 불안이 더 자랐어. 바오밥이 커졌어.",
                "회피",
                "당장 쉬는 대신 미래 부담이 커집니다.",
            ),
        ],
    },
    {
        "text": "운동을 전혀 안 한 지 한 달이 넘었어.",
        "category": "습관",
        "crisis": False,
        "choices": [
            _choice(
                "오늘 바로 운동 계획을 세우고 몸을 움직이기",
                -5,
                -4,
                2,
                "몸을 억지로라도 움직였어. 시작 장벽을 넘는 데 에너지가 꽤 들었어.",
                "직면",
                "미뤄 둔 습관을 바로 건드리는 선택입니다.",
            ),
            _choice(
                "스트레칭 10분부터 가볍게 시작하기",
                -2,
                2,
                1,
                "가볍지만 방향은 바뀌었어. 버틸 힘을 남기며 습관을 움직였어.",
                "조율",
                "작게 시작해도 문제를 다루는 방식입니다.",
            ),
            _choice(
                "피곤하니까 더 쉬기로 하기",
                7,
                -3,
                -2,
                "쉬고 싶었던 마음을 따라갔어. 하지만 몸은 더 무거워지고 바오밥이 자랐어.",
                "회피",
                "편해 보이지만 장기적으로 더 버거워집니다.",
            ),
        ],
    },
    {
        "text": "내가 진짜 원하는 게 뭔지 모르겠어.",
        "category": "진실",
        "crisis": False,
        "choices": [
            _choice(
                "하루를 비워 내 질문에만 집중하기",
                -7,
                -4,
                9,
                "크게 멈춰 서서 내 마음을 봤어. 에너지는 들었지만 장미가 환해졌어.",
                "직면",
                "나를 바로 들여다보는 만큼 심리적 소모가 있습니다.",
            ),
            _choice(
                "좋아하는 것과 싫은 것을 하나씩 적어보기",
                -3,
                1,
                3,
                "작게 시작했지만 분명히 앞으로 나아갔어. 내 마음이 조금 선명해졌어.",
                "조율",
                "질문을 감당 가능한 크기로 잘게 나눕니다.",
            ),
            _choice(
                "그냥 대충 살자며 질문을 덮어두기",
                9,
                2,
                -8,
                "질문을 미뤘어. 당장은 가벼워 보여도 장미는 더 시들고 있어.",
                "회피",
                "핵심 질문을 남겨 두는 선택입니다.",
            ),
        ],
    },
    {
        "text": "장미가 시들기 시작했어! 소행성에 무언가 잘못되고 있어.",
        "category": "위기",
        "crisis": True,
        "choices": [
            _choice(
                "원인을 끝까지 추적해서 바로 고치기",
                -10,
                -7,
                9,
                "원인을 끝까지 추적했어. 위기를 바로 다뤄 장미는 살아났지만 에너지가 크게 소모됐어.",
                "직면",
                "위기의 원인을 바로 건드리는 강한 선택입니다.",
            ),
            _choice(
                "장미를 돌보며 원인 후보를 하나씩 정리하기",
                -3,
                -2,
                4,
                "장미를 지키면서 원인도 좁혀 갔어. 느리지만 무너지지 않는 방식이었어.",
                "조율",
                "위기 속에서도 에너지를 남기며 해결을 시도합니다.",
            ),
            _choice(
                "조금만 더 버티자며 상황을 미루기",
                6,
                1,
                -15,
                "버티기만 했어. 가장 소중한 장미가 크게 시들었고 바오밥도 자랐어.",
                "회피",
                "위기에서의 회피는 더 큰 손실을 부릅니다.",
            ),
        ],
    },
    {
        "text": "바오밥 뿌리가 행성을 뚫고 있어! 당장 뽑지 않으면 폭발해.",
        "category": "위기",
        "crisis": True,
        "choices": [
            _choice(
                "밤새 뿌리째 뽑아버리기",
                -15,
                -10,
                -3,
                "바오밥은 크게 줄었지만 에너지가 거의 바닥났어. 위기를 막는 데 모든 힘을 썼어.",
                "직면",
                "즉시 효과는 크지만 에너지 소모가 가장 큽니다.",
            ),
            _choice(
                "구역을 나눠 뿌리를 조금씩 제거하기",
                -4,
                -4,
                1,
                "속도를 조절하며 뿌리를 잘라냈어. 시간이 걸렸지만 무너지지 않았어.",
                "조율",
                "위기를 다루되 다음 행동을 위한 힘을 남깁니다.",
            ),
            _choice(
                "너무 크다며 포기하기",
                12,
                2,
                -8,
                "포기한 순간 바오밥이 더 깊이 파고들었어. 장미도 위태로워졌어.",
                "회피",
                "위기를 놓아버리는 만큼 손실이 커집니다.",
            ),
        ],
    },
]


@dataclass
class SimState:
    phase: str = "start"          # start → event → feedback → result
    round: int = 0
    baobab: int = 1               # 0~10 (낮을수록 좋음)
    energy: int = 8               # 0~10 (높을수록 좋음)
    rose: int = 7                 # 0~10 (높을수록 좋음)
    events: list[dict] = field(default_factory=list)
    current_event: dict | None = None
    last_feedback: dict = field(default_factory=dict)
    choice_counts: list[int] = field(default_factory=lambda: [0, 0, 0])
    round_log: list[str] = field(default_factory=list)

    def start(self) -> None:
        """위기 2개 + 일반 6개 랜덤 선택, 상태 초기화"""
        normal = [e for e in EVENTS if not e.get("crisis")]
        crisis = [e for e in EVENTS if e.get("crisis")]
        chosen = random.sample(normal, 6) + random.sample(crisis, 2)
        random.shuffle(chosen)
        self.events = chosen
        self.round = 0
        self.baobab = 1
        self.energy = 8
        self.rose = 7
        self.choice_counts = [0, 0, 0]
        self.last_feedback = {}
        self.round_log = []
        self.current_event = self.events[0]
        self.phase = "event"

    def choose(self, idx: int) -> None:
        """선택 적용 → 자동 성장 → 연쇄 효과 → phase=feedback"""
        if self.current_event is None:
            return

        event = self.current_event
        choice = event["choices"][idx]
        effects = get_choice_effects(event, choice)

        self.baobab = max(0, min(100, self.baobab + effects["baobab"]))
        self.energy = max(0, min(100, self.energy + effects["energy"]))
        self.rose = max(0, min(100, self.rose + effects["rose"]))

        passive_growth = random.randint(PASSIVE_GROWTH_MIN, PASSIVE_GROWTH_MAX)
        old_baobab = self.baobab
        self.baobab = min(100, self.baobab + passive_growth)
        growth = self.baobab - old_baobab

        chain_effects = []
        chain_msgs = []
        if self.baobab > 7:
            self.energy = max(0, self.energy - 1)
            chain_effects.append({"label": "바오밥 압박", "resource": "energy", "value": -1})
            chain_msgs.append("바오밥이 너무 많아 마음 에너지가 더 깎였어.")
        if self.energy < 3:
            self.rose = max(0, self.rose - 1)
            chain_effects.append({"label": "돌볼 힘 부족", "resource": "rose", "value": -1})
            chain_msgs.append("에너지가 너무 낮아 장미를 돌볼 힘이 부족했어.")

        approach = choice["approach"]
        approach_idx = get_approach_index(approach)
        self.choice_counts[approach_idx] += 1

        self.last_feedback = {
            "approach": approach,
            "approach_meta": APPROACH_META[approach],
            "choice_label": choice["label"],
            "choice_msg": choice["msg"],
            "choice_hint": choice["hint"],
            "effects": effects,
            "growth": growth,
            "growth_msg": f"라운드가 끝나면서 바오밥이 {growth}개 자랐어.",
            "chain_effects": chain_effects,
            "chain_msgs": chain_msgs,
            "crisis": event.get("crisis", False),
        }

        self.phase = "feedback"

    def next_round(self) -> None:
        """다음 라운드 로드 또는 phase=result"""
        self.round += 1
        if self.round >= TOTAL_ROUNDS:
            self.phase = "result"
        else:
            self.current_event = self.events[self.round]
            self.phase = "event"

    def reset(self) -> None:
        self.phase = "start"
        self.current_event = None
        self.events = []
        self.last_feedback = {}
        self.round_log = []

    @property
    def result_type(self) -> str:
        face, tune, avoid = self.choice_counts
        if face >= 5:
            return "직면"
        if avoid >= 4:
            return "회피"
        if tune >= 4:
            return "조율"
        return "균형"

    @property
    def result_title(self) -> str:
        if self.baobab <= 1:
            return "완벽한 소행성 관리자!"
        if self.baobab <= 3:
            return "성실한 별지기"
        if self.baobab <= 5:
            return "노력하는 여행자"
        if self.baobab <= 7:
            return "방심한 별의 주인"
        return "바오밥에 뒤덮인 소행성"

    @property
    def result_message(self) -> str:
        pattern = _pattern_message(self.choice_counts)
        if self.baobab <= 1:
            return (
                "당신의 소행성은 매우 안정적이에요. "
                "바오밥은 거의 없고 장미도 잘 버티고 있어요. "
                + pattern
            )
        if self.baobab <= 3:
            return (
                "비교적 깨끗한 소행성이에요. "
                "가끔 놓친 바오밥이 있지만 전반적으로 잘 돌봤어요. "
                + pattern
            )
        if self.baobab <= 5:
            return (
                "소행성에 바오밥이 꽤 자라났어요. "
                "문제를 다뤘지만 몇 번은 놓치거나 미룬 결과가 남아 있어요. "
                + pattern
            )
        if self.baobab <= 7:
            return (
                "바오밥이 소행성을 많이 뒤덮었어요. "
                "불편한 문제를 미룬 장면들이 쌓여 장미도 버거워졌어요. "
                + pattern
            )
        return (
            "소행성이 바오밥에 거의 덮였어요. "
            "그래도 지금부터 하나씩 뽑기 시작하면 다시 돌릴 수 있어요. "
            + pattern
        )
