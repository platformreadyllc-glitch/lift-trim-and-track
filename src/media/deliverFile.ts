/** Opens the share sheet. Call it directly from a tap, or Chrome refuses. */
export async function shareFile(file: File): Promise<void> {
  if (!navigator.canShare?.({ files: [file] })) {
    throw new Error("This browser cannot share this file");
  }
  await navigator.share({ files: [file] });
}

export function downloadFile(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  // Give the browser time to start reading the file.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
