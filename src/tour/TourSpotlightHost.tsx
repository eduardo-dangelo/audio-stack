import { TourSpotlightOverlay } from './TourSpotlightOverlay';
import { useTourOptional } from './TourContext';

type Props = {
  /** `modal` for FAB steps; `absolute` inside MemoEditor for editor steps. */
  presentation: 'modal' | 'absolute';
};

/** Renders the active tour spotlight for the matching presentation surface. */
export function TourSpotlightHost({ presentation }: Props) {
  const tour = useTourOptional();
  if (!tour?.active || !tour.spotlight) {
    return null;
  }
  const { spotlight } = tour;
  if (presentation === 'modal' && spotlight.requiresEditor) {
    return null;
  }
  if (presentation === 'absolute' && !spotlight.requiresEditor) {
    return null;
  }

  return (
    <TourSpotlightOverlay
      visible
      presentation={presentation}
      title={spotlight.title}
      body={spotlight.body}
      bodyItems={spotlight.bodyItems}
      stepIndex={spotlight.stepIndex}
      stepCount={spotlight.stepCount}
      hole={spotlight.hole}
      overlayEpoch={spotlight.overlayEpoch}
      showBackdrop={spotlight.showBackdrop}
      showCard={spotlight.showCard}
      onNext={tour.nextStep}
      onSkip={tour.skipTour}
    />
  );
}
