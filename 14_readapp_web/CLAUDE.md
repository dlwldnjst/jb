# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 언어 설정 (Language Setting)

**중요: 모든 응답은 한국어로 작성하십시오.**

- 모든 설명, 메시지, 주석은 한국어로 작성
- 기술 용어는 영어 원문을 괄호 안에 병기 가능 (예: "컴포넌트(Component)를 수정")
- 코드 예시는 예외적으로 영어로 유지
- 자연스럽고 명확한 한국어 사용자 중심의 응답

## 작업일지 자동 기록 (Automatic Work Log)

모든 작업 결과는 자동으로 작업일지에 기록됩니다:
- 작업일지 파일: `~/work_log.txt` (사용자 홈 디렉토리)
- 기록 내용: 날짜, 시간, 작업 유형, 결과 요약
- PostToolUse Hook을 통해 자동 기록

---

## Project Overview

**낭독하다 (Nangdok)** is a Korean reading tracking application that automatically converts spoken reading audio to text using STT (Speech-to-Text). Users record their reading sessions, the app transcribes the audio using local whisper.cpp, summarizes content with LLM, and manages reading records.

**Service Flow:**
1. 책 등록 (바코드 / 제목 → 표지 기반 저장)
2. 낭독 시작 → 음성 녹음
3. 녹음 파일 저장
4. STT 처리 (whisper.cpp)
5. 텍스트 결과를 LLM으로 요약
6. 오늘의 낭독 기록 제공 (요약 / 인용 / 키워드)

**STT Processing:** 비실시간 (세션 종료 후 배치 처리)

### Core Features
- **Audio Recording**: Maximum 15-minute sessions with pause exclusion
- **Local STT**: whisper.cpp for privacy-focused offline transcription (Apple Silicon optimized)
- **AI Summarization**: Google Gemini API for text summarization
- **OCR**: Image text extraction for book covers
- **Daily Limits**: 15 minutes free daily usage tracking with ad-based rewards
- **Calendar**: Monthly reading statistics visualization
- **Background Tasks**: Async job queue for long-running operations
- **Cross-Platform**: Single codebase supports Web, iOS, and Android via Expo

---

## Development Commands

### Backend (Python + FastAPI)

```bash
# Activate virtual environment
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Setup whisper.cpp (one-time)
./scripts/setup_whisper.sh

# Download whisper model (one-time)
./scripts/download_model.sh small  # Options: tiny, base, small, medium, large-v3

# Start development server (IMPORTANT: port 8005, not 8000!)
uvicorn app.main:app --host 0.0.0.0 --port 8005 --reload

# Run tests
pytest                           # All tests
pytest tests/test_stt.py        # STT module tests
pytest tests/test_health.py     # Health check tests

# Health check endpoint
curl http://localhost:8005/api/health
```

### Frontend (Expo + React Native)

**CRITICAL VERSION REQUIREMENTS:**
- **Expo SDK 49** (NOT SDK 52+ - causes "import.meta" errors on web)
- **React Navigation 6.x** (NOT expo-router - migrated for web stability)
- **React Native 0.72.10** (compatible with SDK 49)
- **NativeWind 2** (NOT v4 - use babel-preset-expo)
- **Backend Port**: 8005 (configured in app.json and .env)

```bash
cd frontend

# Install dependencies
npm install

# Start development server (opens web at http://localhost:8081)
npm start

# Start for network access (accessible from other PCs)
npx expo start --web --host lan --clear

# Start for specific platforms
npm run ios      # iOS simulator (requires Mac + Xcode)
npm run android  # Android emulator (requires Android Studio)
npm run web      # Browser only

# Build for production
npm run build    # Export web to dist/ directory
```

**Metro Bundler Cache Issues:**
```bash
# Clear cache and restart
npm start --clear

# Reset node_modules completely
rm -rf node_modules package-lock.json
npm install

# Clear Expo shared cache
rm -rf .expo
npx expo start --clear
```

**File Watching Issues (macOS):**
If you encounter "EMFILE: too many open files, watch" errors:
```bash
# Install Watchman (Facebook's file watching tool)
brew install watchman

# Create .watchmanconfig in frontend root
echo '{}' > frontend/.watchmanconfig
```

---

## Architecture

### Cross-Platform Strategy

**Platform Deployment Goal:**
- **Android**: Google Play Store with native app
- **iOS**: PWA (Progressive Web App) via web only - NO App Store distribution
- **Web**: PWA with identical design/features to Android app
- **Single Codebase**: Unified management for all platforms

**CRITICAL: React Navigation (not expo-router)**
- This project migrated from expo-router to **React Navigation 6.x** for web stability
- All navigation uses `@react-navigation/native` and `@react-navigation/stack`
- Screen components receive `navigation` and `route` props
- Navigation: `navigation.navigate('ScreenName', { params })`
- Back navigation: `navigation.goBack()`

