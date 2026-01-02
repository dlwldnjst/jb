import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  RefreshControl,
  Platform,
  StatusBar as RNStatusBar,
  ScrollView,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../src/contexts/ThemeContext';
import { getReviews, getSavedBooks } from '../src/services/storage';
import type { BookReview, SavedBook } from '../src/types';

type SortOption = 'createdAt' | 'rating' | 'title';

const SORT_OPTIONS: { key: SortOption; label: string }[] = [
  { key: 'createdAt', label: '최신순' },
  { key: 'rating', label: '별점순' },
  { key: 'title', label: '제목순' },
];

export default function ReviewsPage({ navigation }: any) {
  const { colors, typography, spacing, radius } = useTheme();

  const [reviews, setReviews] = useState<BookReview[]>([]);
  const [books, setBooks] = useState<SavedBook[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('createdAt');

  const loadData = useCallback(async () => {
    const savedReviews = await getReviews();
    const savedBooks = await getSavedBooks();
    setReviews(savedReviews);
    setBooks(savedBooks);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const sortedReviews = [...reviews].sort((a, b) => {
    switch (sortBy) {
      case 'rating':
        return b.rating - a.rating;
      case 'title':
        const bookA = books.find(b => b.id === a.bookId);
        const bookB = books.find(b => b.id === b.bookId);
        if (!bookA || !bookB) return 0;
        return bookA.kakaoBook.title.localeCompare(bookB.kakaoBook.title);
      case 'createdAt':
      default:
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
  });

  const getBookForReview = (reviewId: string): SavedBook | undefined => {
    const review = reviews.find(r => r.id === reviewId);
    return books.find(b => b.id === review?.bookId);
  };

  const renderStars = (rating: number) => {
    return (
      <View style={{ flexDirection: 'row' }}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Feather
            key={star}
            name="star"
            size={16}
            color={star <= rating ? '#FFD700' : colors.textTertiary}
            style={{ marginRight: 2 }}
          />
        ))}
      </View>
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;
  };

  const renderReviewItem = ({ item }: { item: BookReview }) => {
    const book = getBookForReview(item.id);
    if (!book) return null;

    return (
      <TouchableOpacity
        style={[
          styles.reviewItem,
          {
            backgroundColor: colors.surface,
            borderRadius: radius.l,
            borderColor: colors.border,
            borderWidth: 1,
          }
        ]}
        onPress={() => navigation.navigate('ReviewDetailPage', { reviewId: item.id })}
        activeOpacity={0.7}
      >
        <View style={styles.reviewContent}>
          {/* Book Thumbnail */}
          <View style={styles.bookCoverContainer}>
            {book.kakaoBook.thumbnail ? (
              <Image
                source={{ uri: book.kakaoBook.thumbnail }}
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
          </View>

          {/* Review Info */}
          <View style={styles.reviewInfo}>
            <View style={styles.reviewHeader}>
              <Text
                style={[typography.subtitle2, { color: colors.text, flex: 1 }]}
                numberOfLines={2}
              >
                {book.kakaoBook.title}
              </Text>
              <View style={styles.ratingContainer}>
                {renderStars(item.rating)}
              </View>
            </View>

            <Text
              style={[typography.body2, { color: colors.textSecondary, marginTop: spacing.xs }]}
              numberOfLines={1}
            >
              {book.kakaoBook.authors.join(', ')}
            </Text>

            <View style={[styles.reviewPreview, { marginTop: spacing.m }]}>
              <Text
                style={[typography.body2, { color: colors.textSecondary }]}
                numberOfLines={2}
                ellipsizeMode="tail"
              >
                {item.content}
              </Text>
            </View>

            <View style={[styles.reviewMeta, { marginTop: spacing.m }]}>
              <Feather name="calendar" size={12} color={colors.textTertiary} />
              <Text style={[typography.caption, { color: colors.textTertiary, marginLeft: 4 }]}>
                {formatDate(item.createdAt)}
              </Text>
            </View>
          </View>
        </View>

        <Feather name="chevron-right" size={20} color={colors.textTertiary} style={{ alignSelf: 'center' }} />
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <View style={[styles.emptyIconContainer, { backgroundColor: colors.surfaceVariant }]}>
        <Feather name="message-square" size={48} color={colors.textTertiary} />
      </View>
      <Text style={[typography.h3, { color: colors.text, marginTop: spacing.l }]}>
        아직 작성한 서평이 없어요
      </Text>
      <Text style={[typography.body1, { color: colors.textSecondary, marginTop: spacing.s, textAlign: 'center' }]}>
        책을 읽고 서평을 작성해보세요{'\n'}나만의 감상을 기록할 수 있어요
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
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Feather name="arrow-left" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[typography.h2, { color: colors.text }]}>서평 모음</Text>
          <View style={{ width: 24 }} />
        </View>

        {/* Count & Sort */}
        <View style={[styles.listHeader, { paddingHorizontal: spacing.l }]}>
          <Text style={[typography.body2, { color: colors.textSecondary }]}>
            총 {reviews.length}개의 서평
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

        {/* Reviews List */}
        <View style={[styles.listContainer, { paddingHorizontal: spacing.l }]}>
          {sortedReviews.length > 0 ? (
            sortedReviews.map((item) => (
              <View key={item.id}>
                {renderReviewItem({ item })}
              </View>
            ))
          ) : (
            renderEmptyState()
          )}
        </View>
      </ScrollView>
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
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    marginTop: 8,
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
  },
  listContainer: {
    paddingBottom: 16,
  },
  reviewItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  reviewContent: {
    flexDirection: 'row',
    flex: 1,
  },
  bookCoverContainer: {
    marginRight: 16,
  },
  bookCover: {
    width: 60,
    height: 90,
  },
  bookCoverPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  reviewInfo: {
    flex: 1,
    justifyContent: 'space-between',
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  ratingContainer: {
    marginLeft: 8,
  },
  reviewPreview: {
    paddingRight: 8,
  },
  reviewMeta: {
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
});
