import { useMemo } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import { AppSymbol } from '@/src/components/AppSymbol';
import { useVoiceMemosColors } from '@/src/theme/useVoiceMemosColors';

type Props = {
  visible: boolean;
  onTakeTour: () => void;
  onDismiss: () => void;
};

export function WelcomeTourModal({ visible, onTakeTour, onDismiss }: Props) {
  const colors = useVoiceMemosColors();
  const colorScheme = useColorScheme();
  const styles = useStyles(colors, colorScheme);

  return (
    <Modal
      animationType="fade"
      transparent
      visible={visible}
      onRequestClose={onDismiss}>
      <Pressable style={styles.backdrop} onPress={onDismiss}>
        <Pressable style={styles.card} onPress={(event) => event.stopPropagation()}>
          <View style={styles.iconWrap}>
            <AppSymbol name="hand.tap" size={28} tintColor={colors.accent} />
          </View>
          <Text style={styles.title}>Welcome to Audio Stack</Text>
          <Text style={styles.body}>
            Take a quick tour of recording, the metronome, and the editor — or skip and
            explore on your own.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={onTakeTour}
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
            <Text style={styles.primaryLabel}>Take a tour</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={onDismiss}
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
            <Text style={styles.secondaryLabel}>Not now</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function useStyles(
  colors: ReturnType<typeof useVoiceMemosColors>,
  colorScheme: 'light' | 'dark' | null | undefined
) {
  return useMemo(
    () =>
      StyleSheet.create({
        backdrop: {
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.45)',
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 28,
        },
        card: {
          width: '100%',
          maxWidth: 360,
          borderRadius: 16,
          backgroundColor: colors.sheetBackground,
          paddingHorizontal: 20,
          paddingTop: 22,
          paddingBottom: 18,
          gap: 12,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.separator,
          ...Platform.select({
            ios: {
              shadowColor: '#000',
              shadowOpacity: colorScheme === 'dark' ? 0.35 : 0.18,
              shadowRadius: 18,
              shadowOffset: { width: 0, height: 8 },
            },
            android: { elevation: 8 },
            default: {},
          }),
        },
        iconWrap: {
          alignSelf: 'center',
          marginBottom: 2,
        },
        title: {
          color: colors.text,
          fontSize: 22,
          fontWeight: '700',
          textAlign: 'center',
        },
        body: {
          color: colors.secondaryText,
          fontSize: 15,
          lineHeight: 21,
          textAlign: 'center',
          marginBottom: 4,
        },
        primaryButton: {
          backgroundColor: colors.accent,
          borderRadius: 12,
          paddingVertical: 13,
          alignItems: 'center',
        },
        primaryLabel: {
          color: '#fff',
          fontSize: 16,
          fontWeight: '700',
        },
        secondaryButton: {
          paddingVertical: 10,
          alignItems: 'center',
        },
        secondaryLabel: {
          color: colors.secondaryText,
          fontSize: 15,
          fontWeight: '600',
        },
        pressed: {
          opacity: 0.85,
        },
      }),
    [colorScheme, colors]
  );
}
