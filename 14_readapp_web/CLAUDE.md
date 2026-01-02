# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**낭독하다 (Nangdok)** is a Korean reading tracking application that automatically converts spoken reading audio to text using STT (Speech-to-Text). Users record their reading sessions, the app transcribes the audio using local whisper.cpp, summarizes content with LLM, and manages reading records.

### Core Features
- **Audio Recording**: Maximum 15-minute sessions with pause exclusion
- **Local STT**: whisper.cpp for privacy-focused offline transcription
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

# Start development server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

# Run tests
pytest                           # All tests
pytest tests/test_stt.py        # STT module tests
pytest tests/test_health.py     # Health check tests

# Health check endpoint
curl http://localhost:8000/api/health
```

### Frontend (Expo + React Native)

**IMPORTANT:** This project uses **Expo SDK 49** for web compatibility. The SDK 49 resolves "import.meta" errors that occur with SDK 52+.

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
echo '{}' > .watchmanconfig
```

---

## Architecture

### Cross-Platform Strategy

**Platform Deployment Goal (from readme.md section 15):**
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
3. **STT Processing**: whisper.cpp converts audio to text locally
4. **Summarization**: Gemini API summarizes transcribed text
5. **Storage**: Results stored (Web: localStorage/IndexedDB, Native: AsyncStorage)
6. **Display**: Frontend shows transcription and summary

### Backend Structure

```
app/
├── main.py              # FastAPI app entry point with CORS, rate limiting, security
├── config.py            # Settings from environment variables
├── models.py            # SQLAlchemy ORM models (UserUsage, RewardTransaction, Notice)
├── database.py          # Database session management
├── routers/             # API endpoints (auth, stt, summary, ocr, chat, notices, usage, tasks)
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

**IMPORTANT: React Navigation Architecture (migrated from expo-router)**

```
frontend/
├── App.js              # React Navigation entry point (Stack Navigator)
├── app/                # Screen components (NOT expo-router file-based routing)
│   ├── index.tsx       # Home screen (book list)
│   ├── book-search.tsx # Kakao book search
│   ├── book-detail.tsx # Book details, status, tags, records
│   ├── record.tsx      # Recording screen
│   ├── result.tsx      # STT result page
│   ├── calendar.tsx    # Calendar view
│   ├── stats.tsx       # Reading statistics
│   ├── reviews.tsx     # Review list
│   ├── review-detail.tsx # Review details
│   ├── settings.tsx    # Settings page
│   ├── notices.tsx     # Notices page
│   └── login.tsx       # Login page
├── src/
│   ├── components/     # Reusable UI components
│   ├── services/       # Cross-platform services
│   │   ├── api.ts         # Backend API client with Firebase user ID injection
│   │   ├── api-kakao.ts   # Kakao book search API
│   │   ├── firebase.ts    # Firebase auth (Expo Constants for config)
│   │   └── storage.ts     # Platform-aware storage + book management
│   ├── contexts/      # React contexts (Theme, Language, Auth)
│   │   └── ThemeContext.tsx # Complete design system (colors, typography, spacing)
│   ├── types/         # TypeScript definitions
│   │   └── index.ts      # SavedBook, KakaoBook, BookReview, ReadingStatus, etc.
│   └── locales/       # i18n translations (ko, en)
├── app.json           # Expo configuration (Firebase, platform settings)
├── babel.config.js    # Babel configuration (babel-preset-expo)
├── metro.config.js    # Metro bundler (simplified for SDK 49)
├── tailwind.config.js # TailwindCSS for NativeWind 2
└── package.json       # Dependencies
```

---

## Key Concepts

### Cross-Platform Audio Recording

**Web (MediaRecorder API):**
- Uses `navigator.mediaDevices.getUserMedia({ audio: true })`
- Browser-specific MIME types (audio/webm, audio/mp4)
- No native pause/resume (workaround required)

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

### Cross-Platform Storage

**Platform Detection:**
```typescript
// src/services/storage.ts
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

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
      "firebaseApiKey": "...",
      "firebaseAuthDomain": "...",
      "firebaseProjectId": "..."
    }
  }
}
```

**Loading Config (src/services/firebase.ts):**
```typescript
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const getFirebaseConfig = () => {
  if (Platform.OS === 'web' && Constants.expoConfig?.extra?.firebaseApiKey) {
    return {
      apiKey: Constants.expoConfig.extra.firebaseApiKey,
      // ... other config from app.json
    };
  }
  // ... fallback for different environments
};
```

### React Navigation (Primary Navigation System)

**Architecture (migrated from expo-router):**
- All screens use React Navigation Stack Navigator
- Defined in `App.js` with `createStackNavigator()`
- 12 screens registered: Home, BookSearch, BookDetail, Record, Result, Calendar, Stats, Reviews, ReviewDetail, Settings, Notices, Login

**Navigation Pattern:**
```typescript
// All screen components receive navigation props
export default function BookDetailScreen({ route, navigation }: any) {
  const params = route.params; // Access navigation params

  // Navigate to screen
  navigation.navigate('BookDetail', { bookId: book.id });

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
   - Recording screen calculates: `15 minutes - today's accumulated time`
   - Auto-stop when daily limit reached during recording

**See:**
- `frontend/app/record.tsx` - Recording timer and auto-stop logic
- `app/routers/usage.py` - Usage tracking and reward validation

### Book Management System

**Data Types:**
```typescript
// Reading status tracking
type ReadingStatus = 'want' | 'reading' | 'completed' | 'stopped';

// Book from Kakao API
interface KakaoBook {
  title: string;
  authors: string[];
  publisher: string;
  thumbnail: string;
  isbn: string;
  datetime: string;
  contents: string;
}

// Saved book with user data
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
  genre?: BookGenre;
  readingTime?: number; // Total seconds read
}

// Book review
interface BookReview {
  id: string;
  bookId: string;
  rating: number; // 1-5 stars
  content: string;
  createdAt: string;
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

**Kakao Book Search API (src/services/api-kakao.ts):**
```typescript
searchBooks(query: string, page?: number): Promise<KakaoBookSearchResponse>
// Returns: { documents: KakaoBook[], meta: {...} }
```

### Authentication Flow

**React Navigation Pattern:**
```typescript
// App.js - Stack Navigator setup
const Stack = createStackNavigator();

<Stack.Navigator>
  <Stack.Screen name="Home" component={HomePage} />
  <Stack.Screen name="Login" component={LoginPage} />
  {/* All screens */}
</Stack.Navigator>

// Protected screen logic
export default function SomeScreen({ navigation }: any) {
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      navigation.navigate('Login');
    }
  }, [user]);

  // ... rest of screen
}
```

**API Request Integration:**
```typescript
// src/services/api.ts
client.interceptors.request.use((config) => {
  const userId = getUserId(); // Firebase user.uid
  if (userId) {
    config.headers['X-User-ID'] = userId;
  }
  // Falls back to device_id if not logged in
  const deviceId = await storage.get('device_id');
  if (!userId && deviceId) {
    config.headers['X-Device-ID'] = deviceId;
  }
  return config;
});
```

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

# API Keys
GEMINI_API_KEY=your_gemini_api_key
GOOGLE_VISION_API_KEY=your_vision_api_key
KAKAO_API_KEY=your_kakao_api_key

# Security
SECRET_KEY=your_secret_key_here

# Server Settings
HOST=0.0.0.0
PORT=8000
UPLOAD_DIR=./uploads
RECORDS_DIR=./records

# CORS (comma-separated)
ALLOWED_ORIGINS=http://localhost:8081,https://yourdomain.com
```

