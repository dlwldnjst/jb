import React, { createContext, useContext, useState, useEffect } from 'react';
import type { TextStyle, ViewStyle } from 'react-native';
import { storage } from '../services/storage';

type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeColors {
  background: string;
  surface: string;
  surfaceVariant: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  textInverted: string;
  primary: string;
  primaryContainer: string;
  secondary: string;
  border: string;
  cardBackground: string;
  inputBackground: string;
  success: string;
  error: string;
  warning: string;
  info: string;
  divider: string;
}

interface ThemeTypography {
  h1: TextStyle;
  h2: TextStyle;
  h3: TextStyle;
  subtitle1: TextStyle;
  subtitle2: TextStyle;
  body1: TextStyle;
  body2: TextStyle;
  caption: TextStyle;
  button: TextStyle;
}

interface ThemeSpacing {
  xs: number;
  s: number;
  m: number;
  l: number;
  xl: number;
  xxl: number;
}

interface ThemeRadius {
  s: number;
  m: number;
  l: number;
  xl: number;
  full: number;
}

// Modern Minimalist Color Palette
const lightColors: ThemeColors = {
  background: '#F8F9FA',
  surface: '#FFFFFF',
  surfaceVariant: '#F1F3F5',
  text: '#212529',
  textSecondary: '#495057',
  textTertiary: '#868E96',
  textInverted: '#FFFFFF',
  primary: '#228BE6',
  primaryContainer: '#E7F5FF',
  secondary: '#82C91E',
  border: '#E9ECEF',
  cardBackground: '#FFFFFF',
  inputBackground: '#F1F3F5',
  success: '#40C057',
  error: '#FA5252',
  warning: '#FAB005',
  info: '#15AABF',
  divider: '#F1F3F5',
};

const darkColors: ThemeColors = {
  background: '#121212',
  surface: '#1E1E1E',
  surfaceVariant: '#2C2C2C',
  text: '#F8F9FA',
  textSecondary: '#CED4DA',
  textTertiary: '#868E96',
  textInverted: '#212529',
  primary: '#4DABF7',
  primaryContainer: '#183B56',
  secondary: '#A9E34B',
  border: '#2C2C2C',
  cardBackground: '#1E1E1E',
  inputBackground: '#2C2C2C',
  success: '#51CF66',
  error: '#FF6B6B',
  warning: '#FCC419',
  info: '#3BC9DB',
  divider: '#2C2C2C',
};

const spacing: ThemeSpacing = {
  xs: 4,
  s: 8,
  m: 16,
  l: 24,
  xl: 32,
  xxl: 48,
};

const radius: ThemeRadius = {
  s: 4,
  m: 8,
  l: 16,
  xl: 24,
  full: 9999,
};

const typography: ThemeTypography = {
  h1: {
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 34,
    letterSpacing: -0.5,
  },
  h2: {
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 30,
    letterSpacing: -0.5,
  },
  h3: {
    fontSize: 20,
    fontWeight: '600',
    lineHeight: 26,
    letterSpacing: -0.5,
  },
  subtitle1: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 24,
  },
  subtitle2: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
  },
  body1: {
    fontSize: 16,
    fontWeight: '400',
    lineHeight: 24,
  },
  body2: {
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 20,
  },
  caption: {
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16,
  },
  button: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 24,
  },
};

interface ThemeContextType {
  mode: ThemeMode;
  colors: ThemeColors;
  typography: ThemeTypography;
  spacing: ThemeSpacing;
  radius: ThemeRadius;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};

interface ThemeProviderProps {
  children: React.ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const [mode, setModeState] = useState<ThemeMode>('system');
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedTheme = await storage.get<ThemeMode>('theme');
        if (savedTheme === 'light' || savedTheme === 'dark' || savedTheme === 'system') {
          setModeState(savedTheme);
        }
      } catch (error) {
        console.error('Failed to load theme:', error);
      }
    };

    loadTheme();
  }, []);

  useEffect(() => {
    const updateTheme = () => {
      let dark = false;

      if (mode === 'system') {
        dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      } else {
        dark = mode === 'dark';
      }

      setIsDark(dark);

      // DOM에 theme class 적용
      if (dark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    };

    updateTheme();

    // system theme 변경 감지
    if (mode === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = () => updateTheme();
      mediaQuery.addEventListener('change', handler);
      return () => mediaQuery.removeEventListener('change', handler);
    }
  }, [mode]);

  const colors = isDark ? darkColors : lightColors;

  const setTheme = async (newTheme: ThemeMode) => {
    setModeState(newTheme);
    try {
      await storage.set('theme', newTheme);
    } catch (error) {
      console.error('Failed to save theme:', error);
    }
  };

  return (
    <ThemeContext.Provider value={{
      mode,
      theme: mode,
      colors,
      typography,
      spacing,
      radius,
      setTheme,
      isDark
    }}>
      {children}
    </ThemeContext.Provider>
  );
};
