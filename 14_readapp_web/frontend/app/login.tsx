import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, TextInput, ActivityIndicator, Alert } from 'react-native';
import { useAuth } from '../src/contexts/AuthContext';
import { useLanguage } from '../src/contexts/LanguageContext';

export default function LoginPage({ navigation }: any) {
  const { t } = useLanguage();
  const { signInWithGoogle, signInWithEmail, signUpWithEmail } = useAuth();

  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    const result = await signInWithGoogle();
    setLoading(false);

    if (result.error) {
      setError(result.error);
    } else {
      navigation.replace('Home');
    }
  };

  const handleEmailAuth = async () => {
    setError('');

    if (isSignUp && password !== confirmPassword) {
      setError('비밀번호가 일치하지 않습니다');
      return;
    }

    if (password.length < 6) {
      setError('비밀번호는 6자 이상이어야 합니다');
      return;
    }

    setLoading(true);

    const result = isSignUp
      ? await signUpWithEmail(email, password)
      : await signInWithEmail(email, password);

    setLoading(false);

    if (result.error) {
      let errorMsg = result.error;
      if (result.error.includes('email-already-in-use')) {
        errorMsg = '이미 등록된 이메일입니다. 로그인을 해주세요.';
      } else if (result.error.includes('invalid-credential')) {
        errorMsg = '이메일 또는 비밀번호가 올바르지 않습니다.';
      } else if (result.error.includes('weak-password')) {
        errorMsg = '비밀번호는 6자 이상이어야 합니다.';
      } else if (result.error.includes('invalid-email')) {
        errorMsg = '올바른 이메일 형식이 아닙니다.';
      }
      setError(errorMsg);
    } else {
      navigation.replace('Home');
    }
  };

  return (
    <ScrollView className="flex-1 bg-gray-50">
      <View className="flex-1 items-center justify-center py-12 px-4">
        <View className="w-full max-w-md">
          {/* 로고 및 타이틀 */}
          <View className="text-center mb-8">
            <Text className="text-3xl font-bold text-gray-900 mb-2">
              {t('app.name')}
            </Text>
            <Text className="text-gray-600">
              {isSignUp ? '계정을 만들어주세요' : '로그인하여 시작하기'}
            </Text>
          </View>

          {/* 로그인 카드 */}
          <View className="bg-white rounded-xl shadow-lg p-8 border border-gray-200">
            {/* Google 로그인 */}
            <Pressable
              onPress={handleGoogleLogin}
              disabled={loading}
              className="w-full bg-white border border-gray-300 rounded-lg py-3 px-4 mb-4"
            >
              <Text className="text-center text-gray-700 font-medium">
                {isSignUp ? 'Google로 계정 만들기' : 'Google로 로그인'}
              </Text>
            </Pressable>

            {/* 구분선 */}
            <View className="flex flex-row items-center my-6">
              <View className="flex-1 border-t border-gray-300" />
              <Text className="px-2 text-gray-500 text-sm">또는</Text>
              <View className="flex-1 border-t border-gray-300" />
            </View>

            {/* 에러 메시지 */}
            {error && (
              <View className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                <Text className="text-sm text-red-600">{error}</Text>
              </View>
            )}

            {/* 이메일 폼 */}
            <View className="space-y-4">
              <View>
                <Text className="block text-sm font-medium text-gray-700 mb-1">
                  이메일
                </Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900"
                  placeholder="your@email.com"
                  placeholderTextColor="#9ca3af"
                />
              </View>

              <View>
                <Text className="block text-sm font-medium text-gray-700 mb-1">
                  비밀번호 (6자 이상)
                </Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900"
                  placeholder="••••••••"
                  placeholderTextColor="#9ca3af"
                />
              </View>

              {isSignUp && (
                <View>
                  <Text className="block text-sm font-medium text-gray-700 mb-1">
                    비밀번호 확인
                  </Text>
                  <TextInput
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900"
                    placeholder="••••••••"
                    placeholderTextColor="#9ca3af"
                  />
                </View>
              )}

              <Pressable
                onPress={handleEmailAuth}
                disabled={loading}
                className="w-full bg-blue-600 rounded-lg py-3 px-4"
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="text-white font-semibold text-center">
                    {isSignUp ? '가입하기' : '로그인'}
                  </Text>
                )}
              </Pressable>
            </View>

            {/* 모드 전환 */}
            <View className="mt-6 text-center">
              <Text className="text-gray-600 text-sm">
                {isSignUp ? '이미 계정이 있으신가요?' : '계정이 없으신가요?'}
              </Text>
              <Pressable
                onPress={() => {
                  setIsSignUp(!isSignUp);
                  setError('');
                }}
              >
                <Text className="text-blue-600 font-medium ml-1">
                  {isSignUp ? '로그인' : '가입하기'}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* 약관 안내 */}
          <Text className="mt-6 text-xs text-center text-gray-500">
            {isSignUp ? '가입하면 ' : '로그인하면 '}
            <Text className="underline">서비스 약관</Text>
            {' '}과{' '}
            <Text className="underline">개인정보 처리방침</Text>
            {' '}에 동의하게 됩니다.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}
