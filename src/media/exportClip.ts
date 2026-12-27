import {
  BufferTarget,
  Conversion,
  type Input,
  type InputVideoTrack,
  Mp4OutputFormat,
  Output,
  Quality,
  VideoSampleSink,
  VideoSampleSource,
} from "mediabunny";
import type { FrameSize } from "../core/frameSize";
import type { TimeRange } from "../core/trimRange";
import { openVideo } from "./inspectVideo";

export interface ExportSettings {
  readonly range: TimeRange;
  readonly size: FrameSize;
  /** Tells the encoder how to spread the bitrate. Frames are not retimed. */
  readonly averageFps: number;
  /** Bits per second. */
  readonly videoBitrate: number;
  /** Bits per second. Zero when the video has no sound. */
  readonly audioBitrate: number;
  /** Called with the finished share of the work, from 0 to 1. */
  readonly onProgress: (progress: number) => void;
}

/**
 * Re-encodes part of a video as an H.264 MP4. The original is only read, and
 * its metadata, which can include a location, is left out.
 */
export async function exportClip(
  file: Blob,
  settings: ExportSettings,
): Promise<Blob> {
  const input = openVideo(file);
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat(), target });
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !(await track.canDecode())) {
      throw new Error("This browser cannot read the video track");
    }
    const videoSource = await addVideoTrack(output, track, settings);
    const audio =
      settings.audioBitrate > 0
        ? await prepareAudio(input, output, settings)
        : null;

    await output.start();
    await Promise.all([
      copyFrames(track, videoSource, settings),
      audio?.execute(),
    ]);
    await output.finalize();
  } catch (error) {
    await output.cancel();
    throw error;
  } finally {
    input.dispose();
  }
  if (!target.buffer) {
    throw new Error("The export produced no data");
  }
  return new Blob([target.buffer], { type: "video/mp4" });
}

async function addVideoTrack(
  output: Output,
  track: InputVideoTrack,
  { size, averageFps, videoBitrate }: ExportSettings,
): Promise<VideoSampleSource> {
  const isResized =
    size.width !== (await track.getDisplayWidth()) ||
    size.height !== (await track.getDisplayHeight());
  // Redrawing is slower, so only do it to resize or to convert HDR.
  const isRedrawn = isResized || (await track.hasHighDynamicRange());

  const source = new VideoSampleSource({
    codec: "avc",
    quality: new Quality({ bitrate: videoBitrate }),
    transform: isRedrawn ? { ...size, fit: "contain", force: true } : {},
    // Encoders assume 30 fps without this, doubling the size of 60 fps clips.
    // Mediabunny's own frameRate option would move frames onto a fixed grid.
    onEncoderConfig: (config) => {
      config.framerate = averageFps;
    },
  });
  // Redrawn frames are already upright. Others keep the rotation as metadata.
  output.addVideoTrack(
    source,
    isRedrawn
      ? {}
      : { rotation: await track.getRotation(), flip: await track.getFlip() },
  );
  return source;
}

async function prepareAudio(
  input: Input,
  output: Output,
  { range, audioBitrate }: ExportSettings,
): Promise<Conversion> {
  const conversion = await Conversion.init({
    input,
    output,
    composable: true,
    tracks: "primary",
    trim: range,
    copy: false,
    video: { discard: true },
    audio: { quality: new Quality({ bitrate: audioBitrate }) },
    showWarnings: false,
  });
  // Fail rather than quietly export a clip without its sound.
  const lost = conversion.discardedTracks.find(
    ({ reason }) => reason !== "discarded_by_user",
  );
  if (lost) {
    throw new Error(`This browser cannot export the sound (${lost.reason})`);
  }
  return conversion;
}

/** Encodes the frames in the range, keeping their real timing. */
async function copyFrames(
  track: InputVideoTrack,
  source: VideoSampleSource,
  { range, onProgress }: ExportSettings,
): Promise<void> {
  const frames = new VideoSampleSink(track).samples(range.start, range.end);
  for await (const frame of frames) {
    try {
      // The first and last frames can reach past the ends of the range.
      const start = Math.max(range.start, frame.timestamp);
      const end = Math.min(range.end, frame.timestamp + frame.duration);
      if (end <= start) {
        continue;
      }
      frame.setTimestamp(start - range.start);
      frame.setDuration(end - start);
      await source.add(frame);
      onProgress((end - range.start) / (range.end - range.start));
    } finally {
      frame.close();
    }
  }
  source.close();
}
