import { NextRequest } from "next/server";
import {
  apiError,
  apiJson,
  expireAdminCookie,
  rejectCrossOrigin,
  revokeAdmin,
  signInAdmin,
  verifyAdmin,
} from "@/lib/adminSession";
import { readPortfolioData } from "@/lib/portfolioStore";

export async function GET(request: NextRequest) {
  try {
    if (!(await verifyAdmin(request))) return apiError("Sign in to continue.", 401);
    return apiJson(await readPortfolioData());
  } catch {
    return apiError("Could not load the admin session or portfolio.", 503);
  }
}

export async function POST(request: NextRequest) {
  const rejected = rejectCrossOrigin(request);
  if (rejected) return rejected;

  const credentials = await request.json().catch(() => null);
  const email = typeof credentials?.email === "string" ? credentials.email.trim() : "";
  const password = credentials?.password;
  if (!email || email.length > 254 || typeof password !== "string" ||
      !password || password.length > 1024) {
    return apiError("Enter a valid email and password.", 400);
  }

  try {
    return await signInAdmin(request, email, password);
  } catch {
    return apiError("Sign-in is temporarily unavailable.", 503);
  }
}

export async function DELETE(request: NextRequest) {
  const rejected = rejectCrossOrigin(request);
  if (rejected) return rejected;

  try {
    await revokeAdmin(request);
    const response = apiJson({ ok: true });
    expireAdminCookie(response);
    return response;
  } catch {
    return apiError("Could not sign out. Try again.", 503);
  }
}
