import {
  BufferTarget,
  Conversion,
  Mp4OutputFormat,
  Output,
  Quality,
} from "mediabunny";
import type { FrameSize } from "../core/frameSize";
import type { TimeRange } from "../core/trimRange";
import { openVideo } from "./inspectVideo";

export interface ExportSettings {
  readonly range: TimeRange;
  readonly size: FrameSize;
  /** Bits per second. */
  readonly videoBitrate: number;
  /** Bits per second. Zero when the video has no sound. */
  readonly audioBitrate: number;
  /** Called with the finished share of the work, from 0 to 1. */
  readonly onProgress: (progress: number) => void;
}

/** Re-encodes part of a video as an H.264 MP4. The original is only read. */
export async function exportClip(
  file: Blob,
  { range, size, videoBitrate, audioBitrate, onProgress }: ExportSettings,
): Promise<Blob> {
  const input = openVideo(file);
  try {
    const target = new BufferTarget();
    const conversion = await Conversion.init({
      input,
      output: new Output({ format: new Mp4OutputFormat(), target }),
      tracks: "primary",
      trim: range,
      copy: false,
      video: {
        ...size,
        fit: "contain",
        codec: "avc",
        quality: new Quality({ bitrate: videoBitrate }),
      },
      audio:
        audioBitrate > 0
          ? { quality: new Quality({ bitrate: audioBitrate }) }
          : {},
      // Phone recordings can carry a location, which must not be shared.
      tags: {},
      showWarnings: false,
    });
    // Fail rather than quietly export a clip without its picture or sound.
    if (!conversion.isValid || conversion.discardedTracks.length > 0) {
      const reasons = conversion.discardedTracks.map(
        ({ track, reason }) => `${track.type}: ${reason}`,
      );
      throw new Error(`This browser cannot export it (${reasons.join(", ")})`);
    }
    conversion.onProgress = onProgress;
    await conversion.execute();
    if (!target.buffer) {
      throw new Error("The export produced no data");
    }
    return new Blob([target.buffer], { type: "video/mp4" });
  } finally {
    input.dispose();
  }
}
