import { describe, expect, it } from "vitest";
import {
  correctedBitrate,
  MAX_VIDEO_BITRATE,
  videoBitrateFor,
} from "./bitrate";

const MB = 1_000_000;

describe("videoBitrateFor", () => {
  it.each([19, 48])("keeps a one-minute clip under %i MB", (limit) => {
    const audioBitrate = 128_000;
    const video = videoBitrateFor({
      maxBytes: limit * MB,
      durationSeconds: 60,
      audioBitrate,
    });
    const totalBytes = ((video + audioBitrate) * 60) / 8;
    expect(totalBytes).toBeLessThan(limit * MB);
    expect(totalBytes).toBeGreaterThan(limit * MB * 0.9);
  });

  it("caps the bitrate for short clips", () => {
    expect(
      videoBitrateFor({
        maxBytes: 48 * MB,
        durationSeconds: 5,
        audioBitrate: 0,
      }),
    ).toBe(MAX_VIDEO_BITRATE);
  });

  it("rejects a clip that cannot fit", () => {
    expect(() =>
      videoBitrateFor({
        maxBytes: MB,
        durationSeconds: 3600,
        audioBitrate: 128_000,
      }),
    ).toThrow(RangeError);
  });

  it("rejects an empty clip", () => {
    expect(() =>
      videoBitrateFor({ maxBytes: MB, durationSeconds: 0, audioBitrate: 0 }),
    ).toThrow(RangeError);
  });
});

describe("correctedBitrate", () => {
  it("brings an export that came out twice too big under the limit", () => {
    const bitrate = correctedBitrate({
      bitrate: 6_000_000,
      actualBytes: 96 * MB,
      maxBytes: 48 * MB,
    });
    const nextBytes = 96 * MB * (bitrate / 6_000_000);
    expect(nextBytes).toBeLessThan(48 * MB);
    expect(nextBytes).toBeGreaterThan(48 * MB * 0.9);
  });
});
