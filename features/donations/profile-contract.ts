import { z } from "zod";
import { currentUserSchema } from "@/lib/api/contracts";
import { bloodGroupLabels } from "@/features/requests/contracts";

const bloodGroupKeys = Object.keys(bloodGroupLabels) as [
  keyof typeof bloodGroupLabels,
  ...(keyof typeof bloodGroupLabels)[],
];
export const bloodGroupSchema = z.enum(bloodGroupKeys);

// Projection of the backend donor profile. Unknown/private keys are dropped.
export const donorProfileSchema = z.object({
  bloodGroup: bloodGroupSchema.nullish(),
  isAvailable: z.boolean(),
  lastDonationDate: z.string().nullish(),
  totalDonations: z.number().int().nonnegative().optional(),
  phone: z.string().nullish(),
  address: z.string().nullish(),
  latitude: z.number().nullish(),
  longitude: z.number().nullish(),
});
export type DonorProfile = z.infer<typeof donorProfileSchema>;

// GET /users/me for a donor: identity plus the optional donor sub-profile.
export const donorAccountSchema = currentUserSchema.extend({
  donorProfile: donorProfileSchema.nullish(),
});
export type DonorAccount = z.infer<typeof donorAccountSchema>;

// Mirrors server/.../user.validation.ts (updateDonorProfileValidationSchema).
// lastDonationDate is deliberately excluded: it is set by completing a donation,
// and editing it by hand would bypass the 90-day cooldown.
export const donorProfilePatchSchema = z
  .object({
    bloodGroup: bloodGroupSchema.optional(),
    isAvailable: z.boolean().optional(),
    phone: z.string().max(40).optional(),
    address: z.string().max(300).optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
  })
  .strict();
export type DonorProfilePatch = z.infer<typeof donorProfilePatchSchema>;

const coordinate = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .refine((v) => v === "" || (Number.isFinite(Number(v)) && Number(v) >= min && Number(v) <= max), {
      message: `${label} must be a number from ${min} to ${max}.`,
    });

export const donorProfileFormSchema = z.object({
  bloodGroup: bloodGroupSchema.or(z.literal("")),
  phone: z.string().trim().max(40, "Use 40 characters or fewer."),
  address: z.string().trim().max(300, "Use 300 characters or fewer."),
  latitude: coordinate("Latitude", -90, 90),
  longitude: coordinate("Longitude", -180, 180),
});
export type DonorProfileFormValues = z.infer<typeof donorProfileFormSchema>;
export const donorProfileFields = ["bloodGroup", "phone", "address", "latitude", "longitude"] as const;

export function toDonorFormValues(profile: DonorProfile | null | undefined): DonorProfileFormValues {
  return {
    bloodGroup: profile?.bloodGroup ?? "",
    phone: profile?.phone ?? "",
    address: profile?.address ?? "",
    latitude: profile?.latitude == null ? "" : String(profile.latitude),
    longitude: profile?.longitude == null ? "" : String(profile.longitude),
  };
}

/** Only changed, non-empty fields are sent; the API cannot clear coordinates or blood group. */
export function toPatch(next: DonorProfileFormValues, baseline: DonorProfileFormValues): DonorProfilePatch {
  const patch: DonorProfilePatch = {};
  if (next.bloodGroup && next.bloodGroup !== baseline.bloodGroup) patch.bloodGroup = next.bloodGroup;
  if (next.phone !== baseline.phone) patch.phone = next.phone;
  if (next.address !== baseline.address) patch.address = next.address;
  if (next.latitude !== "" && next.latitude !== baseline.latitude) patch.latitude = Number(next.latitude);
  if (next.longitude !== "" && next.longitude !== baseline.longitude) patch.longitude = Number(next.longitude);
  return patch;
}
