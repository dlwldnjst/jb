# 낭독하다 - 출시 전 점검 체크리스트

## 🚨 CRITICAL - 출시 전 반드시 수정

### 1. 보안 문제 (즉시 수정)

#### ❌ .env 파일 보안
```bash
# .gitignore에 추가 필수
.env
.env.local
.env.production
.env.development
```

#### ⚠️ API URL 설정 수정
- **app.json** line 60
- **.env** line 1
- **src/services/api.ts** line 30

현재: `http://localhost:8006/api`
변경: `https://your-production-api.com/api`

#### ⚠️ 포트 통일
- 현재: 8006 (app.json, .env)
- 실제: 8005 (백엔드)
- **모두 8005로 통일**

---

### 2. PWA 기능

#### ❌ Service Worker 개선
`public/sw.js`에 핵심 리소스 캐싱 추가

#### ⚠️ 오프라인 지원
- 네트워크 연결 감지 추가
- 오프라인 상태 안내 메시지

---

## 📋 일반 점검 항목

### 3. 데이터 & 저장
- [ ] localStorage 데이터 백업 기능 테스트
- [ ] Firebase Security Rules 배포
- [ ] SQLite 정기 백업 정책 수립

### 4. 사용자 경험
- [ ] 모든 페이지 로딩 인디케이터 확인
- [ ] 빈 상태 메시지 추가 (기록 없을 때)
- [ ] 에러 메시지 사용자 친화적 개선

### 5. 성능
- [ ] 번들 사이지 확인 (npm run build)
- [ ] 이미지 lazy loading 적용
- [ ] 초기 로딩 시간 측정

### 6. 플랫폼별 테스트
- [ ] iOS 실기기 테스트
- [ ] Android 실기기 테스트
- [ ] Web: Chrome, Safari, Firefox 테스트
- [ ] 다양한 화면 크기 테스트

### 7. 배포 준비
- [ ] 프로덕션 환경 변수 설정
- [ ] Firebase 프로덕션 프로젝트 설정
- [ ] SSL 인증서 확인
- [ ] 도메인 DNS 설정

### 8. 법적/정책
- [ ] 개인정보처리방침 게시
- [ ] 이용약관 동의 구현
- [ ] 마이크 권한 설명 확인 ✅
- [ ] Firebase Security Rules 검토

### 9. 모니터링
- [ ] 에러 로깅 시스템 (Sentry 등)
- [ ] 애널리틱스 (Firebase Analytics)
- [ ] 성능 모니터링

---

## 🔧 즉시 수정 명령어

```bash
# 1. .gitignore 수정
echo -e "\n.env\n.env.local\n.env.production\n.env.development" >> .gitignore

# 2. 환경 변수 파일 생성
cp .env .env.example
# .env에서 실제 키 제거하고 플레이홀더만 남기기

# 3. app.json apiUrl 수정
# 편집기로 열어서 프로덕션 URL로 변경

# 4. 빌드 테스트
npm run build
ls -lh dist/
```

---

## 📱 배포 체크리스트

### Android (Google Play)
- [ ] 번들 이름: com.nangdok.app ✅
- [ ] 권한: RECORD_AUDIO ✅
- [ ] 아이콘, 스플래시 ✅
- [ ] 서명 키 생성
- [ ] Play Store 콘텐츠 등급
- [ ] 개인정보처리방침 URL

### iOS (App Store) - **PWA로만 제공**
- [ ] PWA 매니페스트 확인 ✅
- [ ] iOS Safari 설치 테스트
- [ ] 홈 화면 아이콘 확인

### Web (PWA)
- [ ] manifest.json ✅
- [ ] Service Worker 등록
- [ ] HTTPS 강제 (프로덕션)
- [ ] 메타 태그 (OG, Twitter Card)

---

## ⚠️ 알려진 이슈

1. **포트 불일치**: 8006 → 8005로 변경 필요
2. **API URL**: 모두 localhost로 되어 있음
3. **Kakao API Key**: app.json에 placeholder로 되어 있음
4. **Service Worker**: 오프라인 지원 미구현
5. **.gitignore**: .env 파일이 포함되어 있지 않음

---

## ✅ 이미 구현됨

- Firebase Authentication (Google, Email)
- React Navigation (스택 네비게이션)
- 일일 시간 제한 (15분)
- 리워드 시스템
- 다크 모드
- 다국어 (한국어/영어)
- Pull-to-Refresh
- Whisper.cpp STT (로컬)
- Gemini API 요약
- 독서 기록 SQLite 저장
- 책/리뷰 localStorage 저장
