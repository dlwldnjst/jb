import axios, { type AxiosInstance, type AxiosError } from 'axios';
import type {
  APIResponse,
  STTResponse,
  SummaryResponse,
  UserUsage,
  Notice,
  TaskStatus,
  ReadingRecord,
} from '../types';
import { getUserId } from './firebase';
import { storage } from './storage';
import Constants from 'expo-constants';

// API base URL - 환경에 따라 자동 감지
const getBaseURL = (): string => {
  // Expo 환경 변수 또는 Constants
  if (Constants.expoConfig?.extra?.apiUrl) {
    return Constants.expoConfig.extra.apiUrl as string;
  }
  // 개발 환경 기본값
  return '/api';
};

class APIService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: getBaseURL(),
      timeout: 300000, // 5 minutes (STT 처리 시간 고려)
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // 요청 인터셉터
    this.client.interceptors.request.use(
      async (config) => {
        // Firebase User ID 헤더 추가 (우선)
        const userId = getUserId();
        if (userId) {
          config.headers['X-User-ID'] = userId;
        }

        // Fallback: 기존 device_id (로그인 전)
        const deviceId = await storage.get<string>('device_id');
        if (!userId && deviceId) {
          config.headers['X-Device-ID'] = deviceId;
        }

        return config;
      },
      (error) => Promise.reject(error)
    );

    // 응답 인터셉터
    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError<any>) => {
        // 401 에러 처리
        if (error.response?.status === 401) {
          // Firebase auth는 자동으로 처리되므로 별도 처리 불필요
          console.error('Unauthorized access');
        }
        return Promise.reject(error);
      }
    );
  }

  // STT
  async transcribe(audioFile: File | { uri: string; name: string; type: string }, language: string = 'ko'): Promise<STTResponse> {
    const formData = new FormData();

    // Check if it's a File (web) or an object with uri (native)
    if ('uri' in audioFile) {
      // Native: use file URI
      formData.append('audio_file', {
        uri: audioFile.uri,
        name: audioFile.name,
        type: audioFile.type,
      } as any);
    } else {
      // Web: use File directly
      formData.append('audio_file', audioFile);
    }
    formData.append('language', language);

    const response = await this.client.post<APIResponse<STTResponse>>(
      '/stt/transcribe',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );

    return response.data.data!;
  }

  // Summary
  async summarize(text: string, bookTitle?: string): Promise<SummaryResponse> {
    const response = await this.client.post<APIResponse<SummaryResponse>>(
      '/summary/summarize',
      { text, book_title: bookTitle }
    );

    return response.data.data!;
  }

  // Usage - user_id 또는 device_id로 조회
  async getUsage(): Promise<UserUsage> {
    const userId = getUserId();
    const deviceId = await storage.get<string>('device_id') || 'unknown';

    // 로그인한 경우 user_id 사용, 아니면 device_id 사용
    const identifier = userId || deviceId;

    const response = await this.client.get<APIResponse<UserUsage>>(
      `/usage/${identifier}`
    );

    return response.data.data!;
  }

  async claimReward(transactionId: string, amount: number): Promise<UserUsage> {
    const userId = getUserId();
    const deviceId = await storage.get<string>('device_id') || 'unknown';

    // 로그인한 경우 user_id 사용, 아니면 device_id 사용
    const identifier = userId || deviceId;

    const response = await this.client.post<APIResponse<UserUsage>>(
      `/usage/${identifier}/reward`,
      {
        transaction_id: transactionId,
        amount_seconds: amount,
      }
    );

    return response.data.data!;
  }

  // Notices
  async getNotices(): Promise<Notice[]> {
    const response = await this.client.get<APIResponse<Notice[]>>(
      '/notices/'
    );

    return response.data.data || [];
  }

  // Tasks
  async getTaskStatus(taskId: string): Promise<TaskStatus | null> {
    const response = await this.client.get<APIResponse<TaskStatus>>(
      `/tasks/${taskId}`
    );

    return response.data.data || null;
  }

  // Health check
  async healthCheck(): Promise<{ status: string; whisper_cpp: string; model: string }> {
    const response = await this.client.get('/health');
    return response.data;
  }

  // Reading Records
  async createRecord(recordData: {
    book_title: string;
    book_author?: string;
    book_cover_url?: string;
    audio_url?: string;
    duration_seconds: number;
    transcription?: string;
    summary?: string;
    user_memo?: string;
    reading_date?: string;
    pages_start?: number;
    pages_end?: number;
  }): Promise<ReadingRecord> {
    const response = await this.client.post<APIResponse<ReadingRecord>>(
      '/records',
      recordData
    );
    return response.data.record!;
  }

  async getRecords(skip: number = 0, limit: number = 50): Promise<{ records: ReadingRecord[]; count: number }> {
    const response = await this.client.get<APIResponse<{ records: ReadingRecord[]; count: number }>>(
      `/records?skip=${skip}&limit=${limit}`
    );
    return {
      records: response.data.records || [],
      count: response.data.count || 0
    };
  }

  async getRecord(recordId: string): Promise<ReadingRecord> {
    const response = await this.client.get<APIResponse<ReadingRecord>>(
      `/records/${recordId}`
    );
    return response.data.record!;
  }

  async updateMemo(recordId: string, userMemo: string): Promise<ReadingRecord> {
    const response = await this.client.put<APIResponse<ReadingRecord>>(
      `/records/${recordId}/memo`,
      { user_memo: userMemo }
    );
    return response.data.record!;
  }

  async deleteRecord(recordId: string): Promise<void> {
    await this.client.delete(`/records/${recordId}`);
  }
}

// 싱글톤 인스턴스
export const apiService = new APIService();

// 기본 export
export default apiService;

export { searchBooks, searchBookByISBN } from './api-kakao';
