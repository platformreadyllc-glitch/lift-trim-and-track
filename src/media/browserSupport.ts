const REQUIRED_APIS = [
  "VideoDecoder",
  "VideoEncoder",
  "AudioDecoder",
  "AudioEncoder",
];

/** Whether this browser has WebCodecs. Firefox on Android does not. */
export function canProcessVideo(): boolean {
  return REQUIRED_APIS.every((api) => api in globalThis);
}
