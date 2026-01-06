# 낭독하다 — STT 아키텍처 설계 문서 (Option 1: whisper.cpp)

## 📁 프로젝트 파일 구조

### 루트 디렉토리 구조

```
14_readapp_web/
├── 📄 문서 파일 (Documentation)
│   ├── readme.md                  # 아키텍처 설계 (이 파일)
│   ├── CLAUDE.md                  # 프로젝트 개발 가이드
│   ├── plan.md                    # 프로젝트 계획서
│   ├── AGENTS.md                  # 저장소 가이드라인
│   ├── DEPLOYMENT.md              # 배포 가이드 (PWA + Android)
│   ├── SECURITY_REPORT.md         # 보안 조치 완료 보고서
│   ├── ERROR_HANDLING_GUIDE.md    # 에러 처리 패턴 가이드
│   ├── NOTICE_MANAGEMENT.md       # 공지사항 시스템 가이드
│   ├── POSTGRES_MIGRATION.md      # DB 마이그레이션 가이드
│   ├── PRE_RELEASE_CHECKLIST.md   # 출시 전 점검 목록
│   └── PRIVACY_POLICY.md          # 개인정보처리방침
│
├── 🐍 백엔드 (Backend - Python/FastAPI)
│   ├── app/                       # FastAPI 앱 본체
│   │   ├── main.py               # 앱 진입점 (CORS, Rate Limiting, 미들웨어)
│   │   ├── config.py             # 환경 변수 설정 관리
│   │   ├── database.py           # DB 세션 관리 (SQLAlchemy)
│   │   ├── models.py             # ORM 모델 정의
│   │   ├── auth.py               # JWT 인증 모듈
│   │   ├── routers/              # API 라우터
│   │   │   ├── auth.py           # 로그인/토큰 검증
│   │   │   ├── stt.py            # STT 변환 (whisper.cpp)
│   │   │   ├── summary.py        # LLM 요약 (Gemini)
│   │   │   ├── ocr.py            # OCR 텍스트 추출
│   │   │   ├── chat.py           # AI 독서 토론
│   │   │   ├── notices.py        # 공지사항 CRUD
│   │   │   ├── usage.py          # 일일 사용량/리워드
│   │   │   ├── records.py        # 독서 기록 CRUD
│   │   │   └── tasks.py          # 백그라운드 작업 상태
│   │   ├── services/             # 비즈니스 로직 계층
│   │   │   ├── whisper_service.py  # whisper.cpp 래퍼
│   │   │   ├── llm_service.py      # Gemini API 클라이언트
│   │   │   └── ocr_service.py      # OCR 처리 서비스
│   │   └── utils/                # 유틸리티 모듈
│   │       ├── audio.py          # 오디오 변환 (WAV)
│   │       ├── logger.py         # 로깅 시스템
│   │       ├── errors.py         # 표준 에러 응답
│   │       ├── tasks.py          # 백그라운드 작업 큐
│   │       ├── cache.py          # 인메모리 캐시
│   │       └── validators.py     # 입력값 검증
│   ├── tests/                    # 백엔드 테스트
│   │   └── test_stt.py          # STT 모듈 테스트
│   ├── scripts/                  # 설치 스크립트
│   │   ├── setup_whisper.sh     # whisper.cpp 빌드
│   │   └── download_model.sh    # Whisper 모델 다운로드
│   ├── requirements.txt          # Python 의존성
│   ├── .env                      # 환경 변수 (Git 제외)
│   ├── .env.example              # 환경 변수 템플릿
│   └── app.db                    # SQLite 데이터베이스 (개발용)
│
├── 📱 프론트엔드 (Frontend - Expo/React Native)
│   └── frontend/
│       ├── App.js                # React Navigation 진입점
│       ├── app.json              # Expo 설정 (Firebase, API URL)
│       ├── package.json          # NPM 의존성
│       ├── metro.config.js       # Metro bundler 설정
│       ├── babel.config.js       # Babel 설정 (NativeWind)
│       ├── tailwind.config.js    # TailwindCSS 설정
│       ├── app/                  # 화면 컴포넌트 (13개)
│       │   ├── index.tsx         # 홈 (내 서재)
│       │   ├── book-search.tsx   # 책 검색
│       │   ├── book-detail.tsx   # 책 상세/기록/리뷰
│       │   ├── record.tsx        # 녹음 (일일 한도 관리)
│       │   ├── result.tsx        # STT 결과
│       │   ├── record-detail.tsx # 기록 상세
│       │   ├── calendar.tsx      # 독서 달력
│       │   ├── stats.tsx         # 통계
│       │   ├── reviews.tsx       # 서평 목록
│       │   ├── review-detail.tsx # 서평 상세
│       │   ├── notices.tsx       # 공지사항
│       │   ├── login.tsx         # Firebase 로그인
│       │   ├── settings.tsx      # 설정
│       │   ├── search.tsx        # 검색
│       │   └── intro.tsx         # 앱 소개
│       ├── src/                  # 비즈니스 로직
│       │   ├── components/       # 공통 컴포넌트
│       │   │   ├── LoadingSpinner.tsx   # 로딩 인디케이터
│       │   │   ├── ErrorMessage.tsx     # 에러 표시
│       │   │   └── NetworkStatus.tsx    # 네트워크 상태 배너
│       │   ├── contexts/         # React Context
│       │   │   ├── ThemeContext.tsx     # 테마 (다크/라이트)
│       │   │   ├── LanguageContext.tsx  # 다국어 (ko/en)
│       │   │   └── AuthContext.tsx      # 인증 상태
│       │   ├── services/         # API/스토리지
│       │   │   ├── api.ts             # 백엔드 API 클라이언트
│       │   │   ├── api-kakao.ts       # 카카오 도서 검색
│       │   │   ├── firebase.ts        # Firebase Auth
│       │   │   ├── firestore.ts       # Firestore 동기화
│       │   │   └── storage.ts         # 로컬 스토리지
│       │   ├── hooks/            # Custom Hooks
│       │   │   └── useRecording.ts    # 크로스플랫폼 녹음
│       │   ├── types/            # TypeScript 타입
│       │   │   └── index.ts
│       │   └── locales/          # 다국어 번역
│       │       └── translations.ts
│       ├── assets/               # 이미지 리소스
│       │   ├── icon.png          # 앱 아이콘
│       │   ├── splash.png        # 스플래시 화면
│       │   ├── adaptive-icon.png # Android 적응형 아이콘
│       │   └── logo.png          # 로고
│       ├── public/               # PWA 리소스
│       │   ├── manifest.json     # PWA 매니페스트
│       │   └── sw.js             # Service Worker
│       ├── .env                  # 환경 변수 (Git 제외)
│       └── .env.example          # 환경 변수 템플릿
│
├── 📊 데이터 (Data)
│   ├── models/                   # Whisper 모델 (Git 제외)
│   │   └── ggml-small.bin       # Whisper small 모델
│   ├── data/                     # 데이터 파일
│   │   └── notices.json         # 공지사항 데이터
│   ├── records/                  # 사용자 녹음 기록 (Git 제외)
│   └── logs/                     # 로그 파일 (Git 제외)
│
└── 🔧 기타
    ├── .gitignore               # Git 제외 파일
    └── venv/                    # Python 가상환경 (Git 제외)
```

