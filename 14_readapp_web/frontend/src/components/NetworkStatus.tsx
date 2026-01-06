import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

// TODO: NetInfo 패키지 설치 필요 (@react-native-community/netinfo)
// 현재는 웹에서 작동하지 않으므로 비활성화
export function NetworkStatusBanner() {
  // 항상 null 반환 (비활성화)
  return null;
}

/* NetInfo 설치 후 아래 코드로 활성화
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import NetInfo from '@react-native-community/netinfo';

export function NetworkStatusBanner() {
  const { colors } = useTheme();
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web') return; // 웹에서는 비활성화

    const unsubscribe = NetInfo.addEventListener(state => {
      setIsOffline(!state.isConnected);
    });

    return () => unsubscribe();
  }, []);

  if (!isOffline) {
    return null;
  }

  return (
    <View style={[styles.banner, { backgroundColor: colors.warning }]}>
      <Feather name="wifi-off" size={16} color="#ffffff" />
      <Text style={[styles.message, { color: '#ffffff' }]}>
        인터넷 연결 없음. 일부 기능이 제한됩니다.
      </Text>
    </View>
  );
}
*/

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  message: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
});
