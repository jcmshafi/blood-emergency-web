import { createRequestSchema } from "./create-contract";

// Status/cancellation and ownership are intentionally outside this edit form.
export const editRequestPatchSchema = createRequestSchema.partial().refine(
  values => Object.keys(values).length > 0, "Change at least one field",
);
