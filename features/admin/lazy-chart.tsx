"use client";
import dynamic from "next/dynamic";

// Recharts is loaded only in the browser, after the page and tables are visible.
const DistributionChart = dynamic(() => import("./distribution-chart"), {
  ssr: false,
  loading: () => (
    <div role="status" className="grid h-64 place-items-center rounded-lg bg-muted text-sm text-muted-foreground">
      Loading chart...
    </div>
  ),
});

export function LazyDistributionChart(props: { data: { label: string; value: number }[]; summary: string }) {
  return <DistributionChart {...props} />;
}
