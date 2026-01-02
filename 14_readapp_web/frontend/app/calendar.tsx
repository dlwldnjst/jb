import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, ActivityIndicator, Pressable } from 'react-native';
import { useLanguage } from '../src/contexts/LanguageContext';
import { db } from '../src/services/storage';
import type { ReadingRecord } from '../src/types';

export default function CalendarPage() {
  const { t } = useLanguage();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [readingRecords, setReadingRecords] = useState<ReadingRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadRecords = async () => {
      try {
        const records = await db.getAllReadings();
        setReadingRecords(records);
      } catch (error) {
        console.error('Failed to load records:', error);
      } finally {
        setLoading(false);
      }
    };

    loadRecords();
  }, []);

  const getDaysInMonth = (date: Date): number => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date): number => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const hasReadingOnDay = (day: number): boolean => {
    const checkDate = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      day
    );
    const dateStr = checkDate.toISOString().split('T')[0];

    return readingRecords.some(record => {
      const recordDate = new Date(record.recorded_at).toISOString().split('T')[0];
      return recordDate === dateStr;
    });
  };

  const getTotalReadingTimeInMonth = (): number => {
    return readingRecords
      .filter(record => {
        const recordDate = new Date(record.recorded_at);
        return (
          recordDate.getMonth() === currentDate.getMonth() &&
          recordDate.getFullYear() === currentDate.getFullYear()
        );
      })
      .reduce((total, record) => total + record.duration_seconds, 0);
  };

  const getDaysReadInMonth = (): number => {
    const daysRead = new Set<number>();

    readingRecords.forEach(record => {
      const recordDate = new Date(record.recorded_at);
      if (
        recordDate.getMonth() === currentDate.getMonth() &&
        recordDate.getFullYear() === currentDate.getFullYear()
      ) {
        daysRead.add(recordDate.getDate());
      }
    });

    return daysRead.size;
  };

  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (hours > 0) {
      return `${hours}시간 ${minutes}분`;
    }
    return `${minutes}분`;
  };

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  };

  const renderCalendar = () => {
    const daysInMonth = getDaysInMonth(currentDate);
    const firstDay = getFirstDayOfMonth(currentDate);
    const weekDays = ['일', '월', '화', '수', '목', '금', '토'];
    const monthNames = [
      '1월', '2월', '3월', '4월', '5월', '6월',
      '7월', '8월', '9월', '10월', '11월', '12월'
    ];

    const isToday =
      currentDate.getMonth() === new Date().getMonth() &&
      currentDate.getFullYear() === new Date().getFullYear();

    return (
      <View className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
        {/* 월 이동 */}
        <View className="flex flex-row items-center justify-between mb-6">
          <Pressable
            onPress={prevMonth}
            className="p-2 rounded-lg bg-gray-100"
          >
            <Text className="text-2xl text-gray-600">{'<'}</Text>
          </Pressable>
          <Text className="text-xl font-semibold text-gray-900">
            {currentDate.getFullYear()}년 {monthNames[currentDate.getMonth()]}
          </Text>
          <Pressable
            onPress={nextMonth}
            className="p-2 rounded-lg bg-gray-100"
          >
            <Text className="text-2xl text-gray-600">{'>'}</Text>
          </Pressable>
        </View>

        {/* 요일 헤더 */}
        <View className="flex flex-row mb-2">
          {weekDays.map(day => (
            <View key={day} className="flex-1">
              <Text className="text-center text-sm font-medium text-gray-600 py-2">
                {day}
              </Text>
            </View>
          ))}
        </View>

        {/* 날짜 그리드 */}
        <View className="flex flex-wrap">
          {/* 빈 칸 (첫 주) */}
          {Array.from({ length: firstDay }).map((_, i) => (
            <View key={`empty-${i}`} className="w-[14.28%] aspect-square" />
          ))}

          {/* 날짜 */}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const day = i + 1;
            const hasReading = hasReadingOnDay(day);
            const isCurrentDay = isToday && day === new Date().getDate();

            return (
              <View
                key={day}
                className={`w-[14.28%] aspect-square flex items-center justify-center rounded-lg m-0.5 ${
                  hasReading ? 'bg-blue-600' : 'bg-gray-100'
                } ${isCurrentDay ? 'border-2 border-blue-400' : ''}`}
              >
                <Text className={`text-sm font-medium ${hasReading ? 'text-white' : 'text-gray-700'}`}>
                  {day}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <ScrollView className="flex-1 bg-white">
      <View className="max-w-4xl mx-auto p-4">
        <Text className="text-3xl font-bold text-gray-900 mb-8 text-center">
          {t('calendar.title')}
        </Text>

        {loading ? (
          <View className="text-center py-12">
            <ActivityIndicator size="large" color="#2563eb" />
            <Text className="mt-4 text-gray-600">{t('common.loading')}</Text>
          </View>
        ) : (
          <>
            {/* 월간 통계 */}
            <View className="flex flex-row gap-4 mb-8">
              <View className="flex-1 bg-white rounded-xl shadow-lg p-6 text-center border border-gray-200">
                <Text className="text-sm text-gray-600 mb-2">
                  {t('calendar.days_read')}
                </Text>
                <Text className="text-3xl font-bold text-blue-600">
                  {getDaysReadInMonth()}일
                </Text>
              </View>
              <View className="flex-1 bg-white rounded-xl shadow-lg p-6 text-center border border-gray-200">
                <Text className="text-sm text-gray-600 mb-2">
                  {t('calendar.total_reading_time')}
                </Text>
                <Text className="text-3xl font-bold text-green-600">
                  {formatTime(getTotalReadingTimeInMonth())}
                </Text>
              </View>
            </View>

            {/* 캘린더 */}
            {renderCalendar()}

            {/* 범례 */}
            <View className="mt-4 flex flex-row items-center justify-center gap-6">
              <View className="flex flex-row items-center">
                <View className="w-4 h-4 bg-blue-600 rounded mr-2" />
                <Text className="text-sm text-gray-600">독서 완료</Text>
              </View>
              <View className="flex flex-row items-center">
                <View className="w-4 h-4 bg-gray-200 rounded mr-2" />
                <Text className="text-sm text-gray-600">독서 없음</Text>
              </View>
            </View>
          </>
        )}
      </View>
    </ScrollView>
  );
}