The frontend uses **Expo (React Native)** with React Navigation. A single codebase supports three platforms:

1. **Web**: React Native Web + browser APIs (MediaRecorder, localStorage)
2. **iOS**: React Native + expo-av + AsyncStorage/SecureStore (for development only)
3. **Android**: React Native + expo-av + AsyncStorage/SecureStore

Platform-specific code uses `Platform.OS` detection:
```typescript
import { Platform } from 'react-native';

if (Platform.OS === 'web') {
  // Browser-specific code (MediaRecorder, localStorage)
} else {
  // Native-specific code (expo-av, AsyncStorage)
}
```

### High-Level Data Flow

1. **Recording**: User records audio (Web: MediaRecorder, Native: expo-av)
2. **Upload**: Audio file uploaded to backend
3.**STT Processing**: whisper.cpp converts audio to text locally
4. **Summarization**: Gemini API summarizes transcribed text
5.**Storage**: Results stored (Web: localStorage/IndexedDB, Native: AsyncStorage)
6.**Display**: Frontend shows transcription and summary

### Backend Structure

```
app/
├── main.py              # FastAPI app entry point with CORS, rate limiting, security
├── config.py            # Settings from environment variables
├── models.py            # SQLAlchemy ORM models (UserUsage, RewardTransaction, Notice, ReadingRecord)
├── database.py          # Database session management
├── routers/             # API endpoints (auth, stt, summary, ocr, chat, notices, usage, tasks, records)
├── services/            # Business logic layer
│   ├── whisper_service.py  # whisper.cpp wrapper with subprocess
│   ├── llm_service.py      # Gemini API client
│   └── ocr_service.py      # OCR processing
└── utils/
    ├── audio.py          # Audio utility functions (WAV conversion)
    ├── tasks.py          # Background task queue manager
    ├── errors.py         # Custom exception classes
    └── logger.py         # Centralized logging (api_logger, stt_logger)
```

### Frontend Structure (Expo/React Native)

**IMPORTANT: React Navigation Architecture**

```
frontend/
├── App.js              # React Navigation entry point (Stack Navigator with 13 screens)
├── app/                # Screen components (NOT expo-router file-based routing)
│   ├── index.tsx       # Home screen (book list)
│   ├── book-search.tsx # Kakao book search
│   ├── book-detail.tsx # Book details, status, tags, records, review count
│   ├── record.tsx      # Recording screen with daily limit management
│   ├── result.tsx      # STT result page
│   ├── calendar.tsx    # Calendar view with monthly reading statistics
│   ├── stats.tsx       # Reading statistics
│   ├── reviews.tsx     # Review list
│   ├── review-detail.tsx # Review details
│   ├── settings.tsx    # Settings page (theme, language, user info, data management)
│   ├── notices.tsx     # Notices page
│   ├── intro.tsx       # App introduction page
│   └── login.tsx       # Firebase authentication (Google, Email)
├── src/
│   ├── components/     # Reusable UI components
│   ├── services/       # Cross-platform services
│   │   ├── api.ts         # Backend API client with Firebase user ID injection
│   │   ├── api-kakao.ts   # Kakao book search API client
│   │   ├── firebase.ts    # Firebase auth (Expo Constants for config)
│   │   ├── firestore.ts    # Firestore CRUD for sync
│   │   └── storage.ts     # Platform-aware storage + book management
│   ├── contexts/      # React contexts (Auth, Theme, Language)
│   │   └── ThemeContext.tsx # Complete design system (colors, typography, spacing, radius)
│   ├── types/         # TypeScript definitions (SavedBook, KakaoBook, BookReview, ReadingStatus, etc.)
│   └── locales/       # i18n translations (ko, en)
│       └── translations.ts # Korean & English translations for all UI strings
├── app.json           # Expo configuration (Firebase, platform settings, API URL: port 8005)
├── babel.config.js    # Babel configuration (babel-preset-expo)
├── metro.config.js    # Metro bundler (simplified for SDK 49)
├── tailwind.config.js # TailwindCSS for NativeWind 2
├── postcss.config.js   # PostCSS with require() syntax (not object syntax)
└── package.json       # Dependencies (Expo 49.0.0, React Native 0.72.10, React Navigation 6.1.18)
```

---

## Key Concepts

### Cross-Platform Audio Recording

**Web (MediaRecorder API):**
- Uses `navigator.mediaDevices.getUserMedia({ audio: true })`
- Browser-specific MIME types (audio/webm, audio/mp4)
- No native pause/resume (workaround required)
- Web Audio API for volume metering (50ms updates)

