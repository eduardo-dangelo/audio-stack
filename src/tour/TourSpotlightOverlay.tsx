import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppSymbol } from '@/src/components/AppSymbol';
import { useVoiceMemosColors } from '@/src/theme/useVoiceMemosColors';

import type { TourBodyItem, TourTargetRect } from './types';

const HOLE_PAD = 8;
const CARD_GAP = 12;
const CARD_ESTIMATE = 200;
const STEP_FADE_IN = FadeIn.duration(180);
const STEP_FADE_OUT = FadeOut.duration(120);

type Props = {
  visible: boolean;
  title: string;
  body: string;
  bodyItems?: readonly TourBodyItem[];
  stepIndex: number;
  stepCount: number;
  hole: TourTargetRect | null;
  /** Remount key so a Modal can re-present above another Modal. */
  overlayEpoch?: number;
  /** `modal` stacks above list UI; `absolute` for use inside the editor sheet. */
  presentation?: 'modal' | 'absolute';
  /** When false, skip dim/hole so content under a transparent Modal stays visible. */
  showBackdrop?: boolean;
  /** When false, render dim/hole only (tip hosted elsewhere). */
  showCard?: boolean;
  onNext: () => void;
  onSkip: () => void;
};

export function TourSpotlightOverlay({
  visible,
  title,
  body,
  bodyItems,
  stepIndex,
  stepCount,
  hole,
  overlayEpoch = 0,
  presentation = 'modal',
  showBackdrop = true,
  showCard = true,
  onNext,
  onSkip,
}: Props) {
  const colors = useVoiceMemosColors();
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const styles = useStyles(colors);
  const isLast = stepIndex >= stepCount - 1;
  const rootRef = useRef<View>(null);
  const [origin, setOrigin] = useState({ x: 0, y: 0 });

  const refreshOrigin = useCallback(() => {
    if (presentation !== 'absolute') {
      setOrigin({ x: 0, y: 0 });
      return;
    }
    rootRef.current?.measureInWindow((x, y) => {
      setOrigin({ x, y });
    });
  }, [presentation]);

  const handleRootLayout = useCallback(
    (_event: LayoutChangeEvent) => {
      refreshOrigin();
    },
    [refreshOrigin]
  );

  const paddedHole = useMemo(() => {
    if (!showBackdrop || !hole || hole.width <= 0 || hole.height <= 0) {
      return null;
    }
    // Android edge-to-edge: measureInWindow Y is below the status bar, while a
    // statusBarTranslucent Modal draws from the physical screen top.
    const androidModalYOffset =
      Platform.OS === 'android' && presentation === 'modal' ? insets.top : 0;
    const localX = hole.x - origin.x;
    const localY = hole.y - origin.y + androidModalYOffset;
    // Thin targets (e.g. 16px loop bar) should not get full HOLE_PAD on Y or the
    // cutout roughly doubles and bleeds into content below.
    const padY = Math.min(HOLE_PAD, Math.max(2, Math.round(hole.height / 4)));
    return {
      x: Math.max(0, localX - HOLE_PAD),
      y: Math.max(0, localY - padY),
      width: Math.min(windowWidth, hole.width + HOLE_PAD * 2),
      height: Math.min(windowHeight, hole.height + padY * 2),
    };
  }, [
    hole,
    insets.top,
    origin.x,
    origin.y,
    presentation,
    showBackdrop,
    windowHeight,
    windowWidth,
  ]);

  const cardTop = useMemo(() => {
    const estimate =
      CARD_ESTIMATE + (bodyItems && bodyItems.length > 0 ? 28 : 0);
    const topInset = presentation === 'absolute' ? 24 : insets.top + 24;
    const bottomInset = presentation === 'absolute' ? 16 : insets.bottom + 16;
    const height =
      presentation === 'absolute' ? windowHeight - origin.y : windowHeight;

    if (!paddedHole) {
      return Math.max(topInset, height * 0.35);
    }
    const below = paddedHole.y + paddedHole.height + CARD_GAP;
    const above = paddedHole.y - CARD_GAP - estimate;
    if (below + estimate < height - bottomInset) {
      return below;
    }
    if (above > topInset) {
      return above;
    }
    return Math.max(topInset, height * 0.35);
  }, [
    bodyItems,
    insets.bottom,
    insets.top,
    origin.y,
    paddedHole,
    presentation,
    windowHeight,
  ]);

  if (!visible) {
    return null;
  }

  const content = (
    <View
      ref={rootRef}
      collapsable={false}
      pointerEvents="box-none"
      style={presentation === 'absolute' ? styles.absoluteRoot : styles.root}
      onLayout={handleRootLayout}>
      {/* Swallow all touches so the app under the tour is not interactable. */}
      <Pressable
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={StyleSheet.absoluteFill}
        onPress={() => {}}
      />
      {showBackdrop ? (
        paddedHole ? (
          <>
            <View
              pointerEvents="none"
              style={[styles.dim, { top: 0, left: 0, right: 0, height: paddedHole.y }]}
            />
            <View
              pointerEvents="none"
              style={[
                styles.dim,
                {
                  top: paddedHole.y + paddedHole.height,
                  left: 0,
                  right: 0,
                  bottom: 0,
                },
              ]}
            />
            <View
              pointerEvents="none"
              style={[
                styles.dim,
                {
                  top: paddedHole.y,
                  left: 0,
                  width: paddedHole.x,
                  height: paddedHole.height,
                },
              ]}
            />
            <View
              pointerEvents="none"
              style={[
                styles.dim,
                {
                  top: paddedHole.y,
                  left: paddedHole.x + paddedHole.width,
                  right: 0,
                  height: paddedHole.height,
                },
              ]}
            />
            <Animated.View
              key={`ring-${stepIndex}`}
              pointerEvents="none"
              entering={STEP_FADE_IN}
              exiting={STEP_FADE_OUT}
              style={[
                styles.holeRing,
                {
                  top: paddedHole.y,
                  left: paddedHole.x,
                  width: paddedHole.width,
                  height: paddedHole.height,
                  borderColor: colors.accent,
                },
              ]}
            />
          </>
        ) : (
          <View pointerEvents="none" style={[styles.dim, StyleSheet.absoluteFill]} />
        )
      ) : null}

      {showCard ? (
        <Animated.View
          key={`card-${stepIndex}`}
          pointerEvents="box-none"
          entering={STEP_FADE_IN}
          exiting={STEP_FADE_OUT}
          style={[styles.cardWrap, { top: cardTop, paddingHorizontal: 20 }]}>
          <View style={styles.card}>
            <Text style={styles.stepLabel}>
              {stepIndex + 1} of {stepCount}
            </Text>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.body}>{body}</Text>
            {bodyItems && bodyItems.length > 0 ? (
              <View style={styles.bodyItems}>
                {bodyItems.map((item) => {
                  const tint =
                    item.tint === 'muted' ? colors.secondaryText : colors.accent;
                  return (
                    <View key={item.label} style={styles.bodyItemInline}>
                      <AppSymbol name={item.symbol} size={16} tintColor={tint} />
                      <Text style={[styles.bodyItemLabel, { color: tint }]}>
                        {item.label}
                      </Text>
                    </View>
                  );
                })}
              </View>
            ) : null}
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
          </View>
        </Animated.View>
      ) : null}
    </View>
  );

  if (presentation === 'absolute') {
    return content;
  }

  return (
    <Modal
      key={overlayEpoch}
      animationType="fade"
      transparent
      visible
      statusBarTranslucent={Platform.OS === 'android'}
      onRequestClose={() => {
        // Intentionally ignore — must not end the tour on navigation / back.
      }}>
      {content}
    </Modal>
  );
}

