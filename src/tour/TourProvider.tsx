import { router, useRootNavigationState } from 'expo-router';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { InteractionManager, View } from 'react-native';

import {
  getHasSeenWelcomeTourSync,
  setHasSeenWelcomeTour,
} from '@/src/settings/appSettings';

import { createTourDemoMemo, destroyTourDemoMemo } from './createTourDemoMemo';
import { TOUR_STEPS } from './steps';
import { TourContext, type TourContextValue, type TourSpotlightState } from './TourContext';
import { TourSpotlightHost } from './TourSpotlightHost';
import type {
  TourActionName,
  TourStepId,
  TourTargetId,
  TourTargetRect,
} from './types';
import { WelcomeTourModal } from './WelcomeTourModal';

const MEASURE_RETRY_MS = 80;
const MEASURE_MAX_ATTEMPTS = 40;

type TargetEntry = {
  ref: RefObject<View | null>;
};

type Props = {
  children: ReactNode;
};

export function TourProvider({ children }: Props) {
  const navigationState = useRootNavigationState();
  const [welcomeVisible, setWelcomeVisible] = useState(false);
  const [active, setActive] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [hole, setHole] = useState<TourTargetRect | null>(null);
  const [overlayEpoch, setOverlayEpoch] = useState(0);
  /** Hide tour spotlight while a sheet Modal hosts the embedded tip. */
  const [modalSuppressed, setModalSuppressed] = useState(false);

  const targetsRef = useRef(new Map<TourTargetId, TargetEntry[]>());
  const actionsRef = useRef(new Map<TourActionName, () => void>());
  const demoMemoIdRef = useRef<string | null>(null);
  const measureGenRef = useRef(0);
  const prepareGenRef = useRef(0);
  const endingRef = useRef(false);
  const activeRef = useRef(false);
  activeRef.current = active;

  const step = active ? TOUR_STEPS[stepIndex] ?? null : null;
  const stepId: TourStepId | null = step?.id ?? null;

  const spotlight = useMemo<TourSpotlightState | null>(() => {
    if (!active || !step) {
      return null;
    }
    // Sheet-tip steps (metronome settings / track menu) embed TourSheetTip in their Modal.
    if (modalSuppressed) {
      return null;
    }
    return {
      title: step.title,
      body: step.body,
      bodyItems: step.bodyItems,
      stepIndex,
      stepCount: TOUR_STEPS.length,
      hole,
      overlayEpoch,
      showBackdrop: true,
      // Recording-menu tip lives in the anchored panel Modal.
      showCard: step.id !== 'editor-memo-options',
      requiresEditor: step.requiresEditor,
    };
  }, [active, hole, modalSuppressed, overlayEpoch, step, stepIndex]);

  const markWelcomeSeen = useCallback(() => {
    void setHasSeenWelcomeTour(true);
  }, []);

  const measureTarget = useCallback((targetId: TourTargetId | null) => {
    const gen = ++measureGenRef.current;
    if (!targetId) {
      setHole(null);
      return;
    }

    let attempts = 0;
    const tryMeasure = () => {
      if (gen !== measureGenRef.current || !activeRef.current) {
        return;
      }
      const entries = targetsRef.current.get(targetId);
      const view = entries?.[entries.length - 1]?.ref.current;
      if (!view) {
        attempts += 1;
        if (attempts < MEASURE_MAX_ATTEMPTS) {
          setTimeout(tryMeasure, MEASURE_RETRY_MS);
        } else {
          setHole(null);
        }
        return;
      }
      view.measureInWindow((x, y, width, height) => {
        if (gen !== measureGenRef.current || !activeRef.current) {
          return;
        }
        if (width <= 0 || height <= 0) {
          attempts += 1;
          if (attempts < MEASURE_MAX_ATTEMPTS) {
            setTimeout(tryMeasure, MEASURE_RETRY_MS);
          } else {
            setHole(null);
          }
          return;
        }
        setHole({ x, y, width, height });
      });
    };

    InteractionManager.runAfterInteractions(() => {
      requestAnimationFrame(tryMeasure);
    });
  }, []);

  const cleanupDemoMemo = useCallback(async () => {
    const id = demoMemoIdRef.current;
    demoMemoIdRef.current = null;
    if (!id) {
      return;
    }
    try {
      await destroyTourDemoMemo(id);
    } catch {
      // Best-effort cleanup.
    }
  }, []);

  const endTour = useCallback(
    async (options?: { leaveEditor?: boolean }) => {
      if (endingRef.current) {
        return;
      }
      endingRef.current = true;
      measureGenRef.current += 1;
      prepareGenRef.current += 1;
      actionsRef.current.get('closeMetronomeSettings')?.();
      actionsRef.current.get('closeTrackMenu')?.();
      actionsRef.current.get('closeMemoOptions')?.();
      setModalSuppressed(false);
      setActive(false);
      setStepIndex(0);
      setHole(null);
      const hadDemo = demoMemoIdRef.current != null;
      // Navigate away first so MemoEditor unmounts before demo files are deleted.
      if (options?.leaveEditor !== false && hadDemo) {
        try {
          if (router.canGoBack()) {
            router.back();
          } else {
            router.replace('/recordings');
          }
        } catch {
          router.replace('/recordings');
        }
        await new Promise<void>((resolve) => {
          InteractionManager.runAfterInteractions(() => {
            setTimeout(resolve, 50);
          });
        });
      }
      await cleanupDemoMemo();
      endingRef.current = false;
    },
    [cleanupDemoMemo]
  );

  const ensureRecordingsScreen = useCallback(() => {
    try {
      router.navigate('/recordings');
    } catch {
      router.push('/recordings');
    }
  }, []);

  const openDemoEditor = useCallback(async () => {
    if (demoMemoIdRef.current) {
      return demoMemoIdRef.current;
    }
    const memo = await createTourDemoMemo();
    demoMemoIdRef.current = memo.id;
    router.push(`/memo/${memo.id}`);
    return memo.id;
  }, []);

  const runAction = useCallback((name: TourActionName) => {
    actionsRef.current.get(name)?.();
  }, []);

  const prepareStep = useCallback(
    async (index: number) => {
      const prepareGen = ++prepareGenRef.current;
      const next = TOUR_STEPS[index];
      if (!next) {
        return;
      }
      const stillThisPrepare = () =>
        prepareGen === prepareGenRef.current && !endingRef.current && activeRef.current;

      if (next.id !== 'fab-metronome-settings') {
        runAction('closeMetronomeSettings');
      }
      if (next.id !== 'editor-longpress') {
        runAction('closeTrackMenu');
      }
      if (next.id !== 'editor-memo-options') {
        runAction('closeMemoOptions');
      }
      if (next.id !== 'editor-loop') {
        runAction('clearDemoLoop');
      }
      if (next.requiresEditor) {
        await openDemoEditor();
        if (!stillThisPrepare()) {
          return;
        }
      }
      if (next.id === 'editor-tool-strip' || next.id === 'editor-longpress') {
        runAction('selectDemoTrack');
      }
      if (next.id === 'fab-metronome-settings' || next.id === 'editor-longpress') {
        // Tip is embedded inside the sheet Modal; suppress root/absolute spotlight.
        setModalSuppressed(true);
        await new Promise<void>((resolve) => setTimeout(resolve, 80));
        if (!stillThisPrepare()) {
          return;
        }
        runAction(
          next.id === 'fab-metronome-settings' ? 'openMetronomeSettings' : 'openTrackMenu'
        );
      } else {
        setModalSuppressed(false);
      }
      if (next.id === 'editor-memo-options') {
        // Anchored dropdown + absolute spotlight tip/hole on ··· (not a centered sheet).
        await new Promise<void>((resolve) => setTimeout(resolve, 80));
        if (!stillThisPrepare()) {
          return;
        }
        runAction('openMemoOptions');
      }
      if (next.id === 'editor-loop') {
        runAction('showDemoLoop');
      }
      // Wait a beat for navigation / layout before measuring.
      await new Promise<void>((resolve) => {
        InteractionManager.runAfterInteractions(() => {
          setTimeout(resolve, next.requiresEditor ? 550 : 60);
        });
      });
      if (!stillThisPrepare()) {
        return;
      }
      measureTarget(next.targetId);
    },
    [measureTarget, openDemoEditor, runAction]
  );

  const startTour = useCallback(() => {
    markWelcomeSeen();
    setWelcomeVisible(false);
    endingRef.current = false;
    void (async () => {
      await cleanupDemoMemo();
      ensureRecordingsScreen();
      setStepIndex(0);
      setActive(true);
      await prepareStep(0);
    })();
  }, [cleanupDemoMemo, ensureRecordingsScreen, markWelcomeSeen, prepareStep]);

  const skipTour = useCallback(() => {
    markWelcomeSeen();
    setWelcomeVisible(false);
    void endTour();
  }, [endTour, markWelcomeSeen]);

  const nextStep = useCallback(() => {
    void (async () => {
      const nextIndex = stepIndex + 1;
      if (nextIndex >= TOUR_STEPS.length) {
        await endTour();
        return;
      }
      setStepIndex(nextIndex);
      setHole(null);
      await prepareStep(nextIndex);
    })();
  }, [endTour, prepareStep, stepIndex]);

  const registerTarget = useCallback(
    (id: TourTargetId, ref: RefObject<View | null>) => {
      const list = targetsRef.current.get(id) ?? [];
      list.push({ ref });
      targetsRef.current.set(id, list);
      if (activeRef.current) {
        const current = TOUR_STEPS[stepIndex];
        if (current?.targetId === id) {
          measureTarget(id);
        }
      }
    },
    [measureTarget, stepIndex]
  );

  const unregisterTarget = useCallback(
    (id: TourTargetId, ref: RefObject<View | null>) => {
      const list = targetsRef.current.get(id);
      if (!list) {
        return;
      }
      const next = list.filter((entry) => entry.ref !== ref);
      if (next.length === 0) {
        targetsRef.current.delete(id);
      } else {
        targetsRef.current.set(id, next);
      }
    },
    []
  );

  const notifyTargetLayout = useCallback(
    (id: TourTargetId) => {
      if (!activeRef.current) {
        return;
      }
      const current = TOUR_STEPS[stepIndex];
      if (current?.targetId === id) {
        measureTarget(id);
      }
    },
    [measureTarget, stepIndex]
  );

  const registerAction = useCallback((name: TourActionName, action: () => void) => {
    actionsRef.current.set(name, action);
    return () => {
      if (actionsRef.current.get(name) === action) {
        actionsRef.current.delete(name);
      }
    };
  }, []);

  useEffect(() => {
    if (!navigationState?.key) {
      return;
    }
    if (getHasSeenWelcomeTourSync()) {
      return;
    }
    const timer = setTimeout(() => {
      setWelcomeVisible(true);
    }, 500);
    return () => clearTimeout(timer);
  }, [navigationState?.key]);

  useEffect(() => {
    return () => {
      if (demoMemoIdRef.current) {
        void destroyTourDemoMemo(demoMemoIdRef.current);
        demoMemoIdRef.current = null;
      }
    };
  }, []);

  const value = useMemo<TourContextValue>(
    () => ({
      active,
      stepId,
      spotlight,
      startTour,
      skipTour,
      nextStep,
      registerTarget,
      unregisterTarget,
      notifyTargetLayout,
      registerAction,
    }),
    [
      active,
      nextStep,
      notifyTargetLayout,
      registerAction,
      registerTarget,
      skipTour,
      spotlight,
      startTour,
      stepId,
      unregisterTarget,
    ]
  );

  return (
    <TourContext.Provider value={value}>
      <View style={{ flex: 1 }}>
        {children}
        <WelcomeTourModal
          visible={welcomeVisible && !active}
          onDismiss={() => {
            markWelcomeSeen();
            setWelcomeVisible(false);
          }}
          onTakeTour={startTour}
        />
        <TourSpotlightHost presentation="modal" />
      </View>
    </TourContext.Provider>
  );
}
