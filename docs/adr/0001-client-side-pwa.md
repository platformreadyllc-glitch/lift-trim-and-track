# 1. Build a client-side PWA

Accepted, 2026-12-27

## Context

The app is for personal use on a Pixel phone first, and may be shared or
published on the Play Store later. Videos should stay on the phone.

## Decision

Build an installable PWA that processes video on the device with WebCodecs and
Mediabunny. Host static files on GitHub Pages.

## Consequences

- No server to run or pay for.
- Chrome on Android limits web sharing to 10 files and 50 MiB per file, so the
  default export is re-encoded to 48 MB. Larger clips must be downloaded.
- A Play Store release can wrap the PWA in a Trusted Web Activity. It needs
  `/.well-known/assetlinks.json` at the domain root, so probably a custom domain.
- If the first milestone fails on a real phone, revisit native Android.
