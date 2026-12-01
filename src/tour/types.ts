import type { SFSymbol } from 'sf-symbols-typescript';

export type TourTargetId =
  | 'fab-record'
  | 'fab-precount'
  | 'fab-metronome'
  | 'editor-record'
  | 'editor-track'
  | 'editor-tool-strip'
  | 'editor-memo-options'
  | 'editor-loop';

export type TourStepId =
  | 'fab-record'
  | 'fab-precount'
  | 'fab-metronome'
  | 'fab-metronome-settings'
  | 'editor-stack-replace'
  | 'editor-select-track'
  | 'editor-tool-strip'
  | 'editor-longpress'
  | 'editor-memo-options'
  | 'editor-loop';

export type TourBodyItem = {
  symbol: SFSymbol;
  label: string;
  /** `muted` uses secondary gray (e.g. precount Off). Default accent. */
  tint?: 'accent' | 'muted';
};

export type TourStep = {
  id: TourStepId;
  /** Target to spotlight; null uses a centered card with no hole. */
  targetId: TourTargetId | null;
  title: string;
  body: string;
  /** Optional icon + label rows under the body (e.g. precount cycle). */
  bodyItems?: readonly TourBodyItem[];
  /** Steps that need the demo memo editor open. */
  requiresEditor: boolean;
};

export type TourTargetRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type TourActionName =
  | 'selectDemoTrack'
  | 'openMetronomeSettings'
  | 'closeMetronomeSettings'
  | 'openTrackMenu'
  | 'closeTrackMenu'
  | 'openMemoOptions'
  | 'closeMemoOptions'
  | 'showDemoLoop'
  | 'clearDemoLoop';
