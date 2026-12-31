import type { TimeRange } from "./trimRange";

/** Vertical speed of the picture at one moment: see `verticalMotion`. */
export interface MotionSample {
  readonly time: number;
  readonly speed: number;
}

export interface DetectedSet {
  /** From the start of the first rep to the end of the last, unpadded. */
  readonly range: TimeRange;
  readonly reps: number;
}

/** One uninterrupted movement up or down. */
interface Stroke {
  readonly start: number;
  readonly end: number;
  /** Distance moved: positive is up. */
  readonly rise: number;
}

const SMOOTHING_SECONDS = 0.5;
/** Slower movement counts as standing still. */
const STILL_SPEED = 0.009;
/** Shorter strokes are fidgeting. */
const MIN_STROKE = 0.03;
/** The longest pause within a set, such as breathing between heavy reps. */
const MAX_REST_SECONDS = 6;
/** How many times longer or shorter a stroke can be than its counterparts. */
const REP_TOLERANCE = 2;
const UP_DOWN_TOLERANCE = 4;
/** The longest a bar can stop at a sticking point within one stroke. */
const MAX_STALL_SECONDS = 1.5;
/** How far from the usual size, as a fraction, marks a leftover stroke. */
const LEFTOVER_MISFIT = 0.2;

/**
 * Finds the working set: the longest run of alternating up and down strokes.
 * Returns null when nothing in the video looks like a rep.
 */
export function detectSet(
  samples: readonly MotionSample[],
): DetectedSet | null {
  const strokes = findStrokes(smooth(samples)).filter(
    ({ rise }) => Math.abs(rise) >= MIN_STROKE,
  );
  let best: Stroke[] = [];
  for (let i = 0; i < strokes.length; i++) {
    const run = runOfReps(strokes.slice(i));
    if (score(run) > score(best)) {
      best = run;
    }
  }
  // Only now, or a run shifted by half a rep could beat the real set.
  const set = withoutLeftover(best);
  const first = set[0];
  const last = set.at(-1);
  if (!first || !last || set.length < 2) {
    return null;
  }
  return {
    range: { start: first.start, end: last.end },
    reps: Math.floor(set.length / 2),
  };
}

/** Prefers many reps, and full reps over fidgeting. */
function score(run: readonly Stroke[]): number {
  const distance = run.reduce((sum, { rise }) => sum + Math.abs(rise), 0);
  return Math.floor(run.length / 2) * distance;
}

/** Follows alternating strokes of a steady size, from the first one given. */
function runOfReps(strokes: readonly Stroke[]): Stroke[] {
  const run = strokes.slice(0, 1);
  // Part of a stroke, until more movement the same way completes it.
  let partial: Stroke | null = null;
  for (const stroke of strokes.slice(1)) {
    const last = run.at(-1);
    if (!last || stroke.start - last.end > MAX_REST_SECONDS) {
      break;
    }
    if (Math.sign(stroke.rise) === Math.sign(last.rise)) {
      partial = null;
      const earlier = run.slice(0, -1);
      if (earlier.length > 0 && isStall(last, stroke)) {
        const whole = join(last, stroke);
        if (compareToRun(whole, earlier) === "too big") {
          break;
        }
        run[run.length - 1] = whole;
      } else if (compareToRun(stroke, run) !== "too small") {
        break;
      }
      continue;
    }
    const whole: Stroke =
      partial && isStall(partial, stroke) ? join(partial, stroke) : stroke;
    const size = compareToRun(whole, run);
    if (size === "too big") {
      break;
    }
    if (size === "too small") {
      partial = whole;
    } else {
      run.push(whole);
      partial = null;
    }
  }
  return run;
}

/** Whether two strokes the same way are one rep with a sticking point. */
function isStall(before: Stroke, after: Stroke): boolean {
  return after.start - before.end <= MAX_STALL_SECONDS;
}

function join(before: Stroke, after: Stroke): Stroke {
  return {
    start: before.start,
    end: after.end,
    rise: before.rise + after.rise,
  };
}

/**
 * Compares a stroke with those going the same way, because a deadlift is often
 * lowered much faster than it is lifted, which measures as a shorter distance.
 */
function compareToRun(
  stroke: Stroke,
  run: readonly Stroke[],
): "too small" | "similar" | "too big" {
  const sameWay = run.filter(
    ({ rise }) => Math.sign(rise) === Math.sign(stroke.rise),
  );
  const isFirstOfItsKind = sameWay.length === 0;
  const expected = averageDistance(isFirstOfItsKind ? run : sameWay);
  const tolerance = isFirstOfItsKind ? UP_DOWN_TOLERANCE : REP_TOLERANCE;
  const distance = Math.abs(stroke.rise);
  if (distance < expected / tolerance) {
    return "too small";
  }
  return distance > expected * tolerance ? "too big" : "similar";
}

/** Drops a stroke with no partner from the end where it fits the set least. */
function withoutLeftover(run: readonly Stroke[]): readonly Stroke[] {
  if (run.length < 5 || run.length % 2 === 0) {
    return run;
  }
  // In an odd run the first and last strokes go the same way.
  const typical = averageDistance(
    run.slice(1, -1).filter((_, index) => index % 2 === 1),
  );
  const misfit = (stroke: Stroke | undefined) =>
    Math.abs(Math.abs(stroke?.rise ?? 0) / typical - 1);
  const atStart = misfit(run[0]);
  const atEnd = misfit(run.at(-1));
  if (Math.max(atStart, atEnd) < LEFTOVER_MISFIT) {
    return run; // Either could be a real rep, so keep both.
  }
  return atStart > atEnd ? run.slice(1) : run.slice(0, -1);
}

function averageDistance(strokes: readonly Stroke[]): number {
  const total = strokes.reduce((sum, { rise }) => sum + Math.abs(rise), 0);
  return total / strokes.length;
}

/** Averages each sample with its neighbours in time. */
function smooth(samples: readonly MotionSample[]): MotionSample[] {
  let from = 0;
  let to = 0;
  let sum = 0;
  return samples.map(({ time }) => {
    for (; to < samples.length; to++) {
      const next = samples[to];
      if (!next || next.time > time + SMOOTHING_SECONDS / 2) {
        break;
      }
      sum += next.speed;
    }
    for (; from < to; from++) {
      const oldest = samples[from];
      if (!oldest || oldest.time >= time - SMOOTHING_SECONDS / 2) {
        break;
      }
      sum -= oldest.speed;
    }
    return { time, speed: sum / (to - from) };
  });
}

/** Splits the motion wherever it stops or changes direction. */
function findStrokes(samples: readonly MotionSample[]): Stroke[] {
  const strokes: Stroke[] = [];
  let previousTime = samples[0]?.time ?? 0;
  let previousDirection = 0;
  for (const { time, speed } of samples) {
    const direction = Math.abs(speed) < STILL_SPEED ? 0 : Math.sign(speed);
    if (direction !== 0) {
      const step: Stroke = {
        start: previousTime,
        end: time,
        rise: speed * (time - previousTime),
      };
      const current = strokes.at(-1);
      if (current && direction === previousDirection) {
        strokes[strokes.length - 1] = join(current, step);
      } else {
        strokes.push(step);
      }
    }
    previousTime = time;
    previousDirection = direction;
  }
  return strokes;
}
