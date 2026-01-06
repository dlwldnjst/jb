# 낭독하다 — 개발 계획서

## 프로젝트 개요
독서 기록 앱 **「낭독하다」**의 STT 백엔드 서버 구현

---

## 1단계: 프로젝트 기본 구조 생성

### 디렉토리 구조
```
06_readapp/
├── readme.md              # 아키텍처 설계 문서
├── plan.md                # 개발 계획서 (현재 문서)
├── requirements.txt       # Python 의존성
├── .env.example           # 환경변수 템플릿
├── app/
│   ├── __init__.py
│   ├── main.py            # FastAPI 엔트리포인트
│   ├── config.py          # 설정 관리
│   ├── routers/
│   │   ├── __init__.py
│   │   ├── stt.py         # STT 엔드포인트
│   │   └── summary.py     # LLM 요약 엔드포인트
│   ├── services/
│   │   ├── __init__.py
│   │   ├── whisper_service.py  # whisper.cpp 호출
│   │   └── llm_service.py      # LLM 요약 처리
│   └── utils/
│       ├── __init__.py
│       └── audio.py       # 오디오 파일 처리
├── scripts/
│   ├── setup_whisper.sh   # whisper.cpp 설치 스크립트
│   └── download_model.sh  # 모델 다운로드 스크립트
├── whisper.cpp/           # whisper.cpp 클론 (gitignore)
├── models/                # Whisper 모델 저장 (gitignore)
├── uploads/               # 업로드 파일 임시 저장 (gitignore)
└── tests/
    ├── __init__.py
    └── test_stt.py
```

### 작업 항목
- [ ] 디렉토리 구조 생성
- [ ] requirements.txt 작성
- [ ] .env.example 작성
- [ ] .gitignore 작성

---

## 2단계: whisper.cpp 설치 및 모델 다운로드

### 작업 항목
- [ ] setup_whisper.sh 스크립트 작성
  - whisper.cpp 클론
  - make 빌드 (Apple Silicon 최적화)
- [ ] download_model.sh 스크립트 작성
  - whisper-small 또는 whisper-medium 모델 다운로드
  - ggml 포맷 사용

### 참고 명령어
```bash
# whisper.cpp 클론 및 빌드
git clone https://github.com/ggerganov/whisper.cpp
cd whisper.cpp
make

# 모델 다운로드 (small)
bash ./models/download-ggml-model.sh small
```

---

## 3단계: FastAPI STT 서버 구현

### API 엔드포인트
| Method | Path | 설명 |
|--------|------|------|
| POST | `/api/stt/transcribe` | 오디오 파일 → 텍스트 변환 |
| GET | `/api/stt/status/{task_id}` | 변환 작업 상태 조회 |
| GET | `/api/health` | 서버 상태 확인 |

### 작업 항목
- [ ] config.py - 환경변수 로드
- [ ] main.py - FastAPI 앱 설정
- [ ] whisper_service.py - subprocess로 whisper.cpp 호출
- [ ] stt.py 라우터 - 파일 업로드 및 변환 처리
- [ ] audio.py - 오디오 포맷 변환 (ffmpeg)

### whisper.cpp 호출 예시
```bash
./main -m models/ggml-small.bin -f input.wav --language ko --no-timestamps
```

---

## 4단계: LLM 요약 파이프라인 구현

### 기능
- STT 결과 텍스트를 LLM으로 요약
- 키워드 추출
- 인용구 추출

### 작업 항목
- [ ] llm_service.py - Gemini API 호출
- [ ] summary.py 라우터 - 요약 엔드포인트
- [ ] 프롬프트 템플릿 작성

---

## 5단계: 테스트 및 문서화

### 작업 항목
- [ ] 단위 테스트 작성
- [ ] 5분/10분/20분 오디오 파일 성능 테스트
- [ ] API 문서 (Swagger 자동 생성)
- [ ] 배포 가이드 작성

---

## 6단계: 프론트엔드 - 도서 기록 앱 기능

### 핵심 기능

#### 1. 내 서재 (도서 목록)
- 등록한 책 목록 표시 (표지, 제목, 저자)
- 책별 낭독 기록 수 표시
- 검색/필터 기능

