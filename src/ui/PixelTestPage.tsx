import { type ChangeEvent, useState } from "react";
import { findSet } from "../app/findSet";
import { describeTest, type PixelTest } from "../app/testReport";
import { trimVideo } from "../app/trimVideo";
import { padRange } from "../core/trimRange";
import { downloadFile, shareFile } from "../media/deliverFile";
import { inspectVideo } from "../media/inspectVideo";

const EMPTY_TEST: PixelTest = {
  source: null,
  detection: null,
  result: null,
  error: null,
  delivery: null,
};

const BUTTON =
  "rounded-lg bg-blue-600 px-4 py-3 font-medium disabled:opacity-40";
const FIELD = "mt-1 block w-full rounded-lg bg-neutral-800 p-3";

/** Proves that set detection, trimming and sharing work on a real phone. */
export function PixelTestPage() {
  const [original, setOriginal] = useState<File | null>(null);
  const [start, setStart] = useState("2");
  const [end, setEnd] = useState("62");
  const [test, setTest] = useState<PixelTest>(EMPTY_TEST);
  const [status, setStatus] = useState<string | null>(null);
  const isBusy = status !== null;

  /** Runs one step, showing its status and recording any failure. */
  async function run(
    label: string,
    step: () => Promise<Partial<PixelTest>>,
  ): Promise<void> {
    setStatus(label);
    setTest((current) => ({ ...current, error: null }));
    try {
      const update = await step();
      setTest((current) => ({ ...current, ...update }));
    } catch (error) {
      setTest((current) => ({ ...current, error: `${label} ${error}` }));
    } finally {
      setStatus(null);
    }
  }

  async function pick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    setOriginal(file);
    setTest(EMPTY_TEST);
    await run("Reading video...", async () => ({
      source: await inspectVideo(file),
    }));
  }

  async function find() {
    const { source } = test;
    if (!original || !source) {
      return;
    }
    await run("Finding set...", async () => {
      const wakeLock = await keepScreenOn();
      try {
        const startedAt = performance.now();
        const set = await findSet(
          original,
          source.durationSeconds,
          (progress) =>
            setStatus(`Finding set... ${Math.round(progress * 100)}%`),
        );
        const seconds = (performance.now() - startedAt) / 1000;
        if (set) {
          const range = padRange(set.range, source.durationSeconds);
          setStart(range.start.toFixed(1));
          setEnd(range.end.toFixed(1));
        }
        return { detection: { set, seconds } };
      } finally {
        await wakeLock?.release();
      }
    });
  }

  async function trim() {
    const { source, detection } = test;
    if (!original || !source) {
      return;
    }
    setTest({ ...EMPTY_TEST, source, detection });
    await run("Exporting...", async () => {
      const wakeLock = await keepScreenOn();
      try {
        const range = {
          start: Number.parseFloat(start),
          end: Number.parseFloat(end),
        };
        const result = await trimVideo(original, source, range, (progress) =>
          setStatus(`Exporting... ${Math.round(progress * 100)}%`),
        );
        return { result };
      } finally {
        await wakeLock?.release();
      }
    });
  }

  const { result } = test;
  return (
    <main className="mx-auto min-h-dvh max-w-xl space-y-5 bg-neutral-950 p-6 text-neutral-50">
      <header>
        <h1 className="font-semibold text-2xl">Lift Trim and Track</h1>
        <p className="mt-2 text-neutral-300">
          Phone test: pick a video, find the set, trim it, then share it. Your
          original is never changed.
        </p>
      </header>

      <label className="block">
        Video
        <input
          type="file"
          accept="video/*"
          className={FIELD}
          disabled={isBusy}
          onChange={pick}
        />
      </label>

      <button
        type="button"
        className={BUTTON}
        disabled={isBusy || !test.source}
        onClick={find}
      >
        Find set
      </button>

      <div className="grid grid-cols-2 gap-4">
        <label>
          Start (seconds)
          <input
            type="number"
            min="0"
            step="any"
            className={FIELD}
            value={start}
            disabled={isBusy}
            onChange={(event) => setStart(event.target.value)}
          />
        </label>
        <label>
          End (seconds)
          <input
            type="number"
            min="0"
            step="any"
            className={FIELD}
            value={end}
            disabled={isBusy}
            onChange={(event) => setEnd(event.target.value)}
          />
        </label>
      </div>

      <button
        type="button"
        className={BUTTON}
        disabled={isBusy || !test.source}
        onClick={trim}
      >
        Trim and export
      </button>
      <p role="status">{status}</p>

      {result && (
        <div className="flex gap-3">
          <button
            type="button"
            className={BUTTON}
            disabled={isBusy}
            onClick={() =>
              run("Sharing...", async () => {
                await shareFile(result.file);
                return { delivery: "shared" };
              })
            }
          >
            Share
          </button>
          <button
            type="button"
            className={BUTTON}
            disabled={isBusy}
            onClick={() => downloadFile(result.file)}
          >
            Download
          </button>
        </div>
      )}

      {(test.source || test.error) && (
        <TestReport text={describeTest(test, navigator.userAgent)} />
      )}
    </main>
  );
}

function TestReport({ text }: { readonly text: string }) {
  const [copied, setCopied] = useState<string | null>(null);

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(text);
  }

  return (
    <section aria-label="Test report" className="space-y-3">
      <pre className="whitespace-pre-wrap rounded-lg bg-neutral-900 p-4 text-sm">
        {text}
      </pre>
      <button type="button" className={BUTTON} onClick={copy}>
        {copied === text ? "Copied" : "Copy report"}
      </button>
    </section>
  );
}

/** Android may slow or stop an export when the screen turns off. */
async function keepScreenOn(): Promise<WakeLockSentinel | null> {
  try {
    return await navigator.wakeLock.request("screen");
  } catch {
    return null; // The export still works while the screen stays on.
  }
}
