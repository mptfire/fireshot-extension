// src/filename.ts
export function formatCaptureFilename(date: Date = new Date()): string {
  const pad = (n: number): string => String(n).padStart(2, "0");
  const stamp = [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join("-") + "_" + [pad(date.getHours()), pad(date.getMinutes()), pad(date.getSeconds())].join("-");
  return `fireshot_${stamp}.png`;
}
