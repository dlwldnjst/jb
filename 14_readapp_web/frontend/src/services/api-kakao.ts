// ==================== Kakao Book Search API ====================

import type { KakaoBook, KakaoBookSearchResponse } from '../types';
import Constants from 'expo-constants';

const KAKAO_API_KEY = process.env.EXPO_PUBLIC_KAKAO_API_KEY || Constants.expoConfig?.extra?.kakaoApiKey;

if (!KAKAO_API_KEY) {
  console.warn('Kakao API Key is missing. Book search may not work.');
}

export async function searchBooks(query: string, page: number = 1): Promise<KakaoBookSearchResponse> {
  const response = await fetch(
    `https://dapi.kakao.com/v3/search/book?query=${encodeURIComponent(query)}&page=${page}&size=20`,
    {
      headers: {
        Authorization: `KakaoAK ${KAKAO_API_KEY}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error(`책 검색 실패: ${response.status}`);
  }

  return response.json();
}

export async function searchBookByISBN(isbn: string): Promise<KakaoBook | null> {
  const response = await fetch(
    `https://dapi.kakao.com/v3/search/book?target=isbn&query=${isbn}`,
    {
      headers: {
        Authorization: `KakaoAK ${KAKAO_API_KEY}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error(`ISBN 검색 실패: ${response.status}`);
  }

  const data: KakaoBookSearchResponse = await response.json();
  return data.documents.length > 0 ? data.documents[0] : null;
}
