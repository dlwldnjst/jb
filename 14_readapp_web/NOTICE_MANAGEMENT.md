# 공지사항 관리 가이드

## 개요

「낭독하다」 앱의 공지사항은 백엔드 서버에서 관리되며, JSON 파일을 통해 쉽게 추가, 수정, 삭제할 수 있습니다. 앱을 업데이트하지 않고도 공지사항을 변경할 수 있습니다.

## 공지사항 데이터 위치

공지사항 데이터는 다음 파일에 저장됩니다:

```
/Users/emile/Desktop/coding/06_readapp/data/notices.json
```

## 공지사항 구조

각 공지사항은 다음과 같은 구조를 가집니다:

```json
{
  "id": "고유 ID (문자열)",
  "date": "날짜 (예: 2025.12.20)",
  "title": {
    "ko": "한국어 제목",
    "en": "English Title"
  },
  "content": {
    "ko": "한국어 내용\n• 줄바꿈은 \\n 사용",
    "en": "English content\n• Use \\n for line breaks"
  },
  "type": "update | upcoming | announcement"
}
```

### 필드 설명

- **id**: 공지사항의 고유 식별자 (중복되지 않아야 함)
- **date**: 공지사항 날짜 (형식: YYYY.MM.DD)
- **title**: 다국어 제목
  - `ko`: 한국어 제목
  - `en`: 영어 제목
- **content**: 다국어 내용
  - `ko`: 한국어 내용
  - `en`: 영어 내용
  - 줄바꿈은 `\n` 사용
  - 불릿 포인트는 `•` 사용
- **type**: 공지사항 유형
  - `update`: 업데이트 공지
  - `upcoming`: 예정 사항
  - `announcement`: 일반 공지

## 공지사항 관리 방법

### 방법 1: JSON 파일 직접 수정 (권장)

1. `data/notices.json` 파일을 텍스트 에디터로 엽니다.
2. 공지사항을 추가, 수정, 또는 삭제합니다.
3. 파일을 저장합니다.
4. 백엔드 서버를 재시작하거나, 앱에서 공지사항 화면을 새로고침합니다.

#### 공지사항 추가 예시

```json
[
  {
    "id": "3",
    "date": "2025.12.25",
    "title": {
      "ko": "크리스마스 이벤트",
      "en": "Christmas Event"
    },
    "content": {
      "ko": "• 크리스마스 특별 이벤트가 진행됩니다.\n• 기간: 12월 25일 ~ 12월 31일",
      "en": "• Christmas special event is running.\n• Period: Dec 25 ~ Dec 31"
    },
    "type": "announcement"
  },
  ... (기존 공지사항들)
]
```

**주의사항:**
- 새 공지사항은 배열의 **맨 앞**에 추가하세요 (최신 공지가 위에 표시됨)
- JSON 문법을 정확히 지켜야 합니다 (쉼표, 따옴표 등)
- ID는 중복되지 않도록 주의하세요

### 방법 2: API를 통한 관리 (고급)

백엔드 API를 직접 호출하여 공지사항을 관리할 수 있습니다.

#### 공지사항 조회

```bash
curl http://localhost:8000/api/notices/
```

#### 공지사항 추가

```bash
curl -X POST http://localhost:8000/api/notices/ \
  -H "Content-Type: application/json" \
  -d '{
    "id": "3",
    "date": "2025.12.25",
    "title": {
      "ko": "새 공지사항",
      "en": "New Notice"
    },
    "content": {
      "ko": "내용",
      "en": "Content"
    },
    "type": "announcement"
  }'
```

#### 공지사항 수정

```bash
curl -X PUT http://localhost:8000/api/notices/3 \
  -H "Content-Type: application/json" \
  -d '{
    "date": "2025.12.26",
    "title": {
      "ko": "수정된 제목",
      "en": "Updated Title"
    },
    "content": {
      "ko": "수정된 내용",
      "en": "Updated Content"
    },
    "type": "update"
  }'
```

#### 공지사항 삭제

```bash
curl -X DELETE http://localhost:8000/api/notices/3
```

## 다국어 지원

공지사항은 한국어(ko)와 영어(en)를 지원합니다. 사용자가 앱 설정에서 선택한 언어에 따라 해당 언어의 제목과 내용이 표시됩니다.

## 문제 해결

### 공지사항이 앱에 표시되지 않는 경우

1. `data/notices.json` 파일이 올바른 JSON 형식인지 확인하세요.
2. 백엔드 서버가 실행 중인지 확인하세요.
3. 백엔드 서버를 재시작해보세요.
4. 앱에서 공지사항 화면을 다시 열어보세요.

### JSON 문법 오류

JSON 문법 검증 도구를 사용하여 파일이 올바른지 확인할 수 있습니다:
- https://jsonlint.com/
- VS Code의 JSON 검증 기능

## 예시 공지사항

```json
[
  {
    "id": "1",
    "date": "2025.12.20",
    "title": {
      "ko": "v1.1.0 업데이트 안내",
      "en": "v1.1.0 Update Notice"
    },
    "content": {
      "ko": "• 서버 측 데이터 보관 기능이 추가되었습니다.\n• STT 정확도가 향상되었습니다.\n• OCR 및 독서 토론 기능 백엔드 준비 중",
      "en": "• Server-side data storage feature added\n• STT accuracy improved\n• OCR and reading discussion features in preparation"
    },
    "type": "update"
  },
  {
    "id": "2",
    "date": "2025.12.21",
    "title": {
      "ko": "업데이트 예정 사항",
      "en": "Upcoming Updates"
    },
    "content": {
      "ko": "• OCR 기능 정식 출시 예정\n• AI 독서 토론 서비스 오픈 준비 중",
      "en": "• OCR feature coming soon\n• AI reading discussion service in preparation"
    },
    "type": "upcoming"
  }
]
```

## 권장 사항

1. **백업**: 공지사항을 수정하기 전에 `notices.json` 파일을 백업하세요.
2. **테스트**: 변경 후 앱에서 공지사항이 올바르게 표시되는지 확인하세요.
3. **일관성**: 날짜 형식과 내용 스타일을 일관되게 유지하세요.
4. **간결성**: 공지사항은 간결하고 명확하게 작성하세요.
