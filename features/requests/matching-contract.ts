import { z } from "zod";
import { publicRequestSchema } from "./contracts";

export const distanceSchema = z.string().trim().refine(value => value === "" || (Number.isFinite(Number(value)) && Number(value) > 0), "Enter a positive distance in kilometres");
export const matchingFilterSchema = z.object({ maxDistanceKm: distanceSchema });
export const matchingSchema = z.object({
  compatibleBloodGroups: z.array(publicRequestSchema.shape.bloodGroup),
  totalMatchingDonors: z.number().int().nonnegative(),
  donors: z.array(z.object({
    donorUserId: z.string().uuid(), name: z.string(), phone: z.string().nullable(),
    bloodGroup: publicRequestSchema.shape.bloodGroup.nullable(),
    distanceKm: z.number().nonnegative().nullable(), totalDonations: z.number().int().nonnegative(),
  })),
});
