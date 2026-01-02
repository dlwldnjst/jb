import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, TextInput, Alert } from 'react-native';
import { apiService } from '../src/services/api';

export default function ResultPage({ route, navigation }: any) {
  const params = route.params;

  const transcription = params.transcription as string || '';
  const summary = params.summary as string || '';
  const keywords = params.keywords ? JSON.parse(params.keywords as string) : [];
  const bookTitle = params.bookTitle as string || '낭독 기록';
  const durationSeconds = parseInt(params.durationSeconds as string || '0');

  const [userMemo, setUserMemo] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Save record with memo
      await apiService.createRecord({
        book_title: bookTitle,
        duration_seconds: durationSeconds,
        transcription,
        summary,
        user_memo: userMemo.trim() || undefined,
      });

      Alert.alert('성공', '기록이 저장되었습니다.', [
        { text: '확인', onPress: () => navigation.replace('Home') }
      ]);
    } catch (error) {
      console.error('Save failed:', error);
      Alert.alert('오류', '기록 저장에 실패했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDiscard = () => {
    navigation.replace('Home');
  };

  return (
    <ScrollView className="flex-1 bg-gray-50">
      <View className="max-w-2xl mx-auto p-4">
        <Text className="text-3xl font-bold text-gray-900 mb-8 text-center">
          녹음 완료
        </Text>

        {/* 요약 카드 */}
        <View className="bg-white rounded-xl shadow-lg p-6 border border-gray-200 mb-6">
          <Text className="text-xl font-semibold text-gray-900 mb-4">
            요약
          </Text>
          <Text className="text-gray-700 leading-relaxed">
            {summary}
          </Text>
        </View>

        {/* 키워드 */}
        {keywords && keywords.length > 0 && (
          <View className="bg-white rounded-xl shadow-lg p-6 border border-gray-200 mb-6">
            <Text className="text-xl font-semibold text-gray-900 mb-4">
              키워드
            </Text>
            <View className="flex flex-row flex-wrap gap-2">
              {keywords.map((keyword: string, index: number) => (
                <View
                  key={index}
                  className="px-3 py-1 bg-blue-100 rounded-full"
                >
                  <Text className="text-blue-800 text-sm">{keyword}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* 사용자 메모 입력 */}
        <View className="bg-white rounded-xl shadow-lg p-6 border border-gray-200 mb-6">
          <Text className="text-xl font-semibold text-gray-900 mb-2">
            메모
          </Text>
          <Text className="text-gray-500 text-sm mb-4">
            이 낭독에 대한 개인적인 메모를 남겨보세요.
          </Text>
          <TextInput
            className="bg-gray-50 border border-gray-300 rounded-lg p-4 text-gray-900 min-h-32 text-base"
            placeholder="예: 오늘 읽은 부분에서 인상 깊었던 문장, 생각한 점 등..."
            value={userMemo}
            onChangeText={setUserMemo}
            multiline
            textAlignVertical="top"
            editable={!isSaving}
          />
        </View>

        {/* 전체 텍스트 */}
        <View className="bg-white rounded-xl shadow-lg p-6 border border-gray-200 mb-6">
          <Text className="text-xl font-semibold text-gray-900 mb-4">
            전체 텍스트
          </Text>
          <Text className="text-gray-700 leading-relaxed whitespace-pre-wrap">
            {transcription}
          </Text>
        </View>

        {/* 액션 버튼 */}
        <View className="flex flex-row gap-4">
          <Pressable
            onPress={handleSave}
            disabled={isSaving}
            className={`flex-1 rounded-lg py-3 px-6 ${isSaving ? 'bg-gray-400' : 'bg-blue-600'}`}
          >
            <Text className="text-white font-semibold text-center">
              {isSaving ? '저장 중...' : '저장'}
            </Text>
          </Pressable>
          <Pressable
            onPress={handleDiscard}
            disabled={isSaving}
            className="flex-1 bg-gray-600 rounded-lg py-3 px-6"
          >
            <Text className="text-white font-semibold text-center">취소</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}
