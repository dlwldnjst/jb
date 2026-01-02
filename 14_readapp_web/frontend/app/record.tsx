import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useLanguage } from '../src/contexts/LanguageContext';
import { useRecording } from '../src/hooks/useRecording';
import apiService from '../src/services/api';

export default function RecordPage({ navigation }) {
  const { t } = useLanguage();
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState(null);

  const {
    isRecording,
    isPaused,
    duration,
    audioBlob,
    audioUri,
    error,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    resetRecording,
  } = useRecording({
    maxDuration: 900,
    onMaxDurationReached: () => {
      handleStopRecording();
    },
  });

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleStartRecording = async () => {
    await startRecording();
  };

  const handleStopRecording = async () => {
    stopRecording();
    setTimeout(() => {
      if (audioBlob || audioUri) {
        processAudio(audioBlob || audioUri);
      }
    }, 100);
  };

  const processAudio = async (audioData) => {
    setProcessing(true);
    try {
      const file = new File([audioData], 'recording.webm', { type: audioData.type });
      const sttResult = await apiService.transcribe(file, 'ko');
      const summaryResult = await apiService.summarize(sttResult.text, '녹음');

      setResult({
        transcription: sttResult.text,
        summary: summaryResult.summary,
        keywords: summaryResult.keywords,
      });
    } catch (err) {
      console.error('Error processing audio:', err);
      alert('오디오 처리 중 오류가 발생했습니다');
    } finally {
      setProcessing(false);
    }
  };

  const handleSaveRecord = async () => {
    alert('기록이 저장되었습니다');
    navigation.navigate('Home');
  };

  const handleDiscard = () => {
    setResult(null);
    resetRecording();
  };

  return (
    <ScrollView style={styles.scrollView}>
      <View style={styles.container}>
        <Text style={styles.pageTitle}>{t('record.title')}</Text>

        {/* 녹음 전/중 상태 */}
        {!result && !processing && (
          <View style={styles.card}>
            {/* 타이머 */}
            <View style={styles.timerContainer}>
              <Text style={styles.timerText}>{formatTime(duration)}</Text>
              <Text style={styles.timerSubtext}>/ {formatTime(900)}</Text>
            </View>

            {/* 에러 메시지 */}
            {error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {/* 컨트롤 버튼 */}
            {!isRecording ? (
              <TouchableOpacity
                onPress={handleStartRecording}
                style={styles.startButton}
              >
                <View style={styles.buttonContent}>
                  <Text style={styles.buttonIcon}>🎙️</Text>
                  <Text style={styles.buttonText}>{t('record.start')}</Text>
                </View>
              </TouchableOpacity>
            ) : (
              <View style={styles.controlButtons}>
                <TouchableOpacity
                  onPress={isPaused ? resumeRecording : pauseRecording}
                  style={styles.pauseButton}
                >
                  <Text style={styles.buttonText}>
                    {isPaused ? t('record.resume') : t('record.pause')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleStopRecording}
                  style={styles.stopButton}
                >
                  <Text style={styles.buttonText}>{t('record.stop')}</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* 녹음 중 표시 */}
            {isRecording && (
              <View style={styles.recordingIndicator}>
                <View style={styles.pingDot} />
                <Text style={styles.recordingText}>
                  {isPaused ? '일시정지됨' : '녹음 중...'}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* 처리 중 */}
        {processing && (
          <View style={styles.card}>
            <ActivityIndicator size="large" color="#3b82f6" />
            <Text style={styles.processingTitle}>{t('result.processing')}</Text>
            <Text style={styles.processingText}>
              녹음을 텍스트로 변환하고 요약하는 중입니다...
            </Text>
          </View>
        )}

        {/* 결과 화면 */}
        {result && !processing && (
          <View style={styles.resultsContainer}>
            {/* 요약 카드 */}
            <View style={styles.resultCard}>
              <Text style={styles.resultTitle}>{t('result.summary')}</Text>
              <Text style={styles.resultText}>{result.summary}</Text>
            </View>

            {/* 키워드 */}
            {result.keywords && result.keywords.length > 0 && (
              <View style={styles.resultCard}>
                <Text style={styles.resultTitle}>{t('result.keywords')}</Text>
                <View style={styles.keywordsContainer}>
                  {result.keywords.map((keyword, index) => (
                    <View key={index} style={styles.keywordTag}>
                      <Text style={styles.keywordText}>{keyword}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* 전체 텍스트 */}
            <View style={styles.resultCard}>
              <Text style={styles.resultTitle}>{t('result.transcription')}</Text>
              <Text style={styles.resultText}>{result.transcription}</Text>
            </View>

            {/* 액션 버튼 */}
            <View style={styles.actionButtons}>
              <TouchableOpacity
                onPress={handleSaveRecord}
                style={styles.saveButton}
              >
                <Text style={styles.actionButtonText}>{t('result.save')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleDiscard}
                style={styles.cancelButton}
              >
                <Text style={styles.actionButtonText}>{t('common.cancel')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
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
    padding: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    alignItems: 'center',
  },
  timerContainer: {
    marginBottom: 32,
    alignItems: 'center',
  },
  timerText: {
    fontSize: 60,
    fontWeight: 'bold',
    color: '#111827',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  timerSubtext: {
    fontSize: 18,
    color: '#6b7280',
    marginTop: 8,
  },
  errorBox: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 8,
    padding: 16,
    marginBottom: 24,
    width: '100%',
  },
  errorText: {
    color: '#dc2626',
    fontSize: 14,
  },
  startButton: {
    backgroundColor: '#3b82f6',
    borderRadius: 9999,
    paddingVertical: 16,
    paddingHorizontal: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonIcon: {
    fontSize: 24,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  controlButtons: {
    flexDirection: 'row',
    gap: 16,
  },
  pauseButton: {
    backgroundColor: '#6b7280',
    borderRadius: 9999,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  stopButton: {
    backgroundColor: '#dc2626',
    borderRadius: 9999,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  recordingIndicator: {
    marginTop: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pingDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#dc2626',
  },
  recordingText: {
    fontSize: 14,
    color: '#6b7280',
  },
  processingTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
  },
  processingText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  resultsContainer: {
    gap: 24,
  },
  resultCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  resultTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  resultText: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 24,
  },
  keywordsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  keywordTag: {
    backgroundColor: '#dbeafe',
    borderRadius: 9999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  keywordText: {
    color: '#1e40af',
    fontSize: 14,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 16,
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#3b82f6',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#6b7280',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
