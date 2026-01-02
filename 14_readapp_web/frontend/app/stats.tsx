import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Platform,
  StatusBar as RNStatusBar,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';

import { SavedBook, ReadingStatus } from '../src/types';
import { getSavedBooks } from '../src/services/storage';
import { useTheme } from '../src/contexts/ThemeContext';

interface MonthlyStats {
  month: string;
  count: number;
}

export default function StatsPage({ navigation }: any) {
  const { colors, typography, spacing, radius } = useTheme();
  const [books, setBooks] = useState<SavedBook[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadBooks = useCallback(async () => {
    const savedBooks = await getSavedBooks();
    setBooks(savedBooks);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadBooks();
    }, [loadBooks])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadBooks();
    setRefreshing(false);
  };

  // 상태별 통계
  const statusCounts = {
    want: books.filter(b => (b.status || 'want') === 'want').length,
    reading: books.filter(b => b.status === 'reading').length,
    completed: books.filter(b => b.status === 'completed').length,
    stopped: books.filter(b => b.status === 'stopped').length,
  };

  // 월별 완독 통계 (최근 6개월)
  const getMonthlyStats = (): MonthlyStats[] => {
    const stats: MonthlyStats[] = [];
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const monthLabel = `${date.getMonth() + 1}월`;

      const count = books.filter(b => {
        if (b.status !== 'completed' || !b.completedAt) return false;
        const completedDate = new Date(b.completedAt);
        return completedDate.getFullYear() === date.getFullYear() &&
               completedDate.getMonth() === date.getMonth();
      }).length;

      stats.push({ month: monthLabel, count });
    }

    return stats;
  };

  const monthlyStats = getMonthlyStats();
  const maxMonthlyCount = Math.max(...monthlyStats.map(s => s.count), 1);

  // 연간 통계
  const currentYear = new Date().getFullYear();
  const yearlyCompleted = books.filter(b => {
    if (b.status !== 'completed' || !b.completedAt) return false;
    return new Date(b.completedAt).getFullYear() === currentYear;
  }).length;

  const totalRecords = books.reduce((sum, b) => sum + (b.recordCount || 0), 0);
  const totalReviews = books.reduce((sum, b) => sum + (b.reviewCount || 0), 0);
  const totalReadingTime = books.reduce((sum, b) => sum + (b.readingTime || 0), 0);

  // 장르별 통계
  const genreCounts: Record<string, number> = {};
  books.forEach(b => {
    const genre = b.genre || '기타';
    genreCounts[genre] = (genreCounts[genre] || 0) + 1;
  });
  const sortedGenres = Object.entries(genreCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const maxGenreCount = Math.max(...sortedGenres.map(([, count]) => count), 1);

  // 시간 포맷팅
  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours}시간 ${minutes}분`;
    return `${minutes}분`;
  };

  const GENRE_COLORS = [
    colors.primary,
    colors.secondary,
    colors.error,
    colors.warning,
    colors.success
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight || 20 : 12 }]}>
        <Text style={[typography.h3, { color: colors.text }]}>독서 통계</Text>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* 요약 카드 */}
        <View style={styles.summarySection}>
          <Text style={[typography.subtitle1, { color: colors.text, marginBottom: spacing.m }]}>전체 요약</Text>
          <View style={styles.summaryGrid}>
            <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderRadius: radius.l }]}>
              <View style={[styles.iconCircle, { backgroundColor: colors.primary + '15' }]}>
                <Feather name="book" size={20} color={colors.primary} />
              </View>
              <Text style={[typography.h2, { color: colors.text, marginTop: 8 }]}>{books.length}</Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>전체 책</Text>
            </View>
            <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderRadius: radius.l }]}>
              <View style={[styles.iconCircle, { backgroundColor: colors.success + '15' }]}>
                <Feather name="check-circle" size={20} color={colors.success} />
              </View>
              <Text style={[typography.h2, { color: colors.text, marginTop: 8 }]}>{yearlyCompleted}</Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>{currentYear}년 완독</Text>
            </View>
            <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderRadius: radius.l }]}>
              <View style={[styles.iconCircle, { backgroundColor: colors.warning + '15' }]}>
                <Feather name="mic" size={20} color={colors.warning} />
              </View>
              <Text style={[typography.h2, { color: colors.text, marginTop: 8 }]}>{totalRecords}</Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>낭독 기록</Text>
            </View>
            <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderRadius: radius.l }]}>
              <View style={[styles.iconCircle, { backgroundColor: colors.secondary + '15' }]}>
                <Feather name="edit-3" size={20} color={colors.secondary} />
              </View>
              <Text style={[typography.h2, { color: colors.text, marginTop: 8 }]}>{totalReviews}</Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>서평</Text>
            </View>
          </View>
        </View>

        {/* 상태별 통계 */}
        <View style={styles.section}>
          <Text style={[typography.subtitle1, { color: colors.text, marginBottom: spacing.m }]}>독서 상태</Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: radius.l }]}>
            <View style={styles.statusRow}>
              <Text style={[typography.body2, { width: 70, color: colors.text }]}>읽고 싶은</Text>
              <View style={[styles.progressBarContainer, { backgroundColor: colors.surfaceVariant, borderRadius: radius.full }]}>
                <View style={[styles.progressBar, { width: `${(statusCounts.want / (books.length || 1)) * 100}%`, backgroundColor: colors.secondary, borderRadius: radius.full }]} />
              </View>
              <Text style={[typography.body2, { width: 30, textAlign: 'right', color: colors.textSecondary }]}>{statusCounts.want}</Text>
            </View>
            <View style={styles.statusRow}>
              <Text style={[typography.body2, { width: 70, color: colors.text }]}>읽는 중</Text>
              <View style={[styles.progressBarContainer, { backgroundColor: colors.surfaceVariant, borderRadius: radius.full }]}>
                <View style={[styles.progressBar, { width: `${(statusCounts.reading / (books.length || 1)) * 100}%`, backgroundColor: colors.primary, borderRadius: radius.full }]} />
              </View>
              <Text style={[typography.body2, { width: 30, textAlign: 'right', color: colors.textSecondary }]}>{statusCounts.reading}</Text>
            </View>
            <View style={styles.statusRow}>
              <Text style={[typography.body2, { width: 70, color: colors.text }]}>완독</Text>
              <View style={[styles.progressBarContainer, { backgroundColor: colors.surfaceVariant, borderRadius: radius.full }]}>
                <View style={[styles.progressBar, { width: `${(statusCounts.completed / (books.length || 1)) * 100}%`, backgroundColor: colors.success, borderRadius: radius.full }]} />
              </View>
              <Text style={[typography.body2, { width: 30, textAlign: 'right', color: colors.textSecondary }]}>{statusCounts.completed}</Text>
            </View>
            <View style={styles.statusRow}>
              <Text style={[typography.body2, { width: 70, color: colors.text }]}>중단</Text>
              <View style={[styles.progressBarContainer, { backgroundColor: colors.surfaceVariant, borderRadius: radius.full }]}>
                <View style={[styles.progressBar, { width: `${(statusCounts.stopped / (books.length || 1)) * 100}%`, backgroundColor: colors.error, borderRadius: radius.full }]} />
              </View>
              <Text style={[typography.body2, { width: 30, textAlign: 'right', color: colors.textSecondary }]}>{statusCounts.stopped}</Text>
            </View>
          </View>
        </View>

        {/* 월별 완독 차트 */}
        <View style={styles.section}>
          <Text style={[typography.subtitle1, { color: colors.text, marginBottom: spacing.m }]}>월별 완독 추이</Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: radius.l, height: 220, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingHorizontal: spacing.l }]}>
            {monthlyStats.map((stat, index) => (
              <View key={index} style={styles.chartColumn}>
                <View style={styles.chartBarContainer}>
                  {stat.count > 0 && (
                    <Text style={[typography.caption, { color: colors.primary, marginBottom: 4, fontSize: 10 }]}>{stat.count}</Text>
                  )}
                  <View
                    style={[
                      styles.chartBar,
                      {
                        height: `${(stat.count / maxMonthlyCount) * 100}%`,
                        backgroundColor: stat.count > 0 ? colors.primary : colors.surfaceVariant,
                        borderTopLeftRadius: radius.s,
                        borderTopRightRadius: radius.s,
                        minHeight: 4,
                      }
                    ]}
                  />
                </View>
                <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 8 }]}>{stat.month}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* 장르별 분석 */}
        <View style={styles.section}>
          <Text style={[typography.subtitle1, { color: colors.text, marginBottom: spacing.m }]}>장르별 분석</Text>
          <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: radius.l }]}>
            {sortedGenres.length > 0 ? (
              sortedGenres.map(([genre, count], index) => (
                <View key={genre} style={styles.genreRow}>
                  <Text style={[typography.body2, { width: 70, color: colors.text }]} numberOfLines={1}>{genre}</Text>
                  <View style={[styles.progressBarContainer, { backgroundColor: colors.surfaceVariant, borderRadius: radius.full }]}>
                    <View
                      style={[
                        styles.progressBar,
                        {
                          width: `${(count / maxGenreCount) * 100}%`,
                          backgroundColor: GENRE_COLORS[index % GENRE_COLORS.length],
                          borderRadius: radius.full
                        }
                      ]}
                    />
                  </View>
                  <Text style={[typography.body2, { width: 30, textAlign: 'right', color: colors.textSecondary }]}>{count}</Text>
                </View>
              ))
            ) : (
              <View style={styles.emptyState}>
                <Text style={[typography.body2, { color: colors.textTertiary }]}>아직 등록된 책이 없습니다</Text>
              </View>
            )}
          </View>
        </View>

        {/* 독서 시간 */}
        {totalReadingTime > 0 && (
          <View style={styles.section}>
            <Text style={[typography.subtitle1, { color: colors.text, marginBottom: spacing.m }]}>총 독서 시간</Text>
            <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: radius.l, alignItems: 'center', paddingVertical: spacing.xl }]}>
              <View style={[styles.iconCircleLarge, { backgroundColor: colors.primary + '10', marginBottom: spacing.m }]}>
                <Feather name="clock" size={32} color={colors.primary} />
              </View>
              <Text style={[typography.h1, { color: colors.text }]}>{formatTime(totalReadingTime)}</Text>
              <Text style={[typography.body2, { color: colors.textSecondary, marginTop: 4 }]}>지금까지 쌓인 독서 시간</Text>
            </View>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  summarySection: {
    marginTop: 20,
    marginBottom: 24,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  summaryCard: {
    width: '48%',
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  section: {
    marginBottom: 24,
  },
  card: {
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  progressBarContainer: {
    flex: 1,
    height: 8,
    marginHorizontal: 12,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
  },
  chartColumn: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
  },
  chartBarContainer: {
    flex: 1,
    width: 20,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  chartBar: {
    width: '100%',
  },
  genreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  iconCircleLarge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
