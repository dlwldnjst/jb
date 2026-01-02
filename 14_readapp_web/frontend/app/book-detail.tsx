import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  ScrollView,
  Modal,
  TextInput,
  ActivityIndicator,
  Platform,
  StatusBar as RNStatusBar,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { useTheme } from '../src/contexts/ThemeContext';
import {
  getSavedBook,
  updateBookStatus,
  updateSavedBook,
  db,
} from '../src/services/storage';
import type { SavedBook, ReadingRecord, ReadingStatus, BookGenre } from '../src/types';

export default function BookDetailScreen({ route, navigation }: any) {
  const { colors, typography, spacing, radius } = useTheme();
  const params = route.params;

  const [book, setBook] = useState<SavedBook | null>(null);
  const [records, setRecords] = useState<ReadingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tagModalVisible, setTagModalVisible] = useState(false);
  const [newTag, setNewTag] = useState('');
  const [genreModalVisible, setGenreModalVisible] = useState(false);

  const loadData = useCallback(async () => {
    if (!params.bookId) return;

    try {
      const bookData = await getSavedBook(params.bookId);
      if (bookData) {
        setBook(bookData);
      }

      const allRecords = await db.getAllReadings();
      const bookRecords = allRecords.filter((r) => r.book_id === params.bookId);
      setRecords(bookRecords);
    } catch (error) {
      console.error('Error loading book data:', error);
    } finally {
      setLoading(false);
    }
  }, [params.bookId]);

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

  const handleDelete = () => {
    if (!book) return;

    Alert.alert('책 삭제', '이 책과 모든 낭독 기록을 삭제하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: async () => {
          // Implementation would go here
          navigation.goBack();
        },
      },
    ]);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return `${date.getMonth() + 1}월 ${date.getDate()}일`;
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}분 ${secs}초`;
  };

  const formatTotalReadingTime = (seconds: number | undefined) => {
    if (!seconds) return '0분';
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);

    if (hours > 0) {
      return `${hours}시간 ${mins}분`;
    }
    return `${mins}분`;
  };

  const STATUS_LABELS: Record<ReadingStatus, string> = {
    want: '읽고 싶은',
    reading: '읽는 중',
    completed: '완독',
    stopped: '중단',
  };

  const STATUS_COLORS: Record<ReadingStatus, string> = {
    want: colors.secondary,
    reading: colors.primary,
    completed: colors.success,
    stopped: colors.error,
  };

  const handleStatusChange = () => {
    if (!book) return;

    const options: { text: string; status: ReadingStatus }[] = [
      { text: '📚 읽고 싶은 책', status: 'want' },
      { text: '📖 읽는 중', status: 'reading' },
      { text: '✅ 완독', status: 'completed' },
      { text: '⏸️ 중단', status: 'stopped' },
    ];

    Alert.alert(
      '독서 상태 변경',
      '현재 상태: ' + STATUS_LABELS[book.status || 'want'],
      [
        ...options.map((opt) => ({
          text: opt.text,
          onPress: async () => {
            const updated = await updateBookStatus(book.id, opt.status);
            if (updated) setBook(updated);
          },
        })),
        { text: '취소', style: 'cancel' },
      ]
    );
  };

  const handleAddTag = async () => {
    if (!book || !newTag.trim()) return;
    const currentTags = book.tags || [];
    if (currentTags.includes(newTag.trim())) {
      Alert.alert('알림', '이미 존재하는 태그입니다.');
      return;
    }
    const updated = await updateSavedBook(book.id, {
      tags: [...currentTags, newTag.trim()],
    });
    if (updated) {
      setBook(updated);
      setNewTag('');
    }
  };

  const handleRemoveTag = async (tagToRemove: string) => {
    if (!book) return;
    const currentTags = book.tags || [];
    const updated = await updateSavedBook(book.id, {
      tags: currentTags.filter((t) => t !== tagToRemove),
    });
    if (updated) setBook(updated);
  };

  const handleGenreSelect = async (genre: BookGenre) => {
    if (!book) return;
    const updated = await updateSavedBook(book.id, { genre });
    if (updated) setBook(updated);
    setGenreModalVisible(false);
  };

  const GENRES: BookGenre[] = [
    '소설',
    '시/에세이',
    '인문',
    '사회',
    '자기계발',
    '경제/경영',
    '과학',
    '역사',
    '예술',
    '종교',
    '어린이/청소년',
    '만화',
    '기타',
  ];

  const renderRecordItem = (item: ReadingRecord) => (
    <View
      key={item.id}
      style={[
        styles.recordItem,
        {
          backgroundColor: colors.surface,
          borderRadius: radius.m,
          borderColor: colors.border,
          borderWidth: 1,
        },
      ]}
    >
      <View style={styles.recordHeader}>
        <View style={styles.recordDateContainer}>
          <Feather name="calendar" size={12} color={colors.textTertiary} style={{ marginRight: 4 }} />
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {formatDate(item.created_at)}
          </Text>
        </View>
        <View
          style={[
            styles.statusBadge,
            { borderRadius: radius.s },
            { backgroundColor: colors.success + '20' },
          ]}
        >
          <Text style={[typography.caption, { fontWeight: '600' }, { color: colors.success }]}>완료</Text>
        </View>
      </View>
      <Text style={[typography.body2, { color: colors.text, marginVertical: spacing.s }]} numberOfLines={2}>
        {item.transcription || '텍스트 변환 중...'}
      </Text>
      <View style={styles.recordFooter}>
        <Feather name="clock" size={12} color={colors.textTertiary} style={{ marginRight: 4 }} />
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          {formatDuration(item.duration_seconds)}
        </Text>
      </View>
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyRecords}>
      <View style={[styles.emptyIconContainer, { backgroundColor: colors.surfaceVariant }]}>
        <Feather name="mic" size={32} color={colors.textTertiary} />
      </View>
      <Text style={[typography.body1, { color: colors.text, fontWeight: '600', marginTop: spacing.m }]}>
        아직 낭독 기록이 없어요
      </Text>
      <Text style={[typography.body2, { color: colors.textSecondary, marginTop: spacing.xs }]}>
        아래 버튼을 눌러 낭독을 시작해보세요
      </Text>
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!book) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <Text style={[typography.body1, { color: colors.textSecondary }]}>책을 찾을 수 없습니다</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          { paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight || 20 : 12 },
        ]}
      >
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.iconButton, { backgroundColor: colors.surface }]}
        >
          <Feather name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={handleDelete}
          style={[styles.iconButton, { backgroundColor: colors.surface }]}
        >
          <Feather name="trash-2" size={20} color={colors.error} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={{
          refreshing,
          onRefresh,
          tintColor: colors.primary,
        }}
      >
        {/* Book Info Section */}
        <View style={styles.bookInfo}>
          <View style={styles.coverContainer}>
            {book.kakaoBook.thumbnail ? (
              <Image
                source={{ uri: book.kakaoBook.thumbnail }}
                style={[styles.bookCover, { borderRadius: radius.m }]}
              />
            ) : (
              <View
                style={[
                  styles.bookCover,
                  styles.bookCoverPlaceholder,
                  { backgroundColor: colors.surfaceVariant, borderRadius: radius.m },
                ]}
              >
                <Feather name="book" size={48} color={colors.textTertiary} />
              </View>
            )}
            <View
              style={[
                styles.statusBadgeLarge,
                {
                  backgroundColor: STATUS_COLORS[book.status || 'want'],
                  borderRadius: radius.full,
                },
              ]}
            >
              <Text style={[typography.caption, { color: '#FFF', fontWeight: '700' }]}>
                {STATUS_LABELS[book.status || 'want']}
              </Text>
            </View>
          </View>

          <Text style={[typography.h2, { color: colors.text, textAlign: 'center', marginBottom: spacing.xs }]}>
            {book.kakaoBook.title}
          </Text>
          <Text style={[typography.body1, { color: colors.textSecondary, marginBottom: spacing.s }]}>
            {book.kakaoBook.authors.join(', ')}
          </Text>
          <Text style={[typography.caption, { color: colors.textTertiary, marginBottom: spacing.m }]}>
            {book.kakaoBook.publisher}
          </Text>

          <View style={[styles.metaInfo, { marginBottom: spacing.m }]}>
            <View style={styles.metaItem}>
              <Feather name="clock" size={14} color={colors.primary} />
              <Text style={[typography.caption, { color: colors.textSecondary, marginLeft: 4 }]}>
                총 {formatTotalReadingTime(book.readingTime)} 낭독
              </Text>
            </View>
            <View style={[styles.metaDivider, { backgroundColor: colors.border }]} />
            <View style={styles.metaItem}>
              <Feather name="mic" size={14} color={colors.secondary} />
              <Text style={[typography.caption, { color: colors.textSecondary, marginLeft: 4 }]}>
                {book.recordCount || 0}회 기록
              </Text>
            </View>
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: colors.surfaceVariant, borderRadius: radius.l }]}
              onPress={handleStatusChange}
            >
              <Feather name="bookmark" size={16} color={colors.textSecondary} />
              <Text style={[typography.button, { fontSize: 14, color: colors.textSecondary, marginLeft: 8 }]}>
                상태 변경
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.actionButton,
                { backgroundColor: colors.surfaceVariant, borderRadius: radius.l, marginLeft: spacing.s },
              ]}
              onPress={() => setGenreModalVisible(true)}
            >
              <Feather name="tag" size={16} color={colors.textSecondary} />
              <Text style={[typography.button, { fontSize: 14, color: colors.textSecondary, marginLeft: 8 }]}>
                {book.genre || '장르 선택'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Tags Section */}
          <View style={[styles.tagsSection, { marginTop: spacing.l }]}>
            <View style={styles.tagsRow}>
              {(book.tags || []).map((tag, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.tag,
                    {
                      backgroundColor: colors.primary + '15',
                      borderRadius: radius.full,
                      borderColor: colors.primary + '30',
                      borderWidth: 1,
                    },
                  ]}
                  onPress={() => handleRemoveTag(tag)}
                >
                  <Text style={[typography.caption, { color: colors.primary, fontWeight: '600' }]}>
                    #{tag}
                  </Text>
                  <Feather name="x" size={12} color={colors.primary} style={{ marginLeft: 4 }} />
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={[styles.addTagButton, { borderColor: colors.border, borderRadius: radius.full, borderWidth: 1 }]}
                onPress={() => setTagModalVisible(true)}
              >
                <Feather name="plus" size={12} color={colors.textSecondary} />
                <Text style={[typography.caption, { color: colors.textSecondary, marginLeft: 4 }]}>태그</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Records Section */}
        <View style={styles.recordsSection}>
          <Text style={[typography.h3, { color: colors.text, marginBottom: spacing.m }]}>
            낭독 기록 ({records.length})
          </Text>
          {records.length === 0 ? (
            renderEmptyState()
          ) : (
            <View style={styles.listContainer}>{records.map(renderRecordItem)}</View>
          )}
        </View>
      </ScrollView>

      {/* Tag Modal */}
      <Modal visible={tagModalVisible} transparent animationType="fade" onRequestClose={() => setTagModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, borderRadius: radius.l }]}>
            <Text style={[typography.h3, { color: colors.text, marginBottom: spacing.m, textAlign: 'center' }]}>
              태그 추가
            </Text>
            <TextInput
              style={[
                styles.tagInput,
                typography.body1,
                {
                  color: colors.text,
                  backgroundColor: colors.inputBackground,
                  borderColor: colors.border,
                  borderRadius: radius.m,
                },
              ]}
              placeholder="태그 입력"
              placeholderTextColor={colors.textTertiary}
              value={newTag}
              onChangeText={setNewTag}
              onSubmitEditing={handleAddTag}
              autoFocus
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.surfaceVariant, borderRadius: radius.m }]}
                onPress={() => {
                  setTagModalVisible(false);
                  setNewTag('');
                }}
              >
                <Text style={[typography.button, { color: colors.textSecondary }]}>취소</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.primary, borderRadius: radius.m }]}
                onPress={() => {
                  handleAddTag();
                  setTagModalVisible(false);
                }}
              >
                <Text style={[typography.button, { color: colors.textInverted }]}>추가</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Genre Modal */}
      <Modal
        visible={genreModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setGenreModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.genreModalContent, { backgroundColor: colors.surface, borderRadius: radius.l }]}>
            <Text style={[typography.h3, { color: colors.text, marginBottom: spacing.m, textAlign: 'center' }]}>
              장르 선택
            </Text>
            <View style={styles.genreGrid}>
              {GENRES.map((genre) => (
                <TouchableOpacity
                  key={genre}
                  style={[
                    styles.genreOption,
                    {
                      backgroundColor: book.genre === genre ? colors.primary : colors.surfaceVariant,
                      borderRadius: radius.full,
                    },
                  ]}
                  onPress={() => handleGenreSelect(genre)}
                >
                  <Text
                    style={[
                      typography.caption,
                      { color: book.genre === genre ? colors.textInverted : colors.textSecondary },
                    ]}
                  >
                    {genre}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              style={[styles.modalCancelButton, { backgroundColor: colors.surfaceVariant, borderRadius: radius.m }]}
              onPress={() => setGenreModalVisible(false)}
            >
              <Text style={[typography.button, { color: colors.textSecondary }]}>닫기</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Footer */}
      <View style={[styles.footer, { borderTopColor: colors.border, backgroundColor: colors.surface }]}>
        <TouchableOpacity
          style={[styles.mainActionButton, { backgroundColor: colors.primary, borderRadius: radius.l }]}
          onPress={() => navigation.navigate('RecordScreen')}
        >
          <Feather name="mic" size={20} color="#FFF" style={{ marginRight: 8 }} />
          <Text style={[typography.button, { color: '#FFF' }]}>녹음 시작</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    zIndex: 1,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  bookInfo: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  coverContainer: {
    position: 'relative',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  bookCover: {
    width: 140,
    height: 210,
  },
  bookCoverPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBadgeLarge: {
    position: 'absolute',
    bottom: -10,
    alignSelf: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  metaInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaDivider: {
    width: 1,
    height: 12,
    marginHorizontal: 12,
  },
  actionRow: {
    flexDirection: 'row',
    marginTop: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  tagsSection: {
    width: '100%',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  addTagButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  recordsSection: {
    flex: 1,
    paddingTop: 16,
    paddingHorizontal: 16,
  },
  listContainer: {
    paddingBottom: 16,
  },
  recordItem: {
    padding: 16,
    marginBottom: 12,
  },
  recordHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  recordDateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  recordFooter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emptyRecords: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderTopWidth: 1,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  mainActionButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    height: 56,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    padding: 24,
    width: '80%',
    maxWidth: 320,
  },
  tagInput: {
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  genreModalContent: {
    padding: 24,
    width: '90%',
    maxWidth: 360,
  },
  genreGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 24,
    justifyContent: 'center',
  },
  genreOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  modalCancelButton: {
    paddingVertical: 12,
    alignItems: 'center',
    width: '100%',
  },
});
