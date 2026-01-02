import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  Keyboard,
  Platform,
  StatusBar as RNStatusBar,
  ScrollView,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../src/contexts/ThemeContext';
import { searchBooks } from '../src/services/api';
import { saveKakaoBook } from '../src/services/storage';
import type { KakaoBook, SavedBook } from '../src/types';

export default function BookSearchScreen({ navigation }: any) {
  const { colors, typography, spacing, radius } = useTheme();

  const [query, setQuery] = useState('');
  const [books, setBooks] = useState<KakaoBook[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = useCallback(async () => {
    if (!query.trim()) return;

    Keyboard.dismiss();
    setIsLoading(true);
    setHasSearched(true);

    try {
      const result = await searchBooks(query);
      setBooks(result.documents);
    } catch (error) {
      console.error('검색 실패:', error);
    } finally {
      setIsLoading(false);
    }
  }, [query]);

  const handleSelectBook = async (kakaoBook: KakaoBook) => {
    try {
      const savedBook = await saveKakaoBook(kakaoBook);
      navigation.navigate('BookDetailScreen', { bookId: savedBook.id });
    } catch (error) {
      console.error('책 저장 실패:', error);
    }
  };

  const renderBookItem = ({ item }: { item: KakaoBook }) => (
    <TouchableOpacity
      style={[
        styles.bookItem,
        {
          backgroundColor: colors.surface,
          borderRadius: radius.m,
          borderColor: colors.border,
          borderWidth: 1,
        }
      ]}
      onPress={() => handleSelectBook(item)}
    >
      {item.thumbnail ? (
        <Image source={{ uri: item.thumbnail }} style={[styles.bookCover, { borderRadius: radius.s }]} />
      ) : (
        <View style={[styles.bookCover, styles.noCover, { backgroundColor: colors.surfaceVariant, borderRadius: radius.s }]}>
          <Feather name="book" size={24} color={colors.textTertiary} />
        </View>
      )}
      <View style={styles.bookInfo}>
        <Text style={[typography.subtitle1, { color: colors.text, marginBottom: 4 }]} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={[typography.body2, { color: colors.textSecondary, marginBottom: 4 }]} numberOfLines={1}>
          {item.authors.join(', ')}
        </Text>
        <Text style={[typography.caption, { color: colors.textTertiary }]} numberOfLines={1}>
          {item.publisher}
        </Text>
      </View>
      <Feather name="chevron-right" size={20} color={colors.textTertiary} />
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight || 20 : 12 }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.iconButton, { backgroundColor: colors.surface }]}
        >
          <Feather name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[typography.h3, { color: colors.text }]}>책 검색</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Search Section */}
      <View style={[styles.searchSection, { paddingHorizontal: spacing.l }]}>
        <View style={[
          styles.searchContainer,
          {
            backgroundColor: colors.surface,
            borderColor: colors.primary,
            borderWidth: 1,
            borderRadius: radius.l
          }
        ]}>
          <Feather name="search" size={20} color={colors.primary} />
          <TextInput
            style={[styles.searchInput, typography.body1, { color: colors.text }]}
            placeholder="책 제목 또는 저자 검색"
            placeholderTextColor={colors.textTertiary}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
            autoFocus
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Feather name="x-circle" size={18} color={colors.textTertiary} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.searchButton, { backgroundColor: colors.primary, borderRadius: radius.l }]}
            onPress={handleSearch}
          >
            <Text style={[typography.button, { color: colors.textInverted }]}>검색</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Content */}
      <View style={styles.content}>
        {isLoading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[typography.body2, { color: colors.textSecondary, marginTop: spacing.m }]}>검색 중...</Text>
          </View>
        ) : books.length > 0 ? (
          <FlatList
            data={books}
            renderItem={renderBookItem}
            keyExtractor={(item, index) => `${item.isbn}-${index}`}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={true}
          />
        ) : hasSearched ? (
          <View style={styles.centerContainer}>
            <View style={[styles.emptyIconContainer, { backgroundColor: colors.surfaceVariant }]}>
              <Feather name="search" size={32} color={colors.textTertiary} />
            </View>
            <Text style={[typography.h3, { color: colors.text, marginTop: spacing.l }]}>검색 결과가 없습니다</Text>
            <Text style={[typography.body2, { color: colors.textSecondary, marginTop: spacing.s }]}>다른 키워드로 검색해보세요</Text>
          </View>
        ) : (
          <View style={styles.centerContainer}>
            <View style={[styles.emptyIconContainer, { backgroundColor: colors.surfaceVariant }]}>
              <Feather name="book-open" size={32} color={colors.textTertiary} />
            </View>
            <Text style={[typography.h3, { color: colors.text, marginTop: spacing.l }]}>새로운 책을 찾아보세요</Text>
            <Text style={[typography.body2, { color: colors.textSecondary, marginTop: spacing.s, textAlign: 'center' }]}>
              책 제목이나 저자 이름으로{'\n'}검색할 수 있습니다
            </Text>
          </View>
        )}
      </View>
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
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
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
  searchSection: {
    marginTop: 16,
    marginBottom: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    height: 52,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  searchButton: {
    flex: 1,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 40,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
  },
  bookItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  bookCover: {
    width: 50,
    height: 75,
  },
  noCover: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  bookInfo: {
    flex: 1,
    marginLeft: 16,
    marginRight: 8,
    justifyContent: 'center',
  },
});
