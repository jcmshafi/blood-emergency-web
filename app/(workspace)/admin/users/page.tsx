import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getWorkspaceAccess, redirectToLogin } from "@/lib/auth/workspace.server";
import { SessionRecovery } from "@/features/auth/session-recovery";
import { DataTable } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { readAdminUsers } from "@/features/admin/list-data.server";
import { AdminPagination } from "@/features/admin/admin-pagination";
import { FilterForm, SelectFilter, TextFilter } from "@/features/admin/filter-fields";
import { UserStatusAction } from "@/features/admin/user-status-action";
import { isCanonical, type ListSearchParams } from "@/features/admin/list-params";
import {
  parseUsersControls,
  parseUsersPage,
  roleLabels,
  sortLabels,
  usersApiQuery,
  usersBasePath,
  usersHref,
  usersParams,
} from "@/features/admin/users-contract";

export const metadata: Metadata = {
  title: "Users",
  description: "Search, filter and moderate platform accounts.",
  robots: { index: false, follow: false },
};

const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });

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

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<ListSearchParams> }) {
  const params = await searchParams;
  const controls = parseUsersControls(params);
  const page = parseUsersPage(params);
  const returnTo = usersHref(controls, page);
  // Normalize filter-form submissions (empty values, extra spaces, unknown keys) to one canonical URL.
  if (!isCanonical(params, usersParams(controls, page))) redirect(usersHref(controls, page));
  const access = await getWorkspaceAccess("ADMIN");
  if (access.state === "refresh") return <SessionRecovery returnTo={returnTo} />;
  if (access.state === "expired") redirectToLogin(returnTo);
  if (access.state === "blocked") return <AccessChanged />;

  const result = await readAdminUsers(usersApiQuery(controls, page));
  if (result.state === "refresh") return <SessionRecovery returnTo={returnTo} />;
  if (result.state === "forbidden") return <AccessChanged />;
  const { meta, result: users } = result.data;

  const limit = Number(controls.limit);
  const totalPages = Math.max(1, Math.ceil(meta.total / limit));
  if (page > totalPages) redirect(usersHref(controls, totalPages));
  const filtered = Boolean(controls.searchTerm || controls.role || controls.status);
  const first = (page - 1) * limit + 1;

  return (
    <main className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-primary">Admin workspace</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Users</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Search accounts and block or unblock access. Every change is recorded in the audit log.
        </p>
      </header>
      <FilterForm label="Filter users" clearHref={usersBasePath}>
        <TextFilter id="users-search" name="searchTerm" label="Search" value={controls.searchTerm} hint="Name, email, phone or address." />
        <SelectFilter
          id="users-role"
          name="role"
          label="Role"
          value={controls.role}
          options={[["", "All roles"], ...Object.entries(roleLabels)]}
        />
        <SelectFilter
          id="users-status"
          name="status"
          label="Status"
          value={controls.status}
          options={[["", "All statuses"], ["ACTIVE", "Active"], ["BLOCKED", "Blocked"]]}
        />
        <SelectFilter id="users-sort" name="sortBy" label="Sort by" value={controls.sortBy} options={Object.entries(sortLabels)} />
        <SelectFilter
          id="users-order"
          name="sortOrder"
          label="Sort order"
          value={controls.sortOrder}
          options={[["desc", "Descending"], ["asc", "Ascending"]]}
        />
        <SelectFilter
          id="users-limit"
          name="limit"
          label="Entries per page"
          value={controls.limit}
          options={[["10", "10"], ["20", "20"], ["50", "50"]]}
        />
      </FilterForm>
      <section aria-labelledby="users-heading">
        <h2 id="users-heading" className="sr-only">
          User accounts
        </h2>
        {users.length > 0 && (
          <p className="mb-4 text-sm text-muted-foreground">
            Showing {first} to {first + users.length - 1} of {meta.total} {filtered ? "matching " : ""}users.
          </p>
        )}
        <DataTable
          caption="User accounts"
          rows={users}
          rowKey={(user) => user.id}
          emptyTitle={filtered ? "No matching users" : "No users yet"}
          emptyDescription={filtered ? "Try different filters or clear them." : "Accounts appear here once people register."}
          emptyAction={
            filtered ? (
              <Link href={usersBasePath} className={buttonVariants({ variant: "outline" })}>
                Clear filters
              </Link>
            ) : undefined
          }
          columns={[
            {
              id: "user",
              header: "User",
              rowHeader: true,
              cell: (user) => (
                <>
                  <span className="block break-words">{user.name}</span>
                  <span className="block break-all text-sm font-normal text-muted-foreground">{user.email}</span>
                </>
              ),
            },
            { id: "role", header: "Role", cell: (user) => roleLabels[user.role] },
            {
              id: "status",
              header: "Status",
              cell: (user) => (
                <StatusBadge
                  label={user.status === "ACTIVE" ? "Active" : "Blocked"}
                  tone={user.status === "ACTIVE" ? "success" : "danger"}
                />
              ),
            },
            { id: "joined", header: "Joined", cell: (user) => date.format(new Date(user.createdAt)) },
            {
              id: "actions",
              header: "Action",
              cell: (user) =>
                user.id === access.user.id ? (
                  <span className="text-sm text-muted-foreground">Your account</span>
                ) : (
                  <UserStatusAction
                    userId={user.id}
                    name={user.name}
                    target={user.status === "ACTIVE" ? "BLOCKED" : "ACTIVE"}
                  />
                ),
            },
          ]}
        />
        <AdminPagination
          label="Users pagination"
          page={page}
          totalPages={totalPages}
          href={(target) => usersHref(controls, target)}
        />
      </section>
    </main>
  );
}
