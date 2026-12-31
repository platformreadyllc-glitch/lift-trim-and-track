/** A small grayscale picture taken from a video. */
export interface GrayFrame {
  /** Seconds from the start of the recording. */
  readonly time: number;
  readonly width: number;
  readonly height: number;
  /** Brightness from 0 to 255, row by row from the top left. */
  readonly pixels: Uint8Array;
}

/** Smaller brightness changes are treated as camera noise. */
const NOISE_LEVEL = 8;
/** Stops nearly flat areas from producing huge speeds. */
const FLAT_AREA_DAMPING = 25;

/**
 * Measures how fast things in the picture rise (positive) or drop (negative).
 *
 * Each changed pixel gives an estimate from its brightness change and the slope
 * of the picture around it (optical flow). The result is the average over the
 * whole picture, in pixels per second, so larger moving things count for more.
 */
export function verticalMotion(before: GrayFrame, after: GrayFrame): number {
  const { width, height } = before;
  if (after.width !== width || after.height !== height) {
    throw new RangeError("Frames must be the same size");
  }
  const seconds = after.time - before.time;
  if (!(seconds > 0)) {
    throw new RangeError("Frames must be in time order");
  }

  const brightness = (index: number) =>
    ((before.pixels[index] ?? 0) + (after.pixels[index] ?? 0)) / 2;
  let rise = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const index = y * width + x;
      const change = (after.pixels[index] ?? 0) - (before.pixels[index] ?? 0);
      if (Math.abs(change) < NOISE_LEVEL) {
        continue;
      }
      const slopeX = (brightness(index + 1) - brightness(index - 1)) / 2;
      const slopeY =
        (brightness(index + width) - brightness(index - width)) / 2;
      rise +=
        (change * slopeY) / (slopeX ** 2 + slopeY ** 2 + FLAT_AREA_DAMPING);
    }
  }
  return rise / (width * height) / seconds;
}