function useStyles(colors: ReturnType<typeof useVoiceMemosColors>) {
  return useMemo(
    () =>
      StyleSheet.create({
        root: {
          flex: 1,
        },
        absoluteRoot: {
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          zIndex: 10000,
          elevation: Platform.OS === 'android' ? 10000 : 0,
        },
        dim: {
          position: 'absolute',
          backgroundColor: 'rgba(0,0,0,0.62)',
        },
        holeRing: {
          position: 'absolute',
          borderRadius: 12,
          borderWidth: 2,
        },
        cardWrap: {
          position: 'absolute',
          left: 0,
          right: 0,
        },
        card: {
          backgroundColor: colors.sheetBackground,
          borderRadius: 14,
          paddingHorizontal: 16,
          paddingTop: 14,
          paddingBottom: 14,
          gap: 8,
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
          fontSize: 18,
          fontWeight: '700',
        },
        body: {
          color: colors.secondaryText,
          fontSize: 15,
          lineHeight: 21,
        },
        bodyItems: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 12,
          marginTop: 2,
        },
        bodyItemInline: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 5,
        },
        bodyItemLabel: {
          fontSize: 14,
          fontWeight: '600',
        },
        actions: {
          flexDirection: 'row',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: 12,
          marginTop: 6,
        },
        skipButton: {
          paddingVertical: 10,
          paddingHorizontal: 12,
        },
        skipLabel: {
          color: colors.secondaryText,
          fontSize: 16,
          fontWeight: '600',
        },
        nextButton: {
          backgroundColor: colors.accent,
          borderRadius: 10,
          paddingVertical: 10,
          paddingHorizontal: 16,
        },
        nextLabel: {
          color: '#fff',
          fontSize: 16,
          fontWeight: '700',
        },
        pressed: {
          opacity: 0.85,
        },
      }),
    [colors]
  );
}
