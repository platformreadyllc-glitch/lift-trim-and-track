import { createRequire } from "node:module";
import type { Page } from "@playwright/test";

const require = createRequire(import.meta.url);

/** Makes a short MP4 inside the browser, so no footage is committed. */
export async function generateVideo(
  page: Page,
  seconds: number,
  { sound = true } = {},
): Promise<Buffer> {
  // Encoding needs a secure page, which about:blank is not.
  await page.goto("./");
  await page.addScriptTag({
    path: require
      .resolve("mediabunny")
      .replace(/dist.*$/, "dist/bundles/mediabunny.cjs"),
  });
  const base64 = await page.evaluate(
    async ({ duration, sound }) => {
      const media = (
        globalThis as unknown as { Mediabunny: typeof import("mediabunny") }
      ).Mediabunny;
      const canvas = new OffscreenCanvas(640, 360);
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("No canvas context");
      }
      const target = new media.BufferTarget();
      const output = new media.Output({
        format: new media.Mp4OutputFormat(),
        target,
      });
      const video = new media.CanvasSource(canvas, {
        codec: "avc",
        quality: media.QUALITY_LOW,
      });
      const audio = new media.AudioBufferSource({
        codec: "opus",
        quality: media.QUALITY_LOW,
      });
      output.addVideoTrack(video);
      if (sound) {
        output.addAudioTrack(audio);
      }
      await output.start();
      if (sound) {
        await audio.add(
          new AudioBuffer({
            length: duration * 48_000,
            sampleRate: 48_000,
            numberOfChannels: 1,
          }),
        );
      }
      const fps = 30;
      for (let frame = 0; frame < duration * fps; frame++) {
        context.fillStyle = "black";
        context.fillRect(0, 0, 640, 360);
        context.fillStyle = "white";
        context.fillRect(280, 140 + 100 * Math.sin(frame / 10), 80, 80);
        await video.add(frame / fps, 1 / fps);
      }
      await output.finalize();
      let binary = "";
      for (const byte of new Uint8Array(target.buffer as ArrayBuffer)) {
        binary += String.fromCharCode(byte);
      }
      return btoa(binary);
    },
    { duration: seconds, sound },
  );
  return Buffer.from(base64, "base64");
}
