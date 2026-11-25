import { z } from "zod";
import { listMetaSchema } from "@/lib/api/contracts";
import { publicRequestSchema } from "@/features/requests/contracts";

export const donationStatusSchema = z.enum(["ASSIGNED", "COMPLETED", "CANCELLED"]);
export type DonationStatus = z.infer<typeof donationStatusSchema>;

const count = z.number().int().nonnegative();
const date = z.string().datetime().nullable();

export const donationSummarySchema = z.object({
  totalDonations: count,
  totalAssigned: count,
  totalCompleted: count,
  totalCancelled: count,
  totalActive: count,
  isAvailable: z.boolean(),
  lastDonationDate: date,
  nextEligibleDate: date,
  isEligibleNow: z.boolean(),
  daysUntilEligible: count,
});
export type DonationSummary = z.infer<typeof donationSummarySchema>;

export const donationAssignmentSchema = z.object({
  id: z.string().min(1),
  requestId: z.string().min(1),
  status: donationStatusSchema,
  notes: z.string().nullable(),
  completedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  request: publicRequestSchema
    .pick({
      id: true, patientName: true, bloodGroup: true, unitsNeeded: true,
      unitsFulfilled: true, hospitalName: true, hospitalAddress: true,
      urgency: true, status: true, createdAt: true,
    }),
});
export type DonationAssignment = z.infer<typeof donationAssignmentSchema>;

export const donorHistoryDataSchema = z.object({
  meta: listMetaSchema,
  summary: donationSummarySchema,
  donations: z.array(donationAssignmentSchema),
});
export type DonorHistory = z.infer<typeof donorHistoryDataSchema>;

export const donationStatusLabels: Record<DonationStatus, string> = {
  ASSIGNED: "Assigned",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

// ---- URL state (shared by the server page and the client filter form) ----
export const historyControlsSchema = z.object({
  status: donationStatusSchema.or(z.literal("")),
  sortBy: z.enum(["createdAt", "updatedAt", "completedAt"]),
  sortOrder: z.enum(["asc", "desc"]),
  limit: z.enum(["5", "10", "20", "50"]),
});
export type HistoryControls = z.infer<typeof historyControlsSchema>;
export type HistorySearchParams = Record<string, string | string[] | undefined>;

// Each field normalizes independently so one bad parameter keeps the others.
export function parseHistoryControls(params: HistorySearchParams): HistoryControls {
  const s = historyControlsSchema.shape;
  return {
    status: s.status.catch("").parse(params.status ?? ""),
    sortBy: s.sortBy.catch("createdAt").parse(params.sortBy),
    sortOrder: s.sortOrder.catch("desc").parse(params.sortOrder),
    limit: s.limit.catch("10").parse(params.limit),
  };
}
export function parseHistoryPage(params: HistorySearchParams) {
  return z.string().regex(/^[1-9]\d*$/).transform(Number)
    .pipe(z.number().int().min(1).max(1000000)).catch(1).parse(params.page);
}
// Only non-default values appear in the URL.
export function historyParams(controls: HistoryControls, page = 1) {
  const params = new URLSearchParams();
  if (controls.status) params.set("status", controls.status);
  if (controls.sortBy !== "createdAt") params.set("sortBy", controls.sortBy);
  if (controls.sortOrder !== "desc") params.set("sortOrder", controls.sortOrder);
  if (controls.limit !== "10") params.set("limit", controls.limit);
  if (page > 1) params.set("page", String(page));
  return params;
}
export const historyBasePath = "/donor/history";
export function historyHref(controls: HistoryControls, page = 1) {
  const query = historyParams(controls, page).toString();
  return query ? `${historyBasePath}?${query}` : historyBasePath;
}
// Full explicit query for the API (always sends every control).
export function historyApiQuery(controls: HistoryControls, page: number) {
  const q = new URLSearchParams({ page: String(page), limit: controls.limit, sortBy: controls.sortBy, sortOrder: controls.sortOrder });
  if (controls.status) q.set("status", controls.status);
  return q;
}
