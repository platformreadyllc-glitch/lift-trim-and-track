# 3. Detect sets from motion first

Accepted, 2026-12-27

## Context

Videos come from a stationary tripod with one set each. Options were frame
differencing, optical flow and pose estimation.

## Decision

Start with frame differencing and look for repeated up-and-down movement. If it
misses the accuracy target in the brief, try pose estimation (MediaPipe) behind
the same interface.

## Consequences

- Small and fast, with no model to download.
- People moving in the background may cause mistakes, so every cut is reviewed
  before export.
