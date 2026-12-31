import { createRequire } from "node:module";
import type { Page } from "@playwright/test";

const require = createRequire(import.meta.url);

/** Makes a short MP4 inside the browser, so no footage is committed. */
export async function generateVideo(
  page: Page,
  seconds: number,
  { sound = true, fps = 30, detailed = false, reps = 0 } = {},
): Promise<Buffer> {
  // Encoding needs a secure page, which about:blank is not.
  await page.goto("./");
  await page.addScriptTag({
    path: require
      .resolve("mediabunny")
      .replace(/dist.*$/, "dist/bundles/mediabunny.cjs"),
  });
  const base64 = await page.evaluate(
    async ({ duration, sound, fps, detailed, reps }) => {
      const media = (
        globalThis as unknown as { Mediabunny: typeof import("mediabunny") }
      ).Mediabunny;
      const canvas = new OffscreenCanvas(
        detailed ? 1920 : 640,
        detailed ? 1080 : 360,
      );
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
        quality: detailed ? media.QUALITY_HIGH : media.QUALITY_LOW,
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
      const noise = new OffscreenCanvas(160, 90);
      if (detailed) {
        const noiseContext = noise.getContext("2d");
        const pixels = new ImageData(160, 90);
        for (let i = 0; i < pixels.data.length; i++) {
          pixels.data[i] = i % 4 === 3 ? 255 : Math.random() * 255;
        }
        noiseContext?.putImageData(pixels, 0, 0);
      }
      for (let frame = 0; frame < duration * fps; frame++) {
        context.fillStyle = "black";
        context.fillRect(0, 0, 640, 360);
        context.fillStyle = "white";
        // With reps: rest 5 s, then drop and rise once every 3 s, then rest.
        const phase = Math.min(Math.max(frame / fps - 5, 0), reps * 3) / 3;
        const top =
          reps > 0
            ? 90 + 70 * (1 - Math.cos(2 * Math.PI * phase))
            : 140 + 100 * Math.sin(frame / 10);
        context.fillRect(280, top, 80, 80);
        if (detailed) {
          context.drawImage(noise, -(frame % 40), 0, 1960, 1080);
        }
        await video.add(frame / fps, 1 / fps);
      }
      await output.finalize();
      let binary = "";
      for (const byte of new Uint8Array(target.buffer as ArrayBuffer)) {
        binary += String.fromCharCode(byte);
      }
      return btoa(binary);
    },
    { duration: seconds, sound, fps, detailed, reps },
  );
  return Buffer.from(base64, "base64");
}
