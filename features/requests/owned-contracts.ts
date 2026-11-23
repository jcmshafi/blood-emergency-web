import { z } from "zod";
import { publicRequestListSchema, publicRequestSchema } from "./contracts";

export const ownedRequestSchema = publicRequestSchema.extend({
  requesterId: z.string().uuid(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  contactNumber: z.string(),
  notes: z.string().nullable(),
  assignments: z.array(z.object({
    id: z.string().uuid(), donorId: z.string().uuid(),
    status: z.enum(["ASSIGNED", "COMPLETED", "CANCELLED"]),
    notes: z.string().nullable(), completedAt: z.string().datetime().nullable(),
    createdAt: z.string().datetime(), updatedAt: z.string().datetime(),
    donor: z.object({
      id: z.string().uuid(), name: z.string(), phone: z.string().nullable(),
      donorProfile: z.object({ bloodGroup: publicRequestSchema.shape.bloodGroup, phone: z.string().nullable() }).nullable(),
    }),
  })),
});
export type OwnedRequest = z.infer<typeof ownedRequestSchema>;

export const ownedRequestListSchema = publicRequestListSchema.extend({
  summary: z.object({
    total: z.number().int().nonnegative(),
    open: z.number().int().nonnegative(),
    matched: z.number().int().nonnegative(),
    fulfilled: z.number().int().nonnegative(),
    cancelled: z.number().int().nonnegative(),
  }),
});
