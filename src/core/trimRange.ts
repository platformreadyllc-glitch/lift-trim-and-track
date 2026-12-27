/** A span of video time, in seconds from the start of the recording. */
export interface TimeRange {
  readonly start: number;
  readonly end: number;
}

export const DEFAULT_PADDING_SECONDS = 2;

/** Widens a detected set by the padding, without leaving the recording. */
export function padRange(
  set: TimeRange,
  videoDuration: number,
  padding: number = DEFAULT_PADDING_SECONDS,
): TimeRange {
  if (set.start < 0 || set.end <= set.start || set.end > videoDuration) {
    throw new RangeError("The set must be a non-empty range inside the video");
  }
  if (padding < 0) {
    throw new RangeError("Padding cannot be negative");
  }
  return {
    start: Math.max(0, set.start - padding),
    end: Math.min(videoDuration, set.end + padding),
  };
}
