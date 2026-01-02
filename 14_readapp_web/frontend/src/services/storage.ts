import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { ReadingRecord, Book } from '../types';

// ==================== Cross-Platform Storage Wrapper ====================

// localStorage/AsyncStorage wrapper
export const storage = {
  get: async <T>(key: string): Promise<T | null> => {
    try {
      if (Platform.OS === 'web') {
        const item = localStorage.getItem(key);
        return item ? JSON.parse(item) : null;
      } else {
        const item = await AsyncStorage.getItem(key);
        return item ? JSON.parse(item) : null;
      }
    } catch (error) {
      console.error(`Error reading from storage:`, error);
      return null;
    }
  },

  set: async <T>(key: string, value: T): Promise<void> => {
    try {
      const jsonValue = JSON.stringify(value);
      if (Platform.OS === 'web') {
        localStorage.setItem(key, jsonValue);
      } else {
        await AsyncStorage.setItem(key, jsonValue);
      }
    } catch (error) {
      console.error(`Error writing to storage:`, error);
    }
  },

  remove: async (key: string): Promise<void> => {
    try {
      if (Platform.OS === 'web') {
        localStorage.removeItem(key);
      } else {
        await AsyncStorage.removeItem(key);
      }
    } catch (error) {
      console.error(`Error removing from storage:`, error);
    }
  },

  clear: async (): Promise<void> => {
    try {
      if (Platform.OS === 'web') {
        localStorage.clear();
      } else {
        await AsyncStorage.clear();
      }
    } catch (error) {
      console.error(`Error clearing storage:`, error);
    }
  },
};

// SecureStore wrapper (sensitive data like auth tokens)
export const secureStorage = {
  get: async (key: string): Promise<string | null> => {
    try {
      if (Platform.OS === 'web') {
        // Fallback to localStorage on web
        const item = localStorage.getItem(key);
        return item;
      } else {
        return await SecureStore.getItemAsync(key);
      }
    } catch (error) {
      console.error(`Error reading from secure storage:`, error);
      return null;
    }
  },

  set: async (key: string, value: string): Promise<void> => {
    try {
      if (Platform.OS === 'web') {
        localStorage.setItem(key, value);
      } else {
        await SecureStore.setItemAsync(key, value);
      }
    } catch (error) {
      console.error(`Error writing to secure storage:`, error);
    }
  },

  remove: async (key: string): Promise<void> => {
    try {
      if (Platform.OS === 'web') {
        localStorage.removeItem(key);
      } else {
        await SecureStore.deleteItemAsync(key);
      }
    } catch (error) {
      console.error(`Error removing from secure storage:`, error);
    }
  },
};

// ==================== IndexedDB (Web only) ====================

// IndexedDB 스키마
interface NangdokDB extends DBSchema {
  readings: {
    key: string;
    value: ReadingRecord;
    indexes: { 'by-date': string };
  };
  books: {
    key: string;
    value: Book;
    indexes: { 'by-title': string };
  };
  audio: {
    key: string;
    value: { id: string; blob: Blob; created_at: string };
  };
}

// IndexedDB wrapper (Web only)
class IndexedDBService {
  private db: IDBPDatabase<NangdokDB> | null = null;
  private readonly dbName = 'nangdok';
  private readonly version = 1;

  async init(): Promise<void> {
    if (this.db) return;

    this.db = await openDB<NangdokDB>(this.dbName, this.version, {
      upgrade(db) {
        // Readings store
        if (!db.objectStoreNames.contains('readings')) {
          const readingsStore = db.createObjectStore('readings', { keyPath: 'id' });
          readingsStore.createIndex('by-date', 'recorded_at');
        }

        // Books store
        if (!db.objectStoreNames.contains('books')) {
          const booksStore = db.createObjectStore('books', { keyPath: 'id' });
          booksStore.createIndex('by-title', 'title');
        }

        // Audio store
        if (!db.objectStoreNames.contains('audio')) {
          db.createObjectStore('audio', { keyPath: 'id' });
        }
      },
    });
  }

  // Readings
  async addReading(record: ReadingRecord): Promise<void> {
    await this.init();
    await this.db!.put('readings', record);
  }

  async getReading(id: string): Promise<ReadingRecord | undefined> {
    await this.init();
    return this.db!.get('readings', id);
  }

  async getAllReadings(): Promise<ReadingRecord[]> {
    await this.init();
    return this.db!.getAll('readings');
  }

  async deleteReading(id: string): Promise<void> {
    await this.init();
    await this.db!.delete('readings', id);
  }

