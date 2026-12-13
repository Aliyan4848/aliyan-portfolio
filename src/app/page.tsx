import { Suspense } from "react";
import PortfolioClient from "@/components/PortfolioClient";
import { DEFAULT_PORTFOLIO_DATA } from "@/data/defaultPortfolio";
import { readPortfolioData } from "@/lib/portfolioStore";

async function PortfolioLoader() {
  const initialData = await readPortfolioData();
  return <PortfolioClient initialData={initialData} />;
}

export default function HomePage() {
  return (
    <Suspense fallback={<PortfolioClient initialData={DEFAULT_PORTFOLIO_DATA} />}>
      <PortfolioLoader />
    </Suspense>
  );
}
