# 에러 처리와 로딩 상태 개선 가이드

## ✅ 완료된 작업

### 1. **API 에러 처리 개선** (`src/services/api.ts`)

#### 구현 내용
- ✅ 한글화된 에러 메시지
- ✅ 에러 코드별 사용자 친화적 메시지
- ✅ `userMessage` 필드 추가로 일관된 에러 처리

#### 에러 메시지 매핑
```typescript
- 네트워크 연결 실패 → "네트워크 연결을 확인해주세요."
- 401 Unauthorized → "로그인이 필요합니다."
- 403 Forbidden → "접근 권한이 없습니다."
- 404 Not Found → "요청하신 데이터를 찾을 수 없습니다."
- 500 Server Error → "서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요."
```

#### 사용법
```typescript
try {
  await apiService.someMethod();
} catch (err: any) {
  // err.userMessage로 한글화된 메시지 접근
  Alert.alert('에러', err.userMessage);
}
```

---

### 2. **공통 컴포넌트 생성**

#### LoadingSpinner (`src/components/LoadingSpinner.tsx`)
```typescript
import { LoadingSpinner } from '../src/components';

// 전체 화면 로딩
<LoadingSpinner fullScreen message="불러오는 중..." />

// 인라인 로딩
<LoadingSpinner size="small" message="처리 중..." />
```

#### ErrorMessage (`src/components/ErrorMessage.tsx`)
```typescript
import { ErrorMessage } from '../src/components';

// 전체 화면 에러
<ErrorMessage
  message="데이터를 불러오는데 실패했습니다."
  onRetry={() => loadData()}
  fullScreen
/>

// 인라인 에러
<ErrorMessage
  message="오류가 발생했습니다."
  onRetry={() => retry()}
/>
```

#### NetworkStatusBanner (`src/components/NetworkStatus.tsx`)
```typescript
import { NetworkStatusBanner } from '../src/components';

// App.js에 추가
<NetworkStatusBanner />
```

---

### 3. **record.tsx 에러 처리 개선**

#### 변경 사항
- ✅ `processAudio` 에러 처리 개선
- ✅ `handleSaveRecord` 에러 처리 개선
- ✅ 재시도 버튼 추가

#### before
```typescript
catch (err: any) {
  Alert.alert(t('record.error_title'), err.message);
}
```

#### after
```typescript
catch (err: any) {
  const errorMessage = err.userMessage || err.message || t('record.error_message');
  Alert.alert(
    t('record.error_title'),
    errorMessage,
    [
      { text: '취소', style: 'cancel' },
      { text: '다시 시도', onPress: () => processAudio(audioData) }
    ]
  );
}
```

---

### 4. **index.tsx 로딩/에러 상태 개선**

#### 추가된 상태
```typescript
const [loading, setLoading] = useState(true);
const [error, setError] = useState<string | null>(null);
```

#### 개선된 loadBooks 함수
```typescript
const loadBooks = useCallback(async () => {
  setLoading(true);
  setError(null);

  try {
    const savedBooks = await getSavedBooks();
    // ...
  } catch (err: any) {
    setError(err.userMessage || '책 목록을 불러오는데 실패했습니다.');
  } finally {
    setLoading(false);
  }
}, []);
```

#### UI에 추가할 코드 (수동 적용 필요)
```typescript
{/* Loading State */}
{loading && (
  <LoadingSpinner fullScreen message="책 목록을 불러오는 중..." />
)}

{/* Error Message */}
{!loading && error && (
  <View style={{ padding: spacing.l }}>
    <ErrorMessage message={error} onRetry={() => loadBooks()} />
  </View>
)}

{/* Content */}
{!loading && (
  // 기존 콘텐츠
)}
```

---

## 📋 다른 페이지에 적용하는 방법

### 1. 필요한 imports 추가
```typescript
import { LoadingSpinner, ErrorMessage } from '../src/components';
```

### 2. 상태 추가
```typescript
const [loading, setLoading] = useState(true);
const [error, setError] = useState<string | null>(null);
```

### 3. 데이터 로딩 함수 개선
```typescript
const loadData = async () => {
  setLoading(true);
  setError(null);

  try {
    // API 호출
    const response = await apiService.getData();
    setData(response);
  } catch (err: any) {
    console.error('Failed to load data:', err);
    setError(err.userMessage || '데이터를 불러오는데 실패했습니다.');
  } finally {
    setLoading(false);
  }
};
```

### 4. UI에 로딩/에러 상태 추가
```typescript
return (
  <View>
    {loading ? (
      <LoadingSpinner fullScreen message="불러오는 중..." />
    ) : error ? (
      <ErrorMessage
        message={error}
        onRetry={() => loadData()}
        fullScreen
      />
    ) : (
      // 기존 콘텐츠
      <YourContent />
    )}
  </View>
);
```

---

## 🚀 추가로 개선할 페이지

### 우선순위
1. **book-detail.tsx** - 책 상세 페이지
2. **book-search.tsx** - 책 검색 페이지
3. **calendar.tsx** - 달력 페이지
4. **settings.tsx** - 설정 페이지

### 예시: book-detail.tsx 개선
```typescript
// 1. 상태 추가
const [loading, setLoading] = useState(true);
const [error, setError] = useState<string | null>(null);

// 2. loadData 함수 개선
const loadData = useCallback(async () => {
  if (!params.bookId) return;

  setLoading(true);
  setError(null);

  try {
    const bookData = await getSavedBook(params.bookId);
    // ...
  } catch (err: any) {
    setError(err.userMessage || '책 정보를 불러오는데 실패했습니다.');
  } finally {
    setLoading(false);
  }
}, [params.bookId]);

// 3. UI에 추가
{loading && <LoadingSpinner fullScreen />}
{error && <ErrorMessage message={error} onRetry={() => loadData()} fullScreen />}
```

---

## 🔧 NetInfo 설치 필요

네트워크 상태 감지를 위해 `@react-native-community/netinfo` 설치 필요:

```bash
npm install @react-native-community/netinfo
```

**Web에서는 작동하지 않으므로 조건부 렌더링 필요:**
```typescript
import { Platform } from 'react-native';

if (Platform.OS !== 'web') {
  // NetInfo 사용
}
```

---

## ✨ 개선 효과

### Before
- ❌ 에러 발생 시 알 수 없는 에러 메시지
- ❌ 재시도 방법 없음
- ❌ 로딩 상태 표시 안됨
- ❌ 사용자 경험 저하

### After
- ✅ 한글화된 사용자 친화적 에러 메시지
- ✅ 재시도 버튼으로 쉬운 복구
- ✅ 명확한 로딩 인디케이터
- ✅ 일관된 UX

---

## 📝 체크리스트

- [x] API 에러 처리 개선
- [x] LoadingSpinner 컴포넌트 생성
- [x] ErrorMessage 컴포넌트 생성
- [x] NetworkStatusBanner 컴포넌트 생성
- [x] record.tsx 에러 처리 개선
- [x] index.tsx 상태 관리 추가
- [ ] book-detail.tsx 적용 (수동 필요)
- [ ] book-search.tsx 적용 (수동 필요)
- [ ] calendar.tsx 적용 (수동 필요)
- [ ] settings.tsx 적용 (수동 필요)
- [ ] NetInfo 설치
- [ ] 각 페이지에 일관된 로딩/에러 처리 추가
