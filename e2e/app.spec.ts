import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { BufferSource, Input, MP4 } from "mediabunny";
import { generateVideo } from "./generateVideo";

test("trims a video to the chosen times and downloads it", async ({ page }) => {
  const original = await generateVideo(page, 6);
  await page.goto("./");
  await page.getByLabel("Video").setInputFiles({
    name: "squat.mp4",
    mimeType: "video/mp4",
    buffer: original,
  });
  await page.getByLabel("Start").fill("1");
  await page.getByLabel("End").fill("4");
  await page.getByRole("button", { name: "Trim and export" }).click();

  const report = page.getByRole("region", { name: "Test report" });
  await expect(report).toContainText("Fits 48 MB: yes", { timeout: 20_000 });

  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("squat_trimmed.mp4");

  const clip = new Input({
    source: new BufferSource(await readFile(await download.path())),
    formats: [MP4],
  });
  const video = await clip.getPrimaryVideoTrack();
  expect(await video?.getCodec()).toBe("avc");
  expect(await clip.getPrimaryAudioTrack()).not.toBeNull();
  expect(Math.abs((await clip.computeDuration()) - 3)).toBeLessThan(0.1);
});

test("shares the exported clip", async ({ page }) => {
  // The real share sheet belongs to Android, so record what it would receive.
  await page.addInitScript(() => {
    navigator.canShare = () => true;
    navigator.share = async (data) => {
      document.title = `shared ${data?.files?.[0]?.name}`;
    };
  });
  const original = await generateVideo(page, 3);
  await page.goto("./");
  await page.getByLabel("Video").setInputFiles({
    name: "bench.mp4",
    mimeType: "video/mp4",
    buffer: original,
  });
  await page.getByRole("button", { name: "Trim and export" }).click();
  await page.getByRole("button", { name: "Share" }).click({ timeout: 20_000 });
  await expect(page).toHaveTitle("shared bench_trimmed.mp4");
});

test("explains a file it cannot read", async ({ page }) => {
  await page.goto("./");
  await page.getByLabel("Video").setInputFiles({
    name: "broken.mp4",
    mimeType: "video/mp4",
    buffer: Buffer.from("not a video"),
  });
  await expect(page.getByRole("region", { name: "Test report" })).toContainText(
    "Error: Reading video...",
  );
});

test("exports a video that has no sound", async ({ page }) => {
  const original = await generateVideo(page, 3, { sound: false });
  await page.goto("./");
  await page.getByLabel("Video").setInputFiles({
    name: "silent.mp4",
    mimeType: "video/mp4",
    buffer: original,
  });
  await page.getByRole("button", { name: "Trim and export" }).click();
  await expect(page.getByRole("region", { name: "Test report" })).toContainText(
    "Fits 48 MB: yes",
    { timeout: 20_000 },
  );
});
