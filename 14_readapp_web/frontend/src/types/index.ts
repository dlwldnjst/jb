// API Response types
export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// STT types
export interface STTRequest {
  audio_file: File;
  language?: string;
}

export interface STTResponse {
  text: string;
  language: string;
  processing_time?: number;
}

// Summary types
export interface SummaryRequest {
  text: string;
  book_title?: string;
}

export interface SummaryResponse {
  summary: string;
  keywords: string[];
  quotes?: string[];
}

// Usage types
export interface UserUsage {
  device_id: string;
  last_reset_date: string;
  used_seconds: number;
  bonus_seconds: number;
  reward_count_today: number;
}

export interface RewardTransaction {
  id: string;
  device_id: string;
  transaction_id: string;
  amount_seconds: number;
  created_at: string;
}

// Notice types
export interface Notice {
  id: string;
  date: string;
  title: {
    ko: string;
    en: string;
  };
  content: {
    ko: string;
    en: string;
  };
  type: 'update' | 'upcoming' | 'announcement' | 'info' | 'warning' | 'error';
  created_at?: string;
  updated_at?: string;
}

// Book types
export interface Book {
  id: string;
  title: string;
  author?: string;
  isbn?: string;
  cover_image?: string;
  total_reading_time: number;
  created_at: string;
}

export interface ReadingRecord {
  id: string;
  user_id?: string;
  device_id?: string;
  book_title: string;
  book_author?: string;
  book_cover_url?: string;
  audio_url?: string;
  duration_seconds: number;
  transcription?: string;
  summary?: string;
  user_memo?: string;
  reading_date: string;
  pages_start?: number;
  pages_end?: number;
  created_at: string;
  updated_at?: string;
}

// Task types
export interface TaskStatus {
  task_id: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  result?: any;
  error?: string;
  created_at: string;
  started_at?: string;
  completed_at?: string;
}

// Recording state
export interface RecordingState {
  isRecording: boolean;
  isPaused: boolean;
  duration: number;
  audioBlob?: Blob; // Web only
  audioUri?: string; // Native only - file URI
  audioObject?: any; // Native only - Audio.Recording object
}

// Language
export type Language = 'ko' | 'en';

// Theme
export type Theme = 'light' | 'dark' | 'system';

// Book types (from 06_readapp)
export type ReadingStatus = 'want' | 'reading' | 'completed' | 'stopped';

export type BookGenre =
  | '소설' | '시/에세이' | '인문' | '사회' | '자기계발'
  | '경제/경영' | '과학' | '역사' | '예술' | '종교'
  | '어린이/청소년' | '만화' | '기타';

export interface SavedBook {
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
  readingTime?: number; // 총 읽은 시간 (초)
}

export interface BookReview {
  id: string;
  bookId: string;
  rating: number;
  content: string;
  createdAt: string;
}

export interface KakaoBook {
  title: string;
  authors: string[];
  publisher: string;
  thumbnail: string;
  isbn: string;
  datetime: string;
  contents: string;
}

export interface KakaoBookSearchResponse {
  documents: KakaoBook[];
  meta: {
    is_end: boolean;
    pageable_count: number;
    total_count: number;
  };
}

export interface TranscribeResponse {
  success: boolean;
  text: string;
  language: string;
  file_id: string;
}

export interface SummaryResponseOld {
  success: boolean;
  summary: string;
  original_length: number;
  book_title?: string;
}
