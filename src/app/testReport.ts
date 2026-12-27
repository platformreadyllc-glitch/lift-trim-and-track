import type { VideoInfo } from "../media/inspectVideo";
import { MAX_EXPORT_BYTES, type TrimResult } from "./trimVideo";

export interface PixelTest {
  readonly source: VideoInfo | null;
  readonly result: TrimResult | null;
  readonly error: string | null;
  readonly delivery: string | null;
}

/** Describes a test run as text that can be copied off the phone. */
export function describeTest(
  { source, result, error, delivery }: PixelTest,
  browser: string,
): string {
  const lines = [`Browser: ${browser}`];
  if (source) {
    lines.push(`Original: ${describeVideo(source)}`);
  }
  if (result) {
    const { range, info, exportSeconds, attempts } = result;
    const clipSeconds = range.end - range.start;
    lines.push(
      `Trim: ${range.start.toFixed(2)}-${range.end.toFixed(2)} s`,
      `Export: ${describeVideo(info)}`,
      ...attempts.map(
        ({ videoBitrate, bytes }, index) =>
          `Attempt ${index + 1}: asked for ${(videoBitrate / 1e6).toFixed(1)} Mbps, got ${(bytes / 1e6).toFixed(1)} MB`,
      ),
      `Export time: ${exportSeconds.toFixed(1)} s (${(clipSeconds / exportSeconds).toFixed(1)}x real time)`,
      `Fits ${MAX_EXPORT_BYTES / 1e6} MB: ${info.bytes <= MAX_EXPORT_BYTES ? "yes" : "NO"}`,
    );
  }
  if (delivery) {
    lines.push(`Delivery: ${delivery}`);
  }
  if (error) {
    lines.push(`Error: ${error}`);
  }
  return lines.join("\n");
}

function describeVideo(video: VideoInfo): string {
  return [
    `${video.size.width}x${video.size.height}`,
    `${video.averageFps.toFixed(1)} fps`,
    `${video.durationSeconds.toFixed(2)} s`,
    `${(video.bytes / 1e6).toFixed(1)} MB`,
    video.videoCodec,
    video.isHdr ? "HDR" : "SDR",
    video.audioCodec ?? "no audio",
  ].join(", ");
}