**Native (expo-av):**
- Uses `Audio.Recording` from expo-av
- Native pause/resume supported
- Platform-specific permissions handling

**Implementation:**
```typescript
// src/hooks/useRecording.ts
export const useRecording = (options) => {
  if (Platform.OS === 'web') {
    return useWebRecording(options);  // MediaRecorder
  } else {
    return useNativeRecording(options);  // expo-av
  }
};
```

**Critical Pattern: Async State Updates**
```typescript
// ❌ WRONG - accessing audio state synchronously after stopRecording()
const handleStop = () => {
  stopRecording();
  processAudio(audioBlob);  // undefined! hook updates asynchronously
};

// ✅ CORRECT - useEffect pattern
const [shouldProcess, setShouldProcess] = useState(false);

const handleStopRecording = () => {
  stopRecording();
  setShouldProcess(true);
};

useEffect(() => {
  if (shouldProcess && (audioBlob || audioUri)) {
    setShouldProcess(false);
    processAudio(audioBlob || audioUri);
  }
}, [shouldProcess, audioBlob, audioUri, processAudio]);
```

### Cross-Platform Storage

**Platform Detection:**
```typescript
// src/services/storage.ts
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const storage = {
  get: async (key) => {
    if (Platform.OS === 'web') {
      return JSON.parse(localStorage.getItem(key) || 'null');
    } else {
      const item = await AsyncStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    }
  },
  // ... set, remove, clear
};
```

### Firebase Authentication with Expo

**Configuration (app.json):**
```json
{
  "expo": {
    "extra": {
      "firebaseApiKey": "AIzaSyD4WptvU8MtWXy41EA40pInJLin6WrX2dk",
      "firebaseAuthDomain": "readapp-72154.firebaseapp.com",
      "firebaseProjectId": "readapp-72154",
      "firebaseStorageBucket": "readapp-72154.firebasestorage.app",
      "firebaseMessagingSenderId": "834498201190",
      "firebaseAppId": "1:834498201190:web:3a70d10a687e3536208fa7"
    }
  }
}
```

**Firebase Initialization Graceful Degradation:**
- If `firebaseApiKey` is "YOUR_FIREBASE_API_KEY" (placeholder), Firebase is not initialized
- `onAuthChange` returns a no-op function instead of calling onAuthStateChanged
- This allows the app to work without Firebase (using device_id fallback)

### React Navigation (Primary Navigation System)

**Architecture:**
- All screens use React Navigation Stack Navigator
- Defined in `App.js` with `createStackNavigator()`
- 13 screens registered: Home, BookSearch, BookDetail, Record, Result, Calendar, Stats, Reviews, ReviewDetail, Settings, Notices, Login, Intro

**Navigation Pattern:**
```typescript
// All screen components receive navigation props
export default function BookDetailScreen({ route, navigation }: any) {
  const params = route.params; // Access navigation params

  // Navigate to screen
  navigation.navigate('Record', { bookId: params.bookId });

  // Go back
  navigation.goBack();

  // Replace current screen
  navigation.replace('Home');
}
```

**useFocusEffect for Data Reload:**
```typescript
import { useFocusEffect } from '@react-navigation/native';

useFocusEffect(
  useCallback(() => {
    loadBooks(); // Reload data when screen gains focus
  }, [loadBooks])
);
```

### Daily Time Limits & Rewards

**Calculation Rules (from readme.md section 14):**
1. **Session-based Recording**: Time measured from record start to stop
2. **Pause Exclusion**: Only active recording time counted (paused time excluded)
3. **Per-Book Accumulation**: Each session's time accumulates to book's total reading time
   - On save: `existing_time + new_session_time`
   - On delete: `existing_time - deleted_session_time`
4. **Daily Limit Management**:
   - Maximum 15 minutes (900 seconds) per day
   - App checks today's accumulated time on startup
   - Recording screen calculates: `15분 - 오늘의 누적 시간`
   - Auto-stop when daily limit reached during recording

**Backend Endpoints:**
- `GET /usage/{device_id}` - Returns: `{device_id, used_seconds, bonus_seconds, reward_count_today}`
- `POST /usage/{device_id}/reward` - Claim ad reward (max 2 per day, 900 seconds each)
- Frontend integration: `apiService.claimReward(transactionId, amount)`

### Book Management System

**Data Types:**
```typescript
type ReadingStatus = 'want' | 'reading' | 'completed' | 'stopped';

interface SavedBook {
  id: string;
  kakaoBook: KakaoBook;
  addedAt: string;
  recordCount: number;
  reviewCount: number;
  status: ReadingStatus;
  startedAt?: string;
  completedAt?: string;
  currentPage?: number;
  totalPages?: number;
  tags?: string[];
  readingTime?: number; // Total seconds read
}
```

