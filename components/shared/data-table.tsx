import type { Key, ReactNode } from "react";
import { EmptyState } from "@/components/shared/empty-state";

export type DataColumn<T> = {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  rowHeader?: boolean;
};

/** Presentation only. Feature code owns API data, URL state and pagination. */
export function DataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  emptyTitle = "No results found",
  emptyDescription = "Try changing your filters or searching for something else.",
  emptyAction,
}: {
  caption: string;
  columns: readonly DataColumn<T>[];
  rows: readonly T[];
  rowKey: (row: T) => Key;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
}) {
  if (!rows.length)
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  return (
    <div
      role="region"
      aria-label={`${caption} table, scroll horizontally if needed`}
      tabIndex={0}
      className="max-w-full overflow-x-auto rounded-lg border bg-card"
    >
      <table className="w-full text-left text-sm">
        <caption className="caption-top px-4 py-3 text-left font-semibold">
          {caption}
        </caption>
        <thead className="border-y bg-muted text-muted-foreground">
          <tr>
            {columns.map((column) => (
              <th
                key={column.id}
                scope="col"
                className="whitespace-nowrap px-4 py-3 font-semibold"
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              className="border-b last:border-b-0 hover:bg-muted/50"
            >
              {columns.map((column) =>
                column.rowHeader ? (
                  <th
                    key={column.id}
                    scope="row"
                    className="px-4 py-4 font-medium"
                  >
                    {column.cell(row)}
                  </th>
                ) : (
                  <td key={column.id} className="px-4 py-4">
                    {column.cell(row)}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
