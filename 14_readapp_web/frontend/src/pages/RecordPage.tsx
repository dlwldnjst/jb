import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { useRecording } from '../hooks/useRecording';
import apiService from '../services/api';
import type { STTResponse, SummaryResponse } from '../types';

export const RecordPage: React.FC = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<{
    transcription: string;
    summary: string;
    keywords: string[];
  } | null>(null);

  const {
    isRecording,
    isPaused,
    duration,
    audioBlob,
    error,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    resetRecording,
  } = useRecording({
    maxDuration: 900, // 15분
    onMaxDurationReached: () => {
      handleStopRecording();
    },
  });

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleStartRecording = async () => {
    await startRecording();
  };

  const handleStopRecording = async () => {
    stopRecording();
    // audioBlob이 설정되면 처리 시작
    setTimeout(() => {
      if (audioBlob) {
        processAudio(audioBlob);
      }
    }, 100);
  };

  const processAudio = async (blob: Blob) => {
    setProcessing(true);
    try {
      // File 객체로 변환
      const file = new File([blob], 'recording.webm', { type: blob.type });

      // STT 처리
      const sttResult: STTResponse = await apiService.transcribe(file, 'ko');

      // 요약 처리
      const summaryResult: SummaryResponse = await apiService.summarize(
        sttResult.text,
        '녹음'
      );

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
    // TODO: 저장 로직 구현
    alert('기록이 저장되었습니다');
    navigate('/');
  };

  const handleDiscard = () => {
    setResult(null);
    resetRecording();
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8 text-center">
        {t('record.title')}
      </h1>

      {/* 녹음 전/중 상태 */}
      {!result && !processing && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 text-center">
          {/* 타이머 */}
          <div className="mb-8">
            <div className="text-6xl font-mono font-bold text-gray-900 dark:text-white mb-2">
              {formatTime(duration)}
            </div>
            <p className="text-gray-600 dark:text-gray-400">
              / {formatTime(900)}
            </p>
          </div>

          {/* 에러 메시지 */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
            </div>
          )}

          {/* 컨트롤 버튼 */}
          {!isRecording ? (
            <button
              onClick={handleStartRecording}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-8 rounded-full shadow-lg transition-all duration-200 transform hover:scale-105"
            >
              <div className="flex items-center justify-center space-x-2">
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
                  <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
                </svg>
                <span>{t('record.start')}</span>
              </div>
            </button>
          ) : (
            <div className="flex items-center justify-center space-x-4">
              <button
                onClick={isPaused ? resumeRecording : pauseRecording}
                className="bg-gray-600 hover:bg-gray-700 text-white font-semibold py-3 px-6 rounded-full shadow-lg transition-all duration-200"
              >
                {isPaused ? t('record.resume') : t('record.pause')}
              </button>
              <button
                onClick={handleStopRecording}
                className="bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-6 rounded-full shadow-lg transition-all duration-200 animate-pulse"
              >
                {t('record.stop')}
              </button>
            </div>
          )}

          {/* 녹음 중 표시 */}
          {isRecording && (
            <div className="mt-6 flex items-center justify-center space-x-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
              </span>
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {isPaused ? '일시정지됨' : '녹음 중...'}
              </span>
            </div>
          )}
        </div>
      )}

      {/* 처리 중 */}
      {processing && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 text-center">
          <div className="mb-4">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            {t('result.processing')}
          </h2>
          <p className="text-gray-600 dark:text-gray-400 text-sm">
            녹음을 텍스트로 변환하고 요약하는 중입니다...
          </p>
        </div>
      )}

      {/* 결과 화면 */}
      {result && !processing && (
        <div className="space-y-6">
          {/* 요약 카드 */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              {t('result.summary')}
            </h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              {result.summary}
            </p>
          </div>

          {/* 키워드 */}
          {result.keywords && result.keywords.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                {t('result.keywords')}
              </h2>
              <div className="flex flex-wrap gap-2">
                {result.keywords.map((keyword, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 rounded-full text-sm"
                  >
                    {keyword}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 전체 텍스트 */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              {t('result.transcription')}
            </h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
              {result.transcription}
            </p>
          </div>

          {/* 액션 버튼 */}
          <div className="flex space-x-4">
            <button
              onClick={handleSaveRecord}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg shadow transition-colors"
            >
              {t('result.save')}
            </button>
            <button
              onClick={handleDiscard}
              className="flex-1 bg-gray-600 hover:bg-gray-700 text-white font-semibold py-3 px-6 rounded-lg shadow transition-colors"
            >
              {t('common.cancel')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
