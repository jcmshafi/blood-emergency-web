import { z } from "zod";
import { listSchema } from "@/lib/api/contracts";

export const bloodGroupLabels = {
  A_POSITIVE: "A+",
  A_NEGATIVE: "A-",
  B_POSITIVE: "B+",
  B_NEGATIVE: "B-",
  AB_POSITIVE: "AB+",
  AB_NEGATIVE: "AB-",
  O_POSITIVE: "O+",
  O_NEGATIVE: "O-",
} as const;

export const publicRequestSchema = z.object({
  id: z.string().uuid(),
  patientName: z.string(),
  bloodGroup: z.enum(
    Object.keys(bloodGroupLabels) as [
      keyof typeof bloodGroupLabels,
      ...(keyof typeof bloodGroupLabels)[],
    ],
  ),
  unitsNeeded: z.number().int().positive(),
  unitsFulfilled: z.number().int().nonnegative(),
  hospitalName: z.string(),
  hospitalAddress: z.string(),
  urgency: z.enum(["NORMAL", "URGENT", "CRITICAL"]),
  status: z.enum(["OPEN", "MATCHED", "FULFILLED", "CANCELLED"]),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export const publicRequestListSchema = listSchema(publicRequestSchema);
export type PublicRequest = z.infer<typeof publicRequestSchema>;