**Storage Functions (src/services/storage.ts):**
```typescript
// Book CRUD
getSavedBooks(): Promise<SavedBook[]>
saveKakaoBook(kakaoBook: KakaoBook): Promise<SavedBook>
updateBookStatus(bookId: string, status: ReadingStatus): Promise<SavedBook | null>
updateSavedBook(bookId: string, updates: Partial<SavedBook>): Promise<SavedBook | null>

// Reviews
getReviews(): Promise<BookReview[]>
saveReview(review: Omit<BookReview, 'id'>): Promise<BookReview>
deleteReview(reviewId: string): Promise<void>

// Reading records (linked to books)
getAllReadings(): Promise<ReadingRecord[]>
getReadingsByBookId(bookId: string): Promise<ReadingRecord[]>
```

### Internationalization (i18n)

**Language System:**
- **Provider**: `LanguageProvider` wraps the app (see `src/contexts/LanguageContext.tsx`)
- **Supported Languages**: Korean (`ko`), English (`en`)
- **Storage**: Language preference persisted to localStorage/AsyncStorage
- **Translation File**: `src/locales/translations.ts` with nested key structure

**Usage Pattern:**
```typescript
import { useLanguage } from '../src/contexts/LanguageContext';

export default function MyScreen() {
  const { t, language, setLanguage } = useLanguage();

  return (
    <View>
      <Text>{t('record.title')}</Text>  // Nested keys supported
      <Text>{t('settings.language')}</Text>

      {/* Language toggle in settings.tsx */}
      <TouchableOpacity onPress={() => setLanguage('en')}>
        <Text>{t('settings.english')}</Text>
      </TouchableOpacity>
    </View>
  );
}
```

**Translation Keys:**
- Use dot notation for nested keys: `t('record.start')`
- Parameter substitution: `t('settings.import_books').replace('{count}', String(count))`
- All user-facing strings MUST be translated (no hardcoded Korean/English in components)
- STT language detection: `language === 'en' ? 'en' : 'ko'` passed to transcription API

### Background Task System

In-memory task queue for long-running operations:
- Max 3 concurrent tasks
- Status tracking: PENDING → RUNNING → COMPLETED/FAILED
- Auto-cleanup of tasks older than 24 hours

**Usage:**
```python
from app.utils.tasks import task_manager

task_id = task_manager.create_task(
    some_long_running_function,
    arg1, arg2,
    kwarg=value
)
status = task_manager.get_task(task_id)
```

### File Lifecycle Policy

**Client:**
- Web: Recording files stored as Blob in memory/IndexedDB
- Native: Stored in app's file system via expo-file-system
- User controls persistence

**Server:**
- Uploaded files stored temporarily in `UPLOAD_DIR`
- Deleted immediately after processing in `finally` blocks
- Converted WAV files and intermediate `.wav.txt` files also deleted

---

## Environment Configuration

### Backend (.env in project root)

```bash
# Whisper Settings
WHISPER_MODEL_PATH=./models/ggml-small.bin
WHISPER_CPP_PATH=./whisper.cpp/build/bin/whisper-cli

# File paths
UPLOAD_DIR=./uploads
RECORDS_DIR=./records

# API Keys
GEMINI_API_KEY=your_gemini_api_key
GOOGLE_VISION_API_KEY=your_vision_api_key
KAKAO_API_KEY=your_kakao_api_key

# Server Settings
HOST=0.0.0.0
PORT=8000  # ⚠️ Note: Currently using 8005 (see frontend configuration)

# CORS (comma-separated)
ALLOWED_ORIGINS=http://localhost:8081,http://192.168.*:8081
```

### Frontend (app.json + .env/frontend)

**IMPORTANT: API URL Configuration**
The backend API URL is configured in TWO places:
1. `frontend/app.json` under `extra.apiUrl` (for Constants.expoConfig access)
2. `frontend/.env` as `EXPO_PUBLIC_API_URL` (highest priority)

**Current Configuration:**
```json
{
  "extra": {
    "apiUrl": "http://localhost:8005/api",  // ✅ Using port 8005
    "firebaseApiKey": "AIzaSyD4WptvU8MtWXy41EA40pInJLin6WrX2dk",
    "firebaseAuthDomain": "readapp-72154.firebaseapp.com",
    "firebaseProjectId": "readapp-72154",
    "firebaseStorageBucket": "readapp-72154.firebasestorage.app",
    "firebaseMessagingSenderId": "834498201190",
    "firebaseAppId": "1:834498201190:web:3a70d10a687e3536208fa7"
  }
}
```

```env
EXPO_PUBLIC_API_URL=http://localhost:8005/api
EXPO_PUBLIC_FIREBASE_API_KEY=AIzaSyD4WptvU8MtWXy41EA40pInJLin6WrX2dk
EXPO_PUBLIC_KAKAO_API_KEY=3f08673e320fcbd2891b14f25ad2c9d7
```

