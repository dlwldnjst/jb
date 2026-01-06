# Repository Guidelines

## 프로젝트 구조 및 모듈 구성
- `app/`: FastAPI 백엔드 본체(라우터, 서비스, 유틸리티, 모델, 설정).
- `tests/`: 백엔드 pytest 테스트(`test_*.py`).
- `frontend/`: Expo + React Native 웹/앱 클라이언트.
- `scripts/`: whisper.cpp 빌드 및 모델 다운로드 스크립트.
- `models/`, `uploads/`, `records/`: STT 모델 및 업로드/기록 파일 저장소.
- `whisper.cpp/`: STT 엔진 소스(서브모듈 형태로 포함).

## 빌드, 테스트, 개발 명령어
백엔드(루트):
- `source venv/bin/activate` + `pip install -r requirements.txt`
- `./scripts/setup_whisper.sh` 및 `./scripts/download_model.sh small` (1회)
- `uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload`
- `pytest` 또는 `pytest tests/test_stt.py`

프론트엔드(`frontend/`):
- `npm install`
- `npm start` (Expo 개발 서버)
- `npm run web` / `npm run android` / `npm run ios`
- `npm run build` (웹 export)
- `npm run lint`, `npm run test`

## 코딩 스타일 및 네이밍
- Python: PEP8 계열 관례(스네이크 케이스, 타입 힌트 권장).
- React Native/TypeScript: 컴포넌트는 PascalCase, 훅은 `useX` 패턴.
- 화면 파일은 `frontend/app/`의 케밥 케이스 파일명 사용(`book-detail.tsx`).
- 프론트는 i18n 사용: 사용자 문구는 `t('key')`로 관리.
- 포매터는 명시되어 있지 않으며, 프론트는 `eslint` 기준을 우선.

## 테스트 가이드
- 백엔드: pytest + `fastapi.testclient` 사용. 테스트는 `tests/test_*.py` 패턴.
- 프론트: Jest(`App.test.js`) 기반. UI 변경 시 스냅샷/렌더 테스트 추가 권장.

## 커밋 및 PR 가이드
- 최근 히스토리 기준 `feat: ...` 형태가 사용됨(Conventional Commits 권장).
- PR에는 변경 요약, 테스트 결과, UI 변경 시 스크린샷을 포함.
- 관련 이슈/작업 문서가 있으면 링크 추가.

## 보안 및 설정 팁
- 백엔드 설정은 루트 `.env`에서 관리(예: `GEMINI_API_KEY`, `KAKAO_API_KEY`).
- 프론트 API URL은 `frontend/app.json`의 `expo.extra.apiUrl`에서 관리.
- 비밀 키/토큰은 저장소에 커밋하지 말 것.
