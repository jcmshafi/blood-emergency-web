import { z } from "zod";

const notesMax = "Notes cannot exceed 500 characters";

/** Browser form: notes are optional free text, empty means "none". */
export const actionNotesSchema = z.object({ notes: z.string().max(500, notesMax) });
export type ActionNotesValues = z.infer<typeof actionNotesSchema>;

/** Same-origin bodies. Strict: no other field can reach the backend. */
export const acceptBodySchema = z.object({ notes: z.string().max(500, notesMax).optional() }).strict();
export const assignmentChangeBodySchema = z
  .object({ status: z.enum(["COMPLETED", "CANCELLED"]), notes: z.string().max(500, notesMax).optional() })
  .strict();

/** Minimal results returned to the browser; donor/requester contact data is dropped. */
export const acceptResultSchema = z.object({
  id: z.string().min(1),
  requestId: z.string().min(1),
  status: z.literal("ASSIGNED"),
});
export const assignmentResultSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["COMPLETED", "CANCELLED"]),
});

/** Paths whose server-rendered data depends on assignments; revalidated after any change. */
export const donorDependentPaths = (requestId?: string) => [
  "/",
  "/requests",
  ...(requestId ? [`/requests/${requestId}`, `/recipient/requests/${requestId}`] : []),
  "/recipient",
  "/recipient/requests",
  "/donor",
  "/donor/history",
  "/donor/profile",
];