**To find your LAN IP (for testing from other devices):**
```bash
# macOS
ipconfig getifaddr en0

# Windows
ipconfig

# Linux
hostname -I
```

---

## Technology Stack

**Backend:**
- Python 3.11+ with FastAPI (async)
- whisper.cpp (local STT, Apple Silicon optimized)
- Google Gemini API (LLM summarization)
- SQLAlchemy + SQLite (development) / PostgreSQL (production)
- FFmpeg (audio conversion)
- SlowAPI (rate limiting)

**Frontend:**
- **Expo 49.0.0** (React Native framework) - **NOT SDK 52+** (import.meta breaks web)
- **React Navigation 6.1.18** (@react-navigation/native, @react-navigation/stack)
- **React Native 0.72.10** (core framework)
- React Native Web 0.19.6** (web platform)
- **NativeWind 2.0.11** (TailwindCSS for React Native)
- **TailwindCSS 3.4.17**
- **Firebase 12.7.0** (authentication)
- expo-av 13.4.1 (audio recording on native)
- @tanstack/react-query 5.90.15 (server state)
- TypeScript 5.1.3

**Critical Version Notes:**
- **Do NOT upgrade to SDK 52+** - it breaks web bundling with import.meta errors
- All navigation uses React Navigation, not expo-router
- All screens must receive `{ route, navigation }` props
- Backend runs on port **8005**, not 8000

---

## Development Patterns

### Backend
- **Async/Await**: All endpoint handlers are async
- **Dependency Injection**: Database sessions via `get_db()`
- **File Cleanup**: Always use `finally` blocks for temp file deletion
- **Error Handling**: Custom `APIException` with standardized responses
- **Service Layer**: Business logic separated from routes
- **Logging**: Centralized loggers (api_logger, stt_logger)
- **API Response Format**: Some endpoints return data directly, NOT wrapped in `{success, data}` structure
  - Example: `/usage/{device_id}` returns `UserUsage` object directly
  - Frontend `api.ts` handles this: `return response.data` (not `response.data.data`)

### Frontend
- **Platform Detection**: Use `Platform.OS` for web vs native code paths
- **React Native Components**: View, Text, Pressable, ScrollView (not div, p, button)
- **Custom Hooks**: Reusable logic extraction (useRecording, useApi, useLocalStorage)
- **Context API**: Theme, language, and auth state management
- **React Navigation**: `navigation.navigate()` for programmatic navigation
- **i18n**: All user-facing strings use `t()` function from `useLanguage()` hook
- **TypeScript**: Strong typing with strict mode
- **Async State Updates**: Critical for recording workflow
- **useRef for Callback Dependencies**: When passing callbacks to custom hooks that create circular dependencies
- **StyleSheet over className**: Use `StyleSheet.create()` instead of `className` for NativeWind 2

---

## Special Setup Requirements

### Backend
1. **Apple Silicon Mac**: M1/M2/M4 with Xcode Command Line Tools
2. **whisper.cpp Build**: Run `./scripts/setup_whisper.sh` before first use
3. **Model Download**: Start with `small` model, upgrade as needed
4. **API Keys**: Gemini, Google Vision, Kakao keys required

### Frontend
1. **Node.js 18+**: Required for Expo 49
2. **Expo CLI**: `npm install -g expo-cli`
3. **Firebase Project**: Enable Authentication in Firebase Console
4. **Microphone Permissions**:
   - Web: HTTPS required in production
   - iOS: Configured in app.json Info.plist
   - Android: Configured in app.json permissions
5. **NativeWind 2**: Requires TailwindCSS 3.x, different from v4
6. **Watchman (macOS)**: Required for file watching to avoid "EMFILE" errors

---

## Metro Bundler Configuration

**Current State (Expo SDK 49 + NativeWind 2):**
The `metro.config.js` is simplified for SDK 49:

```javascript
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const config = getDefaultConfig(projectRoot);

config.resolver.unstable_enablePackageExports = true;
process.env.EXPO_ROUTER_APP_ROOT = path.resolve(projectRoot, 'app');

module.exports = config;
```

**NativeWind 2 Configuration:**
NativeWind 2 uses babel-preset instead of complex Metro configuration:
- `babel.config.js` uses `babel-preset-expo`
- `tailwind.config.js` contains content paths and theme configuration
- `postcss.config.js` uses require() syntax (not object syntax)

**Common Issues:**
- Module not found errors: Run `npx expo start --clear`
- "import.meta" errors: Ensure using Expo SDK 49, not 52
- File watching errors on macOS: Install Watchman (`brew install watchman`)
- **"Unable to resolve 'expo-router'"**: Project uses React Navigation, use `navigation.navigate()` instead
- "Use process(css).then(cb) to work with async plugins": Use require() syntax in postcss.config.js

