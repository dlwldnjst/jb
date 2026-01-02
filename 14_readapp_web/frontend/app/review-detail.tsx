import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  Share,
  Platform,
  StatusBar as RNStatusBar,
  ScrollView,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../src/contexts/ThemeContext';
import { getReviews, getSavedBooks, deleteReview } from '../src/services/storage';
import type { BookReview, SavedBook } from '../src/types';

export default function ReviewDetailPage({ route, navigation }: any) {
  const { colors, typography, spacing, radius } = useTheme();
  const params = route.params;

  const [review, setReview] = useState<BookReview | null>(null);
  const [book, setBook] = useState<SavedBook | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!params.reviewId) {
      navigation.goBack();
      return;
    }

    try {
      const reviews = await getReviews();
      const foundReview = reviews.find(r => r.id === params.reviewId);

      if (!foundReview) {
        Alert.alert('오류', '서평을 찾을 수 없습니다.');
        navigation.goBack();
        return;
      }

      const books = await getSavedBooks();
      const foundBook = books.find(b => b.id === foundReview.bookId);

      if (!foundBook) {
        Alert.alert('오류', '책 정보를 찾을 수 없습니다.');
        navigation.goBack();
        return;
      }

      setReview(foundReview);
      setBook(foundBook);
    } catch (error) {
      console.error('Failed to load review:', error);
      Alert.alert('오류', '서평을 불러오는데 실패했습니다.');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  }, [params.reviewId, navigation]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`;
  };

  const renderStars = (rating: number) => {
    return (
      <View style={{ flexDirection: 'row' }}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Feather
            key={star}
            name="star"
            size={24}
            color={star <= rating ? '#FFD700' : colors.textTertiary}
            style={{ marginRight: 4 }}
          />
        ))}
      </View>
    );
  };

  const handleDelete = () => {
    if (!review) return;

    Alert.alert(
      '서평 삭제',
      '이 서평을 삭제하시겠습니까?',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '삭제',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteReview(review.id);
              navigation.goBack();
            } catch (error) {
              console.error('Failed to delete review:', error);
              Alert.alert('오류', '서평 삭제에 실패했습니다.');
            }
          },
        },
      ]
    );
  };

  const handleShare = async () => {
    if (!review || !book) return;

    const content = `📚 ${book.kakaoBook.title}\n${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}\n\n${review.content}\n\n📅 ${formatDate(review.createdAt)}`;

    try {
      await Share.share({ message: content });
    } catch (error) {
      console.error('공유 실패:', error);
    }
  };

  const handleEdit = () => {
    if (!book) return;
    navigation.navigate('ReviewEditScreen', { reviewId: review?.id, bookId: book.id });
  };

  if (loading || !review || !book) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight || 20 : spacing.l }]}>
          <View style={{ width: 24 }} />
          <Text style={[typography.h2, { color: colors.text }]}>서평 상세</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.loadingContainer}>
          <Text style={[typography.body1, { color: colors.textSecondary }]}>로딩 중...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={[styles.header, { paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight || 20 : spacing.l }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Feather name="arrow-left" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[typography.h2, { color: colors.text }]}>서평 상세</Text>
          <TouchableOpacity onPress={handleDelete}>
            <Feather name="trash-2" size={20} color={colors.error} />
          </TouchableOpacity>
        </View>

        {/* Book Info Section */}
        <View style={[styles.bookSection, { paddingHorizontal: spacing.l, paddingTop: spacing.l }]}>
          <View style={[styles.bookCoverContainer, { backgroundColor: colors.surface, borderRadius: radius.xl }]}>
            {book.kakaoBook.thumbnail ? (
              <Image
                source={{ uri: book.kakaoBook.thumbnail }}
                style={[styles.bookCover, { borderRadius: radius.l }]}
              />
            ) : (
              <View style={[
                styles.bookCover,
                styles.bookCoverPlaceholder,
                {
                  backgroundColor: colors.surfaceVariant,
                  borderRadius: radius.l
                }
              ]}>
                <Feather name="book" size={48} color={colors.textTertiary} />
              </View>
            )}
          </View>

          <View style={[styles.bookInfo, { marginTop: spacing.l }]}>
            <Text style={[typography.h3, { color: colors.text, textAlign: 'center' }]} numberOfLines={2}>
              {book.kakaoBook.title}
            </Text>
            <Text style={[typography.body2, { color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xs }]}>
              {book.kakaoBook.authors.join(', ')}
            </Text>
          </View>

          <View style={[styles.ratingSection, { marginTop: spacing.xl }]}>
            {renderStars(review.rating)}
            <View style={[styles.dateBadge, { backgroundColor: colors.surfaceVariant, marginTop: spacing.m, borderRadius: radius.full }]}>
              <Feather name="calendar" size={12} color={colors.textSecondary} style={{ marginRight: 6 }} />
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {formatDate(review.createdAt)}
              </Text>
            </View>
          </View>
        </View>

        {/* Review Content Section */}
        <View style={[styles.reviewSection, { paddingHorizontal: spacing.l, marginTop: spacing.xl }]}>
          <View style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderRadius: radius.l,
              borderColor: colors.border,
              borderWidth: 1,
            }
          ]}>
            <Feather name="message-square" size={24} color={colors.primary + '40'} style={styles.quoteIcon} />
            <Text style={[typography.body1, { color: colors.text, lineHeight: 28 }]}>
              {review.content}
            </Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={[styles.actionsSection, { paddingHorizontal: spacing.l, marginTop: spacing.xl, marginBottom: spacing.xxl }]}>
          <TouchableOpacity
            style={[
              styles.actionButton,
              {
                backgroundColor: colors.surface,
                borderRadius: radius.l,
                borderColor: colors.border,
                borderWidth: 1,
                marginBottom: spacing.m,
              }
            ]}
            onPress={handleEdit}
          >
            <Feather name="edit-2" size={20} color={colors.primary} style={{ marginRight: 8 }} />
            <Text style={[typography.button, { color: colors.text }]}>수정하기</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.actionButton,
              {
                backgroundColor: colors.surface,
                borderRadius: radius.l,
                borderColor: colors.border,
                borderWidth: 1,
              }
            ]}
            onPress={handleShare}
          >
            <Feather name="share-2" size={20} color={colors.primary} style={{ marginRight: 8 }} />
            <Text style={[typography.button, { color: colors.text }]}>공유하기</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 24,
    paddingBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  bookSection: {
    alignItems: 'center',
  },
  bookCoverContainer: {
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  bookCover: {
    width: 120,
    height: 180,
  },
  bookCoverPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  bookInfo: {
    paddingHorizontal: 32,
  },
  ratingSection: {
    alignItems: 'center',
  },
  dateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  reviewSection: {
    marginTop: 32,
  },
  card: {
    padding: 24,
    paddingTop: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    position: 'relative',
  },
  quoteIcon: {
    position: 'absolute',
    top: 16,
    left: 16,
  },
  actionsSection: {
    marginTop: 40,
  },
  actionButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
});
