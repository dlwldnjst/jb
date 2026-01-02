import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, Auth, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut as firebaseSignOut, onAuthStateChanged, User } from 'firebase/auth';

// Firebase 설정 (Expo Constants에서 로드)
const getFirebaseConfig = () => {
  // Try app.json extra first, fallback to environment variables
  const apiKey = Constants.expoConfig?.extra?.firebaseApiKey ||
                 process.env.EXPO_PUBLIC_FIREBASE_API_KEY ||
                 '';
  const authDomain = Constants.expoConfig?.extra?.firebaseAuthDomain ||
                     process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ||
                     '';
  const projectId = Constants.expoConfig?.extra?.firebaseProjectId ||
                   process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ||
                   '';
  const storageBucket = Constants.expoConfig?.extra?.firebaseStorageBucket ||
                       process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ||
                       '';
  const messagingSenderId = Constants.expoConfig?.extra?.firebaseMessagingSenderId ||
                          process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ||
                          '';
  const appId = Constants.expoConfig?.extra?.firebaseAppId ||
               process.env.EXPO_PUBLIC_FIREBASE_APP_ID ||
               '';

  return {
    apiKey: apiKey as string,
    authDomain: authDomain as string,
    projectId: projectId as string,
    storageBucket: storageBucket as string,
    messagingSenderId: messagingSenderId as string,
    appId: appId as string,
  };
};

const firebaseConfig = getFirebaseConfig();

// Firebase 앱 초기화 (싱글톤)
let app: FirebaseApp;
let auth: Auth;

try {
  if (!getApps().length) {
    app = initializeApp(firebaseConfig);
  } else {
    app = getApps()[0];
  }

  // Auth 인스턴스
  auth = getAuth(app);
} catch (error) {
  console.error('Firebase initialization failed:', error);
  // 개발용 더미 앱 생성 (인증 비활성화 모드)
  app = {} as FirebaseApp;
  auth = {} as Auth;
}

// Google Provider
export const googleProvider = new GoogleAuthProvider();

// 인증 관련 함수
export const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return { user: result.user, error: null };
  } catch (error: any) {
    return { user: null, error: error.message };
  }
};

export const signInWithEmail = async (email: string, password: string) => {
  try {
    const result = await signInWithEmailAndPassword(auth, email, password);
    return { user: result.user, error: null };
  } catch (error: any) {
    return { user: null, error: error.message };
  }
};

export const signUpWithEmail = async (email: string, password: string) => {
  try {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    return { user: result.user, error: null };
  } catch (error: any) {
    return { user: null, error: error.message };
  }
};

export const signOut = async () => {
  try {
    await firebaseSignOut(auth);
    return { error: null };
  } catch (error: any) {
    return { error: error.message };
  }
};

// Auth 상태 변경 리스너
export const onAuthChange = (callback: (user: User | null) => void) => {
  return onAuthStateChanged(auth, callback);
};

// 현재 로그인한 사용자 가져오기
export const getCurrentUser = (): User | null => {
  return auth.currentUser;
};

// 사용자 ID 가져오기
export const getUserId = (): string | null => {
  const user = getCurrentUser();
  return user?.uid || null;
};

// 사용자 이메일 가져오기
export const getUserEmail = (): string | null => {
  const user = getCurrentUser();
  return user?.email || null;
};

export default app;
