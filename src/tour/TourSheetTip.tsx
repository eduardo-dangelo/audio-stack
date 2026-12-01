import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { useVoiceMemosColors } from '@/src/theme/useVoiceMemosColors';

type Props = {
  stepLabel: string;
  title: string;
  body: string;
  isLast?: boolean;
  onNext: () => void;
  onSkip: () => void;
};

const STEP_FADE_IN = FadeIn.duration(180);
const STEP_FADE_OUT = FadeOut.duration(120);

/** Compact tip card embedded inside another Modal (e.g. Metronome settings). */
export function TourSheetTip({
  stepLabel,
  title,
  body,
  isLast = false,
  onNext,
  onSkip,
}: Props) {
  const colors = useVoiceMemosColors();
  const styles = useStyles(colors);

  return (
    <Animated.View
      key={stepLabel}
      entering={STEP_FADE_IN}
      exiting={STEP_FADE_OUT}
      style={styles.card}>
      <Text style={styles.stepLabel}>{stepLabel}</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={onSkip}
          style={({ pressed }) => [styles.skipButton, pressed && styles.pressed]}>
          <Text style={styles.skipLabel}>Dismiss</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onNext}
          style={({ pressed }) => [styles.nextButton, pressed && styles.pressed]}>
          <Text style={styles.nextLabel}>{isLast ? 'Done' : 'Next'}</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

function useStyles(colors: ReturnType<typeof useVoiceMemosColors>) {
  return useMemo(
    () =>
      StyleSheet.create({
        card: {
          borderRadius: 12,
          paddingHorizontal: 14,
          paddingTop: 12,
          paddingBottom: 12,
          gap: 6,
          backgroundColor: colors.sheetBackground,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.separator,
        },
        stepLabel: {
          color: colors.secondaryText,
          fontSize: 12,
          fontWeight: '600',
        },
        title: {
          color: colors.text,
          fontSize: 16,
          fontWeight: '700',
        },
        body: {
          color: colors.secondaryText,
          fontSize: 14,
          lineHeight: 20,
        },
        actions: {
          flexDirection: 'row',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: 10,
          marginTop: 4,
        },
        skipButton: {
          paddingVertical: 8,
          paddingHorizontal: 10,
        },
        skipLabel: {
          color: colors.secondaryText,
          fontSize: 15,
          fontWeight: '600',
        },
        nextButton: {
          backgroundColor: colors.accent,
          borderRadius: 10,
          paddingVertical: 8,
          paddingHorizontal: 14,
        },
        nextLabel: {
          color: '#fff',
          fontSize: 15,
          fontWeight: '700',
        },
        pressed: {
          opacity: 0.85,
        },
      }),
    [colors]
  );
}
