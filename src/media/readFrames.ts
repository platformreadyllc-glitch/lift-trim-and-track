import { VideoSampleSink } from "mediabunny";
import type { GrayFrame } from "../core/verticalMotion";
import { openVideo } from "./inspectVideo";

/** Small frames are quick to compare and hide camera noise. */
const LONG_SIDE_PIXELS = 128;
const FRAMES_PER_SECOND = 10;

/**
 * Reads small grayscale frames through a whole video, about ten a second. Each
 * has the time of the real frame, since phone frame rates vary.
 */
export async function* readFrames(file: Blob): AsyncGenerator<GrayFrame> {
  const input = openVideo(file);
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !(await track.canDecode())) {
      throw new Error("This browser cannot read the video track");
    }
    const displayWidth = await track.getDisplayWidth();
    const displayHeight = await track.getDisplayHeight();
    const scale = LONG_SIDE_PIXELS / Math.max(displayWidth, displayHeight);
    const width = Math.max(1, Math.round(displayWidth * scale));
    const height = Math.max(1, Math.round(displayHeight * scale));
    const context = new OffscreenCanvas(width, height).getContext("2d", {
      willReadFrequently: true,
    });
    if (!context) {
      throw new Error("This browser cannot draw video frames");
    }
    context.imageSmoothingQuality = "high";

    const times = timesUntil(await input.computeDuration());
    let previousTime = Number.NEGATIVE_INFINITY;
    for await (const sample of new VideoSampleSink(track).samplesAtTimestamps(
      times,
    )) {
      if (!sample) {
        continue;
      }
      const time = sample.timestamp;
      try {
        if (time <= previousTime) {
          continue; // A gap in the recording returns the same frame again.
        }
        sample.draw(context, 0, 0, width, height);
      } finally {
        sample.close();
      }
      previousTime = time;
      const { data } = context.getImageData(0, 0, width, height);
      yield { time, width, height, pixels: toGray(data) };
    }
  } finally {
    input.dispose();
  }
}

function* timesUntil(duration: number): Generator<number> {
  for (let i = 0; i / FRAMES_PER_SECOND < duration; i++) {
    yield i / FRAMES_PER_SECOND;
  }
}

function toGray(rgba: Uint8ClampedArray): Uint8Array {
  const gray = new Uint8Array(rgba.length / 4);
  for (let i = 0; i < gray.length; i++) {
    const red = rgba[i * 4] ?? 0;
    const green = rgba[i * 4 + 1] ?? 0;
    const blue = rgba[i * 4 + 2] ?? 0;
    gray[i] = 0.299 * red + 0.587 * green + 0.114 * blue;
  }
  return gray;
}