---

### 📋 주요 파일별 기능 설명

#### 백엔드 핵심 파일

| 파일/폴더 | 기능 | 비고 |
|-----------|------|------|
| `app/main.py` | FastAPI 앱 진입점, 미들웨어, 라우터 등록 | 포트 8005 |
| `app/config.py` | 환경 변수 로드 (API 키, DB URL) | .env에서 읽기 |
| `app/auth.py` | JWT 토큰 생성/검증, 관리자 인증 | username: admin |
| `app/routers/stt.py` | 오디오 → 텍스트 변환 (whisper.cpp) | 100MB 제한 |
| `app/routers/usage.py` | 일일 사용량 추적, 리워드 관리 | 15분/일 |
| `app/services/whisper_service.py` | whisper.cpp subprocess 실행 | 로컬 STT |
| `app/services/llm_service.py` | Gemini API 요약 요청 | 키워드 추출 |

#### 프론트엔드 핵심 파일

| 파일/폴더 | 기능 | 비고 |
|-----------|------|------|
| `frontend/App.js` | React Navigation Stack Navigator | 13개 화면 |
| `frontend/app.json` | Expo 설정, Firebase, API URL | 포트 8005 |
| `frontend/app/index.tsx` | 홈 화면 (내 서재) | 책 목록 표시 |
| `frontend/app/record.tsx` | 녹음 화면 | 15분 일일 한도 |
| `frontend/src/services/api.ts` | 백엔드 API 클라이언트 | Firebase user ID 주입 |
| `frontend/src/hooks/useRecording.ts` | 플랫폼별 녹음 훅 | Web: MediaRecorder, Native: expo-av |
| `frontend/src/contexts/ThemeContext.tsx` | 테마 시스템 | 색상, 타이포그래피, 간격 |

