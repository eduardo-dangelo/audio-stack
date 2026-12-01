import { File } from 'expo-file-system';

import { DEFAULT_TRACK_COLOR } from '@/constants/VoiceMemosColors';
import { writeMonoPcm16Wav } from '@/src/audio/wavUtils';
import {
  notifyLibraryChanged,
  notifyMemoUpdate,
} from '@/src/recording/memoUpdateEvents';
import { writeLayerPeaksSidecar } from '@/src/storage/layerPeaksSidecar';
import { getMemoDir, getTrashMemoDir } from '@/src/storage/paths';
import { getDefaultLayerLabel, type Memo } from '@/src/storage/types';
import { randomId } from '@/src/utils/id';

const TOUR_DEMO_TITLE = 'Tour demo';
const SAMPLE_RATE = 44100;
const DURATION_SEC = 4;
const PEAK_COUNT = 96;

/** Speech-like modulated tone so peak windows vary (not a flat block). */
function buildWavePatternSamples(durationSec: number, sampleRate: number): Float32Array {
  const length = Math.max(1, Math.floor(durationSec * sampleRate));
  const samples = new Float32Array(length);
  const bursts = [
    { at: 0.35, width: 0.28, gain: 1 },
    { at: 1.05, width: 0.4, gain: 0.85 },
    { at: 1.85, width: 0.22, gain: 1.1 },
    { at: 2.45, width: 0.55, gain: 0.75 },
    { at: 3.25, width: 0.35, gain: 0.95 },
  ];

  for (let i = 0; i < length; i += 1) {
    const t = i / sampleRate;
    let envelope = 0.08;
    for (const burst of bursts) {
      const d = (t - burst.at) / burst.width;
      envelope += burst.gain * Math.exp(-4 * d * d);
    }
    const am = 0.55 + 0.45 * Math.sin(2 * Math.PI * 2.4 * t);
    const tone =
      Math.sin(2 * Math.PI * 180 * t) * 0.55 +
      Math.sin(2 * Math.PI * 270 * t) * 0.28 +
      Math.sin(2 * Math.PI * 420 * t) * 0.17;
    const edge = Math.min(1, t * 8) * Math.min(1, (durationSec - t) * 8);
    samples[i] = tone * am * envelope * edge * 0.45;
  }
  return samples;
}

function buildPeaks(samples: Float32Array, peakCount: number): number[] {
  const peaks: number[] = [];
  const window = Math.max(1, Math.floor(samples.length / peakCount));
  for (let i = 0; i < peakCount; i += 1) {
    const start = i * window;
    const end = Math.min(samples.length, start + window);
    let peak = 0;
    for (let j = start; j < end; j += 1) {
      const abs = Math.abs(samples[j] ?? 0);
      if (abs > peak) {
        peak = abs;
      }
    }
    peaks.push(Math.min(1, peak * 2.2));
  }
  return peaks;
}

/**
 * Creates a temporary memo with a short synthetic WAV for the product tour.
 * Bypasses Lite recording-count limits; always remove via destroyTourDemoMemo.
 */
export async function createTourDemoMemo(): Promise<Memo> {
  const now = new Date().toISOString();
  const layerId = randomId();
  const fileName = 'layer-0.wav';
  const samples = buildWavePatternSamples(DURATION_SEC, SAMPLE_RATE);
  const peaks = buildPeaks(samples, PEAK_COUNT);

  const memo: Memo = {
    id: randomId(),
    title: TOUR_DEMO_TITLE,
    createdAt: now,
    updatedAt: now,
    duration: DURATION_SEC,
    trimStart: 0,
    trimEnd: DURATION_SEC,
    layers: [
      {
        id: layerId,
        order: 0,
        fileName,
        label: getDefaultLayerLabel(0),
        color: DEFAULT_TRACK_COLOR,
        startTime: 0,
        duration: DURATION_SEC,
        waveformPeaks: peaks,
      },
    ],
  };

  const dir = getMemoDir(memo.id);
  dir.create({ intermediates: true, idempotent: true });

  const wavPath = new File(dir, fileName).uri;
  writeMonoPcm16Wav(samples, SAMPLE_RATE, wavPath);
  writeLayerPeaksSidecar(dir, layerId, peaks);

  const manifest = new File(dir, 'manifest.json');
  const toWrite: Memo = {
    ...memo,
    layers: memo.layers.map((layer) => {
      const { waveformPeaks: _peaks, ...rest } = layer;
      return rest;
    }),
  };
  manifest.write(JSON.stringify(toWrite, null, 2));

  notifyMemoUpdate(memo);
  notifyLibraryChanged({ reason: 'tour-demo-created', memoId: memo.id });
  return memo;
}

export async function destroyTourDemoMemo(memoId: string): Promise<void> {
  const active = getMemoDir(memoId);
  if (active.exists) {
    active.delete();
  }
  const trash = getTrashMemoDir(memoId);
  if (trash.exists) {
    trash.delete();
  }
  notifyLibraryChanged({ reason: 'tour-demo-cleanup', memoId });
}

export function isTourDemoTitle(title: string): boolean {
  return title === TOUR_DEMO_TITLE;
}
