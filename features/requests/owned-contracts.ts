import { z } from "zod";
import { publicRequestListSchema } from "./contracts";

export const ownedRequestListSchema = publicRequestListSchema.extend({
  summary: z.object({
    total: z.number().int().nonnegative(),
    open: z.number().int().nonnegative(),
    matched: z.number().int().nonnegative(),
    fulfilled: z.number().int().nonnegative(),
    cancelled: z.number().int().nonnegative(),
  }),
});
