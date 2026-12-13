import { NextRequest } from "next/server";
import { apiError, apiJson, rejectCrossOrigin, verifyAdmin } from "@/lib/adminSession";
import { readPublicPortfolio, writePortfolioData } from "@/lib/portfolioStore";
import { isPortfolioData } from "@/lib/portfolioValidation";

export async function GET() {
  try {
    return apiJson(await readPublicPortfolio());
  } catch {
    return apiError("Portfolio data is temporarily unavailable.", 503);
  }
}

export async function PUT(request: NextRequest) {
  const rejected = rejectCrossOrigin(request);
  if (rejected) return rejected;

  try {
    if (!(await verifyAdmin(request))) return apiError("Sign in to save changes.", 401);

    const body: unknown = await request.json().catch(() => null);
    if (!isPortfolioData(body)) return apiError("Invalid portfolio payload.", 400);

    const saved = await writePortfolioData(body);
    if (!saved) {
      return apiError("The portfolio changed elsewhere. Export your draft before reloading.", 409);
    }
    return apiJson({ ok: true, data: saved });
  } catch {
    return apiError("Changes could not be saved. Your draft is still open.", 503);
  }
}
