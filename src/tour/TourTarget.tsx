import {
  useCallback,
  useEffect,
  useRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { useTourOptional } from './TourContext';
import type { TourTargetId } from './types';

type Props = {
  id: TourTargetId;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function TourTarget({ id, children, style }: Props) {
  const tour = useTourOptional();
  const ref = useRef<View>(null);

  useEffect(() => {
    if (!tour) {
      return;
    }
    tour.registerTarget(id, ref as RefObject<View | null>);
    return () => {
      tour.unregisterTarget(id, ref as RefObject<View | null>);
    };
  }, [id, tour]);

  const handleLayout = useCallback(() => {
    tour?.notifyTargetLayout(id);
  }, [id, tour]);

  return (
    <View
      ref={ref}
      collapsable={false}
      style={style}
      onLayout={handleLayout}>
      {children}
    </View>
  );
}
