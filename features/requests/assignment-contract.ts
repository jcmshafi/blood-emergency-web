import { z } from "zod";
export const assignmentNotesSchema = z.object({ notes: z.string().max(500, "Notes cannot exceed 500 characters") });
export const assignmentUpdateSchema = z.object({ status: z.enum(["COMPLETED", "CANCELLED"]), notes: z.string().max(500).optional() }).strict();
export const assignmentResultSchema = z.object({ id: z.string().uuid(), status: z.enum(["COMPLETED", "CANCELLED"]) });
