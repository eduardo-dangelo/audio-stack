import { createContext, useContext, type RefObject } from 'react';
import type { View } from 'react-native';

import type {
  TourActionName,
  TourBodyItem,
  TourStepId,
  TourTargetId,
  TourTargetRect,
} from './types';

export type TourSpotlightState = {
  title: string;
  body: string;
  bodyItems?: readonly TourBodyItem[];
  stepIndex: number;
  stepCount: number;
  hole: TourTargetRect | null;
  overlayEpoch: number;
  showBackdrop: boolean;
  /** When false, dim/hole only (tip lives elsewhere, e.g. iOS anchored menu Modal). */
  showCard: boolean;
  requiresEditor: boolean;
};

export type TourContextValue = {
  active: boolean;
  stepId: TourStepId | null;
  spotlight: TourSpotlightState | null;
  startTour: () => void;
  skipTour: () => void;
  nextStep: () => void;
  registerTarget: (id: TourTargetId, ref: RefObject<View | null>) => void;
  unregisterTarget: (id: TourTargetId, ref: RefObject<View | null>) => void;
  notifyTargetLayout: (id: TourTargetId) => void;
  registerAction: (name: TourActionName, action: () => void) => () => void;
};

export const TourContext = createContext<TourContextValue | null>(null);

export function useTour(): TourContextValue {
  const value = useContext(TourContext);
  if (!value) {
    throw new Error('useTour must be used within TourProvider');
  }
  return value;
}

export function useTourOptional(): TourContextValue | null {
  return useContext(TourContext);
}
