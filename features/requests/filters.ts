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
  for (const [key, value] of Object.entries(filters))
    if (value) params.set(key, value);
  return params;
}
