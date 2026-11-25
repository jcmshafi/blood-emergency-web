import { DataTable } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { LazyDistributionChart } from "./lazy-chart";
import type { DistributionRow } from "./stats-contract";

const percent = (value: number) => `${value.toFixed(1)}%`;

/** The table is the authoritative, always-rendered view; the chart repeats the same rows visually. */
export function DistributionSection({
  id,
  title,
  caption,
  firstHeader,
  rows,
}: {
  id: string;
  title: string;
  caption: string;
  firstHeader: string;
  rows: DistributionRow[];
}) {
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  const summary = `${title}: ${rows.map((row) => `${row.label} ${row.value}`).join(", ")}.`;
  return (
    <section aria-labelledby={`${id}-heading`} className="min-w-0 space-y-4 rounded-2xl border bg-card p-5 sm:p-6">
      <h2 id={`${id}-heading`} className="text-xl font-semibold">{title}</h2>
      {total === 0 ? (
        <EmptyState title="No requests yet" description="Counts appear here once blood requests exist." />
      ) : (
        <>
          <LazyDistributionChart data={rows.map(({ label, value }) => ({ label, value }))} summary={summary} />
          <DataTable
            caption={caption}
            rows={rows}
            rowKey={(row) => row.key}
            columns={[
              { id: "label", header: firstHeader, rowHeader: true, cell: (row) => row.label },
              { id: "value", header: "Requests", cell: (row) => row.value.toLocaleString("en-GB") },
              { id: "share", header: "Share", cell: (row) => percent(row.share) },
            ]}
          />
        </>
      )}
    </section>
  );
}
