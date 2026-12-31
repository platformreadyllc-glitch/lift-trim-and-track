# Project brief

Agreed on 2026-12-27. Replaces the original planning brief.

## Problem

Trimming each lifting video by hand before sending it to a coach is slow.
Velocity data (bar speed per rep, velocity loss) would also help training,
without extra hardware.

## Scope

**v1: trim and export**

- Load a batch of existing videos from the phone.
- Detect the set: just before the first rep to just after the last, with
  2 seconds of padding on each side, adjustable in settings.
- Per-video "include setup and rerack" checkbox, off by default. When on, the
  clip runs from the start of the unrack, walkout or setup to the end of the
  rerack, if there is one.
- Review every video on a scrubber with draggable start and end handles, then
  export all.
- Export H.264 MP4 sized to a limit: 48 MB by default, 19 MB option. Fast trim
  (no re-encode) keeps original quality.
- Keep audio, with a mute option.
- Name files like `2026-12-27_squat_180kg_set2.mp4`. Lift and weight are optional
  entries; the set number counts up automatically.
- Share through the phone's share sheet (mainly Discord), or download.

**v2: bar velocity**

- Track the plate (450 mm) from a tap on the first frame. Fit an ellipse and
  use its major axis as the scale, re-measured every frame.
- Per-rep mean concentric velocity (MCV), bar path and velocity loss:
  `(best MCV - last MCV) / best MCV`.

**Later:** overlays on exported video, load-velocity profiles, RPE/RIR
estimates, in-app recording with audio cues, Play Store release.

**Out of scope for v1 and v2:** servers, accounts, cloud sync, live feedback.

## Assumptions

- Pixel 10 Pro, Chrome on Android.
- Stationary tripod, one set per video. Squat, bench and deadlift first.
- Recorded as HEVC (H.265), 1080p, 60 fps, with Video Boost and 10-bit HDR off.
- Only settings persist. An unfinished batch is lost when the app closes.

## v1 accuracy target

On at least 90% of the test videos, no rep is cut off and both ends are within
2 seconds of the hand-marked times. When unsure, keep extra footage and flag
the video for review.

## Milestones

1. **Pixel test:** pick a video, trim at fixed times, re-encode, share to
   Discord. If this fails on the phone, reconsider native Android.
2. **Set detection,** measured against hand-marked test videos.
3. **Review screen.** Add shadcn/ui here.
4. **Batch mode and v1 polish.**

## Open questions

- Plate tracking method for v2.
- The actual Discord limit on the server used with the coach.