#### 2. 낭독 기록 관리
- 책별 낭독 기록 목록
- 기록 상세 보기 (원문, 요약, 키워드)
- 기록 삭제

#### 3. 백그라운드 요약 처리
- 녹음 저장 시 즉시 홈으로 이동
- 백그라운드에서 STT → 요약 처리
- 처리 완료 시 알림 또는 상태 업데이트

#### 4. 내보내기
- 책별 전체 기록 내보내기
- 개별 기록 내보내기
- 형식: 텍스트, PDF

#### 5. 설정
- 서버 주소 설정
- 기본 언어 설정
- 데이터 백업/복원

### 데이터 구조 (AsyncStorage)

```typescript
// 저장된 책 목록
interface SavedBook {
  id: string;
  kakaoBook: KakaoBook;
  addedAt: string;
  recordCount: number;
}

// 낭독 기록
interface ReadingRecord {
  id: string;
  bookId: string;
  audioUri?: string;
  transcription: string;
  summary?: string;
  keywords?: string[];
  duration: number;
  createdAt: string;
  status: 'processing' | 'completed' | 'failed';
}
```

### 화면 구조

```
App
├── HomeScreen (내 서재)
│   ├── 책 목록
│   └── 책 추가 버튼 → BookSearchScreen
├── BookDetailScreen (책 상세)
│   ├── 책 정보
│   ├── 낭독 기록 목록
│   └── 녹음 시작 버튼 → RecordScreen
├── RecordScreen (녹음)
├── RecordDetailScreen (기록 상세)
│   ├── 원문
│   ├── 요약
│   └── 내보내기 버튼
├── ExportScreen (내보내기)
└── SettingsScreen (설정)
```

---

## 기술 스택

| 구분 | 기술 |
|------|------|
| 언어 | Python 3.11+ |
| 프레임워크 | FastAPI |
| STT 엔진 | whisper.cpp |
| LLM | Google Gemini API |
| 오디오 처리 | ffmpeg |
| 서버 | uvicorn |
| 모바일 | React Native (Expo) |
| 로컬 저장소 | AsyncStorage |
| 책 검색 | 카카오 도서 API |
| 내보내기 | expo-sharing, expo-print |

---

## 환경변수

```env
# .env.example
WHISPER_MODEL_PATH=./models/ggml-small.bin
WHISPER_CPP_PATH=./whisper.cpp/main
UPLOAD_DIR=./uploads
GEMINI_API_KEY=your_api_key_here
```

---

## 진행 상태

### 백엔드
- [x] 1단계: 프로젝트 기본 구조 생성
- [x] 2단계: whisper.cpp 설치 및 모델 다운로드 스크립트 작성
- [x] 3단계: FastAPI STT 서버 구현
- [x] 4단계: LLM 요약 파이프라인 구현
- [x] 5단계: 테스트 및 문서화

### 프론트엔드
- [x] 6단계: 기본 앱 구조 (Expo + React Navigation)
- [x] 7단계: 책 검색 (카카오 API 연동)
- [x] 8단계: 녹음 기능 (expo-av)
- [x] 9단계: STT/요약 API 연동
- [x] 10단계: 로컬 저장소 연동 (AsyncStorage)
- [x] 11단계: 도서 목록/기록 관리 화면
- [x] 12단계: 백그라운드 요약 처리
- [x] 13단계: 내보내기 기능 (PDF, 텍스트)
- [x] 14단계: 설정 화면
- [x] 15단계: 서평 기능 (별점, 텍스트 리뷰)
- [x] 16단계: 바코드 스캔 (ISBN 검색)

### 추가 기능 (TODO)
일반적인 도서기록앱 기능 조사 결과, 다음 기능들을 추가하면 좋겠음:

#### 📚 독서 상태 관리
- [x] 독서 상태 분류 (읽고 싶은 책 / 읽는 중 / 완독 / 중단)
- [x] 읽고 싶은 책 위시리스트 (상태 필터로 구현)
- [x] 책 등록일 표시 (현재 addedAt 데이터 있음, UI에 표시 필요)

