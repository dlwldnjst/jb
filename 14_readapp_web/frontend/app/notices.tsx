import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, ActivityIndicator } from 'react-native';
import { useLanguage } from '../src/contexts/LanguageContext';
import apiService from '../src/services/api';
import type { Notice } from '../src/types';

export default function NoticesPage() {
  const { t, language } = useLanguage();
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchNotices = async () => {
      try {
        const data = await apiService.getNotices();
        setNotices(data);
      } catch (err) {
        setError('공지사항을 불러오는데 실패했습니다');
        console.error('Failed to fetch notices:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchNotices();
  }, []);

  const getNoticeTypeStyles = (type: Notice['type']) => {
    const styles = {
      update: 'bg-blue-100 text-blue-800',
      upcoming: 'bg-purple-100 text-purple-800',
      announcement: 'bg-green-100 text-green-800',
      info: 'bg-gray-100 text-gray-800',
      warning: 'bg-yellow-100 text-yellow-800',
      error: 'bg-red-100 text-red-800',
    };
    return styles[type] || styles.info;
  };

  const getNoticeTypeLabel = (type: Notice['type']): string => {
    const labels = {
      update: '업데이트',
      upcoming: '예정',
      announcement: '공지',
      info: '정보',
      warning: '안내',
      error: '오류',
    };
    return labels[type] || '정보';
  };

  return (
    <ScrollView className="flex-1 bg-white">
      <View className="max-w-4xl mx-auto p-4">
        <Text className="text-3xl font-bold text-gray-900 mb-8 text-center">
          {t('nav.notices')}
        </Text>

        {loading ? (
          <View className="text-center py-12">
            <ActivityIndicator size="large" color="#2563eb" />
            <Text className="mt-4 text-gray-600">{t('common.loading')}</Text>
          </View>
        ) : error ? (
          <View className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <Text className="text-red-600">{error}</Text>
          </View>
        ) : notices.length === 0 ? (
          <View className="bg-white rounded-xl shadow-lg p-12 text-center border border-gray-200">
            <Text className="text-gray-600">등록된 공지사항이 없습니다</Text>
          </View>
        ) : (
          <View className="space-y-4">
            {notices.map((notice) => (
              <View
                key={notice.id}
                className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200"
              >
                <View className="p-6">
                  {/* 헤더 */}
                  <View className="mb-4">
                    <View className="flex flex-row items-center gap-2 mb-2">
                      <View
                        className={`px-2 py-1 rounded ${getNoticeTypeStyles(notice.type)}`}
                      >
                        <Text className="text-xs font-medium">
                          {getNoticeTypeLabel(notice.type)}
                        </Text>
                      </View>
                      <Text className="text-sm text-gray-600">
                        {notice.date}
                      </Text>
                    </View>
                    <Text className="text-xl font-semibold text-gray-900">
                      {notice.title[language]}
                    </Text>
                  </View>

                  {/* 내용 */}
                  <Text className="text-gray-700 leading-relaxed">
                    {notice.content[language]}
                  </Text>

                  {/* 메타 정보 */}
                  {(notice.created_at || notice.updated_at) && (
                    <View className="mt-4 pt-4 border-t border-gray-200">
                      {notice.created_at && (
                        <Text className="text-xs text-gray-500">
                          생성: {new Date(notice.created_at).toLocaleString('ko-KR')}
                        </Text>
                      )}
                      {notice.updated_at && (
                        <Text className="text-xs text-gray-500 ml-4">
                          수정: {new Date(notice.updated_at).toLocaleString('ko-KR')}
                        </Text>
                      )}
                    </View>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}
