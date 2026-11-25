import { z } from "zod";
import { bloodGroupLabels } from "@/features/requests/contracts";

const count = z.number().int().nonnegative();
const distribution = z.record(z.string(), count);

/** Backend `GET /admin/dashboard-stats` (cached up to 30 seconds server-side). */
export const dashboardStatsSchema = z.object({
  totalUsers: count,
  totalDonors: count,
  availableDonors: count,
  totalBloodRequests: count,
  activeEmergencies: count,
  fulfilledRequests: count,
  totalDonationsCompleted: count,
  totalPaymentsVolume: z.number().nonnegative(),
  totalSuccessfulPayments: count,
  requestsByBloodGroup: distribution,
  requestsByUrgency: distribution,
});
export type DashboardStats = z.infer<typeof dashboardStatsSchema>;

export type DistributionRow = { key: string; label: string; value: number; share: number };

export const urgencyLabels = { NORMAL: "Normal", URGENT: "Urgent", CRITICAL: "Critical" } as const;

/**
 * One row per known category, in a fixed order. A category the API did not
 * return is a real zero (the backend only groups values that exist); unknown
 * keys are ignored. Share is derived from the displayed rows only.
 */
export function distributionRows(
  raw: Record<string, number>,
  labels: Record<string, string>,
): DistributionRow[] {
  const total = Object.keys(labels).reduce((sum, key) => sum + (raw[key] ?? 0), 0);
  return Object.entries(labels).map(([key, label]) => {
    const value = raw[key] ?? 0;
    return { key, label, value, share: total ? (value / total) * 100 : 0 };
  });
}
export const bloodGroupRows = (raw: Record<string, number>) => distributionRows(raw, bloodGroupLabels);
export const urgencyRows = (raw: Record<string, number>) => distributionRows(raw, urgencyLabels);
