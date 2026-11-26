import { z } from "zod";
import { publicRequestSchema } from "./contracts";

export const requestFiltersSchema = z.object({
  searchTerm: z.string().trim().max(200, "Use 200 characters or fewer."),
  bloodGroup: publicRequestSchema.shape.bloodGroup.or(z.literal("")),
  urgency: publicRequestSchema.shape.urgency.or(z.literal("")),
  status: publicRequestSchema.shape.status.or(z.literal("")),
});
export type RequestFilters = z.infer<typeof requestFiltersSchema>;
export type RequestSearchParams = Record<string, string | string[] | undefined>;

// Normalize each field separately so one invalid parameter cannot erase other filters.
export function parseRequestFilters(
  params: RequestSearchParams,
): RequestFilters {
  return {
    searchTerm: requestFiltersSchema.shape.searchTerm
      .catch("")
      .parse(params.searchTerm ?? ""),
    bloodGroup: requestFiltersSchema.shape.bloodGroup
      .catch("")
      .parse(params.bloodGroup ?? ""),
    urgency: requestFiltersSchema.shape.urgency
      .catch("")
      .parse(params.urgency ?? ""),
    status: requestFiltersSchema.shape.status
      .catch("")
      .parse(params.status ?? ""),
  };
}

export function requestFilterParams(filters: RequestFilters) {
  const params = new URLSearchParams();
  for (const key of Object.keys(
    requestFiltersSchema.shape,
  ) as (keyof RequestFilters)[])
    if (filters[key]) params.set(key, filters[key]);
  return params;
}

export const requestControlsSchema = requestFiltersSchema.extend({
  sortBy: z.enum(["createdAt", "updatedAt", "urgency", "unitsNeeded"]),
  sortOrder: z.enum(["asc", "desc"]),
  limit: z.enum(["5", "10", "20", "50"]),
});
export type RequestControls = z.infer<typeof requestControlsSchema>;
export function parseRequestControls(
  params: RequestSearchParams,
): RequestControls {
  return {
    ...parseRequestFilters(params),
    sortBy: requestControlsSchema.shape.sortBy
      .catch("createdAt")
      .parse(params.sortBy),
    sortOrder: requestControlsSchema.shape.sortOrder
      .catch("desc")
      .parse(params.sortOrder),
    limit: requestControlsSchema.shape.limit.catch("10").parse(params.limit),
  };
}
export function parseRequestPage(params: RequestSearchParams) {
  return z
    .string()
    .regex(/^[1-9]\d*$/)
    .transform(Number)
    .pipe(z.number().int().min(1).max(1000000))
    .catch(1)
    .parse(params.page);
}
export function requestListParams(controls: RequestControls, page = 1) {
  const params = requestFilterParams(controls);
  if (controls.sortBy !== "createdAt") params.set("sortBy", controls.sortBy);
  if (controls.sortOrder !== "desc")
    params.set("sortOrder", controls.sortOrder);
  if (controls.limit !== "10") params.set("limit", controls.limit);
  if (page > 1) params.set("page", String(page));
  return params;
}
export type ListBasePath = "/requests" | "/recipient/requests" | "/admin/requests";
export function requestListHref(controls: RequestControls, page = 1, basePath: ListBasePath = "/requests") {
  const query = requestListParams(controls, page).toString();
  return query ? `${basePath}?${query}` : basePath;
}
