import { Stack, useRootNavigationState } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import 'react-native-reanimated';

import { useColorScheme } from '@/components/useColorScheme';
import type { VoiceMemosColorScheme } from '@/constants/VoiceMemosColors';
import { AudioEngineProvider } from '@/src/audio/AudioEngineContext';
import { BillingProvider } from '@/src/billing';
import { memoAudioEngine } from '@/src/audio/MemoAudioEngine';
import { AndroidActionSheetHost } from '@/src/components/AndroidActionSheetHost';
import { ImportSuccessHost } from '@/src/components/ImportSuccessDialog';
import { LowBatteryWarningHost } from '@/src/components/LowBatteryWarningHost';
import { UpgradeCelebrationHost } from '@/src/components/UpgradeCelebration';
import { useDuoSideColumn } from '@/src/hooks/useDuoSideColumn';
import { useIsRegularWidth } from '@/src/hooks/useIsRegularWidth';
import { awaitSaveInFlight } from '@/src/recording/activeRecordingSession';
import { ensureRecordingBootstrapComplete } from '@/src/recording/recordingBootstrap';
import { maybeNavigateToActiveRecording } from '@/src/recording/resumeActiveRecording';
import { purgeExpiredTrash } from '@/src/storage/memoStore';
import {
  applyStoredThemePreference,
  ThemeAppearanceSync,
} from '@/src/theme/applyThemePreference';
import { TourProvider } from '@/src/tour';
import { useVoiceMemosColors } from '@/src/theme/useVoiceMemosColors';
import '@/src/widgets/RecordingLiveActivity';
import { ensurePostNotificationsPermission } from '@/src/widgets/androidStatusNotifications';

applyStoredThemePreference();

function buildHeaderOptions(colors: VoiceMemosColorScheme, surfaceColor = colors.background) {
  return {
    headerStyle: { backgroundColor: surfaceColor },
    headerTintColor: colors.text,
    headerTitleStyle: { color: colors.text },
    headerLargeTitleStyle: { color: colors.text },
    headerLargeStyle: { backgroundColor: surfaceColor },
    headerShadowVisible: false,
    headerLargeTitleShadowVisible: false,
    contentStyle: { backgroundColor: surfaceColor },
  };
}

function buildGroupedHeaderOptions(
  colors: VoiceMemosColorScheme,
  colorScheme: 'light' | 'dark' | null | undefined
) {
  const surfaceColor =
    colorScheme === 'dark' ? colors.background : colors.editorCanvasBackground;
  return buildHeaderOptions(colors, surfaceColor);
}

function RootNavigator() {
  const colors = useVoiceMemosColors();
  const colorScheme = useColorScheme();
  const isRegularWidth = useIsRegularWidth();
  const groupedScreenOptions = useMemo(
    () => buildGroupedHeaderOptions(colors, colorScheme),
    [colorScheme, colors]
  );
  const screenOptions = useMemo(() => buildHeaderOptions(colors), [colors]);

  const memoScreenOptions = useMemo(() => {
    // Android + regular-width: card. iOS phone: form sheet.
    if (Platform.OS === 'android' || isRegularWidth) {
      return {
        title: '',
        presentation: 'card' as const,
        headerBackTitle: 'Back',
        headerTransparent: false,
        ...buildHeaderOptions(colors, colors.sheetBackground),
      };
    }
    return {
      title: '',
      presentation: 'formSheet' as const,
      sheetGrabberVisible: true,
      sheetAllowedDetents: [1],
      sheetInitialDetentIndex: 0,
      headerBackTitle: 'Back',
      headerTransparent: false,
      ...buildHeaderOptions(colors, colors.sheetBackground),
    };
  }, [colors, isRegularWidth]);

  return (
    <>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      <ActiveRecordingResume />
      <Stack screenOptions={screenOptions}>
        <Stack.Screen
          name="index"
          options={{
            ...groupedScreenOptions,
            headerLargeTitle: false,
          }}
        />
        <Stack.Screen
          name="recordings/index"
          options={{
            title: 'All Recordings',
            headerLargeTitle: true,
          }}
        />
        <Stack.Screen
          name="folder/[id]"
          options={{
            headerLargeTitle: true,
          }}
        />
        <Stack.Screen
          name="recently-deleted/index"
          options={{
            title: 'Recently Deleted',
            headerLargeTitle: true,
          }}
        />
        <Stack.Screen name="memo/[id]" options={memoScreenOptions} />
        <Stack.Screen
          name="import-project"
          options={{
            presentation: 'fullScreenModal',
            headerShown: false,
            animation: 'none',
          }}
        />
        <Stack.Screen
          name="paywall"
          options={{
            presentation: 'containedTransparentModal',
            headerShown: false,
            contentStyle: { backgroundColor: 'transparent' },
          }}
        />
      </Stack>
    </>
  );
}

function ActiveRecordingResume() {
  const navigationState = useRootNavigationState();

  useEffect(() => {
    if (!navigationState?.key) {
      return;
    }

    const tryResume = () => {
      maybeNavigateToActiveRecording(memoAudioEngine);
    };

    tryResume();
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        tryResume();
      }
    });
    return () => subscription.remove();
  }, [navigationState?.key]);

  return null;
}

function AppFrame({
  children,
  onCanvasColor,
}: {
  children: ReactNode;
  onCanvasColor: (color: string | undefined) => void;
}) {
  const sideColumn = useDuoSideColumn();
  const colorScheme = useColorScheme();
  const colors = useVoiceMemosColors();
  const backgroundColor =
    sideColumn.inset > 0
      ? colorScheme === 'dark'
        ? colors.background
        : colors.editorCanvasBackground
      : undefined;

  useEffect(() => {
    onCanvasColor(backgroundColor);
  }, [backgroundColor, onCanvasColor]);

  return children;
}

export default function RootLayout() {
  const [canvasColor, setCanvasColor] = useState<string | undefined>(undefined);
  useEffect(() => {
    void (async () => {
      await memoAudioEngine.requestPermission();
      await memoAudioEngine.prewarmRecordingSession();
      // After mic so dialogs do not stack; keeps Record from prompting for shade status.
      if (Platform.OS === 'android') {
        await ensurePostNotificationsPermission();
      }
    })();
    void purgeExpiredTrash();
    void (async () => {
      await ensureRecordingBootstrapComplete(memoAudioEngine);
      await awaitSaveInFlight();
      if (!memoAudioEngine.getState().isRecording) {
        await memoAudioEngine.finishDeferredPlaybackSetup();
      }
    })();
  }, []);

  return (
    <GestureHandlerRootView
      style={canvasColor ? { flex: 1, backgroundColor: canvasColor } : { flex: 1 }}>
      <SafeAreaProvider>
        <AppFrame onCanvasColor={setCanvasColor}>
          <AudioEngineProvider>
            <BillingProvider>
              <TourProvider>
                <ThemeAppearanceSync />
                {/* Host before navigator so its layout effect registers before route effects. */}
                <AndroidActionSheetHost />
                <ImportSuccessHost />
                <LowBatteryWarningHost />
                <UpgradeCelebrationHost />
                <RootNavigator />
              </TourProvider>
            </BillingProvider>
          </AudioEngineProvider>
        </AppFrame>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
