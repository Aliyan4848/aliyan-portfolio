import "server-only";

import { supabaseFetch } from "@/lib/supabaseServer";
import { PortfolioData } from "@/types/portfolio";

const mainRow = "/rest/v1/portfolio_state?id=eq.main";

export async function readPortfolioData(): Promise<PortfolioData> {
  const res = await supabaseFetch(`${mainRow}&select=data,updated_at`);
  if (!res.ok) throw new Error("Portfolio read failed.");
  const [row] = (await res.json()) as Array<{ data: PortfolioData; updated_at: string }>;
  if (!row?.data?.settings || !Array.isArray(row.data.projects)) {
    throw new Error("Portfolio data is missing.");
  }
  return { ...row.data, updatedAt: row.updated_at };
}

export async function readPublicPortfolio(): Promise<PortfolioData> {
  const data = await readPortfolioData();
  return { ...data, projects: data.projects.filter((project) => !project.hidden) };
}

export async function writePortfolioData(
  data: PortfolioData
): Promise<PortfolioData | null> {
  // Update only the version this editor loaded. The database evaluates this atomically.
  const version = encodeURIComponent(data.updatedAt);
  const updatedAt = new Date(Math.max(Date.now(), Date.parse(data.updatedAt) + 1)).toISOString();
  const res = await supabaseFetch(`${mainRow}&updated_at=eq.${version}&select=data,updated_at`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify({ data: { ...data, updatedAt }, updated_at: updatedAt }),
  });
  if (!res.ok) throw new Error("Portfolio write failed.");
  const [row] = (await res.json()) as Array<{ data: PortfolioData; updated_at: string }>;
  return row ? { ...row.data, updatedAt: row.updated_at } : null;
}
