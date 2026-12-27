export interface FrameSize {
  readonly width: number;
  readonly height: number;
}

const MAX_SHORT_SIDE = 1080;

/** Shrinks a frame to 1080p if it is larger, in either orientation. */
export function limitTo1080p({ width, height }: FrameSize): FrameSize {
  const scale = Math.min(1, MAX_SHORT_SIDE / Math.min(width, height));
  return { width: toEven(width * scale), height: toEven(height * scale) };
}

/** H.264 video needs even dimensions. */
function toEven(pixels: number): number {
  return Math.floor(pixels / 2) * 2;
}
