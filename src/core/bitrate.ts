const BITS_PER_BYTE = 8;

/** Share of the file kept free for container data and encoder overshoot. */
const SAFETY_MARGIN = 0.05;

/** Beyond this, extra bits add little at 1080p. */
export const MAX_VIDEO_BITRATE = 12_000_000;

export interface SizeBudget {
  readonly maxBytes: number;
  readonly durationSeconds: number;
  /** Zero when the clip is muted. */
  readonly audioBitrate: number;
}

/** Picks the video bitrate, in bits per second, that fits a clip in its budget. */
export function videoBitrateFor({
  maxBytes,
  durationSeconds,
  audioBitrate,
}: SizeBudget): number {
  if (durationSeconds <= 0) {
    throw new RangeError("Duration must be positive");
  }
  const usableBits = maxBytes * BITS_PER_BYTE * (1 - SAFETY_MARGIN);
  const videoBitrate = Math.floor(usableBits / durationSeconds - audioBitrate);
  if (videoBitrate <= 0) {
    throw new RangeError("The clip is too long to fit the size limit");
  }
  return Math.min(videoBitrate, MAX_VIDEO_BITRATE);
}

/** Lowers the bitrate after an encoder overshot the limit with it. */
export function correctedBitrate({
  bitrate,
  actualBytes,
  maxBytes,
}: {
  readonly bitrate: number;
  readonly actualBytes: number;
  readonly maxBytes: number;
}): number {
  return Math.floor((bitrate * maxBytes * (1 - SAFETY_MARGIN)) / actualBytes);
}
