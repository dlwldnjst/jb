import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './src/contexts/AuthContext';
import { ThemeProvider } from './src/contexts/ThemeContext';
import { LanguageProvider } from './src/contexts/LanguageContext';

// Import screens
import HomePage from './app/index';
import RecordPage from './app/record';
import CalendarPage from './app/calendar';
import SettingsPage from './app/settings';
import ResultPage from './app/result';
import LoginPage from './app/login';
import BookSearchPage from './app/book-search';
import BookDetailPage from './app/book-detail';
import StatsPage from './app/stats';
import ReviewsPage from './app/reviews';
import ReviewDetailPage from './app/review-detail';
import NoticesPage from './app/notices';

// Create Query Client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const Stack = createStackNavigator();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ThemeProvider>
          <LanguageProvider>
            <NavigationContainer>
              <Stack.Navigator
                initialRouteName="Home"
                screenOptions={{
                  headerShown: false,
                  contentStyle: {
                    backgroundColor: '#ffffff',
                  },
                }}
              >
                <Stack.Screen name="Home" component={HomePage} />
                <Stack.Screen name="BookSearch" component={BookSearchPage} />
                <Stack.Screen name="BookDetail" component={BookDetailPage} />
                <Stack.Screen name="Record" component={RecordPage} />
                <Stack.Screen name="Result" component={ResultPage} />
                <Stack.Screen name="Calendar" component={CalendarPage} />
                <Stack.Screen name="Stats" component={StatsPage} />
                <Stack.Screen name="Reviews" component={ReviewsPage} />
                <Stack.Screen name="ReviewDetail" component={ReviewDetailPage} />
                <Stack.Screen name="Settings" component={SettingsPage} />
                <Stack.Screen name="Notices" component={NoticesPage} />
                <Stack.Screen name="Login" component={LoginPage} />
              </Stack.Navigator>
            </NavigationContainer>
          </LanguageProvider>
        </ThemeProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
