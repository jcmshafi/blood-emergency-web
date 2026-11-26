import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getWorkspaceAccess, redirectToLogin } from "@/lib/auth/workspace.server";
import { SessionRecovery } from "@/features/auth/session-recovery";
import { DataTable } from "@/components/shared/data-table";
import { buttonVariants } from "@/components/ui/button";
import { readAuditLogs } from "@/features/admin/list-data.server";
import { AdminPagination } from "@/features/admin/admin-pagination";
import { FilterForm, SelectFilter, TextFilter } from "@/features/admin/filter-fields";
import { isCanonical, type ListSearchParams } from "@/features/admin/list-params";
import {
  auditApiQuery,
  auditBasePath,
  auditHref,
  auditParams,
  auditSortLabels,
  moderationSummary,
  parseAuditControls,
  parseAuditPage,
} from "@/features/admin/audit-contract";

export const metadata: Metadata = {
  title: "Audit logs",
  description: "Read-only record of administrative actions.",
  robots: { index: false, follow: false },
};

const stamp = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

function AccessChanged() {
  return (
    <main className="space-y-4">
      <h1 className="text-3xl font-bold">Account access unavailable</h1>
      <p>Your access has changed. Return to login to continue.</p>
      <Link href="/login?reason=blocked" className={buttonVariants({ variant: "outline" })}>
        Return to login
      </Link>
    </main>
  );
}

export default async function AuditLogsPage({ searchParams }: { searchParams: Promise<ListSearchParams> }) {
  const params = await searchParams;
  const controls = parseAuditControls(params);
  const page = parseAuditPage(params);
  const returnTo = auditHref(controls, page);
  // Normalize filter-form submissions (empty values, extra spaces, unknown keys) to one canonical URL.
  if (!isCanonical(params, auditParams(controls, page))) redirect(auditHref(controls, page));
  const access = await getWorkspaceAccess("ADMIN");
  if (access.state === "refresh") return <SessionRecovery returnTo={returnTo} />;
  if (access.state === "expired") redirectToLogin(returnTo);
  if (access.state === "blocked") return <AccessChanged />;

  const result = await readAuditLogs(auditApiQuery(controls, page));
  if (result.state === "refresh") return <SessionRecovery returnTo={returnTo} />;
  if (result.state === "forbidden") return <AccessChanged />;
  const { meta, result: logs } = result.data;

  const limit = Number(controls.limit);
  const totalPages = Math.max(1, Math.ceil(meta.total / limit));
  if (page > totalPages) redirect(auditHref(controls, totalPages));
  const filtered = Boolean(controls.action || controls.resource);
  const first = (page - 1) * limit + 1;

  return (
    <main className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-primary">Admin workspace</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Audit logs</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          A read-only record of administrative actions. Entries cannot be edited or deleted. Times are shown in UTC.
        </p>
      </header>
      <FilterForm label="Filter audit logs" clearHref={auditBasePath}>
        <TextFilter id="audit-action" name="action" label="Action" value={controls.action} hint="For example USER_BLOCKED." />
        <TextFilter id="audit-resource" name="resource" label="Resource" value={controls.resource} hint="For example User." />
        <SelectFilter id="audit-sort" name="sortBy" label="Sort by" value={controls.sortBy} options={Object.entries(auditSortLabels)} />
        <SelectFilter
          id="audit-order"
          name="sortOrder"
          label="Sort order"
          value={controls.sortOrder}
          options={[["desc", "Newest first"], ["asc", "Oldest first"]]}
        />
        <SelectFilter
          id="audit-limit"
          name="limit"
          label="Entries per page"
          value={controls.limit}
          options={[["10", "10"], ["20", "20"], ["50", "50"]]}
        />
      </FilterForm>
      <section aria-labelledby="audit-heading">
        <h2 id="audit-heading" className="sr-only">
          Audit entries
        </h2>
        {logs.length > 0 && (
          <p className="mb-4 text-sm text-muted-foreground">
            Showing {first} to {first + logs.length - 1} of {meta.total} {filtered ? "matching " : ""}entries.
          </p>
        )}
        <DataTable
          caption="Audit log entries"
          rows={logs}
          rowKey={(log) => log.id}
          emptyTitle={filtered ? "No matching entries" : "No audit entries yet"}
          emptyDescription={
            filtered ? "Try different filters or clear them." : "Administrative actions such as blocking a user are recorded here."
          }
          emptyAction={
            filtered ? (
              <Link href={auditBasePath} className={buttonVariants({ variant: "outline" })}>
                Clear filters
              </Link>
            ) : undefined
          }
          columns={[
            {
              id: "time",
              header: "When (UTC)",
              rowHeader: true,
              cell: (log) => <time dateTime={log.createdAt}>{stamp.format(new Date(log.createdAt))}</time>,
            },
            { id: "action", header: "Action", cell: (log) => <span className="break-all font-mono text-xs">{log.action}</span> },
            {
              id: "resource",
              header: "Resource",
              cell: (log) => (
                <>
                  <span className="block">{log.resource}</span>
                  {log.resourceId && <span className="block break-all text-xs text-muted-foreground">{log.resourceId}</span>}
                </>
              ),
            },
            {
              id: "actor",
              header: "By",
              cell: (log) =>
                log.user ? (
                  <>
                    <span className="block break-words">{log.user.name}</span>
                    <span className="block break-all text-xs text-muted-foreground">{log.user.email}</span>
                  </>
                ) : (
                  <span className="text-muted-foreground">Unknown</span>
                ),
            },
            {
              id: "details",
              header: "Details",
              cell: (log) => {
                const rows = moderationSummary(log.details);
                return rows.length ? (
                  <dl className="grid gap-1 text-sm">
                    {rows.map((row) => (
                      <div key={row.label}>
                        <dt className="inline text-muted-foreground">{row.label}: </dt>
                        <dd className="inline break-words">{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <span className="text-muted-foreground">None</span>
                );
              },
            },
          ]}
        />
        <AdminPagination
          label="Audit logs pagination"
          page={page}
          totalPages={totalPages}
          href={(target) => auditHref(controls, target)}
        />
      </section>
    </main>
  );
}
