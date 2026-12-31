import { describe, expect, it } from "vitest";
import { detectSet, type MotionSample } from "./detectSet";

/** One movement: seconds it takes, and distance risen (negative for down). */
type Move = readonly [seconds: number, rise: number];

/** Builds the motion of a video from moves, sampled ten times a second. */
function motionOf(moves: readonly Move[]): MotionSample[] {
  const samples: MotionSample[] = [];
  let moveStart = 0;
  for (const [seconds, rise] of moves) {
    const count = Math.round(seconds * 10);
    for (let i = 0; i < count; i++) {
      const progress = (i + 0.5) / count;
      samples.push({
        time: moveStart + progress * seconds,
        // Speeds up then slows down, covering the whole distance.
        speed: ((rise * Math.PI) / 2 / seconds) * Math.sin(Math.PI * progress),
      });
    }
    moveStart += seconds;
  }
  return samples;
}

function repeat(count: number, ...moves: Move[]): Move[] {
  return Array.from({ length: count }, () => moves).flat();
}

const SQUAT: Move[] = [
  [1.5, -0.3],
  [1.2, 0.25],
  [0.8, 0],
];

function expectRange(
  set: ReturnType<typeof detectSet>,
  start: number,
  end: number,
) {
  expect(set).not.toBeNull();
  expect(Math.abs((set?.range.start ?? 0) - start)).toBeLessThan(0.5);
  expect(Math.abs((set?.range.end ?? 0) - end)).toBeLessThan(0.5);
}

describe("detectSet", () => {
  it("finds nothing in a still video", () => {
    expect(detectSet(motionOf([[30, 0]]))).toBeNull();
    expect(detectSet([])).toBeNull();
  });

  it("finds the first to the last rep of a squat set", () => {
    const set = detectSet(motionOf([[20, 0], ...repeat(5, ...SQUAT), [10, 0]]));
    expectRange(set, 20, 36.7);
    expect(set?.reps).toBe(5);
  });

  it("ignores walking near the camera and small setup movements", () => {
    const set = detectSet(
      motionOf([
        [1, 1.2],
        [1, -1],
        [10, 0],
        [0.6, 0.05],
        [0.5, -0.04],
        [8, 0],
        ...repeat(3, ...SQUAT),
        [6, 0],
        [0.7, -0.06],
        [5, 0],
        [1.5, -0.7],
        [1, 1.4],
      ]),
    );
    expectRange(set, 21.1, 30.8);
    expect(set?.reps).toBe(3);
  });

  it("handles deadlifts, which start upwards and drop fast", () => {
    const deadlift: Move[] = [
      [2, 0.4],
      [0.8, -0.14],
      [0.5, 0],
    ];
    const set = detectSet(
      motionOf([
        [15, 0],
        [2, -0.25],
        [14, 0],
        ...repeat(4, ...deadlift),
        [9, 0],
      ]),
    );
    expectRange(set, 31, 43.7);
    expect(set?.reps).toBe(4);
  });

  it("keeps reps together when the lifter rests between them", () => {
    const heavySquat: Move[] = [
      [2, -0.3],
      [2.5, 0.25],
      [5, 0],
    ];
    const set = detectSet(motionOf([[10, 0], ...repeat(3, ...heavySquat)]));
    expectRange(set, 10, 33.5);
    expect(set?.reps).toBe(3);
  });

  it.each([
    [0.05, 0.2],
    [0.1, 0.12],
    [0.15, 0.13],
    [0.2, 0.06],
  ])("does not cut off a rep that stalls after rising %d", (before, after) => {
    const set = detectSet(
      motionOf([
        [10, 0],
        ...repeat(3, ...SQUAT),
        [1.5, -0.3],
        [0.8, before],
        [0.9, 0],
        [1.2, after],
        [10, 0],
      ]),
    );
    expectRange(set, 10, 24.9);
    expect(set?.reps).toBe(4);
  });

  it("leaves out a movement after the last rep that is only half a rep", () => {
    const set = detectSet(
      motionOf([[10, 0], ...repeat(4, ...SQUAT), [2, 0], [1.5, -0.2], [9, 0]]),
    );
    expectRange(set, 10, 23.2);
  });

  it("keeps the first rep when the lifter wobbles at the bottom", () => {
    const set = detectSet(
      motionOf([
        [10, 0],
        [1.5, -0.3],
        [0.8, 0],
        [0.5, -0.05],
        [1.2, 0.25],
        [0.8, 0],
        ...repeat(3, ...SQUAT),
      ]),
    );
    expectRange(set, 10, 24.5);
    expect(set?.reps).toBe(4);
  });

  it("keeps the first pull when the lifter stands up after a deadlift", () => {
    const set = detectSet(
      motionOf([
        [10, 0],
        ...repeat(4, [2, 0.35], [0.8, -0.15], [0.5, 0]),
        [2, 0.55],
        [9, 0],
      ]),
    );
    expectRange(set, 10, 22.7);
    expect(set?.reps).toBe(4);
  });
});
