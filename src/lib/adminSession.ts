import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { supabaseFetch, supabaseJson } from "@/lib/supabaseServer";

const sessionLifetime = 60 * 60;
const secure = process.env.NODE_ENV === "production";
const cookieName = secure ? "__Host-portfolio-admin" : "portfolio-admin";
const cookieOptions = { httpOnly: true, secure, sameSite: "strict", path: "/" } as const;
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const hash = (value: string) => createHash("sha256").update(value).digest("hex");

export function apiJson(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export function apiError(error: string, status: number) {
  return apiJson({ error }, status);
}

export function rejectCrossOrigin(request: NextRequest) {
  // Next's URL can use the private listener hostname behind a proxy.
  const protocol = process.env.VERCEL === "1" ? "https:" : request.nextUrl.protocol;
  const host = request.headers.get("host");
  if (!host || request.headers.get("origin") !== `${protocol}//${host}` ||
      request.headers.get("sec-fetch-site") === "cross-site") {
    return apiError("Request origin is forbidden.", 403);
  }
  return null;
}

function adminId() {
  const id = process.env.PORTFOLIO_ADMIN_USER_ID?.toLowerCase();
  if (!id || !uuid.test(id)) throw new Error("Admin account is unconfigured.");
  return id;
}

function sessionHash(request: NextRequest) {
  const token = request.cookies.get(cookieName)?.value;
  return token && /^[\w-]{43}$/.test(token) ? hash(token) : null;
}

export async function verifyAdmin(request: NextRequest): Promise<string | null> {
  const digest = sessionHash(request);
  if (!digest) return null;
  const result = await supabaseJson("/rest/v1/rpc/portfolio_admin_session_id", {
    token_digest: digest,
    admin_id: adminId(),
  });
  if (!result.ok) throw new Error("Admin session could not be verified.");
  return (await result.json()) as string | null;
}

export async function revokeAdmin(request: NextRequest) {
  const digest = sessionHash(request);
  if (digest) {
    const result = await supabaseFetch(
      `/rest/v1/portfolio_admin_sessions?token_hash=eq.${digest}`,
      { method: "DELETE" }
    );
    if (!result.ok) throw new Error("Admin session could not be revoked.");
  }
}

export function expireAdminCookie(response: NextResponse) {
  response.cookies.set(cookieName, "", { ...cookieOptions, maxAge: 0 });
}

export async function signInAdmin(request: NextRequest, email: string, password: string) {
  const allowedId = adminId();
  // Vercel supplies this header at its trusted ingress. Local requests share one limit.
  const address = request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  const limit = await supabaseJson("/rest/v1/rpc/portfolio_allow_login", {
    client_key: hash(address?.slice(0, 64) || "unknown"),
  });
  if (!limit.ok) throw new Error("Login rate limit unavailable.");
  if (!(await limit.json())) {
    const response = apiError("Too many sign-in attempts. Try again in 15 minutes.", 429);
    response.headers.set("Retry-After", "900");
    return response;
  }

  const auth = await supabaseJson("/auth/v1/token?grant_type=password", { email, password }, "public");
  if (auth.status === 429) return apiError("Too many sign-in attempts. Try again later.", 429);
  if (auth.status === 400 || auth.status === 401 || auth.status === 403) {
    return apiError("Email or password is incorrect.", 401);
  }
  if (!auth.ok) throw new Error("Authentication service unavailable.");

  const result = await auth.json();
  if (result.user?.id !== allowedId || !result.user.email_confirmed_at ||
      result.user.is_anonymous || typeof result.access_token !== "string") {
    return apiError("Email or password is incorrect.", 401);
  }

  // The token comes directly from Supabase over HTTPS. It never reaches the browser.
  const claims = JSON.parse(Buffer.from(result.access_token.split(".")[1], "base64url").toString());
  if (!uuid.test(claims.session_id) || claims.sub !== allowedId || !Number.isFinite(claims.exp)) {
    throw new Error("Authentication service returned an invalid session.");
  }
  const now = Math.floor(Date.now() / 1000);
  const expires = Math.min(now + sessionLifetime, claims.exp);
  if (expires <= now) throw new Error("Authentication service returned an expired session.");

  const token = randomBytes(32).toString("base64url");
  await revokeAdmin(request);
  const stored = await supabaseJson("/rest/v1/portfolio_admin_sessions", {
    token_hash: hash(token),
    auth_session_id: claims.session_id,
    user_id: allowedId,
    expires_at: new Date(expires * 1000).toISOString(),
  });
  if (!stored.ok) throw new Error("Admin session could not be created.");
  const response = apiJson({ ok: true });
  response.cookies.set(cookieName, token, { ...cookieOptions, maxAge: expires - now });
  return response;
}