---

### ⚠️ 불필요한 파일 관리

#### 제거 권장 파일 (테스트/임시 파일)

```bash
# macOS 시스템 파일
.DS_Store
frontend/.DS_Store

# 테스트 파일
test.wav
frontend/public/test.html

# Vite 잔존 파일 (Expo 마이그레이션 완료)
frontend/public/vite.svg
frontend/src/main.tsx
frontend/src/App.tsx

# 사용자 데이터 (Git 제외 필수)
records/*.json
records/*.webm
records/*.wav
records/*.m4a

# 로그 파일 (너무 많음)
logs/*.log

# 개발 환경 파일
.env
frontend/.env
```

#### .gitignore에 추가해야 할 패턴

```gitignore
# macOS
.DS_Store
.AppleDouble
.LSOverride

# 환경 변수
.env
.env.local
.env.*.local
frontend/.env

# 데이터베이스
*.db
*.sqlite
*.sqlite3

# Whisper 모델
models/*.bin

# 사용자 업로드
records/*
uploads/

# 로그 파일
logs/
*.log

# Python
__pycache__/
*.py[cod]
*$py.class
venv/
.venv/

# Node
frontend/node_modules/
frontend/dist/
frontend/.expo-shared/

# 테스트 파일
test.wav
*.test.ts
*.test.js
```

---

## 1. 문서 목적
이 문서는 독서 기록 앱 **「낭독하다」**의 핵심 기능인 **낭독 음성 → 텍스트 변환(STT)** 을
맥미니(Apple Silicon) 환경에서 **안정적으로 호스팅**하기 위한 기술 선택과 운영 기준을 정리한다.

본 문서는 실제 앱 개발 및 초기 프로덕션 배포를 전제로 한다.

---

## 2. 개발 및 호스팅 환경
- **개발 환경**: MacBook (Local Development)
- **호스팅 환경**: Mac mini (Apple Silicon) - 프로덕션 서빙
- **애플리케이션 목적**: 이용자의 **독서 기록 자동화**
- 주요 플로우:
  1. 책 등록 (바코드 / 제목 → 표지 기반 저장)
  2. 낭독 시작 → 음성 녹음
  3. 녹음 파일 저장
  4. STT 처리 (whisper.cpp)
  5. 텍스트 결과를 LLM으로 요약
  6. 오늘의 낭독 기록 제공 (요약 / 인용 / 키워드)

STT는 **실시간 필수 아님**, 세션 종료 후 처리 방식 채택

---

## 3. STT 엔진 선택: whisper.cpp

### 3.1 선택 이유
- Apple Silicon (M1/M2/M4) 친화적
- C/C++ 기반 → 서버 프로세스로 운영 용이
- 오프라인 실행 가능 (프라이버시 친화)
- 모델 양자화 지원 → 메모리/속도 제어 가능
- 장기 운영 시 비용 0

### 3.2 사용 리포지토리
- https://github.com/ggerganov/whisper.cpp

---

## 4. 맥미니 호스팅 전제 환경

### 4.1 권장 하드웨어 (초기 기준)
- 기기: Mac mini (Apple Silicon)
- 칩: M1 이상 권장 (M2/M4일수록 여유)
- RAM:
  - 최소: 8GB
  - 권장: 16GB (medium 이상 모델 고려 시)

