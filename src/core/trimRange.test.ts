import { describe, expect, it } from "vitest";
import { padRange } from "./trimRange";

describe("padRange", () => {
  it("adds two seconds on each side by default", () => {
    expect(padRange({ start: 10, end: 40 }, 60)).toEqual({ start: 8, end: 42 });
  });

  it("uses custom padding", () => {
    expect(padRange({ start: 10, end: 40 }, 60, 5)).toEqual({
      start: 5,
      end: 45,
    });
  });

  it("stays inside the recording", () => {
    expect(padRange({ start: 1, end: 59 }, 60)).toEqual({ start: 0, end: 60 });
  });

  it.each([
    { start: 20, end: 20 },
    { start: -1, end: 20 },
    { start: 10, end: 61 },
  ])("rejects the invalid set $start-$end", (set) => {
    expect(() => padRange(set, 60)).toThrow(RangeError);
  });

  it("rejects negative padding", () => {
    expect(() => padRange({ start: 10, end: 40 }, 60, -1)).toThrow(RangeError);
  });
});
