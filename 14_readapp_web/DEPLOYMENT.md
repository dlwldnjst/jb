# 배포 가이드 (Deployment Guide)

**최종 업데이트**: 2026-01-02
**프로젝트**: 낭독하다 (Nangdok)
**Expo SDK**: 49.0.0

---

## 📋 목차

1. [웹 배포 (PWA)](#웹-배포-pwa)
2. [Android 배포](#android-배포)
3. [Google Play Store 등록](#google-play-store-등록)
4. [환경 변수 설정](#환경-변수-설정)
5. [출시 전 체크리스트](#출시-전-체크리스트)
6. [배포 후 모니터링](#배포-후-모니터링)

---

## 🌐 웹 배포 (PWA)

### 1. 프로덕션 빌드

```bash
cd frontend

# 프로덕션 빌드
npm run build

# dist/ 폴더에 다음이 생성됨:
# - index.html (PWA 설정 포함)
# - manifest.json
# - sw.js (Service Worker)
# - bundles/web-*.js (React Native Web 번들)
```

### 2. 정적 호스팅에 배포

#### Vercel (권장)

```bash
# Vercel CLI 설치
npm i -g vercel

# 배포
cd dist
vercel --prod
```

#### Netlify

```bash
# Netlify CLI 설치
npm i -g netlify-cli

# 배포
cd dist
netlify deploy --prod
```

#### AWS S3 + CloudFront

```bash
# S3 버킷에 업로드
aws s3 sync dist/ s3://your-bucket-name --delete

# CloudFront 캐시 무효화
aws cloudfront create-invalidation --distribution-id YOUR_DIST_ID --paths "/*"
```

#### nginx (VPS)

```bash
# dist/ 폴더를 nginx 루트로 복사
sudo cp -r dist/* /var/www/html/

# 권한 설정
sudo chown -R www-data:www-data /var/www/html/
```

### 3. PWA 설정 확인

#### 필수 요소
- ✅ `manifest.json` 존재
- ✅ `sw.js` (Service Worker) 존재
- ✅ `index.html`에 manifest 링크
- ✅ HTTPS 활성화 (PWA 필수)

#### 브라우저 개발자 도구 확인
```javascript
// Chrome DevTools Console
navigator.serviceWorker.getRegistrations().then(console.log);

// Application 탭 확인
// - Manifest: 표시 여부
// - Service Workers: 활성화 상태
// - Cache Storage: 캐시된 리소스
```

---

## 📱 Android 배포

### 앱 기본 정보
- **앱 이름**: 낭독하다 (Nangdok)
- **버전**: 1.0.0
- **패키지**: com.readapp.mybooks

### 방법 1: EAS Build (권장 - 간단)

#### EAS CLI 설치

```bash
npm install -g eas-cli

# 로그인
eas login
```

#### 프로젝트 설정

```bash
# EAS 구성 파일 생성 (최초 1회)
eas build:configure
```

#### 빌드

```bash
# APK 빌드 (테스트/직접 설치용)
eas build --platform android --profile preview

# AAB 빌드 (Google Play Store용)
eas build --platform android --profile production
```

#### 빌드 프로필 설정 (`eas.json`)

```json
{
  "cli": {
    "version": ">= 5.2.0"
  },
  "build": {
    "preview": {
      "distribution": "internal",
      "android": {
        "buildType": "apk"
      }
    },
    "production": {
      "android": {
        "buildType": "app-bundle"
      }
    }
  }
}
```

### 방법 2: 로컬 Android 빌드

#### 필수 조건
- Android Studio 설치
- Android SDK 설정
- JDK 11 이상

#### 빌드

```bash
# 의존성 설치
cd frontend
npm install

# Android 빌드
npm run android

# 또는 Expo 개발 빌드
npx expo run:android
```

### Android 키스토어 생성 (서명)

**중요**: 출시용 APK/AAB 빌드에는 서명이 필수입니다.

#### 키스토어 생성

```bash
cd frontend

# 키스토어 생성 (비밀번호 안전하게 보관)
keytool -genkeypair -v -storetype PKCS12 \
  -keystore nangdok-release-key.keystore \
  -alias nangdok-key-alias \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000 \
  -storepass YOUR_STORE_PASSWORD \
  -keypass YOUR_KEY_PASSWORD \
  -dname "CN=Nangdok, OU=Development, O=ReadApp, L=Seoul, ST=Seoul, C=KR"

# 파일을 안전한 곳에 보관 (절대 Git에 커밋하지 말 것!)
mv nangdok-release-key.keystore ../secure-location/
```

#### app.json에 키스토어 설정 추가

```json
{
  "expo": {
    "android": {
      "package": "com.readapp.mybooks",
      "keystorePath": "../secure-location/nangdok-release-key.keystore",
      "keystoreAlias": "nangdok-key-alias",
      "keystorePassword": "YOUR_STORE_PASSWORD",
      "keyPassword": "YOUR_KEY_PASSWORD"
    }
  }
}
```

**⚠️ 주의사항**:
- 절대 `.keystore` 파일을 Git에 커밋하지 마세요
- 비밀번호를 코드에 하드코딩하지 마세요
- EAS Build를 사용하는 경우 비밀번호를 EAS 관리 페이지에서 입력하세요

---

## 🏪 Google Play Store 등록

### 1. Google Play Console 계정

**비용**: $25 (1회)

1. [Google Play Console](https://play.google.com/console) 접속
2. 계정 생성 및 비용 지불
3. 개발자 프로필 완성

### 2. 앱 정보 입력

#### 앱 기본 정보
- **앱 이름**: 낭독하다
- **简体中文名称**: 朗读 (Lǎngdú)
- **설명**:
  ```
  낭독하다는 독서 기록 자동화 앱입니다.
  녹음된 낭독 음성을 AI가 텍스트로 변환하고,
  요약과 키워드를 추출하여 손쉽게 독서 기록을 관리하세요.
  ```
- **스크린샷**: 최소 2장 (핸드폰/태블릿)
- **아이콘**: 512x512px 고해상도

#### 카테고리
- 주요: 교육
- 부차: 도서/정보

### 3. 앱 아이콘 및 스플래시 스크린

#### 현재 상태
- ✅ 기본 아이콘: `./assets/icon.png`
- ✅ 적응형 아이콘: `./assets/adaptive-icon.png`
- ✅ 스플래시: `./assets/splash.png`

#### 필요한 크기
안드로이드 출시를 위해 다음 크기의 아이콘이 필요합니다:

**일반 아이콘**:
- 512x512px (Google Play 스토어)

**적응형 아이콘 (Adaptive Icon)**:
- Foreground: 512x512px (안전 영역: 66%)
- Background: 512x512px
- Monochrome: 512x512px

**패비콘 (Favicon)**:
- 48x48px

### 4. 개인정보처리방침

**URL**: https://www.freeprivacypolicy.com/

필수 내용:
- 수집 정보: 오디오 녹음, 도서 정보, 사용량
- 사용 목적: STT 변환, 서비스 개선
- 제3자 공유: 없음
- 데이터 보관: 서버 삭제 시까지

### 5. 콘텐츠 등급

**권장**: EVERYONE

이유:
- 교육적 목적
- 부적절한 콘텐츠 없음
- 가족 친화적

### 6. AAB 파일 업로드

```bash
# EAS로 AAB 빌드
eas build --platform android --profile production

# 빌드 완료 후 다운로드 링크 확인
# 또는 EAS 대시보드에서 다운로드
```

#### Play Console 업로드
1. Google Play Console → **모든 앱** → **앱 만들기**
2. **릴리스** → **프로덕션** → **새 릴리스** 생성
3. AAB 파일 업로드
4. 스토어 등록 정보 작성
5. 스크린샷 업로드 (필수)
   - 폰: 1024x500 (2장)
   - 태블릿: 1024x500 (1장)
   - 폰: 1080x1920 (1장)
6. 콘텐츠 등급 평가
7. **검토용 제출**

---

## 🔧 환경 변수 설정

### Backend (.env)

```bash
# 프로덕션 환경
WHISPER_MODEL_PATH=/path/to/models/ggml-small.bin
WHISPER_CPP_PATH=/path/to/whisper.cpp/build/bin/whisper-cli
GEMINI_API_KEY=your_production_gemini_key
GOOGLE_VISION_API_KEY=your_vision_key
KAKAO_API_KEY=your_kakao_key
SECRET_KEY=your_strong_secret_key
HOST=0.0.0.0
PORT=8005
ALLOWED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
```

### Frontend (app.json)

```json
{
  "expo": {
    "extra": {
      "apiUrl": "https://api.yourdomain.com/api"
    }
  }
}
```

**⚠️ 중요**:
- 포트는 **8005**로 통일되어야 합니다 (백엔드 기본 포트)
- `app.json`과 `.env`의 API URL이 동일해야 합니다
- 프로덕션에서는 **HTTPS**만 사용 가능합니다

---

## ✅ 출시 전 체크리스트

### 웹 (PWA)
- [ ] HTTPS가 활성화되어 있는가?
- [ ] manifest.json이 로드되는가? (DevTools Application 탭)
- [ ] Service Worker가 등록되었는가?
- [ ] 오프라인 상태에서도 앱이 로드되는가?
- [ ] 마이크 권한이 요청되는가?
- [ ] Firebase 인증이 작동하는가?
- [ ] API 연결이 정상인가?
- [ ] 모바일 브라우저에서 "홈 화면에 추가"가 표시되는가?

### Android
- [ ] 키스토어 생성 및 안전 보관
- [ ] 앱 아이콘 및 스플래시 준비
- [ ] 스크린샷 2장 이상 준비
- [ ] 개인정보처리방침 작성
- [ ] 앱 설명 작성 (한국어 + 영어)
- [ ] 프로덕션 API URL 설정
- [ ] 빌드 테스트 (AAB/APK)
- [ ] 기기에서 테스트
- [ ] APK/AAB 설치가 성공하는가?
- [ ] 앱이 정상적으로 실행되는가?
- [ ] 마이크 권한이 요청되는가?
- [ ] 녹음 기능이 작동하는가?
- [ ] Firebase 인증이 작동하는가?
- [ ] API 연결이 정상인가?
- [ ] 백그라운드에서도 녹음이 계속되는가?
- [ ] 앱이 Android 버전 호환성을 만족하는가? (최소 Android 5.0+)

### 보안 및 설정
- [ ] `.env` 파일에 실제 API 키 입력
- [ ] 관리자 비밀번호 변경
- [ ] 독립적인 `SECRET_KEY` 설정
- [ ] `ALLOWED_ORIGINS`를 실제 도메인으로 변경
- [ ] HTTPS 설정 및 강제
- [ ] 데이터베이스 백업 전략 수립

---

## 🔐 보안 강화

### 1. API 통신 보안

#### HTTPS 적용 확인

```typescript
// frontend/src/services/api.ts
export const API_BASE_URL = __DEV__
  ? 'http://localhost:8005'  // 개발만 HTTP 허용
  : 'https://your-production-api.com';  // 프로덕션은 HTTPS 필수
```

### 2. API 키 보호

**절대 하지 말 것**:
- ❌ 앱 코드에 API 키 하드코딩
- ❌ .env 파일을 Git에 커밋

**권장 방법**:
- ✅ 서버에서 API 호출
- ✅ 환경 변수 사용 (EAS Build의 secrets)
- ✅ 백엔드 프록시 서버

```bash
# EAS Secret 설정
eas secret:create --name=GEMINI_API_KEY --value="your_key"
eas secret:create --name=KAKAO_API_KEY --value="your_key"
```

### 3. Proguard/R8 설정 (코드 축소 & 난독화)

**app.json 또는 android/app/proguard-rules.pro**:

```proguard
# Keep models
-keep class com.readapp.mybooks.models.** { *; }

# Keep React Native
-keep class com.facebook.react.** { *; }
```

**app.json에 설정**:
```json
{
  "expo": {
    "android": {
      "enableProguardInReleaseBuilds": true
    }
  }
}
```

---

## 🔄 업데이트 프로세스

### 앱 업데이트 시

#### 1. 버전 관리

**app.json 수정**:
```json
{
  "expo": {
    "version": "1.1.0",  // 업데이트
    "android": {
      "versionCode": 2  // 증가
    }
  }
}
```

#### 2. 빌드 및 배포

```bash
# 빌드
eas build --platform android --profile production

# Google Play Console에 업로드
# 새 릴리스 생성
# 내부 테스트
# 프로덕션 출시
```

---

## 📊 배포 후 모니터링

### 1. Firebase Crashlytics

**설치**:
```bash
npm install @react-native-firebase/app @react-native-firebase/crashlytics
```

**app.json**:
```json
{
  "expo": {
    "plugins": ["@react-native-firebase/crashlytics"]
  }
}
```

### 2. Google Analytics

```bash
npm install @react-native-firebase/analytics
```

### 3. Play Console 내장 분석

- **설치치**: 앱 설치 수
- **충돌 리포트**: 앱 충돌 현황
- **평점 및 리뷰**: 사용자 피드백
- **수익 보고서**: (유료 앱의 경우)

---

## 🚀 CI/CD 설정 (선택사항)

### GitHub Actions 예시

```yaml
# .github/workflows/deploy.yml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  web:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: cd frontend && npm install
      - run: cd frontend && npm run build
      - uses: amondnet/vercel-action@v25
        with:
          working-directory: ./frontend/dist

  android:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: cd frontend && npm install
      - uses: expo/expo-github-action@v7
        with:
          eas-version: latest
          command: eas build --platform android --profile production
```

---

## 📞 문제 해결

### 웹 배포 문제

**문제**: Service Worker가 등록되지 않음
**해결**: HTTPS가 활성화되어 있는지 확인

**문제**: manifest.json이 로드되지 않음
**해결**: 링크 경로가 정확한지 확인 (/manifest.json)

**문제**: API 요청이 CORS 오류 발생
**해결**: backend .env의 ALLOWED_ORIGINS에 도메인 추가

### Android 배포 문제

**문제**: 빌드 실패
**해결**: `eas build:configure` 재실행

**문제**: 스토어 등록 거부
**해결**: 스토어 등록 정보와 스크린샷 확인

**문제**: 앱 설치 후 강제 종료
**해결**: Firebase config 확인 및 Proguard 규칙 추가

---

## 📚 추가 리소스

- [Expo Documentation](https://docs.expo.dev/)
- [EAS Build](https://docs.expo.dev/build/introduction/)
- [PWA Best Practices](https://web.dev/progressive-web-apps/)
- [Google Play Console](https://play.google.com/console)

---

**마지막 업데이트**: 2026-01-02
**버전**: 1.0.0
