import type { CurrentUser } from "@/lib/api/contracts";

export type QueryIdentity = Pick<CurrentUser, "id" | "role"> | null;
export function identityKey(identity: QueryIdentity) {
  return identity ? JSON.stringify([identity.id, identity.role]) : "anonymous";
}
type Filters = Readonly<Record<string, string | number | boolean | null>>;
export const queryKeys = {
  public: (resource: string, filters: Filters = {}) =>
    ["public", resource, filters] as const,
  private: (
    identity: NonNullable<QueryIdentity>,
    resource: string,
    filters: Filters = {},
  ) => ["private", identity.id, identity.role, resource, filters] as const,
};