### 4.2 OS
- macOS Sonoma 이상 권장
- Xcode Command Line Tools 설치 필요

---

## 5. 모델 선택 전략

### 5.1 초기 MVP 권장
- 모델: whisper-small 또는 whisper-medium
- 언어: multilingual (모델명에 .en 없는 것)
- 이유:
  - 낭독 음성은 비교적 명확함
  - 속도 대비 정확도 균형 우수
  - 맥미니 CPU에서도 안정적

### 5.2 양자화 전략
- gguf / ggml 포맷 사용
- 권장:
  - small: Q5 또는 Q8
  - medium: Q5
- 목표:
  - 10분 낭독 → 20~40초 내 변환

## 6. STT 처리 방식 (권장 플로우)
[모바일 앱]
  ↓ (audio file 업로드)
[API 서버]
  ↓
[whisper.cpp 프로세스 실행]
  ↓
[텍스트 결과]
  ↓
[LLM 요약 파이프라인]
  ↓
[독서 기록 카드 생성]
### 6.1 실시간 처리 여부
- MVP에서는 **비실시간**
- 세션 종료 후 배치 처리
- 실시간 자막은 옵션 기능으로 분리

---
---

## 8. 운영 시 주의사항

### 8.1 성능 테스트 필수
- 실제 맥미니에서:
  - 5분 / 10분 / 20분 낭독 파일 테스트
  - 처리 시간, RAM 피크 측정

### 8.2 안정성
- Metal/CoreML 옵션은 **테스트 후 활성화**
- 초기에는 CPU-only 권장

### 8.3 장애 대비
- STT 실패 시:
  - 재시도 큐
  - “텍스트 생성 실패” 사용자 안내

---

## 9. 왜 이 구조가 「낭독하다」에 맞는가
- 차분한 UX 유지 (실시간 강요 없음)
- 독서기록 중심 구조와 잘 맞음
- 개인 독서 데이터 프라이버시 강조 가능
- 초기 비용 거의 없음
- 이후 GPU 서버 확장도 가능

---

## 10. 향후 확장 방향
- 고사양 사용자 대상 실시간 자막 옵션
- 모델 교체 (large-v3)
- 문단 단위 타임스탬프 기반 인용 자동 추출
- 개인 낭독 스타일 적응형 후처리

---

## 11. 요약
**낭독하다의 STT 1안은 whisper.cpp + 맥미니 호스팅이다.**  
이는 안정성, 비용, 프라이버시, 개발 단순성을 모두 만족하는 선택이다.

---

## 12. 2025-12-17 작업 기록

### 12.1 낭독(녹음) 최대 15분 제한 + 자동 처리 모드 전환
- 앱에서 낭독은 **최대 15분(900초)** 까지만 가능하도록 제한
- 15분이 지나면 자동으로 녹음을 중지하고, 결과 화면으로 이동하여 **STT/요약(LLM) 처리 모드**로 진입
- 사용자가 이해할 수 있도록 화면에 안내 문구 및 자동 종료 알림 제공

관련 코드(프론트):
- frontend/src/screens/RecordScreen.tsx
- frontend/src/screens/ResultScreen.tsx

### 12.2 캘린더 기능 추가 (이번 달 며칠 읽었는지)
- 월 달력 화면을 추가하여, 해당 월에 낭독 기록이 있는 날짜를 표시
- 상단에 **“이번 달 X일 읽었어요”** 형태로 월간 읽은 일수를 표시
- 홈 화면 상단에 달력 진입 버튼 추가

관련 코드(프론트):
- frontend/src/screens/CalendarScreen.tsx
- frontend/App.tsx (라우트 등록)
- frontend/src/screens/HomeScreen.tsx (진입 버튼 추가)

### 12.3 Expo(모바일) 개발 환경에서 API 타임아웃 개선
- 모바일에서 localhost:8000 또는 특정 사설 IP를 하드코딩하면 네트워크 환경에 따라 타임아웃이 발생할 수 있어,
  Expo 런타임 정보(hostUri)를 활용해 **개발 머신 IP를 자동 감지**하여 API base URL을 잡도록 개선