---

## Platform-Specific Notes

### Web
- Uses MediaRecorder API for audio recording
- Uses localStorage for small data, IndexedDB for large blobs
- Requires HTTPS for microphone access in production
- Firebase Auth uses web SDK

### iOS
- Uses expo-av Audio.Recording for audio
- Uses AsyncStorage + SecureStore for data
- Requires native build for App Store distribution
- Info.plist includes microphone permission description

### Android
- Uses expo-av Audio.Recording for audio
- Uses AsyncStorage + SecureStore for data
- Requires native build for Play Store distribution
- AndroidManifest.xml includes RECORD_AUDIO permission

---

## Network Development

### Accessing Web App from Other Devices

**Development (Local Network):**
```bash
# Frontend - Start with LAN binding
npx expo start --web --host lan

# Backend - Bind to all interfaces
uvicorn app.main:app --host 0.0.0.0 --port 8005
```

**CORS Configuration (.env):**
Add your local network IP to `ALLOWED_ORIGINS`:
```bash
ALLOWED_ORIGINS=http://localhost:8081,http://192.168.x.x:8081
```

**Access URL Format:**
- Frontend: `http://YOUR_IP:8081`
- Backend API: `http://YOUR_IP:8005/api`

**Important Notes:**
- Both devices must be on the same network
- Backend must bind to `0.0.0.0`, not `localhost`
- Frontend uses `--host lan` flag for network exposure
- CORS must allow the network IP range

---

## Troubleshooting

### Common Expo/Web Issues

**"Cannot use 'import.meta' outside a module"**
- **Cause**: Expo SDK 52+ + React Native 0.76.9 incompatibility with web
- **Solution**: Use Expo SDK 49 with React Native 0.72.10 (current setup)
- **Do NOT upgrade to SDK 52** unless you only target native platforms

**"EMFILE: too many open files, watch"**
- **Cause**: Metro bundler exceeds macOS file descriptor limit
- **Solution**: Install Watchman - `brew install watchman`
- **Prevention**: Ensure `.watchmanconfig` exists in frontend root

**"Use process(css).then(cb) to work with async plugins"**
- **Cause**: PostCSS configuration using object syntax instead of array
- **Solution**: Update `postcss.config.js` to use require() syntax:
  ```javascript
  module.exports = {
    plugins: [
      require('tailwindcss/nesting'),
      require('tailwindcss'),
      require('autoprefixer'),
    ],
  }
  ```

**Web app not accessible from other PCs**
- **Cause**: Server bound to localhost, not network interface
- **Solution**:
  1. Frontend: `npx expo start --web --host lan`
  2. Backend: `uvicorn app.main:app --host 0.0.0.0 --port 8005`
  3. CORS: Add network IP to `ALLOWED_ORIGINS` in .env

**"Package expo-secure-store does not contain a valid config plugin"**
- **Cause**: expo-secure-store in plugins array incompatible with SDK 50
- **Solution**: Remove from plugins array in app.json (use direct import instead)

**Metro bundler caching issues**
- **Symptoms**: Changes not reflected, stale code
- **Solution**:
  ```bash
  rm -rf .expo node_modules/.cache
  npx expo start --clear
  ```

### Backend Issues

**whisper.cpp not found**
- **Cause**: whisper.cpp not built or model not downloaded
- **Solution**:
  1. Run `./scripts/setup_whisper.sh`
  2. Run `./scripts/download_model.sh small`

**STT processing timeout**
- **Cause**: Long audio files or slow CPU
- **Solution**: Increase timeout in FastAPI endpoint or use smaller model

**Database migration issues**
- **Solution**: See `POSTGRES_MIGRATION.md` for detailed migration guide

### Frontend Runtime Errors

**"Element type is invalid: expected a string... but got: undefined"**
- **Cause**: Missing component import (e.g., `RefreshControl` not imported but used in ScrollView)
- **Common locations**: `book-detail.tsx`, `record.tsx`
- **Solution**: Ensure all components used in JSX are imported from 'react-native'

**"Cannot read properties of undefined (reading 'bonus_seconds')"**
- **Cause**: API response structure mismatch
- Backend returns data directly: `{device_id, used_seconds, bonus_seconds, ...}`
- Frontend expects wrapped: `{success: true, data: {...}}`
- **Solution**: Check `api.ts` `getUsage()` method - should return `response.data`, not `response.data.data`

**Recording stops but doesn't proceed to text processing**
- **Cause**: Accessing `audioBlob`/`audioUri` synchronously after `stopRecording()`
- The hook updates these values asynchronously in `onstop` callback
- **Solution**: Always use `useEffect` pattern (see Development Patterns > Frontend > Async State Updates)

