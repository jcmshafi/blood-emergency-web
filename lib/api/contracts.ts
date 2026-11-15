import { z } from "zod";

export const listMetaSchema = z.object({
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative().optional(),
});
export type ListMeta = z.infer<typeof listMetaSchema>;
export function listSchema<T>(item: z.ZodType<T>) {
  return z.object({ meta: listMetaSchema, result: z.array(item) });
}
export function successSchema<T>(data: z.ZodType<T>) {
  return z.object({ success: z.literal(true), message: z.string(), data });
}
export const failureSchema = z.object({
  success: z.literal(false),
  message: z.string(),
  errors: z
    .array(z.object({ field: z.string().optional(), message: z.string() }))
    .optional(),
});
export const currentUserSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  email: z.email(),
  role: z.enum(["ADMIN", "DONOR", "RECIPIENT"]),
  status: z.enum(["ACTIVE", "BLOCKED"]),
});
// Deliberately project only identity fields. Feature DTOs extend this separately.
export type CurrentUser = z.infer<typeof currentUserSchema>;