관련 코드(프론트):
- frontend/src/services/api.ts
- frontend/src/services/storage.ts (기본 serverUrl 하드코딩 제거)

---

## 13. 오디오 파일 저장/삭제 정책 (폰/서버)

### 13.1 이용자 핸드폰(클라이언트) 측
- 녹음 파일은 **우선 이용자 기기(휴대폰) 로컬 저장소**에 생성됩니다.
  - 프론트에서 expo-av로 녹음을 만들고, Audio.Recording.getURI()로 로컬 파일 URI를 얻습니다.
  - 현재 구현은 녹음 파일을 **앱이 즉시 삭제하지 않습니다.**
- 기록 데이터(ReadingRecord)에는 audioUri가 저장되어, 앱이 해당 로컬 파일을 참조합니다.

관련 코드(프론트):
- frontend/src/hooks/useRecording.ts (stopRecording()에서 getURI() 반환)
- frontend/src/screens/ResultScreen.tsx (saveRecord({ audioUri, ... }))

주의:
- 오디오 파일의 실제 보존 기간/정리 정책은 OS 및 Expo/앱 캐시 정책의 영향을 받을 수 있습니다.
- “저장 후 즉시 삭제”를 원하면, 서버 업로드 성공 후 expo-file-system으로 파일 삭제 로직을 별도 추가해야 합니다.

### 13.2 서버(STT) 측
- 클라이언트는 STT 요청 시 오디오 파일을 서버로 업로드합니다.
- 서버는 업로드 파일을 UPLOAD_DIR에 **임시로 저장**한 뒤 STT를 수행하고,
  요청 처리가 끝나면 finally 블록에서 **업로드된 파일을 즉시 삭제**합니다.

관련 코드(백엔드):
- app/routers/stt.py
  - 업로드 저장: upload_path = Path(settings.UPLOAD_DIR) / f"{file_id}{ext}"
  - 요청 종료 시 삭제: finally: upload_path.unlink(missing_ok=True)

### 13.3 서버 내부 변환 파일(wav/txt) 처리
- whisper.cpp 실행을 위해 필요 시 WAV로 변환하며, 변환된 WAV는 처리 후 삭제됩니다.
- whisper.cpp가 생성한 결과 텍스트 파일(.wav.txt)도 읽은 뒤 삭제됩니다.

관련 코드(백엔드):
- app/services/whisper_service.py
  - 텍스트 파일 삭제: txt_path.unlink()
  - 변환 WAV 삭제: Path(wav_path).unlink(missing_ok=True)

---

## 14. 낭독 시간 카운트 방식 (2025-12-20 업데이트)

이 앱은 사용자의 낭독 시간을 다음과 같은 방식으로 계산하고 관리합니다:

1.  **세션 단위 기록**: 사용자가 녹음 버튼을 눌러 낭독을 시작하고 정지할 때까지의 시간을 '세션'으로 간주합니다.
2.  **일시정지 제외**: 녹음 중 일시정지한 시간은 낭독 시간에 포함되지 않습니다. 순수하게 녹음이 진행된 시간만 카운트됩니다.
3.  **도서별 누적**: 각 세션의 낭독 시간은 해당 도서의 '총 낭독 시간'에 누적되어 저장됩니다. 
    *   기록 저장 시: `기존 낭독 시간 + 새로운 녹음 시간`
    *   기록 삭제 시: `기존 낭독 시간 - 삭제된 녹음 시간`
4.  **일일 한도 관리**:
    *   하루 최대 **15분**의 낭독 시간 한도를 제공합니다.
    *   앱 실행 시 오늘의 누적 낭독 시간을 확인합니다.
    *   녹음 화면 진입 시 `15분 - 오늘의 누적 시간`을 계산하여 이번 세션에서 녹음 가능한 최대 시간을 설정합니다.
    *   녹음 중 이 한도에 도달하면 자동으로 녹음이 종료되고 저장 단계로 넘어갑니다.

---

## 15. 크로스 플랫폼 전략 및 배포 방침 (2026-01-02 결정)

### 15.1 배포 플랫폼 전략

**목표**: Android 마켓 + iOS는 웹앱으로 서비스

