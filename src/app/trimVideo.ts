import { correctedBitrate, videoBitrateFor } from "../core/bitrate";
import { limitTo1080p } from "../core/frameSize";
import { clampRange, type TimeRange } from "../core/trimRange";
import { exportClip } from "../media/exportClip";
import { inspectVideo, type VideoInfo } from "../media/inspectVideo";

export const MAX_EXPORT_BYTES = 48_000_000;
const AUDIO_BITRATE = 128_000;

export interface ExportAttempt {
  readonly videoBitrate: number;
  readonly bytes: number;
}

export interface TrimResult {
  readonly file: File;
  readonly info: VideoInfo;
  readonly range: TimeRange;
  /** More than one when the encoder overshot the size limit. */
  readonly attempts: readonly ExportAttempt[];
  readonly exportSeconds: number;
}

/** Trims a video and re-encodes it to fit the export size limit. */
export async function trimVideo(
  original: File,
  source: VideoInfo,
  requestedRange: TimeRange,
  onProgress: (progress: number) => void,
): Promise<TrimResult> {
  const range = clampRange(requestedRange, source.durationSeconds);
  const audioBitrate = source.audioCodec ? AUDIO_BITRATE : 0;
  const firstBitrate = videoBitrateFor({
    maxBytes: MAX_EXPORT_BYTES,
    durationSeconds: range.end - range.start,
    audioBitrate,
  });

  const startedAt = performance.now();
  const attempts: ExportAttempt[] = [];
  const exportAt = async (videoBitrate: number) => {
    const clip = await exportClip(original, {
      range,
      size: limitTo1080p(source.size),
      videoBitrate,
      audioBitrate,
      onProgress,
    });
    attempts.push({ videoBitrate, bytes: clip.size });
    return clip;
  };

  // Encoders treat the bitrate as a goal. Some miss it by 2x at 60 fps.
  let clip = await exportAt(firstBitrate);
  if (clip.size > MAX_EXPORT_BYTES) {
    clip = await exportAt(
      correctedBitrate({
        bitrate: firstBitrate,
        actualBytes: clip.size,
        maxBytes: MAX_EXPORT_BYTES,
      }),
    );
  }
  const exportSeconds = (performance.now() - startedAt) / 1000;

  const name = `${original.name.replace(/\.[^.]+$/, "")}_trimmed.mp4`;
  const file = new File([clip], name, { type: clip.type });
  return {
    file,
    info: await inspectVideo(file),
    range,
    attempts,
    exportSeconds,
  };
}
