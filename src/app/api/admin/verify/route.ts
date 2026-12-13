import { NextRequest, NextResponse } from "next/server";
import { getAdminPasscode } from "@/lib/portfolioStore";

export async function POST(request: NextRequest) {
  const passcode = request.headers.get("x-admin-passcode") || "";
  if (passcode !== getAdminPasscode()) {
    return NextResponse.json(
      { error: "Invalid admin passcode." },
      { status: 401 }
    );
  }
  return NextResponse.json({ ok: true });
}