**Navigation params undefined**
- **Cause**: Using expo-router patterns with React Navigation
- **Wrong**: `router.push()` or `useRouter()`
- **Correct**: `navigation.navigate('ScreenName', { params })`
- **All screens receive**: `{ route, navigation }` props from React Navigation

**"table reading_records has no column named book_id"**
- **Cause**: Database schema changed but SQLite table not updated
- **Solution**:
  1. Delete database file: `rm /Users/emile/Desktop/coding/14_readapp_web/app.db`
  2. Restart backend (auto-recreates table with new schema)
  3. Test the endpoint again

**Firebase "auth/already-initialized"**
- **Cause**: Calling `initializeAuth()` after `getAuth()` causes conflict
- **Solution**: Use `getAuth()` for initialization, then call `setPersistence(auth, browserLocalPersistence)` in auth functions
- **Pattern**: See `src/services/firebase.ts` lines 75-85 for implementation

**Firebase "auth/argument-error"**
- **Cause**: Using `initializeAuth()` standalone without proper configuration
- **Solution**: Always call `getAuth()` first, then `setPersistence()` on sign-in attempts

---

## Important Files

**Backend:**
- `app/config.py` - Centralized settings
- `app/main.py` - FastAPI initialization and middleware
- `app/models.py` - SQLAlchemy ORM models
- `app/utils/tasks.py` - Background task queue
- `app/routers/stt.py` - STT upload and processing
- `app/routers/usage.py` - Daily limits and rewards
- `app/routers/records.py` - Reading records CRUD (book_id support added)

**Frontend:**
- `App.js` - React Navigation entry point with Stack Navigator
- `app.json` - Expo configuration (Firebase, API URL: port 8005)
- `metro.config.js` - Metro bundler (simplified for SDK 49)
- `babel.config.js` - Babel configuration (babel-preset-expo)
- `src/contexts/ThemeContext.tsx` - Complete design system (colors, typography, spacing, radius)
- `src/services/storage.ts` - Platform-aware storage + book management
- `src/services/api.ts` - Backend API client with user ID injection
- `src/services/firebase.ts` - Firebase auth with persistence handling
- `src/contexts/AuthContext.tsx` - Authentication state with data migration
- `src/contexts/LanguageContext.tsx` - i18n provider with t() function
- `src/hooks/useRecording.ts` - Cross-platform recording hook
- `app/record.tsx` - Recording screen with cancel button (lines 319-330)
- `app/result.tsx` - Result screen with immediate navigation (lines 18-45)
- `tailwind.config.js` - TailwindCSS configuration (NativeWind 2)
- `postcss.config.js` - PostCSS with require() syntax

**Documentation:**
- `readme.md` - Korean architecture documentation
- `EXPO_MIGRATION_STATUS.md` - Migration status and troubleshooting
- `NOTICE_MANAGEMENT.md` - Notice system documentation
- `POSTGRES_MIGRATION.md` - Database migration guide

---

## Recent Implementation Notes (2025-01)

**Daily Limit Management (Fully Implemented):**
- ✅ Backend: `/usage/{device_id}` endpoint tracks daily usage
- ✅ Frontend: `record.tsx` displays remaining time and enforces limits
- ✅ Auto-stop when daily limit (900s base + bonus) reached
- ✅ Reward system: `POST /usage/{device_id}/reward` endpoint operational
- ⚠️ Note: API returns data directly, NOT wrapped in `{success, data}`

**Recording Workflow (Critical Pattern):**
- `stopRecording()` is async - updates `audioBlob`/`audioUri` in `onstop` callback
- Always use `useEffect` to detect when audio is ready for processing
- Never access audio state synchronously after stopping recording
- Use `useRef` to break circular dependencies with hook callbacks

**i18n System (Fully Implemented):**
- ✅ Korean and English translations complete
- ✅ Language toggle in settings screen
- ✅ All UI strings use `t()` function
- ✅ STT language automatically switches based on selected language
- ✅ Firebase auth now configured (API key provided)
- ✅ `.env` files created for Firebase and Kakao API keys

**Common Pitfalls Fixed:**
1. Missing `RefreshControl` import in `book-detail.tsx`
2. API response structure mismatch (`response.data` vs `response.data.data`)
3. Async state updates in recording workflow
4. Circular dependencies in custom hooks
5. "table reading_records has no column named book_id" - Fixed by deleting and recreating database
6. Backend port mismatch (8000 vs 8005) - Fixed by updating app.json and .env
7. Firebase "auth/already-initialized" error - Fixed by using `setPersistence()` instead of `initializeAuth()`
8. Firebase "auth/argument-error" - Fixed by calling `getAuth()` first, then `setPersistence()` on sign-in

