import { z } from "zod";
import { listSchema } from "@/lib/api/contracts";
import { limitOptions, pageFromParams, single, sortOrders, textFilter, type ListSearchParams } from "./list-params";

const detailsSchema = z.record(z.string(), z.unknown()).nullable();

export const auditLogSchema = z.object({
  id: z.string().min(1),
  action: z.string(),
  resource: z.string(),
  resourceId: z.string().nullable(),
  details: detailsSchema,
  ipAddress: z.string().nullable(),
  createdAt: z.string().datetime(),
  user: z.object({ id: z.string(), name: z.string(), email: z.string(), role: z.string() }).nullable(),
});
export type AuditLog = z.infer<typeof auditLogSchema>;
export const auditLogsDataSchema = listSchema(auditLogSchema);

const auditDefaultLimit = "20";

export const auditSortLabels = { createdAt: "Date", action: "Action", resource: "Resource" } as const;
const sortFields = Object.keys(auditSortLabels) as [keyof typeof auditSortLabels, ...(keyof typeof auditSortLabels)[]];

export const auditControlsSchema = z.object({
  action: z.string(),
  resource: z.string(),
  sortBy: z.enum(sortFields),
  sortOrder: z.enum(sortOrders),
  limit: z.enum(limitOptions),
});
export type AuditControls = z.infer<typeof auditControlsSchema>;

export function parseAuditControls(params: ListSearchParams): AuditControls {
  const s = auditControlsSchema.shape;
  return {
    action: textFilter(params, "action"),
    resource: textFilter(params, "resource"),
    sortBy: s.sortBy.catch("createdAt").parse(single(params, "sortBy")),
    sortOrder: s.sortOrder.catch("desc").parse(single(params, "sortOrder")),
    limit: s.limit.catch(auditDefaultLimit).parse(single(params, "limit")),
  };
}
export const parseAuditPage = pageFromParams;

export const auditBasePath = "/admin/audit-logs";
export function auditParams(controls: AuditControls, page = 1) {
  const params = new URLSearchParams();
  if (controls.action) params.set("action", controls.action);
  if (controls.resource) params.set("resource", controls.resource);
  if (controls.sortBy !== "createdAt") params.set("sortBy", controls.sortBy);
  if (controls.sortOrder !== "desc") params.set("sortOrder", controls.sortOrder);
  if (controls.limit !== auditDefaultLimit) params.set("limit", controls.limit);
  if (page > 1) params.set("page", String(page));
  return params;
}
export function auditHref(controls: AuditControls, page = 1) {
  const query = auditParams(controls, page).toString();
  return query ? `${auditBasePath}?${query}` : auditBasePath;
}
export function auditApiQuery(controls: AuditControls, page: number) {
  const q = new URLSearchParams({ page: String(page), limit: controls.limit, sortBy: controls.sortBy, sortOrder: controls.sortOrder });
  if (controls.action) q.set("action", controls.action);
  if (controls.resource) q.set("resource", controls.resource);
  return q;
}

/** Moderation details the screen is allowed to show; every other key is ignored. */
export function moderationSummary(details: AuditLog["details"]) {
  if (!details) return [];
  const text = (key: string) => (typeof details[key] === "string" ? (details[key] as string) : undefined);
  const rows: { label: string; value: string }[] = [];
  const previous = text("previousStatus");
  const next = text("newStatus");
  if (previous && next) rows.push({ label: "Status", value: `${previous} → ${next}` });
  const target = text("targetUserEmail");
  if (target) rows.push({ label: "Target", value: `${target}${text("targetUserRole") ? ` (${text("targetUserRole")})` : ""}` });
  const reason = text("reason");
  if (reason) rows.push({ label: "Reason", value: reason });
  return rows;
}