### Frontend (app.json)

**IMPORTANT: API URL Configuration**
The backend API URL is configured in `app.json` under `expo.extra.apiUrl`:
- **Development**: Should point to your local backend (e.g., `http://localhost:8000/api`)
- **Network Testing**: Use your machine's LAN IP (e.g., `http://192.168.x.x:8000/api`)
- **Production**: Update to your production API URL
- Currently set to: `http://localhost:8005/api` (note the port 8005)

**To find your LAN IP (for testing from other devices):**
```bash
# macOS
ipconfig getifaddr en0

# Windows
ipconfig

# Linux
hostname -I
```

Firebase credentials configured in `app.json` under `expo.extra`:

```json
{
  "expo": {
    "extra": {
      "firebaseApiKey": "...",
      "firebaseAuthDomain": "...",
      "firebaseProjectId": "...",
      "firebaseStorageBucket": "...",
      "firebaseMessagingSenderId": "...",
      "firebaseAppId": "...",
      "apiUrl": "http://localhost:8000/api"
    }
  }
}
```

**Note:** These credentials are visible in the app bundle. Ensure proper Firebase security rules in production.

---

## Technology Stack

**Backend:**
- Python 3.11+ with FastAPI (async)
- whisper.cpp (local STT, Apple Silicon optimized)
- Google Gemini API (LLM summarization)
- SQLAlchemy + SQLite/PostgreSQL
- FFmpeg (audio conversion)
- SlowAPI (rate limiting)

**Frontend:**
- **Expo 49.0.0** (React Native framework) - **Using SDK 49 for web stability**
- **React Navigation 6.1.18** (@react-navigation/native, @react-navigation/stack)
- **React Native 0.72.10** (core framework)
- React Native Web 0.19.6 (web platform)
- **NativeWind 2.0.11** (TailwindCSS for React Native)
- **TailwindCSS 3.4.17**
- Firebase 12.7.0 (authentication)
- expo-av 13.4.1 (audio recording on native)
- @tanstack/react-query 5.90.15 (server state)
- TypeScript 5.1.3

**Critical Version Notes:**
- **Expo SDK 49** is used (not SDK 50 or 52)
  - SDK 49 provides stable web support without import.meta issues
  - React Native 0.72.10 is the compatible version
- **React Navigation 6.x** replaced expo-router
  - Migrated for better web compatibility
  - All navigation uses `navigation.navigate()` and `navigation.goBack()`
- **NativeWind 2** (not v4) for compatibility with SDK 49
  - Uses babel-preset-expo for styling
  - TailwindCSS 3.4.17 (not v4.x)
