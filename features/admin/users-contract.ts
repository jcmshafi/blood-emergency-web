import { z } from "zod";
import { listSchema } from "@/lib/api/contracts";
import { limitOptions, pageFromParams, single, sortOrders, textFilter, type ListSearchParams } from "./list-params";

export const roleSchema = z.enum(["DONOR", "RECIPIENT", "ADMIN"]);
export const userStatusSchema = z.enum(["ACTIVE", "BLOCKED"]);
export type UserStatus = z.infer<typeof userStatusSchema>;

/** Only the fields the screen needs; credentials and profile detail never enter the browser. */
export const adminUserSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  email: z.string(),
  role: roleSchema,
  status: userStatusSchema,
  createdAt: z.string().datetime(),
});
export type AdminUser = z.infer<typeof adminUserSchema>;
export const adminUsersDataSchema = listSchema(adminUserSchema);

export const roleLabels = { DONOR: "Donor", RECIPIENT: "Recipient", ADMIN: "Admin" } as const;
export const sortLabels = {
  createdAt: "Date joined",
  updatedAt: "Last updated",
  name: "Name",
  email: "Email",
  role: "Role",
  status: "Status",
} as const;

const sortFields = Object.keys(sortLabels) as [keyof typeof sortLabels, ...(keyof typeof sortLabels)[]];

export const usersControlsSchema = z.object({
  searchTerm: z.string(),
  role: roleSchema.or(z.literal("")),
  status: userStatusSchema.or(z.literal("")),
  sortBy: z.enum(sortFields),
  sortOrder: z.enum(sortOrders),
  limit: z.enum(limitOptions),
});
export type UsersControls = z.infer<typeof usersControlsSchema>;

// Each field normalizes independently so one bad parameter keeps the others.
export function parseUsersControls(params: ListSearchParams): UsersControls {
  const s = usersControlsSchema.shape;
  return {
    searchTerm: textFilter(params, "searchTerm"),
    role: s.role.catch("").parse(single(params, "role") ?? ""),
    status: s.status.catch("").parse(single(params, "status") ?? ""),
    sortBy: s.sortBy.catch("createdAt").parse(single(params, "sortBy")),
    sortOrder: s.sortOrder.catch("desc").parse(single(params, "sortOrder")),
    limit: s.limit.catch("10").parse(single(params, "limit")),
  };
}
export const parseUsersPage = pageFromParams;

export const usersBasePath = "/admin/users";
// Only non-default values appear in the URL.
export function usersParams(controls: UsersControls, page = 1) {
  const params = new URLSearchParams();
  if (controls.searchTerm) params.set("searchTerm", controls.searchTerm);
  if (controls.role) params.set("role", controls.role);
  if (controls.status) params.set("status", controls.status);
  if (controls.sortBy !== "createdAt") params.set("sortBy", controls.sortBy);
  if (controls.sortOrder !== "desc") params.set("sortOrder", controls.sortOrder);
  if (controls.limit !== "10") params.set("limit", controls.limit);
  if (page > 1) params.set("page", String(page));
  return params;
}
export function usersHref(controls: UsersControls, page = 1) {
  const query = usersParams(controls, page).toString();
  return query ? `${usersBasePath}?${query}` : usersBasePath;
}
// Full explicit query for the API; empty filters are omitted (the API rejects empty values).
export function usersApiQuery(controls: UsersControls, page: number) {
  const q = new URLSearchParams({ page: String(page), limit: controls.limit, sortBy: controls.sortBy, sortOrder: controls.sortOrder });
  if (controls.searchTerm) q.set("searchTerm", controls.searchTerm);
  if (controls.role) q.set("role", controls.role);
  if (controls.status) q.set("status", controls.status);
  return q;
}

/** Same-origin moderation bodies. Strict: no other field can reach the backend. */
export const moderationBodySchema = z
  .object({ status: userStatusSchema, reason: z.string().max(500, "Reason cannot exceed 500 characters").optional() })
  .strict();
export const reasonFormSchema = z.object({ reason: z.string().max(500, "Reason cannot exceed 500 characters") });
export type ReasonFormValues = z.infer<typeof reasonFormSchema>;
export const moderationResultSchema = z.object({ id: z.string().min(1), status: userStatusSchema });