**Data Storage Architecture (CRITICAL):**
- ✅ **Reading records stored in**: Server SQLite database (`POST /api/records`)
- ✅ **Books/Reviews stored in**: localStorage/AsyncStorage (client-side only)
- ⚠️ **MUST use API for reading records**: All screens that display reading records MUST use `apiService.getRecords()`, NOT `db.getAllReadings()`
- ✅ **Fixed files** (2025-01-03):
  - `book-detail.tsx`: Now uses `apiService.getRecords()` instead of `db.getAllReadings()`
  - `calendar.tsx`: Now uses `apiService.getRecords()` and `record.created_at` instead of `record.recorded_at`
  - `search.tsx`: Now uses `apiService.getRecords()` instead of `db.getAllReadings()`
  - `settings.tsx`: Now uses `apiService.getRecords()` instead of `db.getAllReadings()`
  - `index.tsx`: Now calculates recordCount from API instead of localStorage
- ⚠️ **Pattern**: When adding new screens that display reading records, always import `apiService` and call `getRecords()`

**Error Handling & Loading States (2025-01-03):**
- ✅ **API error handling improved**: All API errors now include `userMessage` field with Korean messages
- ✅ **Common components created**:
  - `LoadingSpinner`: Reusable loading indicator with fullScreen and inline modes
  - `ErrorMessage`: Error display with retry button
  - `NetworkStatusBanner`: Network connectivity indicator (requires @react-native-community/netinfo)
- ✅ **Files updated**:
  - `src/services/api.ts`: Enhanced error interceptor with Korean error messages
  - `app/record.tsx`: Improved error handling with retry buttons
  - `app/index.tsx`: Added loading and error states
- 📖 **Guide**: See `ERROR_HANDLING_GUIDE.md` for complete error handling patterns

**Pre-Release Security Fixes (2025-01-03):**
- ✅ **.gitignore updated**: Added `.env`, `.env.local`, `.env.production`, `.env.development`
- ✅ **Port统一**: All API URLs now use port 8005 (app.json, .env, api.ts)
- ✅ **Kakao API Key**: Updated in app.json (previously placeholder)
- ✅ **.env.example created**: Template for environment variables without actual keys
- 📖 **Checklist**: See `PRE_RELEASE_CHECKLIST.md` for complete pre-release checklist

**Project Cleanup (2025-01-03):**
- ✅ Removed all .bak, .backup files
- ✅ Removed Vite-related files (project migrated to Expo)
- ✅ Removed dist/ build artifacts
- 📖 **Summary**: See `CLEANUP_SUMMARY.md` for complete cleanup details

**Firebase Auth Persistence (2025-01-03):**
- ✅ **Web login persistence**: Configured `browserLocalPersistence` via `setPersistence()`
- ✅ **Implementation**: Persistence set on first sign-in attempt (not during init to avoid conflicts)
- ✅ **Pattern**: `getAuth(app)` for initialization, then `setPersistence(auth, browserLocalPersistence)` in auth functions
- ⚠️ **Critical**: Do NOT use `initializeAuth()` - causes "auth/already-initialized" error
- ✅ **Result**: Login state persists across browser refresh using IndexedDB

**UI/UX Improvements (2025-01-03):**
- ✅ **Recording screen cancel button**: Added "취소" button in `record.tsx` header (visible only before recording starts)
- ✅ **Save flow navigation**: Removed blocking Alert dialogs in `result.tsx` and `record.tsx`
- ✅ **Immediate navigation**: After save, directly navigate to BookDetail (if bookId exists) or Home (if not)
- ✅ **Database schema fix**: Recreated `reading_records` table with `book_id` column (deleted app.db and let backend recreate)

---

## 📚 Documentation Index

### Core Documentation
- **CLAUDE.md** (이 파일) - 프로젝트 개발 가이드
- **readme.md** - 아키텍처 설계 (Korean)
- **plan.md** - 프로젝트 계획
- **AGENTS.md** - 저장소 가이드라인

### Development Guides
- **ERROR_HANDLING_GUIDE.md** - 에러 처리 및 로딩 상태 패턴
- **PRE_RELEASE_CHECKLIST.md** - 출시 전 점검 목록

### Feature Documentation
- **NOTICE_MANAGEMENT.md** - 공지사항 시스템
- **POSTGRES_MIGRATION.md** - 데이터베이스 마이그레이션 가이드

### Deployment & Security
- **DEPLOYMENT.md** - 배포 가이드 (웹 PWA + Android + Google Play Store)
- **SECURITY_REPORT.md** - 보안 조치 완료 보고서 (CRITICAL + HIGH + MEDIUM)
- **PRIVACY_POLICY.md** - 개인정보처리방침

