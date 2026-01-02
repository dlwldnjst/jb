import { useState, useRef, useCallback, useEffect } from 'react';
import { Platform } from 'react-native';
import { Audio } from 'expo-av';
import type { RecordingStatus } from 'expo-av';
import type { RecordingState } from '../types';

// 지원되는 MIME 타입 감지 (Web only)
const getSupportedMimeType = (): string => {
  if (Platform.OS !== 'web') return '';

  const types = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
    'audio/wav',
  ];

  // @ts-ignore - MediaRecorder only exists on web
  for (const type of types) {
    // @ts-ignore
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }

  return '';
};

interface UseRecordingOptions {
  maxDuration?: number; // 최대 녹음 시간 (초)
  onMaxDurationReached?: () => void;
}

interface UseRecordingReturn extends RecordingState {
  error: string | null;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
  pauseRecording: () => void;
  resumeRecording: () => void;
  resetRecording: () => void;
}

// Web implementation
const useWebRecording = (options: UseRecordingOptions): UseRecordingReturn => {
  const { maxDuration = 900, onMaxDurationReached } = options;

  const [state, setState] = useState<RecordingState>({
    isRecording: false,
    isPaused: false,
    duration: 0,
  });

  const [error, setError] = useState<string | null>(null);

  // @ts-ignore - MediaRecorder only exists on web
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  // @ts-ignore
  const streamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const pausedTimeRef = useRef<number>(0);

  // 타이머 정리
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  // 녹음 시작
  const startRecording = useCallback(async () => {
    try {
      setError(null);

      // @ts-ignore - navigator.mediaDevices only exists on web
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = getSupportedMimeType();
      if (!mimeType) {
        throw new Error('지원되지 않는 브라우저입니다');
      }

      // @ts-ignore
      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event: BlobEvent) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.start(1000);
      startTimeRef.current = Date.now();
      pausedTimeRef.current = 0;

      setState({
        isRecording: true,
        isPaused: false,
        duration: 0,
      });

      timerRef.current = window.setInterval(() => {
        if (mediaRecorderRef.current?.state !== 'paused') {
          const elapsed = Math.floor((Date.now() - (startTimeRef.current || Date.now())) / 1000);
          const actualDuration = elapsed - pausedTimeRef.current;

          setState((prev) => ({
            ...prev,
            duration: actualDuration,
          }));

          if (actualDuration >= maxDuration) {
            stopRecording();
            onMaxDurationReached?.();
          }
        }
      }, 100);

    } catch (err) {
      setError(err instanceof Error ? err.message : '녹음 시작 실패');
      console.error('Error starting recording:', err);
    }
  }, [maxDuration, onMaxDurationReached]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();

      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, {
          type: mediaRecorderRef.current?.mimeType || 'audio/webm',
        });

        // @ts-ignore
        if (streamRef.current) {
          // @ts-ignore
          streamRef.current.getTracks().forEach((track: MediaStreamTrack) => track.stop());
        }

        setState((prev) => ({
          ...prev,
          isRecording: false,
          isPaused: false,
          audioBlob,
        }));

        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
      };
    }
  }, []);

  const pauseRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.pause();
      setState((prev) => ({ ...prev, isPaused: true }));
    }
  }, []);

  const resumeRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'paused') {
      mediaRecorderRef.current.resume();
      setState((prev) => ({ ...prev, isPaused: false }));
    }
  }, []);

  const resetRecording = useCallback(() => {
    // @ts-ignore
    if (streamRef.current) {
      // @ts-ignore
      streamRef.current.getTracks().forEach((track: MediaStreamTrack) => track.stop());
    }

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    mediaRecorderRef.current = null;
    streamRef.current = null;
    audioChunksRef.current = [];
    startTimeRef.current = null;
    pausedTimeRef.current = 0;

    setState({
      isRecording: false,
      isPaused: false,
      duration: 0,
    });
    setError(null);
  }, []);

  return {
    ...state,
    error,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    resetRecording,
  };
};

// Native implementation using expo-av
const useNativeRecording = (options: UseRecordingOptions): UseRecordingReturn => {
  const { maxDuration = 900, onMaxDurationReached } = options;

  const [state, setState] = useState<RecordingState>({
    isRecording: false,
    isPaused: false,
    duration: 0,
  });

  const [error, setError] = useState<string | null>(null);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const pausedTimeRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  const startRecording = useCallback(async () => {
    try {
      setError(null);

      // Audio 모드 설정
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      // 권한 요청
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        throw new Error('마이크 권한이 거부되었습니다');
      }

      // 녹음 시작
      const recording = new Audio.Recording();
      recordingRef.current = recording;

      await recording.prepareToRecordAsync(Audio.RECORDING_OPTIONS_PRESET_HIGH_QUALITY);
      await recording.startAsync();

      startTimeRef.current = Date.now();
      pausedTimeRef.current = 0;

      setState({
        isRecording: true,
        isPaused: false,
        duration: 0,
      });

      // 타이머 시작
      timerRef.current = setInterval(() => {
        recording.getStatusAsync().then((status) => {
          if (status.isLoaded && !status.isDone) {
            const actualDuration = Math.floor(status.durationMillis / 1000) - pausedTimeRef.current;

            setState((prev) => ({
              ...prev,
              duration: actualDuration,
            }));

            if (actualDuration >= maxDuration) {
              stopRecording();
              onMaxDurationReached?.();
            }
          }
        });
      }, 100);

    } catch (err) {
      setError(err instanceof Error ? err.message : '녹음 시작 실패');
      console.error('Error starting recording:', err);
    }
  }, [maxDuration, onMaxDurationReached]);

  const stopRecording = useCallback(async () => {
    if (recordingRef.current) {
      try {
        await recordingRef.current.stopAndUnloadAsync();

        const uri = recordingRef.current.getURI();
        const recordingObject = recordingRef.current;

        setState((prev) => ({
          ...prev,
          isRecording: false,
          isPaused: false,
          audioUri: uri || undefined,
          audioObject: recordingObject,
        }));

        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
      } catch (err) {
        console.error('Error stopping recording:', err);
        setError('녹음 중지 실패');
      }
    }
  }, []);

  const pauseRecording = useCallback(async () => {
    if (recordingRef.current) {
      try {
        await recordingRef.current.pauseAsync();
        setState((prev) => ({ ...prev, isPaused: true }));
      } catch (err) {
        console.error('Error pausing recording:', err);
      }
    }
  }, []);

  const resumeRecording = useCallback(async () => {
    if (recordingRef.current) {
      try {
        await recordingRef.current.startAsync();
        setState((prev) => ({ ...prev, isPaused: false }));
      } catch (err) {
        console.error('Error resuming recording:', err);
      }
    }
  }, []);

  const resetRecording = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    recordingRef.current = null;
    startTimeRef.current = null;
    pausedTimeRef.current = 0;

    setState({
      isRecording: false,
      isPaused: false,
      duration: 0,
    });
    setError(null);
  }, []);

  return {
    ...state,
    error,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    resetRecording,
  };
};

// Main hook that delegates to platform-specific implementation
export const useRecording = (options: UseRecordingOptions = {}): UseRecordingReturn => {
  if (Platform.OS === 'web') {
    return useWebRecording(options);
  } else {
    return useNativeRecording(options);
  }
};
