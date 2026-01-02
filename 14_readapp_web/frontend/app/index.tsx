import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  RefreshControl,
  TextInput,
  Platform,
  StatusBar as RNStatusBar,
  ScrollView,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../src/contexts/ThemeContext';
import { storage } from '../src/services/storage';
import { getSavedBooks } from '../src/services/storage';
import type { SavedBook, ReadingStatus } from '../src/types';

const STATUS_FILTERS: { key: ReadingStatus | 'all'; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'reading', label: '읽는 중' },
  { key: 'want', label: '읽고 싶은' },
  { key: 'completed', label: '완독' },
  { key: 'stopped', label: '중단' },
];

type SortOption = 'addedAt' | 'title' | 'recordCount' | 'completedAt';

const SORT_OPTIONS: { key: SortOption; label: string }[] = [
  { key: 'addedAt', label: '최신순' },
  { key: 'title', label: '제목순' },
  { key: 'recordCount', label: '기록순' },
  { key: 'completedAt', label: '완독순' },
];

export default function HomePage({ navigation }) {
  const { colors, typography, spacing, radius, isDark } = useTheme();

  const [books, setBooks] = useState<SavedBook[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<ReadingStatus | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('addedAt');
  const [searchQuery, setSearchQuery] = useState('');

  const loadBooks = useCallback(async () => {
    const savedBooks = await getSavedBooks();
    setBooks(savedBooks);
  }, []);

  // 검색 필터
  const searchedBooks = searchQuery.trim()
    ? books.filter(b =>
      b.kakaoBook.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.kakaoBook.authors.some(a => a.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (b.tags || []).some(t => t.toLowerCase().includes(searchQuery.toLowerCase()))
    )
    : books;

  const filteredBooks = statusFilter === 'all'
    ? searchedBooks
    : searchedBooks.filter(b => b.status === statusFilter);

  const sortedBooks = [...filteredBooks].sort((a, b) => {
    switch (sortBy) {
      case 'title':
        return a.kakaoBook.title.localeCompare(b.kakaoBook.title);
      case 'recordCount':
        return (b.recordCount || 0) - (a.recordCount || 0);
      case 'completedAt':
        if (!a.completedAt && !b.completedAt) return 0;
        if (!a.completedAt) return 1;
        if (!b.completedAt) return -1;
        return new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime();
      case 'addedAt':
      default:
        return new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime();
    }
  });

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

  const renderBookItem = ({ item }: { item: SavedBook }) => (
    <TouchableOpacity
      style={[
        styles.bookItem,
        {
          backgroundColor: colors.surface,
          borderRadius: radius.l,
          borderColor: colors.border,
          borderWidth: 1,
        }
      ]}
      onPress={() => navigation.navigate('BookDetail', { bookId: item.id })}
      activeOpacity={0.7}
    >
      <View style={styles.bookCoverContainer}>
        {item.kakaoBook.thumbnail ? (
          <Image
            source={{ uri: item.kakaoBook.thumbnail }}
            style={[styles.bookCover, { borderRadius: radius.m }]}
          />
        ) : (
          <View style={[
            styles.bookCover,
            styles.bookCoverPlaceholder,
            {
              backgroundColor: colors.surfaceVariant,
              borderRadius: radius.m
            }
          ]}>
            <Feather name="book" size={24} color={colors.textTertiary} />
          </View>
        )}
        {item.status === 'reading' && (
          <View style={[styles.statusBadge, { backgroundColor: colors.primary }]}>
            <Text style={styles.statusBadgeText}>읽는 중</Text>
          </View>
        )}
      </View>

      <View style={styles.bookInfo}>
        <View>
          <Text
            style={[typography.subtitle1, { color: colors.text }]}
            numberOfLines={2}
          >
            {item.kakaoBook.title}
          </Text>
          <Text
            style={[typography.body2, { color: colors.textSecondary, marginTop: spacing.xs }]}
            numberOfLines={1}
          >
            {item.kakaoBook.authors.join(', ')}
          </Text>
        </View>

        <View style={[styles.bookMeta, { marginTop: spacing.m }]}>
          <View style={styles.metaItem}>
            <Feather name="mic" size={14} color={colors.primary} />
            <Text style={[typography.caption, { color: colors.textSecondary, marginLeft: 4 }]}>
              {item.recordCount || 0}회 기록
            </Text>
          </View>

          {item.startedAt && (
            <View style={[styles.metaItem, { marginLeft: spacing.m }]}>
              <Feather name="calendar" size={14} color={colors.textTertiary} />
              <Text style={[typography.caption, { color: colors.textSecondary, marginLeft: 4 }]}>
                {new Date(item.startedAt).toLocaleDateString()}
              </Text>
            </View>
          )}
        </View>
      </View>

      <Feather name="chevron-right" size={20} color={colors.textTertiary} style={{ alignSelf: 'center' }} />
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <View style={[styles.emptyIconContainer, { backgroundColor: colors.surfaceVariant }]}>
        <Feather name="book-open" size={48} color={colors.textTertiary} />
      </View>
      <Text style={[typography.h3, { color: colors.text, marginTop: spacing.l }]}>
        아직 등록된 책이 없어요
      </Text>
      <Text style={[typography.body1, { color: colors.textSecondary, marginTop: spacing.s, textAlign: 'center' }]}>
        읽고 싶은 책을 검색해서{'\n'}나만의 서재를 채워보세요
      </Text>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        {/* Header */}
        <View style={[styles.header, { paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight || 20 : spacing.l }]}>
          <View>
            <Text style={[typography.h1, { color: colors.text }]}>내 서재</Text>
            <Text style={[typography.body2, { color: colors.textSecondary, marginTop: 4 }]}>
              {books.length > 0 ? `${books.length}권의 책과 함께 성장 중` : '오늘의 독서를 기록해보세요'}
            </Text>
          </View>
          <View style={styles.headerButtons}>
            <TouchableOpacity
              style={[styles.iconButton, { backgroundColor: colors.surface }]}
              onPress={() => navigation.navigate('Calendar')}
            >
              <Feather name="calendar" size={24} color={colors.text} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.iconButton, { backgroundColor: colors.surface, marginLeft: spacing.s }]}
              onPress={() => navigation.navigate('Settings')}
            >
              <Feather name="settings" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Search Bar */}
        <View style={[styles.searchSection, { paddingHorizontal: spacing.l }]}>
          <View style={[
            styles.searchContainer,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderWidth: 1,
              borderRadius: radius.l
            }
          ]}>
            <Feather name="search" size={20} color={colors.textTertiary} />
            <TextInput
              style={[styles.searchInput, typography.body1, { color: colors.text }]}
              placeholder="책 제목, 저자, 태그 검색..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor={colors.textTertiary}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Feather name="x-circle" size={18} color={colors.textTertiary} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Filters & Sort */}
        <View style={styles.filterSection}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: spacing.l }}
          >
            {STATUS_FILTERS.map((item) => (
              <TouchableOpacity
                key={item.key}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: statusFilter === item.key ? colors.text : colors.surface,
                    borderColor: statusFilter === item.key ? colors.text : colors.border,
                    borderWidth: 1,
                  }
                ]}
                onPress={() => setStatusFilter(item.key)}
              >
                <Text
                  style={[
                    typography.caption,
                    {
                      color: statusFilter === item.key ? colors.textInverted : colors.textSecondary,
                      fontWeight: statusFilter === item.key ? '600' : '400'
                    }
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={[styles.listHeader, { paddingHorizontal: spacing.l }]}>
          <Text style={[typography.caption, { color: colors.textTertiary }]}>
            총 {filteredBooks.length}권
          </Text>
          <TouchableOpacity
            style={styles.sortButton}
            onPress={() => {
              const currentIndex = SORT_OPTIONS.findIndex(opt => opt.key === sortBy);
              const nextIndex = (currentIndex + 1) % SORT_OPTIONS.length;
              setSortBy(SORT_OPTIONS[nextIndex].key);
            }}
          >
            <Text style={[typography.caption, { color: colors.textSecondary, marginRight: 4 }]}>
              {SORT_OPTIONS.find(opt => opt.key === sortBy)?.label}
            </Text>
            <Feather name="chevron-down" size={14} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Book List */}
        <View style={[styles.listContainer, { paddingHorizontal: spacing.l }]}>
          {sortedBooks.length > 0 ? (
            sortedBooks.map((item) => (
              <View key={item.id}>
                {renderBookItem({ item })}
              </View>
            ))
          ) : (
            renderEmptyState()
          )}
        </View>
      </ScrollView>

      {/* Floating Add Button */}
      <View style={[styles.fabContainer, { padding: spacing.l }]}>
        <TouchableOpacity
          style={[
            styles.fab,
            {
              backgroundColor: colors.primary,
              shadowColor: colors.primary,
            }
          ]}
          onPress={() => navigation.navigate('BookSearch')}
          activeOpacity={0.9}
        >
          <Feather name="plus" size={24} color="#FFF" />
          <Text style={[typography.button, { color: '#FFF', marginLeft: 8 }]}>새로운 책 추가</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 24,
    paddingBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerButtons: {
    flexDirection: 'row',
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  searchSection: {
    marginBottom: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    height: 48,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  filterSection: {
    marginBottom: 16,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
  },
  listContainer: {
    paddingBottom: 16,
  },
  bookItem: {
    flexDirection: 'row',
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  bookCoverContainer: {
    position: 'relative',
  },
  bookCover: {
    width: 70,
    height: 105,
  },
  bookCoverPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBadge: {
    position: 'absolute',
    top: -6,
    left: -6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FFF',
  },
  statusBadgeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '700',
  },
  bookInfo: {
    flex: 1,
    marginLeft: 16,
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  bookMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
    marginTop: 60,
  },
  emptyIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  fab: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    height: 56,
    borderRadius: 28,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
});
