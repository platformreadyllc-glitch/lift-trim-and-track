import { describe, expect, it } from "vitest";
import { type GrayFrame, verticalMotion } from "./verticalMotion";

/** A soft-edged bright square on a dark background. */
function frameWithSquare(time: number, left: number, top: number): GrayFrame {
  const width = 40;
  const height = 60;
  const pixels = new Uint8Array(width * height);
  const coverage = (position: number, start: number) =>
    Math.max(0, Math.min(1, 1 - (Math.abs(position - start - 6) - 5) / 4));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      pixels[y * width + x] = 200 * coverage(x, left) * coverage(y, top);
    }
  }
  return { time, width, height, pixels };
}

describe("verticalMotion", () => {
  it("is zero when nothing moves", () => {
    const motion = verticalMotion(
      frameWithSquare(0, 10, 20),
      frameWithSquare(0.1, 10, 20),
    );
    expect(motion).toBe(0);
  });

  it("is positive when something rises and negative when it drops", () => {
    const low = frameWithSquare(0, 10, 21);
    const high = frameWithSquare(0.1, 10, 20);
    expect(verticalMotion(low, high)).toBeGreaterThan(0);
    expect(
      verticalMotion({ ...high, time: 0 }, { ...low, time: 0.1 }),
    ).toBeLessThan(0);
  });

  it("ignores sideways movement", () => {
    const start = frameWithSquare(0, 10, 20);
    const sideways = verticalMotion(start, frameWithSquare(0.1, 11, 20));
    const down = verticalMotion(start, frameWithSquare(0.1, 10, 21));
    expect(Math.abs(sideways)).toBeLessThan(Math.abs(down) / 20);
  });

  it("is a speed, so it uses the real time between frames", () => {
    const low = frameWithSquare(0, 10, 21);
    const quick = verticalMotion(low, frameWithSquare(0.1, 10, 20));
    const slow = verticalMotion(low, frameWithSquare(0.2, 10, 20));
    expect(quick).toBeCloseTo(slow * 2);
  });

  it("rejects frames that cannot be compared", () => {
    const frame = frameWithSquare(1, 10, 20);
    expect(() => verticalMotion(frame, frame)).toThrow(RangeError);
    expect(() =>
      verticalMotion(frame, { ...frame, time: 2, width: 20, height: 120 }),
    ).toThrow(RangeError);
  });
});
