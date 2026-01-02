# Firebase Configuration Guide

## 1. Firebase 프로젝트 생성

1. [Firebase Console](https://console.firebase.google.com/) 접속
2. 새 프로젝트 만들기 클릭
3. 프로젝트 이름 입력 (예: `nangdok-web`)
4. Google Analytics 설정 (선택사항, 건너뛰어도 됨)

## 2. 인증 활성화

1. 왼쪽 메뉴에서 **Authentication** 선택
2. **Get Started** 클릭
3. **Sign-in method** 탭에서 다음 활성화:
   - ✅ **Google** (Google 로그인)
   - ✅ **Email/Password** (이메일 로그인)

### Google 로그인 설정
1. **Google** 클릭
2. 사용 설정을 켜기 (Enable)
3. 프로젝트 지원 이메일 입력
4. 저장 (Save)

### 이메일 로그인 설정
1. **Email/Password** 클릭
2. 사용 설정을 켜기 (Enable)
3. 저장 (Save)

## 3. 웹 앱 추가

1. 프로젝트 개요에서 **</> (웹 아이콘)** 클릭
2. 앱 등록 클릭
3. 앱 이름 입력: `nangdok-web`
4. Firebase SDK 추가 설정 선택

### SDK 구성

**CDN 사용 (권장)**:
```
npm install firebase
```

**Firebase 구성 객체**:
```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

## 4. 환경 변수 설정

프로젝트 루트에 `.env` 파일 생성:

```bash
# Firebase
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

## 5. 테스트 사용자 추가 (선택사항)

1. Firebase Console → **Authentication** → **Users** 탭
2. **사용자 추가** 클릭
3. 테스트용 이메일/비밀번호로 사용자 추가

## 6. 배포 시 도메인 설정

### Authentication 도메인 추가

1. Firebase Console → **Authentication** → **Settings** 탭
2. **Authorized domains** 섹션
3. 다음 도메인들을 추가:
   - `localhost:5173` (개발용)
   - 배포할 도메인 (예: `your-domain.com`)

## Firebase 설정 값 찾는 방법

1. **Project settings** (톱니바퀴 설정)
2. **General** 탭 하단
3. **Your apps** 섹션에서 웹 앱 선택
4. **Config** 옵션에서 SDK 구성 객체 복사

---

## 참고

- Firebase 문서: https://firebase.google.com/docs/web/setup
- 인증 가이드: https://firebase.google.com/docs/auth/web/start
