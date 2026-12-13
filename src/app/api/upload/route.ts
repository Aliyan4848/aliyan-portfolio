import { promises as fs } from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { getAdminPasscode } from "@/lib/portfolioStore";

const ALLOWED_IMAGE_EXTS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".svg",
]);
const ALLOWED_VIDEO_EXTS = new Set([".mp4", ".webm", ".mov"]);
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export async function POST(request: NextRequest) {
  const passcode = request.headers.get("x-admin-passcode") || "";
  if (passcode !== getAdminPasscode()) {
    return NextResponse.json(
      { error: "Unauthorized: invalid admin passcode." },
      { status: 401 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "File exceeds 25 MB limit." },
        { status: 400 }
      );
    }

    const ext = path.extname(file.name).toLowerCase();
    const isImage = ALLOWED_IMAGE_EXTS.has(ext);
    const isVideo = ALLOWED_VIDEO_EXTS.has(ext);
    if (!isImage && !isVideo) {
      return NextResponse.json(
        {
          error:
            "Unsupported file type. Allowed: png, jpg, jpeg, webp, gif, svg, mp4, webm, mov.",
        },
        { status: 400 }
      );
    }

    const baseName = path
      .basename(file.name, ext)
      .replace(/[^a-zA-Z0-9_-]/g, "-")
      .slice(0, 48);
    const fileName = `${Date.now()}-${baseName || "media"}${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    // Optional Supabase Storage upload when configured
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || "portfolio-media";

    if (supabaseUrl && supabaseKey) {
      const uploadRes = await fetch(
        `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/${bucket}/${fileName}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${supabaseKey}`,
            apikey: supabaseKey,
            "Content-Type": file.type || "application/octet-stream",
            "x-upsert": "true",
          },
          body: buffer,
        }
      );

      if (uploadRes.ok) {
        const publicUrl = `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/${fileName}`;
        return NextResponse.json({
          ok: true,
          url: publicUrl,
          mediaType: isVideo ? "video" : "image",
        });
      }
    }

    // Local filesystem fallback served via /api/media/[filename]
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(path.join(uploadDir, fileName), buffer);

    return NextResponse.json({
      ok: true,
      url: `/api/media/${fileName}`,
      mediaType: isVideo ? "video" : "image",
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to upload file.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
