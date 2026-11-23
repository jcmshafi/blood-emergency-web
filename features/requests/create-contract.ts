import { z } from "zod";
import { publicRequestSchema } from "./contracts";

export const createRequestSchema = z.object({
  patientName: z.string().min(2, "Patient name must be at least 2 characters"),
  bloodGroup: publicRequestSchema.shape.bloodGroup,
  unitsNeeded: z.number().int("Use a whole number of units").min(1, "At least 1 unit is required"),
  urgency: publicRequestSchema.shape.urgency,
  hospitalName: z.string().min(2, "Hospital name is required"),
  hospitalAddress: z.string().min(2, "Hospital address is required"),
  latitude: z.number({ error: "Enter a valid latitude" }).min(-90).max(90),
  longitude: z.number({ error: "Enter a valid longitude" }).min(-180).max(180),
  contactNumber: z.string().min(6, "Contact number must have at least 6 characters"),
  notes: z.string().optional(),
}).strict();
export type CreateRequestValues = z.infer<typeof createRequestSchema>;
export const createdRequestSchema = z.object({ id: z.string().uuid() });
