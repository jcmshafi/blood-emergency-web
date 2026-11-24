import { z } from "zod";
import { currentUserSchema } from "@/lib/api/contracts";

// Backend rules (server/.../user.validation.ts): name min 2; phone/address free text.
export const profileSchema = currentUserSchema.extend({
  phone: z.string().nullish(),
  address: z.string().nullish(),
});
export type Profile = z.infer<typeof profileSchema>;

export const profileFormSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters."),
  phone: z.string(),
  address: z.string(),
});
export type ProfileFormValues = z.infer<typeof profileFormSchema>;
export const profileFields = ["name", "phone", "address"] as const;

export function toFormValues(profile: Profile): ProfileFormValues {
  return { name: profile.name, phone: profile.phone ?? "", address: profile.address ?? "" };
}