  // Books
  async addBook(book: Book): Promise<void> {
    await this.init();
    await this.db!.put('books', book);
  }

  async getBook(id: string): Promise<Book | undefined> {
    await this.init();
    return this.db!.get('books', id);
  }

  async getAllBooks(): Promise<Book[]> {
    await this.init();
    return this.db!.getAll('books');
  }

  async deleteBook(id: string): Promise<void> {
    await this.init();
    await this.db!.delete('books', id);
  }

  // Audio blobs
  async saveAudio(id: string, blob: Blob): Promise<void> {
    await this.init();
    await this.db!.put('audio', {
      id,
      blob,
      created_at: new Date().toISOString(),
    });
  }

  async getAudio(id: string): Promise<Blob | undefined> {
    await this.init();
    const result = await this.db!.get('audio', id);
    return result?.blob;
  }

  async deleteAudio(id: string): Promise<void> {
    await this.init();
    await this.db!.delete('audio', id);
  }

  // Clear all data
  async clearAll(): Promise<void> {
    await this.init();
    await this.db!.clear('readings');
    await this.db!.clear('books');
    await this.db!.clear('audio');
  }
}

// IndexedDB 인스턴스 (Web only)
export const indexedDB = Platform.OS === 'web' ? new IndexedDBService() : null;

// ==================== AsyncStorage Storage Service (Native) ====================

class AsyncStorageService {
  // Readings
  async addReading(record: ReadingRecord): Promise<void> {
    const readings = await this.getAllReadings();
    const index = readings.findIndex((r) => r.id === record.id);
    if (index >= 0) {
      readings[index] = record;
    } else {
      readings.push(record);
    }
    await AsyncStorage.setItem('readings', JSON.stringify(readings));
  }

  async getReading(id: string): Promise<ReadingRecord | undefined> {
    const readings = await this.getAllReadings();
    return readings.find((r) => r.id === id);
  }

  async getAllReadings(): Promise<ReadingRecord[]> {
    const data = await AsyncStorage.getItem('readings');
    return data ? JSON.parse(data) : [];
  }

  async deleteReading(id: string): Promise<void> {
    const readings = await this.getAllReadings();
    const filtered = readings.filter((r) => r.id !== id);
    await AsyncStorage.setItem('readings', JSON.stringify(filtered));
  }

  // Books
  async addBook(book: Book): Promise<void> {
    const books = await this.getAllBooks();
    const index = books.findIndex((b) => b.id === book.id);
    if (index >= 0) {
      books[index] = book;
    } else {
      books.push(book);
    }
    await AsyncStorage.setItem('books', JSON.stringify(books));
  }

  async getBook(id: string): Promise<Book | undefined> {
    const books = await this.getAllBooks();
    return books.find((b) => b.id === id);
  }

  async getAllBooks(): Promise<Book[]> {
    const data = await AsyncStorage.getItem('books');
    return data ? JSON.parse(data) : [];
  }

  async deleteBook(id: string): Promise<void> {
    const books = await this.getAllBooks();
    const filtered = books.filter((b) => b.id !== id);
    await AsyncStorage.setItem('books', JSON.stringify(filtered));
  }

  // Clear all data
  async clearAll(): Promise<void> {
    await AsyncStorage.removeItem('readings');
    await AsyncStorage.removeItem('books');
  }
}

// AsyncStorage 인스턴스 (Native only)
export const asyncStorageService = Platform.OS !== 'web' ? new AsyncStorageService() : null;

// ==================== Unified Storage Service ====================

