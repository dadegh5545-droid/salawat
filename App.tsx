import React, { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import {
  Tajawal_400Regular,
  Tajawal_500Medium,
  Tajawal_700Bold,
  useFonts,
} from '@expo-google-fonts/tajawal';
import { Amiri_400Regular, Amiri_700Bold } from '@expo-google-fonts/amiri';

import { AppProvider, useApp } from './src/state/AppContext';
import { SIDEBAR_WIDTH, useLayout } from './src/lib/responsive';
import { TabBar, type TabKey } from './src/components/TabBar';
import { TimesScreen } from './src/screens/TimesScreen';
import { QuranScreen } from './src/screens/QuranScreen';
import { AdhkarScreen } from './src/screens/AdhkarScreen';
import { DuasScreen } from './src/screens/DuasScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

// نُبقي شاشة البداية ظاهرة حتى يُحمَّل الخط وتُقرأ الإعدادات
void SplashScreen.preventAutoHideAsync();

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Tajawal_400Regular,
    Tajawal_500Medium,
    Tajawal_700Bold,
    Amiri_400Regular,
    Amiri_700Bold,
  });

  // فشل تحميل الخط لا يمنع التطبيق — يقع على الخط الافتراضي
  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <AppProvider>
        <Shell />
      </AppProvider>
    </SafeAreaProvider>
  );
}

function Shell() {
  const { theme, ready } = useApp();
  const { sidebar } = useLayout();
  const [tab, setTab] = useState<TabKey>('times');

  const onLayout = useCallback(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  return (
    <View style={styles.root} onLayout={onLayout}>
      <LinearGradient
        colors={theme.backdrop}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <StatusBar style={theme.name === 'dark' ? 'light' : 'dark'} />

      {ready ? (
        <>
          {/* الشريط الجانبي يشغل حيّزه الخاص فتُزاح الشاشة عنه */}
          <View style={[styles.screen, sidebar && { paddingStart: SIDEBAR_WIDTH }]}>
            {tab === 'times' ? (
              <TimesScreen />
            ) : tab === 'quran' ? (
              <QuranScreen />
            ) : tab === 'adhkar' ? (
              <AdhkarScreen />
            ) : tab === 'duas' ? (
              <DuasScreen />
            ) : (
              <SettingsScreen />
            )}
          </View>
          <TabBar active={tab} onChange={setTab} />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  screen: {
    flex: 1,
  },
});
