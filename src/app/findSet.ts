import {
  type DetectedSet,
  detectSet,
  type MotionSample,
} from "../core/detectSet";
import { type GrayFrame, verticalMotion } from "../core/verticalMotion";
import { readFrames } from "../media/readFrames";

/** Watches a whole video and finds the working set, or null if there is none. */
export async function findSet(
  file: Blob,
  durationSeconds: number,
  onProgress: (progress: number) => void,
): Promise<DetectedSet | null> {
  const motion: MotionSample[] = [];
  let previous: GrayFrame | null = null;
  for await (const frame of readFrames(file)) {
    if (previous) {
      motion.push({ time: frame.time, speed: verticalMotion(previous, frame) });
    }
    previous = frame;
    onProgress(Math.min(1, frame.time / durationSeconds));
  }
  return detectSet(motion);
}
