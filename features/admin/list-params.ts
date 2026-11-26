import { z } from "zod";

export type ListSearchParams = Record<string, string | string[] | undefined>;

/** A parameter is valid only when it appears exactly once; anything else falls back to the default. */
export const single = (params: ListSearchParams, key: string) => {
  const value = params[key];
  return typeof value === "string" ? value : undefined;
};

export const pageFromParams = (params: ListSearchParams) =>
  z
    .string()
    .regex(/^[1-9]\d*$/)
    .transform(Number)
    .pipe(z.number().int().min(1).max(1000000))
    .catch(1)
    .parse(single(params, "page"));

/** Free text filter: trimmed, 1..100 characters, otherwise treated as empty. */
export const textFilter = (params: ListSearchParams, key: string) =>
  z.string().trim().min(1).max(100).catch("").parse(single(params, key) ?? "");

export const limitOptions = ["10", "20", "50"] as const;
export const sortOrders = ["asc", "desc"] as const;

/**
 * True when the URL already equals the canonical form (same pairs, any order). Native GET filter
 * forms submit empty and untrimmed values; pages redirect to the canonical URL once so the address
 * bar, back button and shared links stay clean.
 */
export function isCanonical(params: ListSearchParams, canonical: URLSearchParams) {
  const raw: string[] = [];
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue;
    for (const item of Array.isArray(value) ? value : [value]) raw.push(`${key}=${item}`);
  }
  const wanted = [...canonical].map(([key, value]) => `${key}=${value}`);
  return raw.length === wanted.length && [...raw].sort().join("&") === [...wanted].sort().join("&");
}