// Unified interface that works on both platforms
export const db = {
  // Readings
  addReading: async (record: ReadingRecord): Promise<void> => {
    if (Platform.OS === 'web' && indexedDB) {
      await indexedDB.addReading(record);
    } else if (asyncStorageService) {
      await asyncStorageService.addReading(record);
    }
  },

  getReading: async (id: string): Promise<ReadingRecord | undefined> => {
    if (Platform.OS === 'web' && indexedDB) {
      return await indexedDB.getReading(id);
    } else if (asyncStorageService) {
      return await asyncStorageService.getReading(id);
    }
    return undefined;
  },

  getAllReadings: async (): Promise<ReadingRecord[]> => {
    if (Platform.OS === 'web' && indexedDB) {
      return await indexedDB.getAllReadings();
    } else if (asyncStorageService) {
      return await asyncStorageService.getAllReadings();
    }
    return [];
  },

  deleteReading: async (id: string): Promise<void> => {
    if (Platform.OS === 'web' && indexedDB) {
      await indexedDB.deleteReading(id);
    } else if (asyncStorageService) {
      await asyncStorageService.deleteReading(id);
    }
  },

  // Books
  addBook: async (book: Book): Promise<void> => {
    if (Platform.OS === 'web' && indexedDB) {
      await indexedDB.addBook(book);
    } else if (asyncStorageService) {
      await asyncStorageService.addBook(book);
    }
  },

  getBook: async (id: string): Promise<Book | undefined> => {
    if (Platform.OS === 'web' && indexedDB) {
      return await indexedDB.getBook(id);
    } else if (asyncStorageService) {
      return await asyncStorageService.getBook(id);
    }
    return undefined;
  },

  getAllBooks: async (): Promise<Book[]> => {
    if (Platform.OS === 'web' && indexedDB) {
      return await indexedDB.getAllBooks();
    } else if (asyncStorageService) {
      return await asyncStorageService.getAllBooks();
    }
    return [];
  },

  deleteBook: async (id: string): Promise<void> => {
    if (Platform.OS === 'web' && indexedDB) {
      await indexedDB.deleteBook(id);
    } else if (asyncStorageService) {
      await asyncStorageService.deleteBook(id);
    }
  },

  // Clear all
  clearAll: async (): Promise<void> => {
    if (Platform.OS === 'web' && indexedDB) {
      await indexedDB.clearAll();
    } else if (asyncStorageService) {
      await asyncStorageService.clearAll();
    }
  },
};

// ==================== Device ID ====================

