import { describe, expect, it } from "vitest";
import { limitTo1080p } from "./frameSize";

describe("limitTo1080p", () => {
  it.each([
    { width: 1920, height: 1080 },
    { width: 1080, height: 1920 },
    { width: 1280, height: 720 },
  ])("leaves $width x $height alone", (size) => {
    expect(limitTo1080p(size)).toEqual(size);
  });

  it("shrinks 4K in either orientation", () => {
    expect(limitTo1080p({ width: 3840, height: 2160 })).toEqual({
      width: 1920,
      height: 1080,
    });
    expect(limitTo1080p({ width: 2160, height: 3840 })).toEqual({
      width: 1080,
      height: 1920,
    });
  });

  it("returns even dimensions, which H.264 needs", () => {
    expect(limitTo1080p({ width: 607, height: 1081 })).toEqual({
      width: 606,
      height: 1080,
    });
  });
});