#### 📊 독서 통계
- [x] 월별/연간 독서량 통계 (권수, 페이지수)
- [x] 독서 달력 (날짜별 독서 기록 시각화)
- [x] 장르/카테고리별 독서 분석
- [ ] 독서 목표 설정 (연간 N권 읽기)

#### ⏱️ 독서 경험 향상
- [x] 독서 타이머 (읽은 시간 기록)
- [ ] 페이지 진행률 표시 (현재 페이지 / 전체 페이지)
- [ ] 인상 깊은 문장 저장 (하이라이트/명언집)
- [x] OCR 기능 (사진에서 텍스트 추출 - **백엔드 구현 완료**)
- [x] AI 독서 토론 (기록 기반 Q&A - **백엔드 구현 완료**)

#### 🏷️ 정리 및 분류
- [x] 태그 기능 (장르, 테마별 분류)
- [x] 책 정렬 옵션 (등록순, 완독순, 평점순)
- [x] 책 검색/필터 기능
- [x] 공지사항 시스템 (v1.1.0 업데이트)

#### 💾 데이터 관리
- [ ] 클라우드 백업 (Google Drive 등)
- [x] CSV 내보내기/가져오기
- [ ] 비밀번호 잠금

#### 🎨 UI/UX
- [x] 다크 모드
- [ ] 테마 커스터마이징
- [ ] 독서 타워/캐릭터 등 게이미피케이션

---

## 17단계: 15분 초과 장기 녹음 대응 전략

이용자가 15분을 초과하여 녹음하는 경우, 서버 부하 및 API 제한을 고려하여 다음과 같은 처리 전략을 제안합니다.

### 전략 1: 프론트엔드 자동 분할 녹음 (Segmented Recording)
- **방식**: 녹음 시 15분(또는 14분 50초)마다 파일을 자동으로 끊고 새로운 파일로 이어서 녹음합니다.
- **장점**: 업로드 시 파일 크기가 일정하여 실패 확률이 낮고, 서버 부하를 분산할 수 있습니다.
- **단점**: 녹음 파일 간의 연결 부위에서 수 밀리초의 누락이 발생할 수 있습니다.

### 전략 2: 클라이언트 측 파일 분할 (Local Queue & Slicing)
- **방식**: 전체 녹음은 하나의 파일로 진행하되, 업로드 전 프론트엔드에서 15분 단위로 파일을 물리적으로 분할합니다.
- **장점**: 사용자는 끊김 없는 녹음 경험을 가집니다. "다음날 이어서 보내기" 등의 큐 관리가 용이합니다.
- **단점**: 모바일 기기에서 오디오 분할 처리를 위한 추가 라이브러리(ffmpeg-kit 등)가 필요하며 연산 부하가 있습니다.

### 전략 3: 서버 측 지능형 분할 처리 (Server-side Chunking)
- **방식**: 긴 오디오 파일을 그대로 서버에 업로드하고, 서버에서 `ffmpeg`로 분할하여 STT를 병렬 혹은 순차 처리합니다.
- **장점**: 클라이언 부하가 가장 적고 로직 관리가 중앙 집중화됩니다.
- **단점**: 대용량 파일 업로드 시 네트워크 불안정으로 인한 실패 가능성이 높습니다.

### 전략 4: 하이브리드 대기열 관리 (Queue System)
- **방식**: 15분 초과 건은 '대기' 상태로 저장하고, 사용자가 직접 혹은 백그라운드에서 한 세션씩(15분 단위) 서버로 전송합니다. 
- **특징**: "하루 15분 무료" 같은 비즈니스 로직이 있을 경우, "내일 나머지 전송" 버튼 등을 UI로 제공하여 사용자가 직접 제어하게 합니다.

---

## 빠른 시작

```bash
# 1. 가상환경 활성화
source venv/bin/activate

# 2. whisper.cpp 설치
./scripts/setup_whisper.sh

# 3. 모델 다운로드 (small 권장)
./scripts/download_model.sh small

# 4. 환경변수 설정
cp .env.example .env
# .env 파일에서 GEMINI_API_KEY 설정

# 5. 서버 실행
uvicorn app.main:app --host 0.0.0.0 --port 8087 --reload
```

## API 문서
서버 실행 후 http://localhost:8087/docs 에서 Swagger UI 확인 가능