export const getDeviceId = async (): Promise<string> => {
  let deviceId = await storage.get<string>('device_id');
  if (!deviceId) {
    const platform = Platform.OS === 'web' ? 'web' : 'native';
    deviceId = `${platform}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    await storage.set('device_id', deviceId);
  }
  return deviceId;
};

// ==================== Storage Info ====================

export const getStorageSize = async (): Promise<{ used: number; total: number }> => {
  if (Platform.OS === 'web') {
    let total = 0;
    for (let key in localStorage) {
      if (localStorage.hasOwnProperty(key)) {
        total += localStorage[key].length + key.length;
      }
    }
    return { used: total, total: 5 * 1024 * 1024 }; // 5MB
  } else {
    // AsyncStorage doesn't have a size limit like localStorage
    const keys = await AsyncStorage.getAllKeys();
    let used = 0;
    for (const key of keys) {
      const value = await AsyncStorage.getItem(key);
      if (value) {
        used += key.length + value.length;
      }
    }
    return { used, total: 6 * 1024 * 1024 }; // 6MB default
  }
};

export const getStorageQuota = async () => {
  if (Platform.OS === 'web' && 'storage' in navigator && 'estimate' in navigator.storage) {
    const estimate = await navigator.storage.estimate();
    return {
      usage: estimate.usage ?? 0,
      quota: estimate.quota ?? 0,
    };
  }
  return { usage: 0, quota: 0 };
};

// ==================== Book Management (from 06_readapp) ====================

import type { SavedBook, KakaoBook, BookReview, ReadingStatus } from '../types';

const STORAGE_KEYS = {
  BOOKS: '@readapp/books',
  RECORDS: '@readapp/records',
  REVIEWS: '@readapp/reviews',
  DAILY_USAGE: '@readapp/daily_usage',
};

// Daily Usage Management
interface DailyUsage {
  date: string; // YYYY-MM-DD
  seconds: number;
}

export async function getTodayReadingTime(): Promise<number> {
  const today = new Date().toISOString().split('T')[0];
  const data = await storage.get<DailyUsage>(STORAGE_KEYS.DAILY_USAGE);

  if (!data) return 0;

  if (data.date !== today) {
    await storage.remove(STORAGE_KEYS.DAILY_USAGE);
    return 0;
  }

  return data.seconds;
}

export async function addTodayReadingTime(seconds: number): Promise<void> {
  const today = new Date().toISOString().split('T')[0];
  const currentSeconds = await getTodayReadingTime();

  const usage: DailyUsage = {
    date: today,
    seconds: currentSeconds + seconds,
  };

  await storage.set(STORAGE_KEYS.DAILY_USAGE, usage);
}

// Book Management Functions (SavedBook)
export async function getSavedBooks(): Promise<SavedBook[]> {
  const data = await storage.get<SavedBook[]>(STORAGE_KEYS.BOOKS);
  return data || [];
}

export async function getSavedBook(bookId: string): Promise<SavedBook | null> {
  const books = await getSavedBooks();
  return books.find(b => b.id === bookId) || null;
}

export async function saveKakaoBook(kakaoBook: KakaoBook): Promise<SavedBook> {
  const books = await getSavedBooks();

  // Check if book already exists (by ISBN)
  const existing = books.find(b => b.kakaoBook.isbn === kakaoBook.isbn);
  if (existing) {
    return existing;
  }

  const newBook: SavedBook = {
    id: Date.now().toString(),
    kakaoBook,
    addedAt: new Date().toISOString(),
    recordCount: 0,
    reviewCount: 0,
    status: 'want',
  };

  books.unshift(newBook);
  await storage.set(STORAGE_KEYS.BOOKS, books);
  return newBook;
}

export async function deleteSavedBook(bookId: string): Promise<void> {
  const books = await getSavedBooks();
  const filtered = books.filter(b => b.id !== bookId);
  await storage.set(STORAGE_KEYS.BOOKS, filtered);

  // Delete associated records
  const records = await db.getAllReadings();
  const filteredRecords = records.filter(r => r.book_id !== bookId);
  // Note: This would need a deleteAllReadings function
}

export async function updateBookRecordCount(bookId: string, delta: number): Promise<void> {
  const books = await getSavedBooks();
  const index = books.findIndex(b => b.id === bookId);
  if (index !== -1) {
    books[index].recordCount += delta;
    await storage.set(STORAGE_KEYS.BOOKS, books);
  }
}

export async function updateBookReadingTime(bookId: string, seconds: number): Promise<void> {
  const books = await getSavedBooks();
  const index = books.findIndex(b => b.id === bookId);
  if (index !== -1) {
    const current = books[index].readingTime || 0;
    books[index].readingTime = Math.max(0, current + seconds);
    await storage.set(STORAGE_KEYS.BOOKS, books);
  }
}

export async function updateBookStatus(
  bookId: string,
  status: ReadingStatus,
  additionalUpdates?: Partial<SavedBook>
): Promise<SavedBook | null> {
  const books = await getSavedBooks();
  const index = books.findIndex(b => b.id === bookId);
  if (index === -1) return null;

  books[index].status = status;

  // Auto-set dates based on status
  if (status === 'reading' && !books[index].startedAt) {
    books[index].startedAt = new Date().toISOString();
  }
  if (status === 'completed' && !books[index].completedAt) {
    books[index].completedAt = new Date().toISOString();
  }

  if (additionalUpdates) {
    books[index] = { ...books[index], ...additionalUpdates };
  }

  await storage.set(STORAGE_KEYS.BOOKS, books);
  return books[index];
}

export async function updateSavedBook(bookId: string, updates: Partial<SavedBook>): Promise<SavedBook | null> {
  const books = await getSavedBooks();
  const index = books.findIndex(b => b.id === bookId);
  if (index === -1) return null;

  books[index] = { ...books[index], ...updates };
  await storage.set(STORAGE_KEYS.BOOKS, books);
  return books[index];
}

export async function getBooksByStatus(status: ReadingStatus): Promise<SavedBook[]> {
  const books = await getSavedBooks();
  return books.filter(b => b.status === status);
}

// Reviews Management
export async function getReviews(): Promise<BookReview[]> {
  const data = await storage.get<BookReview[]>(STORAGE_KEYS.REVIEWS);
  return data || [];
}

export async function getReviewsByBook(bookId: string): Promise<BookReview[]> {
  const reviews = await getReviews();
  return reviews.filter(r => r.bookId === bookId);
}

export async function addReview(review: Omit<BookReview, 'id' | 'createdAt'>): Promise<BookReview> {
  const reviews = await getReviews();
  
  const newReview: BookReview = {
    ...review,
    id: Date.now().toString(),
    createdAt: new Date().toISOString(),
  };

  reviews.unshift(newReview);
  await storage.set(STORAGE_KEYS.REVIEWS, reviews);

  // Update book review count
  await updateSavedBook(review.bookId, { reviewCount: (await getSavedBook(review.bookId))?.reviewCount! + 1 });

  return newReview;
}

export async function deleteReview(reviewId: string): Promise<void> {
  const reviews = await getReviews();
  const review = reviews.find(r => r.id === reviewId);
  const filtered = reviews.filter(r => r.id !== reviewId);
  await storage.set(STORAGE_KEYS.REVIEWS, filtered);

  if (review) {
    const book = await getSavedBook(review.bookId);
    if (book && book.reviewCount > 0) {
      await updateSavedBook(review.bookId, { reviewCount: book.reviewCount - 1 });
    }
  }
}
