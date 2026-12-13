import { promises as fs } from "fs";
import path from "path";
import { DEFAULT_PORTFOLIO_DATA } from "@/data/defaultPortfolio";
import { PortfolioData } from "@/types/portfolio";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "portfolio.json");

function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return { url: url.replace(/\/$/, ""), key };
}

export async function readPortfolioData(): Promise<PortfolioData> {
  const sb = getSupabaseConfig();
  if (sb) {
    try {
      const res = await fetch(
        `${sb.url}/rest/v1/portfolio_state?id=eq.main&select=data`,
        {
          headers: {
            apikey: sb.key,
            Authorization: `Bearer ${sb.key}`,
          },
          cache: "no-store",
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as Array<{ data: PortfolioData }>;
        if (rows?.[0]?.data?.settings && Array.isArray(rows[0].data.projects)) {
          return rows[0].data;
        }
      }
    } catch {
      // Fallback to local file
    }
  }

  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as PortfolioData;
    if (!parsed || !parsed.settings || !Array.isArray(parsed.projects)) {
      return DEFAULT_PORTFOLIO_DATA;
    }
    return parsed;
  } catch {
    return DEFAULT_PORTFOLIO_DATA;
  }
}

export async function writePortfolioData(
  data: PortfolioData
): Promise<PortfolioData> {
  const normalized: PortfolioData = {
    ...data,
    updatedAt: new Date().toISOString(),
  };

  const sb = getSupabaseConfig();
  if (sb) {
    const res = await fetch(`${sb.url}/rest/v1/portfolio_state`, {
      method: "POST",
      headers: {
        apikey: sb.key,
        Authorization: `Bearer ${sb.key}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=representation",
      },
      body: JSON.stringify({
        id: "main",
        data: normalized,
        updated_at: normalized.updatedAt,
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Supabase save failed: ${errText}`);
    }
    return normalized;
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(normalized, null, 2), "utf8");
  return normalized;
}

export function getAdminPasscode(): string {
  return process.env.ADMIN_PASSCODE || "aliyan2026";
}
