import { createHash, randomUUID } from "node:crypto";
import { fileTypeFromBuffer } from "file-type";
import { NextRequest } from "next/server";
import { apiError, apiJson, rejectCrossOrigin, verifyAdmin } from "@/lib/adminSession";
import { maxMediaBytes, mediaExtension, mediaFormatFromMime, mediaFormats } from "@/lib/portfolioMedia";
import { storageBucket, storagePublicUrl, supabaseFetch, supabaseJson } from "@/lib/supabaseServer";

const stagingBucket = "portfolio-upload-staging";
const uploadId = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\.(png|jpg|webp|gif|avif|mp4|webm|mov)$/;

function storageId(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function objectPath(bucket: string, ...name: string[]) {
  return [bucket, ...name].map(encodeURIComponent).join("/");
}

async function readMedia(response: Response) {
  const reader = response.body?.getReader();
  if (!reader) return null;

  const chunks: Buffer[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxMediaBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(Buffer.from(value.buffer, value.byteOffset, value.byteLength));
  }

  return size ? Buffer.concat(chunks, size) : null;
}

export async function POST(request: NextRequest) {
  const rejected = rejectCrossOrigin(request);
  if (rejected) return rejected;

  try {
    const session = await verifyAdmin(request);
    if (!session) return apiError("Sign in to upload media.", 401);

    const input = await request.json().catch(() => null);
    const ext = typeof input?.name === "string" && input.name.includes(".")
      ? mediaExtension(input.name) : null;
    if (!ext) return apiError("Choose a PNG, JPEG, WebP, GIF, AVIF, MP4, WebM or MOV file.", 415);
    if (!Number.isSafeInteger(input.size) || input.size < 1 || input.size > maxMediaBytes) {
      return apiError("Choose a nonempty file up to 25 MB.", 413);
    }

    const id = `${randomUUID()}.${ext}`;
    const path = objectPath(stagingBucket, storageId(session), id);
    const signed = await supabaseJson(`/storage/v1/object/upload/sign/${path}`, {});
    if (!signed.ok) return apiError("Could not prepare the upload.", 503);
    const { url } = await signed.json();
    if (typeof url !== "string" || !url.startsWith("/object/upload/sign/")) {
      throw new Error("Storage returned an invalid signed upload URL.");
    }
    const base = new URL(storagePublicUrl(stagingBucket, id)).origin;
    return apiJson({ id, url: `${base}/storage/v1${url}` });
  } catch {
    return apiError("Could not prepare the upload.", 503);
  }
}

export async function PUT(request: NextRequest) {
  const rejected = rejectCrossOrigin(request);
  if (rejected) return rejected;

  try {
    const session = await verifyAdmin(request);
    if (!session) return apiError("Sign in to publish media.", 401);
    const { id } = (await request.json().catch(() => null)) ?? {};
    if (typeof id !== "string" || !uploadId.test(id)) {
      return apiError("Invalid upload reference.", 400);
    }
    const ext = mediaExtension(id)!;
    const format = mediaFormats[ext];
    const stagingName = `${storageId(session)}/${id}`;
    // A stable key without a filename extension lets retries find the same
    // object even when the validated format differs from the filename.
    const publishedName = storageId(stagingName);
    const bucket = storageBucket();
    const destination = objectPath(bucket, publishedName);
    const publishedPath = `/storage/v1/object/${destination}`;
    const publishedInfo = `/storage/v1/object/info/${destination}`;
    const stagedPath = objectPath(stagingBucket, ...stagingName.split("/"));
    const finalized = () => apiJson({
      ok: true,
      url: storagePublicUrl(bucket, publishedName),
      mediaType: format.kind,
    });

    const staged = await supabaseFetch(`/storage/v1/object/authenticated/${stagedPath}`);
    if (!staged.ok) {
      const existing = await supabaseFetch(publishedInfo);
      return existing.ok ? finalized() : apiError("The uploaded file could not be read.", 400);
    }

    // The private bucket also enforces this maximum on the upload itself.
    const buffer = await readMedia(staged);
    if (!buffer) {
      return apiError("Choose a nonempty file up to 25 MB.", 413);
    }
    const detected = await fileTypeFromBuffer(buffer).catch(() => undefined);
    const actualFormat = mediaFormatFromMime(detected?.mime);
    if (!actualFormat || actualFormat.kind !== format.kind) {
      return apiError(
        format.kind === "image"
          ? "This file is not a supported image. Export it as JPEG or PNG and try again."
          : "This file is not a supported video. Export it as MP4, WebM or MOV and try again.",
        415
      );
    }

    const uploaded = await supabaseFetch(publishedPath, {
      method: "POST",
      headers: { "Content-Type": actualFormat.mime, "x-upsert": "false" },
      body: new Uint8Array(buffer),
    });
    if (!uploaded.ok) {
      const existing = await supabaseFetch(publishedInfo);
      if (!existing.ok) return apiError("Could not publish the uploaded media.", 503);
    }

    // Delete only this new temporary object after successful publication.
    await supabaseFetch(`/storage/v1/object/${encodeURIComponent(stagingBucket)}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prefixes: [stagingName] }),
    }).then((removed) => {
      if (!removed.ok) console.warn("Portfolio media staging cleanup failed.");
    }).catch(() => console.warn("Portfolio media staging cleanup failed."));
    return finalized();
  } catch {
    return apiError("Could not publish the uploaded media.", 503);
  }
}
