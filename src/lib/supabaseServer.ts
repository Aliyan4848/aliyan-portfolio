import "server-only";

function supabaseUrl() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) throw new Error("Supabase URL is missing.");
  return url.replace(/\/$/, "");
}

export function storageBucket() {
  return process.env.SUPABASE_STORAGE_BUCKET || "portfolio-media";
}

export function storagePublicUrl(bucket: string, object: string) {
  return `${supabaseUrl()}/storage/v1/object/public/${encodeURIComponent(bucket)}/${encodeURIComponent(object)}`;
}

export function supabaseFetch(
  path: string,
  init: RequestInit = {},
  role: "service" | "public" = "service"
) {
  const key = role === "service"
    ? process.env.SUPABASE_SERVICE_ROLE_KEY
    : process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!key) throw new Error("Required Supabase credential is missing.");

  const headers = new Headers(init.headers);
  headers.set("apikey", key);
  if (!key.startsWith("sb_")) headers.set("Authorization", `Bearer ${key}`);
  return fetch(`${supabaseUrl()}${path}`, {
    ...init,
    headers,
    cache: "no-store",
    redirect: "error",
    signal: init.signal ?? AbortSignal.timeout(45_000),
  });
}

export function supabaseJson(
  path: string,
  body: unknown,
  role?: "service" | "public"
) {
  return supabaseFetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }, role);
}
