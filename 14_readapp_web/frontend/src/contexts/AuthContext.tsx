import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, onAuthChange } from '../services/firebase';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<{ error: string | null }>;
  signInWithEmail: (email: string, password: string) => Promise<{ error: string | null }>;
  signUpWithEmail: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<{ error: string | null }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribe: any;

    try {
      unsubscribe = onAuthChange((user) => {
        setUser(user);
        setLoading(false);
      });
    } catch (error) {
      console.error('Auth initialization failed:', error);
      setLoading(false);
    }

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const signInWithGoogle = async () => {
    const { signInWithGoogle } = await import('../services/firebase');
    const result = await signInWithGoogle();
    return { error: result.error };
  };

  const signInWithEmail = async (email: string, password: string) => {
    const { signInWithEmail } = await import('../services/firebase');
    const result = await signInWithEmail(email, password);
    return { error: result.error };
  };

  const signUpWithEmail = async (email: string, password: string) => {
    const { signUpWithEmail } = await import('../services/firebase');
    const result = await signUpWithEmail(email, password);
    return { error: result.error };
  };

  const signOut = async () => {
    const { signOut } = await import('../services/firebase');
    const result = await signOut();
    if (!result.error) {
      setUser(null);
    }
    return { error: result.error };
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
