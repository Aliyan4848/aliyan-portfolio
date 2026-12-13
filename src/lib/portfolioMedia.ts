export const maxMediaBytes = 25 * 1024 * 1024;

export const mediaFormats = {
  png: { mime: "image/png", kind: "image" },
  jpg: { mime: "image/jpeg", kind: "image" },
  webp: { mime: "image/webp", kind: "image" },
  gif: { mime: "image/gif", kind: "image" },
  avif: { mime: "image/avif", kind: "image" },
  mp4: { mime: "video/mp4", kind: "video" },
  webm: { mime: "video/webm", kind: "video" },
  mov: { mime: "video/quicktime", kind: "video" },
} as const;

export function mediaExtension(name: string): keyof typeof mediaFormats | null {
  const raw = name.split(".").at(-1)?.toLowerCase();
  const ext = raw === "jpeg" ? "jpg" : raw;
  return ext && Object.hasOwn(mediaFormats, ext) ? ext as keyof typeof mediaFormats : null;
}

export function mediaFormatFromMime(mime: string | undefined) {
  return Object.values(mediaFormats).find((format) => format.mime === mime);
}
