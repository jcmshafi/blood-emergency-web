import { z } from "zod";

export const apiBaseUrlSchema = z
  .url()
  .refine((value) => {
    if (!URL.canParse(value)) return false;
    const url = new URL(value);
    return (
      ["http:", "https:"].includes(url.protocol) &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash
    );
  }, "API_BASE_URL must be an HTTP(S) URL without credentials, query or fragment")
  .transform((value) => value.replace(/\/+$/, ""));