- **Do NOT upgrade to SDK 52** - it breaks web bundling with import.meta errors

---

## Development Patterns

### Backend
- **Async/Await**: All endpoint handlers are async
- **Dependency Injection**: Database sessions via `get_db()`
- **File Cleanup**: Always use `finally` blocks for temp file deletion
- **Error Handling**: Custom `APIException` with standardized responses
- **Service Layer**: Business logic separated from routes
- **Logging**: Centralized loggers (api_logger, stt_logger)

### Frontend
- **Platform Detection**: Use `Platform.OS` for web vs native code paths
- **React Native Components**: View, Text, Pressable, ScrollView (not div, p, button)
- **Custom Hooks**: Reusable logic extraction (useRecording, useApi, useLocalStorage)
- **Context API**: Theme, language, and auth state management
- **expo-router Navigation**: useRouter for programmatic, Link for declarative
- **TypeScript**: Strong typing with strict mode

---

## Special Setup Requirements

### Backend
1. **Apple Silicon Mac**: M1/M2/M4 with Xcode Command Line Tools
2. **whisper.cpp Build**: Run `./scripts/setup_whisper.sh` before first use
3. **Model Download**: Start with `small` model, upgrade as needed
4. **API Keys**: Gemini, Google Vision, Kakao keys required

### Frontend
1. **Node.js 18+**: Required for Expo 50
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

// Add support for expo-router
config.resolver.unstable_enablePackageExports = true;

// Set EXPO_ROUTER_APP_ROOT for bundling with absolute path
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
- PostCSS async plugin errors: Use require() syntax in postcss.config.js
- **"Unable to resolve 'expo-router'"**: Project migrated to React Navigation, use `navigation.navigate()` instead of `router.push()`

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
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

**CORS Configuration (.env):**
Add your local network IP to `ALLOWED_ORIGINS`:
```bash
ALLOWED_ORIGINS=http://localhost:8081,http://192.168.x.x:8081
```

**Finding Your Local IP:**
- macOS: `ipconfig getifaddr en0`
- Windows: `ipconfig`
- Linux: `hostname -I`

**Access URL Format:**
- Frontend: `http://YOUR_IP:8081`
- Backend API: `http://YOUR_IP:8000/api`

**Important Notes:**
- Both devices must be on the same network
- Backend must bind to `0.0.0.0`, not `localhost`
- Frontend uses `--host lan` flag for network exposure
- CORS must allow the network IP range

---

---

---

## Troubleshooting

### Common Expo/Web Issues

**"Cannot use 'import.meta' outside a module"**
- **Cause**: Expo SDK 52 + React Native 0.76.9 incompatibility with web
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
  2. Backend: `uvicorn app.main:app --host 0.0.0.0 --port 8000`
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

### Version Conflicts During npm install

**"expo-router@3.0.0 required expo@^49.0.0 but we have expo@50.0.21"**
- **Solution**: Use `npm install --legacy-peer-deps`

**Expo CLI warnings about incompatible packages**
- **Solution**: Update to exact SDK 50 recommended versions (see package.json)

---

## Deployment

### Backend

```bash
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

### Frontend

**Web:**
```bash
cd frontend
npm run build
# Deploy dist/ to static hosting (Vercel, Netlify, nginx, etc.)
```

**Native Apps (iOS/Android):**
```bash
npm install -g eas-cli
eas login
eas build --platform ios
eas build --platform android
```

---

## Important Files

**Backend:**
- `app/config.py` - Centralized settings
- `app/main.py` - FastAPI initialization and middleware
- `app/models.py` - SQLAlchemy ORM models
- `app/utils/tasks.py` - Background task queue
- `app/routers/stt.py` - STT upload and processing
- `app/routers/usage.py` - Daily limits and rewards

**Frontend:**
- `App.js` - React Navigation entry point with Stack Navigator
- `app.json` - Expo configuration (Firebase, platform settings)
- `metro.config.js` - Metro bundler (simplified for SDK 49)
- `babel.config.js` - Babel configuration (babel-preset-expo)
- `src/contexts/ThemeContext.tsx` - Complete design system (colors, typography, spacing, radius)
- `src/services/storage.ts` - Platform-aware storage + book management (getSavedBooks, saveKakaoBook, updateBookStatus)
- `src/services/api.ts` - Backend API client with user ID injection
- `src/services/api-kakao.ts` - Kakao book search API client
- `src/services/firebase.ts` - Firebase auth with Expo Constants
- `src/types/index.ts` - All TypeScript definitions (SavedBook, KakaoBook, BookReview, ReadingStatus)
- `tailwind.config.js` - TailwindCSS configuration (NativeWind 2)
- `postcss.config.js` - PostCSS with require() syntax

**Documentation:**
- `readme.md` - Korean architecture documentation
- `EXPO_MIGRATION_STATUS.md` - Migration status and troubleshooting
- `NOTICE_MANAGEMENT.md` - Notice system documentation
- `POSTGRES_MIGRATION.md` - Database migration guide