- **Android**: Google Play Store에 네이티브 앱 배포
- **iOS**: 앱스토어 배포 없이 **PWA(Progressive Web App)** 형태로 웹 서비스
- **디자인 및 기능**: Android 앱과 웹앱이 **완전히 동일**해야 함
- **업데이트 관리**: 단일 코드베이스에서 통합 관리

### 15.2 Expo의 크로스 플랫폼 지원 범위

#### ✅ 가능한 것 (Expo의 강점)

1. **단일 코드베이스**
   - React Native 코드 하나로 Android, iOS, Web 모두 빌드 가능
   - `expo build:android`, `expo build:ios`, `expo build:web`

2. **공통 컴포넌트**
   - View, Text, TouchableOpacity, ScrollView 등 기본 컴포넌트
   - React Native Web이 자동으로 웹 DOM으로 변환

3. **공통 로직**
   - 비즈니스 로직, 상태 관리, API 호출
   - React hooks, Context API 등 모두 동일하게 작동

4. **플랫폼별 스타일 조정**
   - `Platform.OS`로 플랫폼 감지
   - 플랫폼별 파일: `Component.android.tsx`, `Component.ios.tsx`, `Component.web.tsx`

#### ❌ 제한 사항 (주의 필요)

1. **네이티브 전용 기능**
   - 음성 녹음 (`expo-av`): Android/iOS만 가능, **웹에서는 Web Audio API 별도 구현 필요**
   - 파일 시스템 (`expo-file-system`): 웹에서는 제한적
   - 푸시 알림: 웹에서는 별도 구현 필요

2. **웹 렌더링 이슈**
   - React Native Web은 완벽하지 않음
   - 일부 스타일 속성이 웹에서 작동하지 않음 (예: `shadowColor` → `boxShadow` 필요)
   - 복잡한 애니메이션은 웹에서 성능 저하 가능

3. **Expo Router 웹 지원**
   - Expo Router는 네이티브에서는 안정적
   - **웹에서는 초기화 문제가 발생할 수 있음** (현재 프로젝트에서 발생)

### 15.2.1 ⚠️ Expo SDK 버전 정책 (중요)

**현재 버전**: **Expo SDK 49** (React Native 0.72.10, React 18)

**🚨 SDK 54+로 업그레이드 시 웹+앱 동시 유지 불가**

#### 기술적 제약 사항

