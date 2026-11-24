import "server-only";
import { serverApi } from "@/lib/api/api.server";
import { ApiError } from "@/lib/api/errors";
import { SessionRecovery } from "@/features/auth/session-recovery";
import { matchingSchema } from "./matching-contract";
import { bloodGroupLabels } from "./contracts";
import { RetryMatching } from "./matching-filter";
import { EmptyState } from "@/components/shared/empty-state";

export async function DonorMatches({ id, distance, accessToken, returnTo }: { id: string; distance: string; accessToken?: string; returnTo: string }) {
  let data;
  try {
    const query = distance ? `?maxDistanceKm=${encodeURIComponent(String(Number(distance)))}` : "";
    data = (await serverApi(`/blood-requests/${id}/matching-donors${query}`, matchingSchema, { accessToken })).data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return <SessionRecovery returnTo={returnTo} />;
    if (error instanceof ApiError && [403, 404].includes(error.status)) return <p role="alert">Donor matching is unavailable for this account or request.</p>;
    return <div className="space-y-3" role="alert"><p>{error instanceof ApiError && error.status === 429 ? "Donor matching is temporarily rate limited. Wait before retrying." : "Could not load donor matches. Your request details are still available."}</p><RetryMatching /></div>;
  }
  return <div className="space-y-5">
    <p className="text-sm text-muted-foreground">Compatible blood groups: {data.compatibleBloodGroups.map(group => bloodGroupLabels[group]).join(", ")}</p>
    <p role="status" className="font-medium">{data.totalMatchingDonors} matching {data.totalMatchingDonors === 1 ? "donor" : "donors"}</p>
    {data.donors.length ? <ul aria-label="Matching donors" className="grid gap-4 lg:grid-cols-2">{data.donors.map(donor => <li key={donor.donorUserId} className="min-w-0 rounded-xl border bg-card p-5">
      <h3 className="break-words text-lg font-semibold">{donor.name}</h3>
      <dl className="mt-4 grid gap-4 sm:grid-cols-2">
        <div><dt className="text-sm text-muted-foreground">Blood group</dt><dd>{donor.bloodGroup ? bloodGroupLabels[donor.bloodGroup] : "Not provided"}</dd></div>
        <div><dt className="text-sm text-muted-foreground">Distance</dt><dd>{donor.distanceKm === null ? "Distance unavailable" : `${donor.distanceKm.toLocaleString("en-GB", { maximumFractionDigits: 2 })} km`}</dd></div>
        <div className="min-w-0"><dt className="text-sm text-muted-foreground">Contact</dt><dd className="break-words">{donor.phone || "Not provided"}</dd></div>
        <div><dt className="text-sm text-muted-foreground">Previous donations</dt><dd>{donor.totalDonations}</dd></div>
      </dl>
    </li>)}</ul> : <EmptyState title="No matching donors" description={distance ? "No available compatible donors were found within this distance. Try a larger distance or clear the filter." : "No available compatible donors were found. Check again later."} />}
  </div>;
}
