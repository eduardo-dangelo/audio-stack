import type { TourStep } from './types';

export const TOUR_STEPS: readonly TourStep[] = [
  {
    id: 'fab-record',
    targetId: 'fab-record',
    title: 'Record',
    body: 'Tap the red button to start a new recording.',
    requiresEditor: false,
  },
  {
    id: 'fab-precount',
    targetId: 'fab-precount',
    title: 'Count-in',
    body: 'Tap to cycle before recording starts:',
    bodyItems: [
      { symbol: '4.circle.fill', label: 'Sound' },
      { symbol: 'speaker.slash', label: 'Silent' },
      { symbol: '4.circle', label: 'Off', tint: 'muted' },
    ],
    requiresEditor: false,
  },
  {
    id: 'fab-metronome',
    targetId: 'fab-metronome',
    title: 'Metronome',
    body: 'Tap to cycle click, grid-only, or off. Click only available with headphones.',
    bodyItems: [
      { symbol: 'metronome.fill', label: 'Click' },
      { symbol: 'rectangle.split.3x1', label: 'Grid' },
      { symbol: 'metronome', label: 'Off', tint: 'muted' },
    ],
    requiresEditor: false,
  },
  {
    id: 'fab-metronome-settings',
    targetId: 'fab-metronome',
    title: 'Metronome settings',
    body: 'Long-press the metronome button to open the metronome and grid settings.',
    requiresEditor: false,
  },
  {
    id: 'editor-stack-replace',
    targetId: 'editor-record',
    title: 'Playback controls',
    body: 'Skip ±15s, play or pause, and tap Record to Stack a new layer or Replace the current take.',
    requiresEditor: true,
  },
  {
    id: 'editor-tool-strip',
    targetId: 'editor-tool-strip',
    title: 'Track options',
    body: 'Scroll the tool bar sideways for Trim, Move, Volume, FX, and more.',
    requiresEditor: true,
  },
  {
    id: 'editor-longpress',
    targetId: 'editor-track',
    title: 'Track menu',
    body: 'Long-press a track for Export, Rename, Duplicate, Mute, Solo, and more.',
    requiresEditor: true,
  },
  {
    id: 'editor-memo-options',
    targetId: 'editor-memo-options',
    title: 'Recording menu',
    body: 'Tap ··· for Export, Rename, Import Track, Duplicate, and more.',
    requiresEditor: true,
  },
  {
    id: 'editor-loop',
    targetId: 'editor-loop',
    title: 'Loop',
    body: 'Drag on the loop bar above the tracks to set an A–B region, then toggle it on.',
    requiresEditor: true,
  },
];
