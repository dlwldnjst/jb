import { useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { getUserEmail } from '../services/firebase';
import { getStorageSize, getStorageQuota } from '../services/storage';

export const SettingsPage: React.FC = () => {
  const { t, language, setLanguage } = useLanguage();
  const { theme, setTheme } = useTheme();
  const { user, signOut } = useAuth();
  const [storageQuota, setStorageQuota] = useState<{ usage: number; quota: number } | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const userEmail = getUserEmail();
  const storageSize = getStorageSize();

  useState(() => {
    getStorageQuota().then(setStorageQuota);
  });

  const handleSignOut = async () => {
    if (!confirm('로그아웃 하시겠습니까?')) return;

    setSigningOut(true);
    const result = await signOut();

    if (result.error) {
      alert('로그아웃 실패: ' + result.error);
      setSigningOut(false);
    }
    // 로그아웃 성공하면 ProtectedRoute가 자동으로 로그인 페이지로 리다이렉트
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8 text-center">
        {t('settings.title')}
      </h1>

      <div className="space-y-6">
        {/* 사용자 정보 */}
        {user && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              사용자 정보
            </h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-gray-600 dark:text-gray-400">이메일</span>
                <span className="text-gray-900 dark:text-white font-medium">
                  {userEmail || '익명'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600 dark:text-gray-400">UID</span>
                <code className="text-sm text-gray-900 dark:text-white bg-gray-100 dark:bg-gray-900 px-2 py-1 rounded">
                  {user.uid.slice(0, 12)}...
                </code>
              </div>
              <button
                onClick={handleSignOut}
                disabled={signingOut}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {signingOut ? '로그아웃 중...' : '로그아웃'}
              </button>
            </div>
          </div>
        )}

        {/* 언어 설정 */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            {t('settings.language')}
          </h2>
          <div className="flex space-x-4">
            <button
              onClick={() => setLanguage('ko')}
              className={`flex-1 py-3 px-4 rounded-lg font-medium transition-all ${
                language === 'ko'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              🇰🇷 한국어
            </button>
            <button
              onClick={() => setLanguage('en')}
              className={`flex-1 py-3 px-4 rounded-lg font-medium transition-all ${
                language === 'en'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              🇺🇸 English
            </button>
          </div>
        </div>

        {/* 테마 설정 */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            {t('settings.theme')}
          </h2>
          <div className="flex space-x-4">
            <button
              onClick={() => setTheme('light')}
              className={`flex-1 py-3 px-4 rounded-lg font-medium transition-all ${
                theme === 'light'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              ☀️ 라이트
            </button>
            <button
              onClick={() => setTheme('dark')}
              className={`flex-1 py-3 px-4 rounded-lg font-medium transition-all ${
                theme === 'dark'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              🌙 다크
            </button>
            <button
              onClick={() => setTheme('system')}
              className={`flex-1 py-3 px-4 rounded-lg font-medium transition-all ${
                theme === 'system'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              💻 시스템
            </button>
          </div>
        </div>

        {/* 저장공간 */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            {t('settings.storage')}
          </h2>
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-400">LocalStorage 사용량</span>
              <span className="text-gray-900 dark:text-white font-medium">
                {formatBytes(storageSize.used)} / {formatBytes(storageSize.total)}
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full"
                style={{ width: `${(storageSize.used / storageSize.total) * 100}%` }}
              />
            </div>
            {storageQuota && (
              <>
                <div className="flex justify-between text-sm pt-2 border-t border-gray-200 dark:border-gray-700">
                  <span className="text-gray-600 dark:text-gray-400">전체 저장공간</span>
                  <span className="text-gray-900 dark:text-white font-medium">
                    {formatBytes(storageQuota.usage)} / {formatBytes(storageQuota.quota)}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* 앱 정보 */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            {t('settings.about')}
          </h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">앱 이름</span>
              <span className="text-gray-900 dark:text-white">{t('app.name')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">버전</span>
              <span className="text-gray-900 dark:text-white">1.0.0 (Web)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">설명</span>
              <span className="text-gray-900 dark:text-white">{t('app.description')}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
