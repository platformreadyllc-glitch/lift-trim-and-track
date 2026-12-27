import { BlobSource, Input, MP4, QTFF } from "mediabunny";
import type { FrameSize } from "../core/frameSize";

export interface VideoInfo {
  readonly bytes: number;
  readonly durationSeconds: number;
  /** Size as displayed, after rotation. */
  readonly size: FrameSize;
  readonly averageFps: number;
  readonly videoCodec: string;
  readonly isHdr: boolean;
  /** Null when the video has no sound. */
  readonly audioCodec: string | null;
}

/** Opens a phone recording. Dispose of the input when finished with it. */
export function openVideo(file: Blob): Input {
  return new Input({ source: new BlobSource(file), formats: [MP4, QTFF] });
}

export async function inspectVideo(file: Blob): Promise<VideoInfo> {
  const input = openVideo(file);
  try {
    const video = await input.getPrimaryVideoTrack();
    if (!video) {
      throw new Error("This file has no video track");
    }
    const audio = await input.getPrimaryAudioTrack();
    const frameRate = await video.computeFrameRateMetrics();
    return {
      bytes: file.size,
      durationSeconds: await input.computeDuration(),
      size: {
        width: await video.getDisplayWidth(),
        height: await video.getDisplayHeight(),
      },
      averageFps: frameRate.averageFrameRate,
      videoCodec: (await video.getCodecParameterString()) ?? "unknown",
      isHdr: await video.hasHighDynamicRange(),
      audioCodec: audio
        ? ((await audio.getCodecParameterString()) ?? "unknown")
        : null,
    };
  } finally {
    input.dispose();
  }
}
