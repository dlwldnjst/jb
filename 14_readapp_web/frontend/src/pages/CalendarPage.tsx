import React, { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { indexedDB } from '../services/storage';
import type { ReadingRecord } from '../types';

export const CalendarPage: React.FC = () => {
  const { t } = useLanguage();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [readingRecords, setReadingRecords] = useState<ReadingRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadRecords = async () => {
      try {
        const records = await indexedDB.getAllReadings();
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
    const days = [];

    const weekDays = ['일', '월', '화', '수', '목', '금', '토'];

    // 요일 헤더
    days.push(
      <div key="header" className="grid grid-cols-7 gap-1 mb-2">
        {weekDays.map(day => (
          <div
            key={day}
            className="text-center text-sm font-medium text-gray-600 dark:text-gray-400 py-2"
          >
            {day}
          </div>
        ))}
      </div>
    );

    // 날짜 그리드
    const grid = [];

    // 빈 칸 (첫 주)
    for (let i = 0; i < firstDay; i++) {
      grid.push(<div key={`empty-${i}`} className="aspect-square" />);
    }

    // 날짜
    for (let day = 1; day <= daysInMonth; day++) {
      const hasReading = hasReadingOnDay(day);
      const isToday =
        day === new Date().getDate() &&
        currentDate.getMonth() === new Date().getMonth() &&
        currentDate.getFullYear() === new Date().getFullYear();

      grid.push(
        <div
          key={day}
          className={`
            aspect-square flex items-center justify-center rounded-lg text-sm font-medium cursor-pointer transition-all
            ${hasReading
              ? 'bg-blue-600 text-white hover:bg-blue-700'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }
            ${isToday ? 'ring-2 ring-blue-400 ring-offset-2' : ''}
          `}
        >
          {day}
        </div>
      );
    }

    days.push(
      <div key="days" className="grid grid-cols-7 gap-1">
        {grid}
      </div>
    );

    return days;
  };

  const monthNames = [
    '1월', '2월', '3월', '4월', '5월', '6월',
    '7월', '8월', '9월', '10월', '11월', '12월'
  ];

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8 text-center">
        {t('calendar.title')}
      </h1>

      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">{t('common.loading')}</p>
        </div>
      ) : (
        <>
          {/* 월간 통계 */}
          <div className="grid grid-cols-2 gap-4 mb-8">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 text-center">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                {t('calendar.days_read')}
              </p>
              <p className="text-3xl font-bold text-blue-600">
                {getDaysReadInMonth()}일
              </p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 text-center">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                {t('calendar.total_reading_time')}
              </p>
              <p className="text-3xl font-bold text-green-600">
                {formatTime(getTotalReadingTimeInMonth())}
              </p>
            </div>
          </div>

          {/* 캘린더 */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
            {/* 월 이동 */}
            <div className="flex items-center justify-between mb-6">
              <button
                onClick={prevMonth}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                {currentDate.getFullYear()}년 {monthNames[currentDate.getMonth()]}
              </h2>
              <button
                onClick={nextMonth}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>

            {/* 캘린더 그리드 */}
            {renderCalendar()}
          </div>

          {/* 범례 */}
          <div className="mt-4 flex items-center justify-center space-x-6 text-sm">
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-blue-600 rounded"></div>
              <span className="text-gray-600 dark:text-gray-400">독서 완료</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-gray-200 dark:bg-gray-800 rounded"></div>
              <span className="text-gray-600 dark:text-gray-400">독서 없음</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
