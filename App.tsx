import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { THEME } from './src/constants/cantilever';
import { BoxProvider, useBox } from './src/state/BoxContext';
import { BoxScreen } from './src/screens/BoxScreen';
import { ArchiveScreen } from './src/screens/ArchiveScreen';

type AppTab = 'box' | 'archive';

function MainApp() {
  const { state, isLoaded } = useBox();
  const [activeTab, setActiveTab] = useState<AppTab>('box');

  const occupiedCount = Object.values(state.slots).filter(Boolean).length;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="light" />

      {/* App Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.appTitle}>Cantilever Commander</Text>
          <Text style={styles.appSubtitle}>
            HS-AFM Tip Box • {occupiedCount}/24 slots occupied
          </Text>
        </View>
      </View>

      {/* Top Segmented Navigation */}
      <View style={styles.navWrap}>
        <View style={styles.navBar}>
          <Pressable
            onPress={() => setActiveTab('box')}
            style={[styles.navTab, activeTab === 'box' && styles.navTabActive]}
          >
            <Text
              style={[
                styles.navTabText,
                activeTab === 'box' && styles.navTabTextActive,
              ]}
            >
              4×6 Tip Box
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setActiveTab('archive')}
            style={[styles.navTab, activeTab === 'archive' && styles.navTabActive]}
          >
            <Text
              style={[
                styles.navTabText,
                activeTab === 'archive' && styles.navTabTextActive,
              ]}
            >
              Broken Archive ({state.archive.length})
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Body */}
      {!isLoaded ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : activeTab === 'box' ? (
        <BoxScreen />
      ) : (
        <ArchiveScreen />
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <BoxProvider>
        <MainApp />
      </BoxProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 8,
    alignItems: 'center',
  },
  appTitle: {
    color: THEME.textPrimary,
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  appSubtitle: {
    color: THEME.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 2,
  },
  navWrap: {
    paddingHorizontal: 16,
    paddingBottom: 6,
    alignItems: 'center',
  },
  navBar: {
    width: '100%',
    maxWidth: 620,
    flexDirection: 'row',
    backgroundColor: THEME.surface,
    borderRadius: 11,
    padding: 4,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  navTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
  },
  navTabActive: {
    backgroundColor: THEME.surfaceElevated,
  },
  navTabText: {
    color: THEME.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  navTabTextActive: {
    color: THEME.textPrimary,
  },
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