**1. `import.meta` 지원 부재**
- **문제**: React Native의 **Hermes 자바스크립트 엔진이 `import.meta`를 지원하지 않음**
- **영향**: SDK 52+부터 많은 패키지가 `import.meta` 사용
- **Expo 정책**: 모든 플랫폼에서 일관된 번들링 유지 → 웹에서도 `import.meta` 사용 불가
- **참고**: [GitHub Issue #30323](https://github.com/expo/expo/issues/30323)

**2. React 19 웹 빌드 이슈**
- SDK 54는 **React 19** 사용
- 웹 빌드에서 실패하는 이슈 보고됨
- **참고**: [GitHub Issue #40769](https://github.com/expo/expo/issues/40769)

**3. SDK 54 기술 사양**
| 구성요소 | 버전 |
|---------|------|
| React Native | 0.81 |
| React | 19 |
| Android 타겟 | API 36 (Android 16) |

#### SDK 버전별 웹 지원 상태

| SDK 버전 | React Native | React | 웹 지원 | 비고 |
|----------|-------------|-------|---------|------|
| **49** | 0.72.10 | 18 | ✅ 완벽 | **현재 사용** |
| 50 | 0.73 | 18 | ⚠️ 부분적 | import.meta 이슈 시작 |
| 51 | 0.74 | 18 | ⚠️ 부분적 | |
| 52 | 0.76 | 18 | ❌ 불안정 | import.meta 문제 심화 |
| 53 | 0.77 | 18 | ❌ 불안정 | |
| **54** | **0.81** | **19** | ❌ **불가** | **React 19 + import.meta** |

#### ✅ 권장 전략

**1. SDK 49 유지 (강력 추천 ⭐)**
- React Native 0.72.10: 안정적인 웹 지원
- React 18: `import.meta` 문제 없음
- React Navigation 6.x: 웹/앱 모두 완벽 작동
- 2026년 현재 기준으로 가장 안전한 선택

**2. SDK 54 + 웹 포기 (비권장)**
- 네이티브 앱만 개발
- 웹은 별도 PWA 또는 React/Next.js 프로젝트로 분리
- 코드 중복 발생

**3. 이중 프로젝트 구조 (고려 가능)**
- 웹: 별도의 React/Next.js 프로젝트 (진정한 웹 최적화)
- 앱: Expo SDK 54 (최신 네이티브 기능)
- API 로직은 공유 패키지로 분리
- 유지보스 비용 증가

#### 참고 자료
- [Expo SDK 54 Changelog](https://expo.dev/changelog/sdk-54)
- [React Navigation Getting Started](https://reactnavigation.org/docs/8.x/getting-started/)
- [Medium: Upgrading to Expo SDK 54 Common Issues](https://diko-dev99.medium.com/upgrading-to-expo-sdk-54-common-issues-and-how-to-fix-them-1b78ac6b19d3)

---

### 15.3 현재 프로젝트 상황 분석

#### 문제점
- Expo Router가 웹에서 제대로 렌더링되지 않음
- `app/` 폴더 구조는 네이티브용으로 설계됨
- 웹 진입점 (`index.js` → `expo-router/entry`)이 웹에서 초기화 실패

#### 임시 해결책 (현재)
- `public/index.html`: 순수 HTML로 작성된 별도 웹앱
- 네이티브 앱과 **완전히 다른 코드**

#### 문제
- **코드 중복**: 네이티브 앱과 웹앱이 별도 관리됨
- **디자인 불일치**: HTML/CSS vs React Native 스타일
- **업데이트 이중 작업**: 기능 추가 시 두 곳 모두 수정 필요

### 15.4 올바른 구현 방향 (결정)

#### 전략 A: Expo Router 제거 + React Navigation (권장)

**장점**:
- React Navigation은 웹 지원이 안정적
- 단일 코드베이스로 Android + Web 완전 통합 가능
- 네이티브와 웹이 동일한 컴포넌트 사용

**단점**:
- Expo Router 코드 전면 수정 필요
- 기존 `app/` 폴더 구조 재설계

**구현 방법**:
```
frontend/
  ├── src/
  │   ├── screens/          # 공통 화면
  │   │   ├── HomeScreen.tsx
  │   │   ├── RecordScreen.tsx
  │   │   └── CalendarScreen.tsx
  │   ├── components/       # 공통 컴포넌트
  │   ├── navigation/       # React Navigation 설정
  │   └── services/         # API, 스토리지
  ├── App.tsx              # 진입점 (네이티브 + 웹)
  └── index.js             # registerRootComponent
```

**웹 전용 처리**:
- 녹음 기능: `Platform.OS === 'web'` 체크 후 Web Audio API 사용
- 파일 저장: IndexedDB 또는 LocalStorage 사용

#### 전략 B: 네이티브와 웹 완전 분리 (비권장)

**장점**:
- 각 플랫폼에 최적화된 코드 작성 가능

**단점**:
- 코드 중복, 유지보수 이중 작업
- 디자인 불일치 위험 높음

### 15.5 최종 결정 사항

**채택 전략**: **전략 A (React Navigation 기반 통합)**

**이유**:
1. 단일 코드베이스로 Android + Web 동시 관리
2. 디자인과 기능 완전 일치 보장
3. 업데이트 시 한 곳만 수정
4. Expo의 크로스 플랫폼 장점 최대 활용

**작업 계획**:
1. Expo Router 제거
2. React Navigation 설치 및 설정
3. `app/` 폴더를 `src/screens/`로 재구성
4. 플랫폼별 기능 분기 처리 (녹음, 파일 저장 등)
5. 웹 빌드 테스트 및 PWA 설정
6. Android APK 빌드 테스트

**다음 단계**:
- [ ] React Navigation 마이그레이션
- [ ] 웹 전용 기능 구현 (Web Audio API)
- [ ] PWA 설정 (manifest.json, service worker)
- [ ] Android 빌드 및 테스트

---
