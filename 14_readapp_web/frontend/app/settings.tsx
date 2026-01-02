import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useLanguage } from '../src/contexts/LanguageContext';
import { useTheme } from '../src/contexts/ThemeContext';
import { useAuth } from '../src/contexts/AuthContext';
import { getUserEmail } from '../src/services/firebase';
import { getStorageSize, getStorageQuota } from '../src/services/storage';

export default function SettingsPage({ navigation }) {
  const { t, language, setLanguage } = useLanguage();
  const { theme, setTheme } = useTheme();
  const { user, signOut } = useAuth();
  const [storageQuota, setStorageQuota] = useState(null);
  const [signingOut, setSigningOut] = useState(false);
  const [loadingStorage, setLoadingStorage] = useState(true);

  const userEmail = getUserEmail();
  const storageSize = getStorageSize();

  useEffect(() => {
    const loadStorageQuota = async () => {
      try {
        const quota = await getStorageQuota();
        setStorageQuota(quota);
      } catch (error) {
        console.error('Failed to load storage quota:', error);
      } finally {
        setLoadingStorage(false);
      }
    };

    loadStorageQuota();
  }, []);

  const handleSignOut = async () => {
    Alert.alert(
      '로그아웃',
      '로그아웃 하시겠습니까?',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '확인',
          onPress: async () => {
            setSigningOut(true);
            const result = await signOut();
            if (result.error) {
              Alert.alert('오류', '로그아웃 실패: ' + result.error);
              setSigningOut(false);
            }
          }
        }
      ]
    );
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const storagePercentage = storageSize ? (storageSize.used / storageSize.total) * 100 : 0;

  return (
    <ScrollView style={styles.scrollView}>
      <View style={styles.container}>
        <Text style={styles.pageTitle}>{t('settings.title')}</Text>

        {/* 사용자 정보 */}
        {user && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>사용자 정보</Text>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>이메일</Text>
              <Text style={styles.infoValue}>{userEmail || '익명'}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>UID</Text>
              <Text style={styles.uidValue}>{user.uid.slice(0, 12)}...</Text>
            </View>
            <TouchableOpacity
              onPress={handleSignOut}
              disabled={signingOut}
              style={[styles.signOutButton, signingOut && styles.buttonDisabled]}
            >
              <Text style={styles.signOutButtonText}>
                {signingOut ? '로그아웃 중...' : '로그아웃'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 언어 설정 */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('settings.language')}</Text>
          <View style={styles.buttonRow}>
            <TouchableOpacity
              onPress={() => setLanguage('ko')}
              style={[styles.optionButton, language === 'ko' && styles.optionButtonActive]}
            >
              <Text style={[styles.optionButtonText, language === 'ko' && styles.optionButtonTextActive]}>
                🇰🇷 한국어
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setLanguage('en')}
              style={[styles.optionButton, language === 'en' && styles.optionButtonActive]}
            >
              <Text style={[styles.optionButtonText, language === 'en' && styles.optionButtonTextActive]}>
                🇺🇸 English
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 테마 설정 */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('settings.theme')}</Text>
          <View style={styles.buttonRow}>
            <TouchableOpacity
              onPress={() => setTheme('light')}
              style={[styles.optionButton, theme === 'light' && styles.optionButtonActive]}
            >
              <Text style={[styles.optionButtonText, theme === 'light' && styles.optionButtonTextActive]}>
                ☀️ 라이트
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setTheme('dark')}
              style={[styles.optionButton, theme === 'dark' && styles.optionButtonActive]}
            >
              <Text style={[styles.optionButtonText, theme === 'dark' && styles.optionButtonTextActive]}>
                🌙 다크
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setTheme('system')}
              style={[styles.optionButton, theme === 'system' && styles.optionButtonActive]}
            >
              <Text style={[styles.optionButtonText, theme === 'system' && styles.optionButtonTextActive]}>
                💻 시스템
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 저장공간 */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('settings.storage')}</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>LocalStorage 사용량</Text>
            <Text style={styles.infoValue}>
              {formatBytes(storageSize.used)} / {formatBytes(storageSize.total)}
            </Text>
          </View>
          <View style={styles.progressBarBackground}>
            <View style={[styles.progressBarFill, { width: `${storagePercentage}%` }]} />
          </View>
          {loadingStorage ? (
            <ActivityIndicator size="small" color="#3b82f6" />
          ) : storageQuota ? (
            <View style={[styles.infoRow, styles.infoRowWithBorder]}>
              <Text style={styles.infoLabel}>전체 저장공간</Text>
              <Text style={styles.infoValue}>
                {formatBytes(storageQuota.usage)} / {formatBytes(storageQuota.quota)}
              </Text>
            </View>
          ) : null}
        </View>

        {/* 앱 정보 */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('settings.about')}</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>앱 이름</Text>
            <Text style={styles.infoValue}>{t('app.name')}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>버전</Text>
            <Text style={styles.infoValue}>1.0.0 (Cross-Platform)</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>설명</Text>
            <Text style={styles.infoValueFlex}>{t('app.description')}</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  container: {
    flex: 1,
    padding: 20,
    paddingTop: 60,
    maxWidth: 700,
    alignSelf: 'center',
    width: '100%',
  },
  pageTitle: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 32,
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 24,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoRowWithBorder: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  infoLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
  },
  infoValueFlex: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
    flex: 1,
    marginLeft: 16,
    textAlign: 'right',
  },
  uidValue: {
    fontSize: 12,
    color: '#111827',
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  signOutButton: {
    backgroundColor: '#dc2626',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  signOutButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  optionButton: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  optionButtonActive: {
    backgroundColor: '#3b82f6',
  },
  optionButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  optionButtonTextActive: {
    color: '#ffffff',
  },
  progressBarBackground: {
    height: 8,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 8,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#3b82f6',
    borderRadius: 4,
  },
});
