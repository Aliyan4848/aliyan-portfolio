import { Suspense } from "react";
import { connection } from "next/server";
import PortfolioClient from "@/components/PortfolioClient";
import { readPublicPortfolio } from "@/lib/portfolioStore";

async function PortfolioLoader() {
  await connection();
  const data = await readPublicPortfolio().catch(() => null);
  return data
    ? <PortfolioClient initialData={data} />
    : <PortfolioStatus message="Portfolio temporarily unavailable. Please refresh to try again." />;
}

function PortfolioStatus({ message }: { message: string }) {
  return <p role="status" className="p-8 text-zinc-400">{message}</p>;
}

export default function HomePage() {
  return (
    <Suspense fallback={<PortfolioStatus message="Loading portfolio…" />}>
      <PortfolioLoader />
    </Suspense>
  );
}
