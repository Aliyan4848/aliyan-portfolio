import { NextRequest, NextResponse } from "next/server";
import {
  getAdminPasscode,
  readPortfolioData,
  writePortfolioData,
} from "@/lib/portfolioStore";
import { PortfolioData } from "@/types/portfolio";

export async function GET() {
  const data = await readPortfolioData();
  return NextResponse.json(data, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function PUT(request: NextRequest) {
  const passcode = request.headers.get("x-admin-passcode") || "";
  if (passcode !== getAdminPasscode()) {
    return NextResponse.json(
      { error: "Unauthorized: invalid admin passcode." },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json()) as PortfolioData;
    if (!body || !body.settings || !Array.isArray(body.projects)) {
      return NextResponse.json(
        { error: "Invalid portfolio payload." },
        { status: 400 }
      );
    }
    const saved = await writePortfolioData(body);
    return NextResponse.json({ ok: true, data: saved });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to save portfolio data.";
    return NextResponse.json({ error: message, readOnly: true }, { status: 500 });
  }
}
